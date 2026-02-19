
import React, { useState, useEffect, useMemo } from 'react';
import { LoanParams, AppTab } from './types';
import { calculateSchedule } from './services/financialMath';
import { CalculatorForm } from './components/CalculatorForm';
import { ScheduleTable } from './components/ScheduleTable';
import { AdvisorView } from './components/AdvisorView';
import { Calculator, CalendarDays, Sparkles, Info } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.CALCULATOR);
  const [viewScenario, setViewScenario] = useState<'current' | 'original' | 'term' | 'quota'>('current');
  
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [params, setParams] = useState<LoanParams>({
    amount: 10000,
    startDate: getTodayString(),
    rateType: 'monthly',
    rateValue: 1.5,
    term: 12,
    termUnit: 'months',
    gracePeriod: 0,
    graceType: 'partial',
    graceDays: 0,
    insurance: 0.05,
    fixedFee: 5,
    paidInstallments: 0,
    enableExtraPayments: false,
    extraPaymentAmount: 0,
    extraPaymentMonth: 1,
    extraPaymentStrategy: 'reduce_term',
    enableEarlyPayoff: false,
    payoffDate: getTodayString(),
  });

  const result = useMemo(() => calculateSchedule(params), [params]);

  // Calcula el cronograma específico a mostrar basado en la selección del usuario
  const scheduleToShow = useMemo(() => {
    if (viewScenario === 'current') return result.schedule;
    
    // Si se eligió un escenario específico de la comparativa, calculamos una versión temporal
    const tempParams = { ...params };
    if (viewScenario === 'original') tempParams.extraPaymentAmount = 0;
    if (viewScenario === 'term') tempParams.extraPaymentStrategy = 'reduce_term';
    if (viewScenario === 'quota') tempParams.extraPaymentStrategy = 'reduce_quota';
    
    return calculateSchedule(tempParams).schedule;
  }, [viewScenario, result.schedule, params]);

  const handleTabChange = (tab: AppTab) => {
    setActiveTab(tab);
    // Si volvemos a la calculadora, reseteamos el escenario de visualización al actual
    if (tab === AppTab.CALCULATOR) {
      setViewScenario('current');
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case AppTab.CALCULATOR:
        return (
          <div className="animate-fade-in space-y-4 pb-28">
            <CalculatorForm 
              params={params} 
              onChange={setParams} 
              result={result} 
              onTabChange={handleTabChange}
              onScenarioSelect={setViewScenario}
            />
          </div>
        );
      case AppTab.SCHEDULE:
        return (
            <div className="animate-fade-in pb-28">
                <div className="mb-6 px-1 flex justify-between items-end">
                    <div>
                        <h2 className="text-2xl font-black text-brand-900 tracking-tight">
                          {viewScenario === 'original' ? 'Original' : 
                           viewScenario === 'term' ? 'Reducción Plazo' :
                           viewScenario === 'quota' ? 'Reducción Cuota' :
                           'Cronograma'}
                        </h2>
                        <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wide">
                          {viewScenario === 'current' ? 'Proyección Actual' : 'Escenario Comparativo'}
                        </p>
                    </div>
                </div>
                <ScheduleTable 
                    schedule={scheduleToShow} 
                    startDate={result.startDate} 
                    paidInstallments={params.paidInstallments}
                    extraPaymentStrategy={params.extraPaymentStrategy}
                />
            </div>
        );
      case AppTab.ADVISOR:
        return (
             <div className="animate-fade-in pb-28">
                 <AdvisorView params={params} result={result} />
             </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-surface-950 text-slate-800 font-sans max-w-lg mx-auto relative shadow-2xl border-x border-slate-200">
      {/* BACKGROUND DECORATION - Light & Vivid */}
      <div className="fixed top-0 left-0 right-0 h-96 bg-gradient-to-b from-brand-100 to-transparent pointer-events-none z-0"></div>
      <div className="fixed top-0 right-0 w-64 h-64 bg-accent-cyan/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none z-0"></div>

      {/* HEADER DINÁMICO */}
      <header className="pt-10 pb-2 px-6 sticky top-0 z-20 bg-surface-950/80 backdrop-blur-xl border-b border-white/50 shadow-sm">
        <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
                <div className="w-2 h-8 bg-brand-500 rounded-full shadow-glow"></div>
                <div>
                    <h1 className="text-xl font-black tracking-tight leading-none">
                        <span className="text-black">Analiza Tu </span>
                        <span className="text-brand-900">Prestamo</span>
                    </h1>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">calculadora financiera</p>
                </div>
            </div>
             <div className="bg-white text-brand-600 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border border-slate-200 shadow-sm">
                EGMV2.1
             </div>
        </div>
      </header>

      <main className="p-5 min-h-[calc(100vh-160px)] relative z-10">
        {renderContent()}
      </main>

      {/* BOTTOM NAVIGATION - GLASSMORPHISM LIGHT */}
      <nav className="fixed bottom-6 left-4 right-4 bg-white/90 backdrop-blur-xl border border-white/50 rounded-2xl z-30 max-w-[calc(32rem-2rem)] mx-auto shadow-float">
        <div className="flex justify-around items-center h-16 px-2">
          
          <button
            onClick={() => handleTabChange(AppTab.CALCULATOR)}
            className={`flex flex-col items-center justify-center w-full h-full rounded-xl transition-all duration-300 ${
              activeTab === AppTab.CALCULATOR ? 'text-brand-600 scale-105' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 rounded-lg transition-all ${activeTab === AppTab.CALCULATOR ? 'bg-brand-50 shadow-sm' : ''}`}>
                <Calculator className={`w-6 h-6 ${activeTab === AppTab.CALCULATOR ? 'fill-brand-500/20' : ''}`} />
            </div>
            <span className={`text-[9px] font-bold mt-1 ${activeTab === AppTab.CALCULATOR ? 'opacity-100' : 'opacity-0 translate-y-2'} transition-all duration-300`}>Calculadora</span>
          </button>
          
          <button
            onClick={() => handleTabChange(AppTab.SCHEDULE)}
            className={`flex flex-col items-center justify-center w-full h-full rounded-xl transition-all duration-300 ${
              activeTab === AppTab.SCHEDULE ? 'text-brand-600 scale-105' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
             <div className={`p-1.5 rounded-lg transition-all ${activeTab === AppTab.SCHEDULE ? 'bg-brand-50 shadow-sm' : ''}`}>
                <CalendarDays className={`w-6 h-6 ${activeTab === AppTab.SCHEDULE ? 'fill-brand-500/20' : ''}`} />
             </div>
            <span className={`text-[9px] font-bold mt-1 ${activeTab === AppTab.SCHEDULE ? 'opacity-100' : 'opacity-0 translate-y-2'} transition-all duration-300`}>Cronograma</span>
          </button>

           <button
            onClick={() => handleTabChange(AppTab.ADVISOR)}
            className={`flex flex-col items-center justify-center w-full h-full rounded-xl transition-all duration-300 ${
              activeTab === AppTab.ADVISOR ? 'text-brand-600 scale-105' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 rounded-lg transition-all ${activeTab === AppTab.ADVISOR ? 'bg-brand-50 shadow-sm' : ''}`}>
                <Info className={`w-6 h-6 ${activeTab === AppTab.ADVISOR ? 'fill-brand-500/20' : ''}`} />
            </div>
            <span className={`text-[9px] font-bold mt-1 ${activeTab === AppTab.ADVISOR ? 'opacity-100' : 'opacity-0 translate-y-2'} transition-all duration-300`}>Información</span>
          </button>
        </div>
      </nav>
      {/* Safe Area Spacer */}
      <div className="h-4 w-full fixed bottom-0 z-40"></div>
    </div>
  );
};

export default App;
