
import { GoogleGenAI } from "@google/genai";
import { CalculationResult, LoanParams } from "../types";

const SYSTEM_INSTRUCTION = `Actúa como un asesor financiero experto en banca latinoamericana (con enfoque en normativa SBS). Tu objetivo es analizar una estructura de crédito con múltiples escenarios.

ESTRUCTURA DE RESPUESTA REQUERIDA (Usa Markdown, sé conciso y claro):

1. **Diagnóstico del Plan Actual**:
   - Evalúa si la Tasa (TEA) es competitiva para el mercado actual.
   - Comenta sobre la carga financiera total (Intereses + Seguros).

2. **Análisis de Escenarios de Ahorro** (SOLO SI HAY DATOS DE ABONOS):
   - Compara matemáticamente: ¿Conviene más reducir PLAZO o reducir CUOTA?
   - Indica el ahorro monetario exacto de la mejor opción.
   - Ejemplo: "Reducir plazo te ahorra $X más que bajar la cuota".

3. **Análisis de Cancelación Anticipada** (SOLO SI HAY DATOS DE LIQUIDACIÓN):
   - Explica el concepto de "Interés Devengado" (días corridos desde último pago) vs "Capital".
   - Valida la conveniencia de liquidar hoy.

4. **El Seguro de Desgravamen (Contexto SBS)**:
   - Explica didácticamente que este seguro cubre el saldo deudor en caso de fallecimiento/invalidez.
   - Aclara que al amortizar capital (prepago) o liquidar, la prima del seguro baja o desaparece automáticamente, generando ahorro adicional.
   - Menciona que es un derecho del usuario endosar su propia póliza si lo desea.

TONO: Empático, profesional, financiero pero fácil de entender.
IDIOMA: Español.`;

export const getFinancialAdvice = async (params: LoanParams, result: CalculationResult): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        return "Error: Falta la API Key. Por favor verifica tu configuración.";
    }

    const ai = new GoogleGenAI({ apiKey });

    let prompt = `
    ANALIZA ESTE CRÉDITO BAJO 3 POSIBLES ESCENARIOS:
    
    === ESCENARIO 1: PLAN ORIGINAL (SIN CAMBIOS) ===
    - Monto Préstamo: ${params.amount}
    - Plazo Original: ${params.term} ${params.termUnit}
    - Tasa (TEA): ${(result.summary.annualRate * 100).toFixed(2)}%
    - Cuota Mensual Regular: ${result.summary.regularPayment.toFixed(2)}
    - Interés Total a pagar: ${result.summary.totalInterest.toFixed(2)}
    - Seguro Desgravamen: ${params.insurance}% mensual sobre saldo deudor.
    `;

    if (result.summary.comparison && params.enableExtraPayments) {
        const comp = result.summary.comparison;
        const diffSavings = Math.abs(comp.reduceTerm.savings - comp.reduceQuota.savings);
        const winner = comp.reduceTerm.savings > comp.reduceQuota.savings ? "REDUCIR PLAZO" : "REDUCIR CUOTA";

        prompt += `
        
        === ESCENARIO 2: SIMULACIÓN DE ABONOS EXTRAS ===
        El usuario planea hacer abonos extras de ${params.extraPaymentAmount}.
        
        COMPARATIVA DE ESTRATEGIAS:
        A) SI REDUCE PLAZO:
           - Nuevo plazo: ${comp.reduceTerm.term} meses (original: ${comp.original.term}).
           - Interés Total: ${comp.reduceTerm.totalInterest.toFixed(2)}.
           - AHORRO TOTAL: ${comp.reduceTerm.savings.toFixed(2)}.
           
        B) SI REDUCE CUOTA:
           - Nueva cuota aprox: ${comp.reduceQuota.regularPayment.toFixed(2)}.
           - Interés Total: ${comp.reduceQuota.totalInterest.toFixed(2)}.
           - AHORRO TOTAL: ${comp.reduceQuota.savings.toFixed(2)}.

        DATOS CLAVE PARA TU ANÁLISIS:
        - La estrategia ganadora matemáticamente es: ${winner} por una diferencia de ${diffSavings.toFixed(2)}.
        `;
    }

    if (result.summary.earlyPayoff && params.enableEarlyPayoff && result.summary.earlyPayoff.outstandingCapital > 0) {
        const ep = result.summary.earlyPayoff;
        prompt += `
        
        === ESCENARIO 3: LIQUIDACIÓN TOTAL (CANCELACIÓN ANTICIPADA) ===
        Fecha de cálculo: ${ep.payoffDate}.
        - Capital Pendiente: ${ep.outstandingCapital.toFixed(2)}
        - Días transcurridos desde último pago: ${ep.daysElapsed} días.
        - Intereses Devengados (cobro justo por días usados): ${ep.accruedInterest.toFixed(2)}
        - Seguro Devengado: ${ep.accruedInsurance.toFixed(2)}
        ------------------------------------------------------------
        TOTAL A PAGAR PARA SALIR DE LA DEUDA: ${ep.totalPayoffAmount.toFixed(2)}
        AHORRO EN INTERESES FUTUROS NO PAGADOS: ${ep.savings.toFixed(2)}
        `;
    }

    prompt += `
    \nINSTRUCCIÓN FINAL: Con base en estos datos, dame tu recomendación experta integrando los 3 escenarios y explicando el impacto del Seguro de Desgravamen según la SBS.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    return response.text || "No hay análisis disponible en este momento.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Lo siento, no pude conectar con el asesor financiero de IA en este momento. Por favor intenta más tarde.";
  }
};
