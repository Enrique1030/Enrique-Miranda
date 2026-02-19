
export interface LoanParams {
  amount: number;
  startDate: string; // YYYY-MM-DD
  rateType: 'monthly' | 'annual';
  rateValue: number; // Percentage
  term: number; // Months
  termUnit: 'months' | 'years';
  gracePeriod: number; // Months
  graceType: 'partial' | 'total'; // partial = interest only, total = capitalization (no payment)
  graceDays: number; // Shift payment date by N days
  insurance: number; // Percentage of balance per month
  fixedFee: number; // Fixed monthly fee
  
  // Extra Payment / Prepayment fields
  paidInstallments: number; // Number of installments already paid (Current status)
  enableExtraPayments: boolean; // TOGGLE: Enable/Disable simulation
  extraPaymentAmount: number;
  extraPaymentMonth: number;
  extraPaymentStrategy: 'reduce_term' | 'reduce_quota';

  // Early Payoff
  enableEarlyPayoff: boolean; // TOGGLE: Enable/Disable simulation
  payoffDate: string; // Date to calculate the full payoff
}

export interface PaymentRow {
  period: number;
  date: string; // formatted date for display
  dateIso: string; // YYYY-MM-DD for logic comparisons
  interest: number;
  amortization: number;
  insurance: number;
  fee: number;
  payment: number;
  balance: number;
  extraPayment?: number; // Visual indicator for extra payment
  isPayoff?: boolean; // Indicates this row is a liquidation event
}

export interface ScenarioMetrics {
    totalPayment: number;
    totalInterest: number;
    term: number;
    regularPayment: number; // The ongoing monthly payment
    savings: number;
}

export interface EarlyPayoffMetrics {
    payoffDate: string;
    lastPaymentDate: string; // The reference date for accrued interest
    daysElapsed: number; // Days since last payment
    outstandingCapital: number;
    accruedInterest: number; // Interest generated but not yet billed
    accruedInsurance: number;
    totalPayoffAmount: number;
    savings: number; // Total remaining scheduled interest saved
    payoffSchedule: PaymentRow[]; // The transparency schedule
}

export interface CalculationResult {
  schedule: PaymentRow[];
  startDate: string; // Formatted disbursement date
  baseMetrics: ScenarioMetrics; // metrics strictly for the base loan (no extras/payoff)
  summary: {
    totalInterest: number;
    totalPayment: number;
    monthlyRate: number;
    annualRate: number; // TEA
    firstPayment: number; // The original scheduled payment
    regularPayment: number; // The current/final scheduled payment
    newTerm?: number; // Actual term if reduced
    
    // Comparison Scenarios
    comparison?: {
        original: ScenarioMetrics;
        reduceTerm: ScenarioMetrics;
        reduceQuota: ScenarioMetrics;
    };

    // Early Payoff Result
    earlyPayoff?: EarlyPayoffMetrics;
  };
}

export enum AppTab {
  CALCULATOR = 'calculator',
  SCHEDULE = 'schedule',
  ADVISOR = 'advisor',
}
