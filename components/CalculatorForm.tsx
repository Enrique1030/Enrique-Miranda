
import React, { useState, useEffect } from 'react';
import { LoanParams, CalculationResult, AppTab } from '../types';
import { Input, Select, FormattedNumberInput } from './ui/Input';
import { Percent, Calendar, Shield, Clock, TrendingDown, History, ArrowRightLeft, Banknote, X, Calculator, Coins, PiggyBank, LayoutDashboard, Zap, CalendarDays, ChevronRight, TrendingUp, CheckCircle2 } from 'lucide-react';
import { ScheduleTable } from './ScheduleTable';

interface Props {
  params: LoanParams;
  onChange: (params: LoanParams) => void;
  result: CalculationResult;
  onTabChange?: (tab: AppTab) => void;
  onScenarioSelect?: (scenario: 'current' | 'original' | 'term' | 'quota') => void;
}

export const CalculatorForm: React.FC<Props> = ({ params, onChange, result, onTabChange, onScenarioSelect }) => {
  const [showPayoffModal, setShowPayoffModal] = useState(false);

  useEffect(() => {
     if (!params.payoffDate || !params.enableEarlyPayoff) return;
     const lastPaidRow = [...result.schedule]
        .reverse()
        .find(r => r.dateIso <= params.payoffDate && !r.isPayoff);
     const calculatedPaid = lastPaidRow ? lastPaidRow.period : 0;
     if (calculatedPaid !== params.paidInstallments) {
         onChange({
             ...params,
             paidInstallments: calculatedPaid,
             extraPaymentMonth: calculatedPaid + 1
         });
     }
  }, [result.schedule, params.payoffDate, params.paidInstallments, params.enableEarlyPayoff, onChange, params]);

  const handleChange = (field: keyof LoanParams, value: string | number | boolean) => {
    if (field === 'paidInstallments') {
        const newPaid = Number(value);
        onChange({ ...params, [field]: newPaid, extraPaymentMonth: newPaid + 1 });
        return;
    }
    if (field === 'enableExtraPayments') {
        onChange({ ...params, enableExtraPayments: value as boolean, enableEarlyPayoff: value ? false : params.enableEarlyPayoff });
        return;
    }
    if (field === 'enableEarlyPayoff') {
        onChange({ ...params, enableEarlyPayoff: value as boolean, enableExtraPayments: value ? false : params.enableExtraPayments });
        return;
    }
    onChange({ ...params, [field]: value });
  };

  const handleRateChange = (value: number) => {
      onChange({ ...params, rateValue: value, rateType: 'monthly' });
  };

  const handleScenarioClick = (strategy: 'reduce_term' | 'reduce_quota' | 'none') => {
      if (strategy === 'none') {
          if (onScenarioSelect) onScenarioSelect('original');
      } else {
          onChange({ ...params, extraPaymentStrategy: strategy });
          if (onScenarioSelect) onScenarioSelect(strategy === 'reduce_term' ? 'term' : 'quota');
      }
      if (onTabChange) onTabChange(AppTab.SCHEDULE);
  };

  const getCurrentBalance = () => {
      if (params.paidInstallments === 0) return params.amount;
      const row = result.schedule.find(r => r.period === params.paidInstallments);
      return row ? row.balance : 0;
  };

  const currentBalance = getCurrentBalance();
  const maxTerm = params.termUnit === 'years' ? params.term * 12 : params.term;
  const calculatedTEA = (Math.pow(1 + params.rateValue / 100, 12) - 1) * 100;
  const payoff = result.summary.earlyPayoff;
  const lastPaidDate = params.paidInstallments === 0 
      ? result.startDate 
      : result.schedule.find(r => r.period === params.paidInstallments)?.date || result.startDate;

  const comparison = result.summary.comparison;
  const bestStrategy = comparison ? (comparison.reduceTerm.savings >= comparison.reduceQuota.savings ? 'term' : 'quota') : null;
  const savingsDiff = comparison ? Math.abs(comparison.reduceTerm.savings - comparison.reduceQuota.savings) : 0;

  // Calculo de Históricos Pagados
  const historyRows = result.schedule.filter(r => r.period <= params.paidInstallments && !r.isPayoff);
  const historicalCapital = historyRows.reduce((acc, r) => acc + r.amortization, 0);
  const historicalInterest = historyRows.reduce((acc, r) => acc + r.interest, 0);

  const CurrentStatusSlider = () => (
    <div className="p-5 rounded-2xl border mb-6 bg-white border-slate-200 shadow-card">
        <div className="flex justify-between items-center mb-3">
            <label className="text-[11px] font-bold uppercase flex items-center gap-2 text-brand-600">
                <History className="w-4 h-4" /> Estado actual
            </label>
            <span className="text-xs font-black px-3 py-1 rounded-full border bg-slate-100 text-slate-700 border-slate-200">
                Cuota {params.paidInstallments} / {maxTerm}
            </span>
        </div>
        <input 
            type="range" min="0" max={maxTerm - 1} value={params.paidInstallments}
            onChange={(e) => handleChange('paidInstallments', Number(e.target.value))}
            className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-200 accent-brand-500 hover:accent-brand-400 transition-all"
        />
        <div className="mt-4 flex justify-between items-end border-t border-slate-100 pt-3">
            <div className="text-[10px] uppercase font-bold text-slate-400">Saldo Capital Pendiente:</div>
            <div className="text-xl font-black text-slate-800 tracking-tight">
                {currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
        </div>
    </div>
  );

  return (
    <div className="space-y-8"> 
      
      {/* SECCIÓN 1: PRÉSTAMO */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center border border-slate-200 shadow-sm text-brand-500">
                    <LayoutDashboard className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-brand-900 tracking-tight">Préstamo</h2>
            </div>
        </div>

        <div className="bg-white p-1 rounded-[2rem] shadow-card border border-slate-100">
          <div className="p-5 space-y-6">
            
            {/* INPUTS PRINCIPALES */}
            <div className="grid grid-cols-2 gap-5">
                <FormattedNumberInput 
                    label="Monto Solicitado" 
                    value={params.amount} 
                    onChange={(val) => handleChange('amount', val)} 
                    className="font-bold text-lg text-brand-900"
                />
                <Input 
                    label="Fecha Desembolso" 
                    type="date" 
                    value={params.startDate} 
                    onChange={(e) => handleChange('startDate', e.target.value)} 
                    className="text-right font-bold text-slate-700"
                />
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="grid grid-cols-2 gap-5 mb-4">
                    <Input label="Tasa Mensual (%)" type="number" step="0.01" value={params.rateValue} onChange={(e) => handleRateChange(Number(e.target.value))} icon={<Percent className="w-4 h-4 text-brand-500" />} />
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide ml-1">TEA Equivalente</label>
                        <div className="bg-white text-slate-800 border border-slate-200 rounded-xl px-4 py-3 font-bold flex items-center justify-between shadow-sm h-[50px]">
                            <span className="text-base">{calculatedTEA.toFixed(2)}%</span>
                            <ArrowRightLeft className="w-4 h-4 text-brand-400 opacity-70" />
                        </div>
                    </div>
                </div>
                 <div className="grid grid-cols-2 gap-5">
                    <Input label="Plazo Total" type="number" value={params.term} onChange={(e) => handleChange('term', Number(e.target.value))} icon={<Calendar className="w-4 h-4 text-brand-500" />} />
                    <Select label="Unidad" value={params.termUnit} onChange={(e) => handleChange('termUnit', e.target.value as 'months' | 'years')}>
                        <option value="months">Meses</option>
                        <option value="years">Años</option>
                    </Select>
                </div>
            </div>

            {/* EXPANDABLE SEGUROS */}
            <div className="border-t border-slate-100 pt-4">
                <div className="grid grid-cols-2 gap-5">
                    <Input label="Seguro Desgrav. (%)" type="number" step="0.01" value={params.insurance} onChange={(e) => handleChange('insurance', Number(e.target.value))} icon={<Shield className="w-4 h-4 text-accent-rose" />} />
                    <FormattedNumberInput label="Comisión Fija" value={params.fixedFee} onChange={(val) => handleChange('fixedFee', val)} icon={<span className="text-slate-400 font-bold">$</span>} />
                </div>
            </div>
            
            {(params.gracePeriod > 0 || params.graceDays > 0) && (
                 <div className="grid grid-cols-2 gap-5 pt-2">
                    <Input label="Periodo Gracia" type="number" value={params.gracePeriod} onChange={(e) => handleChange('gracePeriod', Number(e.target.value))} icon={<Clock className="w-4 h-4 text-accent-amber" />} />
                    <Input label="Días Diferidos" type="number" value={params.graceDays} onChange={(e) => handleChange('graceDays', Number(e.target.value))} icon={<CalendarDays className="w-4 h-4 text-accent-amber" />} />
                </div>
            )}
            
          </div>

          {/* RESUMEN EJECUTIVO EN UNA SOLA FILA */}
          <div className="px-3 pb-3">
              <div className="grid grid-cols-3 gap-2">
                  {/* Card 1: Cuota */}
                  <div className="bg-brand-500 p-3 rounded-xl shadow-lg relative overflow-hidden flex flex-col justify-center items-center text-center h-24 border border-brand-400">
                      <div className="absolute -right-2 -top-2 opacity-20 text-white"><Coins className="w-10 h-10" /></div>
                      <p className="text-[9px] font-black text-brand-100 uppercase tracking-wider mb-1 relative z-10">Cuota</p>
                      <p className="text-sm sm:text-lg font-black text-white tracking-tight relative z-10 leading-none">
                          {result.baseMetrics.regularPayment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                  </div>

                  {/* Card 2: Interés */}
                  <div className="bg-accent-amber p-3 rounded-xl shadow-lg relative overflow-hidden flex flex-col justify-center items-center text-center h-24 border border-amber-400">
                      <div className="absolute -right-2 -top-2 opacity-20 text-white"><TrendingDown className="w-10 h-10" /></div>
                      <p className="text-[9px] font-black text-amber-100 uppercase tracking-wider mb-1 relative z-10">Interés</p>
                      <p className="text-sm sm:text-lg font-black text-white tracking-tight relative z-10 leading-none">
                          {result.baseMetrics.totalInterest.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </p>
                  </div>

                  {/* Card 3: Total */}
                  <div className="bg-accent-cyan p-3 rounded-xl shadow-lg relative overflow-hidden flex flex-col justify-center items-center text-center h-24 border border-cyan-400">
                      <div className="absolute -right-2 -top-2 opacity-20 text-white"><Banknote className="w-10 h-10" /></div>
                      <p className="text-[9px] font-black text-cyan-100 uppercase tracking-wider mb-1 relative z-10">Total</p>
                      <p className="text-sm sm:text-lg font-black text-white tracking-tight relative z-10 leading-none">
                          {result.baseMetrics.totalPayment.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </p>
                  </div>
              </div>
          </div>
        </div>
      </section>

      {/* SECCIÓN 2: ESCENARIOS */}
      <section className="space-y-4">
        <div className="flex items-center gap-3 px-1">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center border border-slate-200 shadow-sm text-accent-amber">
                <Zap className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-black text-brand-900 tracking-tight">Simulaciones</h2>
        </div>

        {/* CONTENEDOR DE AGRUPACIÓN DE SIMULACIONES */}
        <div className="bg-slate-100/40 p-3 rounded-[2.5rem] border border-slate-200/60 shadow-inner space-y-5">
            {/* Abonos Extras */}
            <div className={`p-6 rounded-[2rem] shadow-card border transition-all duration-300 ${params.enableExtraPayments ? 'bg-white border-accent-cyan ring-1 ring-accent-cyan/20' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${params.enableExtraPayments ? 'bg-cyan-50' : 'bg-slate-100'}`}>
                            <PiggyBank className={`w-6 h-6 ${params.enableExtraPayments ? 'text-accent-cyan' : 'text-slate-400'}`} />
                        </div>
                        <div>
                            <h3 className={`text-base font-bold leading-none ${params.enableExtraPayments ? 'text-slate-900' : 'text-slate-400'}`}>Abonos Extras</h3>
                            <p className="text-[10px] text-slate-500 font-medium mt-1">Pre-pagos a capital</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={params.enableExtraPayments} onChange={(e) => handleChange('enableExtraPayments', e.target.checked)} />
                        <div className="w-12 h-7 bg-slate-200 border border-slate-300 rounded-full peer peer-checked:bg-accent-cyan peer-checked:border-accent-cyan peer-focus:ring-2 peer-focus:ring-cyan-200 transition-all after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:shadow-sm after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                </div>

                {params.enableExtraPayments && (
                    <div className="space-y-5 animate-fade-in">
                        <CurrentStatusSlider />
                        <div className="grid grid-cols-2 gap-5">
                            <FormattedNumberInput label="Monto a Abonar" value={params.extraPaymentAmount} onChange={(val) => handleChange('extraPaymentAmount', val)} className="text-accent-cyan" />
                            <Input label="Aplicar en cuota #" type="number" value={params.extraPaymentMonth} onChange={(e) => handleChange('extraPaymentMonth', Number(e.target.value))} min={params.paidInstallments + 1} />
                        </div>
                        
                        {params.extraPaymentAmount > 0 && comparison && (
                            <div className="space-y-4 pt-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 mb-2">
                                    Resultados de la Simulación
                                </label>
                                
                                <div className="grid grid-cols-3 gap-2">
                                    <button 
                                        onClick={() => handleScenarioClick('none')}
                                        className="flex flex-col items-center justify-between p-2 rounded-xl border bg-slate-50 border-slate-200 hover:border-slate-300 active:scale-95 transition-all text-center h-28"
                                    >
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Original</span>
                                        <div className="flex flex-col">
                                            <span className="text-xs font-black text-slate-600">
                                                {Math.round(comparison.original.totalPayment).toLocaleString('en-US')}
                                            </span>
                                            <span className="text-[8px] text-slate-400 font-medium">Total a Pagar</span>
                                        </div>
                                        <span className="text-[9px] font-bold text-slate-300 opacity-0">-</span>
                                    </button>

                                    <button 
                                        onClick={() => handleScenarioClick('reduce_term')}
                                        className={`flex flex-col items-center justify-between p-2 rounded-xl border active:scale-95 transition-all text-center h-28 relative overflow-hidden ${bestStrategy === 'term' ? 'bg-brand-50 border-brand-500 shadow-sm' : 'bg-white border-slate-200 hover:border-brand-200'}`}
                                    >
                                        {bestStrategy === 'term' && <div className="absolute top-0 right-0 w-3 h-3 bg-brand-500 rounded-bl-lg"></div>}
                                        <span className={`text-[9px] font-black uppercase tracking-wider ${bestStrategy === 'term' ? 'text-brand-600' : 'text-slate-400'}`}>Plazo</span>
                                        
                                        <div className="flex flex-col">
                                            <span className={`text-xs font-black ${bestStrategy === 'term' ? 'text-brand-900' : 'text-slate-700'}`}>
                                                {Math.round(comparison.reduceTerm.totalPayment).toLocaleString('en-US')}
                                            </span>
                                            <span className="text-[8px] text-slate-400 font-medium">Total a Pagar</span>
                                        </div>

                                        <div className={`px-1.5 py-0.5 rounded text-[9px] font-bold leading-tight ${bestStrategy === 'term' ? 'bg-brand-100 text-brand-700' : 'bg-green-50 text-green-600'}`}>
                                            Ahorra<br/>{Math.round(comparison.reduceTerm.savings).toLocaleString('en-US')}
                                        </div>
                                    </button>

                                    <button 
                                        onClick={() => handleScenarioClick('reduce_quota')}
                                        className={`flex flex-col items-center justify-between p-2 rounded-xl border active:scale-95 transition-all text-center h-28 relative overflow-hidden ${bestStrategy === 'quota' ? 'bg-brand-50 border-brand-500 shadow-sm' : 'bg-white border-slate-200 hover:border-brand-200'}`}
                                    >
                                        {bestStrategy === 'quota' && <div className="absolute top-0 right-0 w-3 h-3 bg-brand-500 rounded-bl-lg"></div>}
                                        <span className={`text-[9px] font-black uppercase tracking-wider ${bestStrategy === 'quota' ? 'text-brand-600' : 'text-slate-400'}`}>Cuota</span>
                                        
                                        <div className="flex flex-col">
                                             <span className={`text-xs font-black ${bestStrategy === 'quota' ? 'text-brand-900' : 'text-slate-700'}`}>
                                                {Math.round(comparison.reduceQuota.totalPayment).toLocaleString('en-US')}
                                            </span>
                                            <span className="text-[8px] text-slate-400 font-medium">Total a Pagar</span>
                                        </div>

                                        <div className={`px-1.5 py-0.5 rounded text-[9px] font-bold leading-tight ${bestStrategy === 'quota' ? 'bg-brand-100 text-brand-700' : 'bg-green-50 text-green-600'}`}>
                                            Ahorra<br/>{Math.round(comparison.reduceQuota.savings).toLocaleString('en-US')}
                                        </div>
                                    </button>
                                </div>

                                <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-xl p-4 flex items-start gap-3 shadow-lg">
                                    <div className="p-2 bg-white/10 rounded-full shrink-0">
                                        <TrendingUp className="w-4 h-4 text-brand-300" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Mejor Estrategia</p>
                                        <p className="text-xs text-white leading-relaxed">
                                            Te conviene reducir <strong className="text-brand-300 uppercase">{bestStrategy === 'term' ? 'Plazo' : 'Cuota'}</strong>. 
                                            Ahorras <span className="font-bold text-white bg-white/20 px-1 rounded mx-0.5">${Math.round(savingsDiff).toLocaleString('en-US')}</span> más que la otra opción.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Pago Total (Liquidación) */}
            <div className={`p-6 rounded-[2rem] shadow-card border transition-all duration-300 ${params.enableEarlyPayoff ? 'bg-white border-brand-500 ring-1 ring-brand-500/20' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${params.enableEarlyPayoff ? 'bg-brand-50' : 'bg-slate-100'}`}>
                            <Banknote className={`w-6 h-6 ${params.enableEarlyPayoff ? 'text-brand-500' : 'text-slate-400'}`} />
                        </div>
                         <div>
                            <h3 className={`text-base font-bold leading-none ${params.enableEarlyPayoff ? 'text-slate-900' : 'text-slate-400'}`}>Liquidación Total</h3>
                            <p className="text-[10px] text-slate-500 font-medium mt-1">Cancelar toda la deuda</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={params.enableEarlyPayoff} onChange={(e) => handleChange('enableEarlyPayoff', e.target.checked)} />
                        <div className="w-12 h-7 bg-slate-200 border border-slate-300 rounded-full peer peer-checked:bg-brand-500 peer-checked:border-brand-500 peer-focus:ring-2 peer-focus:ring-brand-200 transition-all after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:shadow-sm after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                </div>

                {params.enableEarlyPayoff && (
                    <div className="animate-fade-in space-y-5">
                        <CurrentStatusSlider />
                        
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                             <div className="flex items-center gap-3">
                                <CalendarDays className="w-5 h-5 text-brand-500" />
                                <div className="flex flex-col">
                                    <span className="text-[10px] uppercase font-bold text-slate-500">Último pago realizado</span>
                                    <span className="text-sm font-black text-slate-800">{lastPaidDate}</span>
                                </div>
                             </div>
                        </div>

                        <Input label="Fecha de Liquidación" type="date" value={params.payoffDate} onChange={(e) => handleChange('payoffDate', e.target.value)} className="font-bold" />
                        
                        {payoff && payoff.outstandingCapital > 0 && (
                            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xl mt-4">
                                <div className="p-6 space-y-5">
                                    {/* HISTÓRICO PAGADO */}
                                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-3 tracking-wider flex items-center gap-1">
                                            <CheckCircle2 className="w-3 h-3" /> Histórico Acumulado
                                        </p>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 uppercase">Capital Pagado</p>
                                                <p className="text-sm font-black text-slate-700">
                                                    {historicalCapital.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </p>
                                            </div>
                                             <div>
                                                <p className="text-[10px] font-bold text-slate-500 uppercase">Interés Pagado</p>
                                                <p className="text-sm font-black text-slate-700">
                                                    {historicalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                        <span className="text-slate-500 font-bold text-xs">Capital Pendiente</span>
                                        <span className="font-bold text-slate-800 text-sm">{payoff.outstandingCapital.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                        <div className="flex flex-col">
                                            <span className="text-slate-500 font-bold text-xs">Intereses ({payoff.daysElapsed} días)</span>
                                            <span className="text-[9px] text-accent-amber font-bold">Devengados</span>
                                        </div>
                                        <span className="font-bold text-accent-amber text-sm">{payoff.accruedInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>

                                    <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                        <div className="flex flex-col">
                                            <span className="text-slate-500 font-bold text-xs">Seguro Desgravamen</span>
                                            <span className="text-[9px] text-accent-rose font-bold">Proporcional</span>
                                        </div>
                                        <span className="font-bold text-accent-rose text-sm">{payoff.accruedInsurance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                    
                                    <div className="bg-gradient-to-br from-brand-500 to-brand-700 rounded-2xl p-6 text-center shadow-lg relative overflow-hidden">
                                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
                                        <p className="text-brand-100 text-[10px] font-black uppercase tracking-[0.2em] mb-2 relative z-10">Total a Pagar</p>
                                        <p className="text-4xl font-black text-white tracking-tighter relative z-10 drop-shadow-md">
                                            {payoff.totalPayoffAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </p>
                                    </div>
                                </div>

                                <button onClick={() => setShowPayoffModal(true)} className="w-full bg-slate-50 border-t border-slate-200 text-brand-600 text-xs font-black py-4 uppercase tracking-widest hover:bg-slate-100 transition-colors">
                                    Ver Detalle Técnico
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
      </section>

       {showPayoffModal && payoff && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
                <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white">
                        <div>
                            <h3 className="font-black text-slate-800 uppercase tracking-tight">Liquidación</h3>
                            <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest">Desglose</p>
                        </div>
                        <button onClick={() => setShowPayoffModal(false)} className="p-2 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200"><X className="w-5 h-5" /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-0">
                         <ScheduleTable 
                             schedule={payoff.payoffSchedule} 
                             startDate={result.startDate} 
                             paidInstallments={params.paidInstallments} 
                             className="pb-0"
                             extraPaymentStrategy={params.extraPaymentStrategy}
                         />
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};
