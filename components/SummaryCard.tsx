
import React, { useState } from 'react';
import { CalculationResult, LoanParams } from '../types';
import { CreditCard, ArrowDown, PiggyBank, CalendarClock, Coins, Ban, X, TrendingUp } from 'lucide-react';
import { calculateSchedule } from '../services/financialMath';
import { ScheduleTable } from './ScheduleTable';

interface Props {
  result: CalculationResult;
  params: LoanParams;
}

type ScenarioType = 'original' | 'reduceTerm' | 'reduceQuota' | null;

export const SummaryCard: React.FC<Props> = ({ result, params }) => {
  const { summary } = result;
  const [viewingScenario, setViewingScenario] = useState<ScenarioType>(null);

  const quotaChanged = Math.abs(summary.firstPayment - summary.regularPayment) > 1;
  const comparison = summary.comparison;

  const getScenarioResult = () => {
      if (!viewingScenario) return null;
      let scenarioParams = { ...params };
      if (viewingScenario === 'original') {
          scenarioParams.extraPaymentAmount = 0;
      } else if (viewingScenario === 'reduceTerm') {
          scenarioParams.extraPaymentStrategy = 'reduce_term';
      } else if (viewingScenario === 'reduceQuota') {
          scenarioParams.extraPaymentStrategy = 'reduce_quota';
      }
      return calculateSchedule(scenarioParams);
  };

  const modalResult = getScenarioResult();
  const bestStrategy = comparison ? (comparison.reduceTerm.savings >= comparison.reduceQuota.savings ? 'term' : 'quota') : null;

  return (
    <>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6 space-y-6">
        <div className="flex justify-between items-start">
            <div>
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Cuota Mensual</p>
                <div className="flex items-baseline gap-2">
                    {quotaChanged && (
                        <span className="text-sm font-bold text-gray-300 line-through">
                            ${summary.firstPayment.toFixed(2)}
                        </span>
                    )}
                    <h1 className="text-3xl font-black text-brand-600">
                        ${summary.regularPayment.toFixed(2)}
                    </h1>
                </div>
            </div>
            <div className="bg-brand-50 p-3 rounded-xl">
                <CreditCard className="w-6 h-6 text-brand-600" />
            </div>
        </div>

        {comparison && (
            <div className="space-y-4 border-t border-gray-50 pt-5">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <PiggyBank className="w-4 h-4" /> Análisis de Ahorro
                </h3>
                
                <div className="grid grid-cols-3 gap-2">
                    <button onClick={() => setViewingScenario('original')} className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-left hover:border-gray-300">
                        <span className="text-[9px] font-bold text-gray-400 block uppercase mb-1">Original</span>
                        <div className="text-sm font-bold text-slate-700">${comparison.original.totalPayment.toLocaleString()}</div>
                    </button>

                    <button onClick={() => setViewingScenario('reduceTerm')} className={`rounded-xl p-3 border text-left ${bestStrategy === 'term' ? 'bg-brand-600 border-brand-700 text-white' : 'bg-gray-50 border-gray-100'}`}>
                        <span className={`text-[9px] font-bold block uppercase mb-1 ${bestStrategy === 'term' ? 'text-white/70' : 'text-gray-400'}`}>Plazo</span>
                        <div className="text-sm font-bold">${comparison.reduceTerm.totalPayment.toLocaleString()}</div>
                        <div className={`text-[8px] mt-1 font-bold ${bestStrategy === 'term' ? 'text-brand-100' : 'text-savings-600'}`}>Ahorro: ${comparison.reduceTerm.savings.toFixed(0)}</div>
                    </button>

                    <button onClick={() => setViewingScenario('reduceQuota')} className={`rounded-xl p-3 border text-left ${bestStrategy === 'quota' ? 'bg-brand-600 border-brand-700 text-white' : 'bg-gray-50 border-gray-100'}`}>
                        <span className={`text-[9px] font-bold block uppercase mb-1 ${bestStrategy === 'quota' ? 'text-white/70' : 'text-gray-400'}`}>Cuota</span>
                        <div className="text-sm font-bold">${comparison.reduceQuota.totalPayment.toLocaleString()}</div>
                        <div className={`text-[8px] mt-1 font-bold ${bestStrategy === 'quota' ? 'text-brand-100' : 'text-brand-600'}`}>Ahorro: ${comparison.reduceQuota.savings.toFixed(0)}</div>
                    </button>
                </div>

                {bestStrategy && (
                    <div className="bg-brand-50 p-3 rounded-xl flex gap-3 items-center border border-brand-100">
                        <TrendingUp className="w-4 h-4 text-brand-600 shrink-0" />
                        <p className="text-[10px] text-brand-800 font-medium">
                            La mejor opción es reducir <span className="font-bold">{bestStrategy === 'term' ? 'Plazo' : 'Cuota'}</span>, ahorrando intereses significativos.
                        </p>
                    </div>
                )}
            </div>
        )}
        </div>

        {viewingScenario && modalResult && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
                <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                    <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                        <h3 className="font-bold text-slate-800 text-sm">PROYECCIÓN DE ESCENARIO</h3>
                        <button onClick={() => setViewingScenario(null)} className="p-2"><X className="w-5 h-5 text-gray-400" /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                         <ScheduleTable schedule={modalResult.schedule} startDate={modalResult.startDate} paidInstallments={params.paidInstallments} className="pb-0" />
                    </div>
                    <div className="p-4 border-t">
                        <button onClick={() => setViewingScenario(null)} className="w-full bg-brand-600 text-white font-bold py-3 rounded-xl">Cerrar</button>
                    </div>
                </div>
            </div>
        )}
    </>
  );
};
