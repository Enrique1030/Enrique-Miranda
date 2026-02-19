
import React, { useMemo } from 'react';
import { PaymentRow } from '../types';
import { CheckCircle2, Banknote, Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Props {
  schedule: PaymentRow[];
  startDate: string;
  paidInstallments?: number;
  className?: string;
  extraPaymentStrategy?: 'reduce_term' | 'reduce_quota';
}

export const ScheduleTable: React.FC<Props> = ({ 
  schedule, 
  startDate, 
  paidInstallments = 0, 
  className = "pb-24",
  extraPaymentStrategy = 'reduce_term' 
}) => {
  
  const totals = useMemo(() => {
    return schedule.reduce((acc, row) => ({
        payment: acc.payment + row.payment,
        amortization: acc.amortization + row.amortization,
        interest: acc.interest + row.interest,
        insurance: acc.insurance + row.insurance,
        fee: acc.fee + row.fee
    }), { payment: 0, amortization: 0, interest: 0, insurance: 0, fee: 0 });
  }, [schedule]);

  const handleExportPDF = () => {
    const doc = new jsPDF();

    const drawHeader = (doc: jsPDF) => {
        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0); 
        doc.text('Cronograma de Pagos Detallado', 14, 20);
        
        doc.setFontSize(10);
        doc.setTextColor(60, 60, 60); 
        doc.text(`Fecha de Inicio: ${startDate}`, 14, 26);
        doc.text(`Generado: ${new Date().toLocaleDateString()}`, 14, 31);
    };

    const tableColumn = ["#", "Vencimiento", "Evento / Detalle", "Total", "Capital", "Interés", "Seguro", "Comisión", "Saldo"];
    const tableRows: (string | number)[][] = [];
    const formatCurrency = (val: number) => val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    schedule.forEach(row => {
      let eventDetail = '';
      if (row.isPayoff) {
        eventDetail = `LIQUIDACIÓN TOTAL\nCancelación de Deuda`;
      } else if (row.extraPayment && row.extraPayment > 0) {
        const strategyText = extraPaymentStrategy === 'reduce_term' ? 'Reducción de Plazo' : 'Reducción de Cuota';
        eventDetail = `AMORTIZACIÓN EXTRA\n${strategyText}\nAbono: ${formatCurrency(row.extraPayment)}`;
      }

      const rowData = [
        row.isPayoff ? 'Liq.' : row.period,
        row.date,
        eventDetail,
        formatCurrency(row.payment),
        formatCurrency(row.amortization),
        formatCurrency(row.interest),
        formatCurrency(row.insurance),
        formatCurrency(row.fee),
        formatCurrency(row.balance)
      ];
      tableRows.push(rowData);
    });

    const totalsRow = [
        "", "TOTALES", "", 
        formatCurrency(totals.payment),
        formatCurrency(totals.amortization),
        formatCurrency(totals.interest),
        formatCurrency(totals.insurance),
        formatCurrency(totals.fee), "-"
    ];
    tableRows.push(totalsRow);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 38,
      theme: 'grid',
      styles: { 
        fontSize: 7,
        cellPadding: 2,
        overflow: 'linebreak',
        valign: 'middle',
        textColor: [0, 0, 0], 
        lineColor: [0, 0, 0], 
        lineWidth: 0.1,
      },
      headStyles: { 
        fillColor: [190, 245, 190], 
        textColor: [0, 0, 0],       
        fontStyle: 'bold',
        halign: 'center',
        lineWidth: 0.1,
        lineColor: [0, 0, 0]        
      },
      didParseCell: function (data) {
        if (data.section === 'body') {
            const rowIndex = data.row.index;
            if (rowIndex === tableRows.length - 1) {
                data.cell.styles.fillColor = [135, 206, 235]; 
                data.cell.styles.textColor = [0, 0, 0];       
                data.cell.styles.fontStyle = 'bold';
                return;
            }
            const rowRaw = schedule[rowIndex];
            if (rowRaw) {
                if (rowRaw.isPayoff) {
                    data.cell.styles.fillColor = [220, 252, 231]; 
                    data.cell.styles.textColor = [0, 0, 0];
                } else if (rowRaw.extraPayment && rowRaw.extraPayment > 0) {
                    data.cell.styles.fillColor = [254, 243, 199]; 
                    data.cell.styles.textColor = [0, 0, 0];
                }
            }
        }
      },
      willDrawPage: function (data) {
          const doc = data.doc;
          const pageSize = doc.internal.pageSize;
          const pageWidth = pageSize.width ? pageSize.width : pageSize.getWidth();
          const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
          
          doc.saveGraphicsState();
          let transparencyApplied = false;
          try {
             // @ts-ignore
             if (doc.constructor.GState) {
                 // @ts-ignore
                 const gState = new doc.constructor.GState({ opacity: 0.05 }); 
                 doc.setGState(gState);
                 doc.setTextColor(0, 0, 0); 
                 transparencyApplied = true;
             }
          } catch (e) {}

          if (!transparencyApplied) doc.setTextColor(240, 240, 240); 

          doc.setFontSize(22);
          doc.setFont("helvetica", "bold");
          const text = "EgMv";
          const xStep = 35; 
          const yStep = 35; 
          
          let rowCounter = 0;
          for (let y = 0; y < pageHeight + 40; y += yStep) {
              rowCounter++;
              const xOffset = (rowCounter % 2 === 0) ? (xStep / 2) : 0;
              for (let x = -20; x < pageWidth + 20; x += xStep) {
                  doc.text(text, x + xOffset, y, { angle: 45, align: 'center' });
              }
          }
          doc.restoreGraphicsState();
      },
      didDrawPage: function (data) {
          if (data.pageNumber === 1) drawHeader(data.doc);
      }
    });
    doc.save(`Cronograma_Detallado_${startDate}.pdf`);
  };

  return (
    <div className={className}>
      <div className="bg-white rounded-[1.5rem] shadow-card border border-slate-200 overflow-hidden flex flex-col max-h-[70vh]">
        <div className="p-4 bg-white border-b border-slate-100 flex justify-between items-center z-10">
            <div className="flex flex-col">
                <h3 className="text-sm font-black text-brand-900 uppercase tracking-wider">Tabla de Pagos</h3>
                <span className="text-[10px] font-bold text-slate-500">Inicio: {startDate}</span>
            </div>
            
            <button 
                onClick={handleExportPDF}
                className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white text-[10px] font-bold py-2 px-3 rounded-lg transition-colors shadow-sm active:scale-95"
            >
                <Download className="w-3.5 h-3.5" />
                <span>PDF</span>
            </button>
        </div>
        
        <div className="overflow-x-auto overflow-y-auto no-scrollbar relative flex-1">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase tracking-wider sticky top-0 z-20 shadow-sm border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Vencimiento</th>
                <th className="px-4 py-3 text-right">Cuota</th>
                <th className="px-4 py-3 text-right">Capital</th>
                <th className="px-4 py-3 text-right">Interés</th>
                <th className="px-4 py-3 text-right">Seguro</th>
                <th className="px-4 py-3 text-right">Comisión</th>
                <th className="px-4 py-3 text-right">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schedule.map((row, idx) => {
                const isExtra = row.extraPayment && row.extraPayment > 0;
                const isPaid = row.period <= paidInstallments && !row.isPayoff;
                const isPayoff = row.isPayoff;
                const isEven = idx % 2 === 0;

                return (
                    <tr key={row.period} className={`text-[11px] transition-colors ${
                        isPayoff ? 'bg-brand-500 text-white font-bold' : 
                        isExtra ? 'bg-cyan-50 font-bold' : 
                        isPaid ? 'opacity-40 grayscale bg-slate-50' : 
                        isEven ? 'bg-white' : 'bg-slate-50/50'
                    } hover:bg-brand-50`}>
                        <td className="px-4 py-3 font-bold text-slate-400">
                            {isPayoff ? <Banknote className="w-4 h-4 text-white" /> : isPaid ? <CheckCircle2 className="w-3 h-3 text-green-500" /> : row.period}
                        </td>
                        <td className="px-4 py-3 font-medium">{row.date}</td>
                        <td className={`px-4 py-3 text-right font-bold ${isPayoff ? 'text-white' : 'text-brand-600'}`}>
                            {row.payment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className={`px-4 py-3 text-right ${isPayoff ? 'text-brand-100' : 'text-slate-600'}`}>{row.amortization.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td className={`px-4 py-3 text-right ${isPayoff ? 'text-amber-200' : 'text-accent-amber'}`}>{row.interest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td className={`px-4 py-3 text-right ${isPayoff ? 'text-brand-100' : 'text-slate-400'}`}>{row.insurance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td className={`px-4 py-3 text-right ${isPayoff ? 'text-brand-100' : 'text-slate-400'}`}>{row.fee.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td className={`px-4 py-3 text-right font-bold ${isPayoff ? 'text-white' : 'text-slate-800'}`}>
                            {row.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                    </tr>
                );
              })}
            </tbody>
            {/* Pie de tabla */}
            <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-[10px] text-slate-600 uppercase sticky bottom-0 z-20 shadow-[0_-5px_15px_rgba(0,0,0,0.05)]">
                <tr>
                    <td colSpan={2} className="px-4 py-4 text-right tracking-wider text-slate-500">Totales Generales:</td>
                    <td className="px-4 py-4 text-right text-brand-600">
                        {totals.payment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-600">
                        {totals.amortization.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-4 text-right text-accent-amber">
                        {totals.interest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-400">
                        {totals.insurance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-400">
                        {totals.fee.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-4 text-center text-slate-400">-</td>
                </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
