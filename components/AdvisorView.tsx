
import React, { useState, useEffect } from 'react';
import { LoanParams, CalculationResult } from '../types';
import { getFinancialAdvice } from '../services/geminiService';
import { Sparkles, RefreshCw, AlertTriangle, BookOpen, Calculator, PiggyBank, Banknote, ShieldCheck, CheckCircle2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Props {
  params: LoanParams;
  result: CalculationResult;
}

export const AdvisorView: React.FC<Props> = ({ params, result }) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'ai'>('guide');
  const [advice, setAdvice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  const fetchAdvice = async () => {
    setLoading(true);
    const text = await getFinancialAdvice(params, result);
    setAdvice(text);
    setLoading(false);
    setHasFetched(true);
  };

  useEffect(() => {
    if (activeTab === 'ai' && !hasFetched) {
        fetchAdvice();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <div className="pb-24 space-y-6 animate-fade-in">
      
      {/* TABS HEADER */}
      <div className="flex p-1 bg-white rounded-xl border border-slate-200 shadow-sm">
          <button 
            onClick={() => setActiveTab('guide')}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 transition-all ${activeTab === 'guide' ? 'bg-slate-100 text-brand-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <BookOpen className="w-4 h-4" /> Guía de Uso
          </button>
          <button 
            onClick={() => setActiveTab('ai')}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 transition-all ${activeTab === 'ai' ? 'bg-amber-50 text-amber-600 shadow-sm ring-1 ring-amber-100' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Sparkles className="w-4 h-4" /> Asesor IA
          </button>
      </div>

      {/* CONTENIDO GUÍA */}
      {activeTab === 'guide' && (
        <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card">
                <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                    <div className="p-2 bg-brand-50 rounded-lg border border-brand-100">
                        <BookOpen className="w-5 h-5 text-brand-500" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Manual de Usuario</h2>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Paso a paso</p>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Paso 1 */}
                    <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-600 font-black text-sm shadow-sm">1</div>
                            <div className="w-0.5 h-full bg-slate-100 my-2"></div>
                        </div>
                        <div className="pb-4">
                            <h3 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-2">
                                <Calculator className="w-3.5 h-3.5 text-slate-400" /> Datos del Préstamo
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Ingresa el monto, fecha de desembolso y la tasa de interés. Puedes ingresar la <strong>Tasa Mensual</strong> o la <strong>Tasa Efectiva Anual (TEA)</strong>; el sistema realizará la conversión automáticamente. Define el plazo en meses o años.
                            </p>
                        </div>
                    </div>

                    {/* Paso 2 */}
                    <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-600 font-black text-sm shadow-sm">2</div>
                            <div className="w-0.5 h-full bg-slate-100 my-2"></div>
                        </div>
                        <div className="pb-4">
                            <h3 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-2">
                                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" /> Seguros y Gracia
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Configura el seguro de desgravamen (% mensual sobre saldo) y portes fijos. Si tu crédito tiene periodo de gracia (meses sin pago de capital), configúralo aquí para ajustar el cronograma.
                            </p>
                        </div>
                    </div>

                    {/* Paso 3 */}
                    <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-600 font-black text-sm shadow-sm">3</div>
                            <div className="w-0.5 h-full bg-slate-100 my-2"></div>
                        </div>
                        <div className="pb-4">
                            <h3 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-2">
                                <PiggyBank className="w-3.5 h-3.5 text-slate-400" /> Escenarios y Prepago
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Activa <strong>"Abonos Extras"</strong> para simular pagos a capital. Compara instantáneamente si te conviene más reducir el plazo (tiempo) o reducir la cuota mensual, visualizando el ahorro exacto en intereses.
                            </p>
                        </div>
                    </div>

                    {/* Paso 4 */}
                    <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-600 font-black text-sm shadow-sm">4</div>
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-2">
                                <Banknote className="w-3.5 h-3.5 text-slate-400" /> Liquidación Total
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Calcula el monto exacto para cancelar tu deuda hoy. El sistema calcula los intereses devengados por los días transcurridos desde tu último pago hasta la fecha de liquidación.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* NOTA INFORMATIVA */}
            <div className="bg-blue-50 border border-blue-100 p-5 rounded-xl flex gap-4 items-start shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-20 h-20 bg-blue-100 rounded-full -mr-10 -mt-10 blur-xl"></div>
                <div className="p-2 bg-blue-100 rounded-lg shrink-0 z-10">
                    <AlertTriangle className="w-5 h-5 text-blue-600" />
                </div>
                <div className="z-10">
                    <h4 className="text-sm font-bold text-blue-900 mb-1">Información Universal</h4>
                    <p className="text-xs text-blue-800/80 leading-relaxed text-justify">
                        Esta aplicación es una herramienta <strong>netamente informativa</strong>. Los cálculos se realizan utilizando principios de <strong>matemática financiera universal</strong> aplicables a la mayoría de sistemas de amortización (Método Francés). Los resultados pueden variar ligeramente respecto a su banco debido a fechas de corte, feriados o políticas específicas de cada entidad.
                    </p>
                </div>
            </div>
        </div>
      )}

      {/* CONTENIDO IA */}
      {activeTab === 'ai' && (
        <div className="bg-white rounded-2xl p-6 text-slate-800 shadow-card relative overflow-hidden border border-slate-200 animate-fade-in">
            {/* Sutil gradiente de fondo para toque ejecutivo */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-50 rounded-full -mr-32 -mt-32 blur-3xl opacity-60"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-50 rounded-full -ml-24 -mb-24 blur-3xl opacity-60"></div>

            <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                            <Sparkles className="w-5 h-5 text-amber-500" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight text-slate-900">
                                Asesoría Inteligente
                            </h2>
                            <p className="text-[9px] font-bold text-amber-600 uppercase tracking-widest">Powered by Gemini AI</p>
                        </div>
                    </div>
                </div>
                
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-16 space-y-4">
                        <div className="relative">
                            <div className="w-12 h-12 border-2 border-slate-100 border-t-amber-500 rounded-full animate-spin"></div>
                            <Sparkles className="w-4 h-4 text-amber-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Analizando modelos financieros...</p>
                    </div>
                ) : (
                    <div className="prose prose-sm max-w-none text-slate-600 leading-relaxed font-normal">
                        <ReactMarkdown 
                            components={{
                                h1: ({node, ...props}) => <h1 className="text-brand-700 font-bold border-b border-slate-100 pb-2 mb-4 text-lg" {...props} />,
                                h2: ({node, ...props}) => <h2 className="text-slate-800 font-bold mt-6 mb-2 flex items-center gap-2 before:content-[''] before:w-1 before:h-4 before:bg-brand-500 before:rounded" {...props} />,
                                strong: ({node, ...props}) => <strong className="text-slate-900 font-bold" {...props} />,
                                li: ({node, ...props}) => <li className="marker:text-brand-500" {...props} />,
                            }}
                        >
                            {advice || 'No se pudo generar el análisis. Intenta nuevamente.'}
                        </ReactMarkdown>

                        <button 
                            onClick={fetchAdvice} 
                            className="w-full mt-8 bg-slate-50 text-slate-700 font-bold py-4 px-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-center gap-2 hover:bg-white hover:shadow-md transition-all active:scale-[0.98]"
                        >
                            <RefreshCw className="w-4 h-4 text-amber-500" /> 
                            <span className="text-sm">Actualizar Análisis</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};
