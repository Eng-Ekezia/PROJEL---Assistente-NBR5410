import React, { useMemo } from 'react';
import { useProject } from '../../context/ProjectContext';
import { calculateCircuit } from '../../services/calculationService';
import { Printer, FileText, AlertTriangle, CheckCircle, AlertOctagon, Info } from 'lucide-react';
import { CalculationResult } from '../../types';

export const ReportsStep: React.FC = () => {
  const { state } = useProject();
  const date = new Date().toLocaleDateString('pt-BR');

  // --- CALCULATION ENGINE (Reused) ---
  const calculations: CalculationResult[] = useMemo(() => {
      return state.circuits.map(circuit => {
          const zone = state.zones.find(z => z.id === circuit.zoneId);
          if (!zone) return null;
          return calculateCircuit(circuit, zone);
      }).filter(Boolean) as CalculationResult[];
  }, [state]);

  const aggregateAlerts = useMemo(() => {
    const allAlerts: { circuit: string, message: string, level: string }[] = [];
    calculations.forEach(c => {
        const cObj = state.circuits.find(circ => circ.id === c.circuitId);
        c.alerts.forEach(a => {
            allAlerts.push({
                circuit: cObj?.identificador || '?',
                message: a.message,
                level: a.level
            });
        });
    });
    return allAlerts;
  }, [calculations, state.circuits]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20 print:pb-0">
      
      {/* SCREEN ONLY HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Relatório Técnico</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Documentação consolidada do projeto e memória de cálculo para revisão.
          </p>
        </div>
        <button 
            onClick={handlePrint}
            className="flex items-center space-x-2 bg-slate-800 text-white px-6 py-2 rounded-md hover:bg-slate-700 transition-colors shadow-sm"
        >
            <Printer size={18} />
            <span>Imprimir / PDF</span>
        </button>
      </div>

      {/* PAPER PREVIEW CONTAINER */}
      <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-8 md:p-12 rounded-lg shadow-lg border border-slate-200 dark:border-slate-800 print:shadow-none print:border-none print:p-0 print:text-black print:dark:bg-white print:dark:text-black w-full max-w-[210mm] mx-auto min-h-[297mm]">
          
          {/* 1. REPORT HEADER */}
          <div className="border-b-2 border-slate-800 dark:border-slate-200 mb-8 pb-4 flex justify-between items-end">
              <div>
                  <h1 className="text-3xl font-bold uppercase tracking-tight mb-2">PROJEL <span className="text-slate-400 font-light">| Relatório Técnico</span></h1>
                  <div className="text-sm font-medium opacity-75">Baseado na ABNT NBR 5410:2004</div>
              </div>
              <div className="text-right text-sm">
                  <div className="font-bold">{state.settings.name}</div>
                  <div>{date}</div>
              </div>
          </div>

          {/* 2. PROJECT SETTINGS SUMMARY */}
          <section className="mb-8">
              <h3 className="text-sm font-bold uppercase border-b border-slate-300 dark:border-slate-600 mb-4 pb-1 flex items-center">
                  <FileText size={14} className="mr-2"/> 1. Dados da Instalação
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                      <span className="block text-xs text-slate-500 uppercase">Tipo</span>
                      <span className="font-mono font-semibold">{state.settings.type}</span>
                  </div>
                  <div>
                      <span className="block text-xs text-slate-500 uppercase">Sistema</span>
                      <span className="font-mono font-semibold">{state.settings.system}</span>
                  </div>
                   <div>
                      <span className="block text-xs text-slate-500 uppercase">Tensão</span>
                      <span className="font-mono font-semibold">{state.settings.voltage}</span>
                  </div>
                  <div>
                      <span className="block text-xs text-slate-500 uppercase">Aterramento</span>
                      <span className="font-mono font-semibold">{state.settings.earthing}</span>
                  </div>
              </div>
              {state.settings.description && (
                  <p className="mt-2 text-xs text-slate-600 italic border-l-2 border-slate-300 pl-2">
                      "{state.settings.description}"
                  </p>
              )}
          </section>

          {/* 3. ZONES TABLE */}
          <section className="mb-8 break-inside-avoid">
              <h3 className="text-sm font-bold uppercase border-b border-slate-300 dark:border-slate-600 mb-4 pb-1">
                  2. Mapeamento de Zonas e Influências
              </h3>
              <table className="w-full text-xs text-left border-collapse">
                  <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                          <th className="p-2 border border-slate-300">Local</th>
                          <th className="p-2 border border-slate-300">Classificação</th>
                          <th className="p-2 border border-slate-300">Influências Externas Determinantes</th>
                      </tr>
                  </thead>
                  <tbody>
                      {state.zones.map(z => (
                          <tr key={z.id}>
                              <td className="p-2 border border-slate-300 font-bold">{z.name}</td>
                              <td className="p-2 border border-slate-300">{z.type}</td>
                              <td className="p-2 border border-slate-300">
                                  <div className="flex flex-wrap gap-1">
                                      {z.influences.map((inf, i) => (
                                          <span key={i} className="inline-block px-1 border rounded bg-slate-50 print:bg-white text-[10px] whitespace-nowrap">
                                              <b>{inf.code}{inf.class}</b>: {inf.description}
                                          </span>
                                      ))}
                                  </div>
                              </td>
                          </tr>
                      ))}
                      {state.zones.length === 0 && <tr><td colSpan={3} className="p-4 text-center italic border border-slate-300">Nenhuma zona definida.</td></tr>}
                  </tbody>
              </table>
          </section>

          {/* 4. CIRCUITS CALCULATION TABLE */}
          <section className="mb-8">
              <h3 className="text-sm font-bold uppercase border-b border-slate-300 dark:border-slate-600 mb-4 pb-1">
                  3. Tabela de Dimensionamento de Circuitos
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                            <th className="p-2 border border-slate-300 w-10">ID</th>
                            <th className="p-2 border border-slate-300 w-16">Tipo</th>
                            <th className="p-2 border border-slate-300">Método</th>
                            <th className="p-2 border border-slate-300 text-right">Ib (A)</th>
                            <th className="p-2 border border-slate-300 text-right">Iz' (A)</th>
                            <th className="p-2 border border-slate-300 text-center">Seção (mm²)</th>
                            <th className="p-2 border border-slate-300 text-center">Prot. (A)</th>
                            <th className="p-2 border border-slate-300 text-right">ΔU%</th>
                            <th className="p-2 border border-slate-300 text-center w-10">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {calculations.map(calc => {
                            const circuit = state.circuits.find(c => c.id === calc.circuitId);
                            return (
                                <tr key={calc.circuitId}>
                                    <td className="p-2 border border-slate-300 font-bold">{circuit?.identificador}</td>
                                    <td className="p-2 border border-slate-300">{circuit?.type.substring(0,4)}</td>
                                    <td className="p-2 border border-slate-300">{circuit?.installationMethod}</td>
                                    <td className="p-2 border border-slate-300 text-right">{calc.ib.toFixed(1)}</td>
                                    <td className="p-2 border border-slate-300 text-right">{calc.iz_corrected.toFixed(1)}</td>
                                    <td className="p-2 border border-slate-300 text-center font-bold">{calc.section}</td>
                                    <td className="p-2 border border-slate-300 text-center">{calc.breakerId}</td>
                                    <td className={`p-2 border border-slate-300 text-right ${calc.voltageDropPercent > 4 ? 'font-bold' : ''}`}>
                                        {calc.voltageDropPercent.toFixed(1)}%
                                    </td>
                                    <td className="p-2 border border-slate-300 text-center">
                                        {calc.status === 'OK' ? 'OK' : '!'}
                                    </td>
                                </tr>
                            );
                        })}
                         {calculations.length === 0 && <tr><td colSpan={9} className="p-4 text-center italic border border-slate-300">Nenhum circuito calculado.</td></tr>}
                    </tbody>
                </table>
              </div>
              <div className="mt-2 text-[10px] text-slate-500 italic">
                  * Ib: Corrente de Projeto | Iz': Capacidade de Condução Corrigida Necessária | ΔU: Queda de tensão estimada
              </div>
          </section>

          {/* 5. NORMATIVE ALERTS */}
          <section className="mb-8 break-inside-avoid">
              <h3 className="text-sm font-bold uppercase border-b border-slate-300 dark:border-slate-600 mb-4 pb-1">
                  4. Observações e Alertas Normativos
              </h3>
              {aggregateAlerts.length === 0 ? (
                  <p className="text-sm text-slate-600 flex items-center">
                      <CheckCircle size={16} className="mr-2 text-green-600"/>
                      O projeto atende aos critérios verificados da NBR 5410 para os parâmetros informados.
                  </p>
              ) : (
                  <ul className="text-xs space-y-2">
                      {aggregateAlerts.map((item, idx) => (
                          <li key={idx} className="flex items-start">
                              {item.level === 'ERROR' ? <AlertOctagon size={14} className="mr-2 text-red-600 mt-0.5"/> : <AlertTriangle size={14} className="mr-2 text-amber-600 mt-0.5"/>}
                              <span className="font-bold mr-2">Circuito {item.circuit}:</span>
                              <span>{item.message}</span>
                          </li>
                      ))}
                  </ul>
              )}
          </section>

          {/* DISCLAIMER / FOOTER */}
          <div className="mt-12 pt-4 border-t-2 border-slate-800 dark:border-slate-200 text-[10px] text-slate-500 text-justify">
              <p className="mb-2 font-bold">Nota de Responsabilidade Técnica:</p>
              <p>
                  Este relatório é gerado por software de auxílio à decisão (PROJEL) e baseia-se estritamente nos dados inseridos pelo usuário e em modelos simplificados da ABNT NBR 5410. 
                  Ele não substitui o projeto elétrico executivo, nem a Anotação de Responsabilidade Técnica (ART) ou Termo de Responsabilidade Técnica (TRT) emitido por profissional habilitado.
                  O dimensionamento deve ser verificado quanto a critérios de curto-circuito, seletividade e coordenação não abrangidos integralmente nesta ferramenta.
              </p>
              <p className="mt-2 text-right">Gerado em {date}</p>
          </div>
      </div>
    </div>
  );
};