
import { LoanParams, PaymentRow, CalculationResult, ScenarioMetrics, EarlyPayoffMetrics } from '../types';

// Helper to parse "YYYY-MM-DD" to Date object strictly
const parseDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

// Helper to format Date to YYYY-MM-DD (Local time, avoiding UTC shifts)
const toIsoDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Internal function to perform the calculation logic
const calculateInternal = (params: LoanParams): CalculationResult => {
  const { 
    amount, startDate: startDateString, rateType, rateValue, term, termUnit, 
    gracePeriod, graceType, graceDays, insurance, fixedFee,
    enableExtraPayments, extraPaymentAmount, extraPaymentMonth, extraPaymentStrategy,
    paidInstallments, enableEarlyPayoff, payoffDate
  } = params;

  // 1. Normalize Term to Months
  const totalMonths = termUnit === 'years' ? term * 12 : term;

  // 2. Normalize Rate to Monthly Effective Rate (TEM)
  let monthlyRate = 0;
  let annualRate = 0;

  if (rateType === 'monthly') {
    monthlyRate = rateValue / 100;
    annualRate = Math.pow(1 + monthlyRate, 12) - 1;
  } else {
    annualRate = rateValue / 100;
    monthlyRate = Math.pow(1 + annualRate, 1/12) - 1;
  }

  // 3. Handle Grace Days Capitalization (Initial Time Value)
  const dailyRate = Math.pow(1 + monthlyRate, 1/30) - 1;
  
  let scheduleBalance = amount;
  const graceDaysInterest = scheduleBalance * (Math.pow(1 + dailyRate, graceDays) - 1);
  scheduleBalance += graceDaysInterest;

  const insuranceRate = insurance / 100; // Monthly % of balance

  // 4. Simulate Grace Period
  let forecastBalance = scheduleBalance;
  for (let i = 1; i <= gracePeriod; i++) {
      const interest = forecastBalance * monthlyRate;
      const insuranceAmount = forecastBalance * insuranceRate;
      if (graceType === 'total') {
          forecastBalance += interest + insuranceAmount + fixedFee;
      } 
  }

  // 5. Calculate Initial Fixed Quota
  let amortizationMonths = totalMonths - gracePeriod;
  const combinedRate = monthlyRate + insuranceRate;
  
  const calculateAnnuity = (principal: number, periods: number) => {
      if (periods <= 0) return 0;
      if (principal <= 0) return 0;
      if (combinedRate === 0) return principal / periods;
      return principal * (combinedRate * Math.pow(1 + combinedRate, periods)) / (Math.pow(1 + combinedRate, periods) - 1);
  };

  let fixedAnnuityPayment = calculateAnnuity(forecastBalance, amortizationMonths);
  const initialFixedAnnuity = fixedAnnuityPayment;

  // 6. Generate Schedule
  const schedule: PaymentRow[] = [];
  let totalInterest = 0;
  let totalPaymentAccumulator = 0;
  const startDate = parseDate(startDateString);
  let actualLastPeriod = 0;
  let currentBalance = scheduleBalance;

  for (let i = 1; i <= totalMonths; i++) {
    const paymentDate = new Date(startDate);
    paymentDate.setMonth(startDate.getMonth() + i);
    if (graceDays) {
      paymentDate.setDate(paymentDate.getDate() + graceDays);
    }
    
    const isExtraPaymentPeriod = enableExtraPayments && (i === extraPaymentMonth) && (extraPaymentAmount > 0) && (i > gracePeriod);

    const interest = currentBalance * monthlyRate;
    const insuranceAmount = currentBalance * insuranceRate;
    let fee = fixedFee;

    let amortization = 0;
    let payment = 0;
    let extraPaymentApplied = 0;

    if (i <= gracePeriod) {
      if (graceType === 'total') {
          amortization = -(interest + insuranceAmount + fee);
          payment = 0;
          currentBalance += (interest + insuranceAmount + fee);
      } else {
          amortization = 0;
          payment = interest + insuranceAmount + fee;
      }
    } else {
      const regularTargetPayment = fixedAnnuityPayment + fixedFee;
      let regularAmortization = fixedAnnuityPayment - interest - insuranceAmount;
      const totalTheoreticalDebt = currentBalance + interest + insuranceAmount + fee;
      
      if (currentBalance <= regularAmortization || (i === totalMonths && extraPaymentStrategy !== 'reduce_term')) {
          regularAmortization = currentBalance;
          payment = currentBalance + interest + insuranceAmount + fee;
      } else {
          payment = regularTargetPayment;
      }

      if (isExtraPaymentPeriod) {
          extraPaymentApplied = extraPaymentAmount;
          const remainingAfterRegular = currentBalance - regularAmortization;
          if (extraPaymentApplied > remainingAfterRegular) {
              extraPaymentApplied = remainingAfterRegular;
          }
      }

      amortization = regularAmortization + extraPaymentApplied;
      currentBalance -= amortization;
      
      if (isExtraPaymentPeriod && extraPaymentStrategy === 'reduce_quota' && currentBalance > 0.01) {
           const remainingMonths = totalMonths - i;
           fixedAnnuityPayment = calculateAnnuity(currentBalance, remainingMonths);
      }
    }

    if (currentBalance < 0.01) currentBalance = 0;
    totalInterest += interest;
    totalPaymentAccumulator += (payment + extraPaymentApplied); 
    
    const dateIso = toIsoDate(paymentDate);
    schedule.push({
      period: i,
      date: paymentDate.toLocaleDateString('es-ES', { month: 'short', year: 'numeric', day: 'numeric' }),
      dateIso: dateIso,
      interest,
      amortization: amortization, 
      insurance: insuranceAmount,
      fee: fee,
      payment: payment + extraPaymentApplied,
      balance: currentBalance,
      extraPayment: extraPaymentApplied > 0 ? extraPaymentApplied : undefined
    });
    
    actualLastPeriod = i;
    if (currentBalance === 0 && i >= gracePeriod) break;
  }

  // Early Payoff calculation
  let earlyPayoff: EarlyPayoffMetrics | undefined;
  if (enableEarlyPayoff && payoffDate) {
      const pDate = parseDate(payoffDate);
      let outstandingCapital = amount;
      let lastPaymentDate = startDate;
      if (paidInstallments > 0) {
          const lastPaidRow = schedule.find(r => r.period === paidInstallments);
          if (lastPaidRow) {
              outstandingCapital = lastPaidRow.balance;
              lastPaymentDate = parseDate(lastPaidRow.dateIso);
          }
      }
      const diffTime = pDate.getTime() - lastPaymentDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const interestFactor = Math.pow(1 + monthlyRate, diffDays / 30) - 1;
      let accruedInterest = 0;
      let accruedInsurance = 0;
      if (diffDays >= 0 && outstandingCapital > 0) {
          accruedInterest = outstandingCapital * interestFactor;
          accruedInsurance = outstandingCapital * insuranceRate * (diffDays / 30);
      }
      const remainingScheduledInterest = schedule
        .filter(r => r.period > paidInstallments)
        .reduce((sum, r) => sum + r.interest + r.insurance + r.fee, 0); 
      const savings = remainingScheduledInterest - (accruedInterest + accruedInsurance);
      const totalPayoffAmount = outstandingCapital + accruedInterest + accruedInsurance;
      const payoffSchedule: PaymentRow[] = [];
      schedule.forEach(row => { if (row.period <= paidInstallments) payoffSchedule.push(row); });
      if (totalPayoffAmount > 0) {
          payoffSchedule.push({
              period: paidInstallments + 1, 
              date: pDate.toLocaleDateString('es-ES', { month: 'short', year: 'numeric', day: 'numeric' }),
              dateIso: payoffDate,
              interest: accruedInterest,
              insurance: accruedInsurance,
              fee: 0, 
              amortization: outstandingCapital,
              payment: totalPayoffAmount,
              balance: 0,
              isPayoff: true
          });
      }
      earlyPayoff = {
          payoffDate,
          lastPaymentDate: lastPaymentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric', day: 'numeric' }),
          daysElapsed: diffDays,
          outstandingCapital,
          accruedInterest,
          accruedInsurance,
          totalPayoffAmount,
          savings: savings > 0 ? savings : 0,
          payoffSchedule
      };
  }

  // Base metrics mock to satisfy types before final wrapping in calculateSchedule
  const dummyMetrics: ScenarioMetrics = { totalPayment: 0, totalInterest: 0, term: 0, regularPayment: 0, savings: 0 };

  return {
    schedule,
    startDate: startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }),
    baseMetrics: dummyMetrics, 
    summary: {
      totalInterest,
      totalPayment: totalPaymentAccumulator,
      monthlyRate,
      annualRate,
      firstPayment: initialFixedAnnuity + fixedFee,
      regularPayment: fixedAnnuityPayment + fixedFee,
      newTerm: actualLastPeriod,
      earlyPayoff
    }
  };
};

export const calculateSchedule = (params: LoanParams): CalculationResult => {
    // 1. Calculate the BASE result (ALWAYS original loan structure)
    const baseRes = calculateInternal({ ...params, enableExtraPayments: false, enableEarlyPayoff: false });
    const baseMetrics: ScenarioMetrics = {
        totalPayment: baseRes.summary.totalPayment,
        totalInterest: baseRes.summary.totalInterest,
        term: baseRes.summary.newTerm || params.term,
        regularPayment: baseRes.summary.firstPayment,
        savings: 0
    };

    // 2. Calculate the requested full scenario
    const result = calculateInternal(params);
    result.baseMetrics = baseMetrics;

    // 3. Comparison if extras are active
    if (params.enableExtraPayments && params.extraPaymentAmount > 0) {
        const termRes = calculateInternal({ ...params, extraPaymentStrategy: 'reduce_term', enableEarlyPayoff: false });
        const reduceTermMetrics: ScenarioMetrics = {
            totalPayment: termRes.summary.totalPayment,
            totalInterest: termRes.summary.totalInterest,
            term: termRes.summary.newTerm || params.term,
            regularPayment: termRes.summary.regularPayment,
            savings: baseMetrics.totalPayment - termRes.summary.totalPayment
        };

        const quotaRes = calculateInternal({ ...params, extraPaymentStrategy: 'reduce_quota', enableEarlyPayoff: false });
        const reduceQuotaMetrics: ScenarioMetrics = {
            totalPayment: quotaRes.summary.totalPayment,
            totalInterest: quotaRes.summary.totalInterest,
            term: quotaRes.summary.newTerm || params.term,
            regularPayment: quotaRes.summary.regularPayment,
            savings: baseMetrics.totalPayment - quotaRes.summary.totalPayment
        };

        result.summary.comparison = {
            original: baseMetrics,
            reduceTerm: reduceTermMetrics,
            reduceQuota: reduceQuotaMetrics
        };
    }

    return result;
};
