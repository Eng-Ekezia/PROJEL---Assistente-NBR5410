import React, { useMemo, useState } from 'react';
import { useProject } from '../../context/ProjectContext';
import { CheckCircle, AlertTriangle, ShieldCheck, ShieldAlert, AlertOctagon, ChevronDown, ChevronUp, Calculator, BookOpen, AlertCircle, Info } from 'lucide-react';
import { CalculationResult } from '../../types';
import { calculateCircuit } from '../../services/calculationService';

export const Dashboard: React.FC = () => {
  const { state } = useProject();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  const totalPower = state.circuits.reduce((acc, curr) => acc + (curr.powerVA || 0), 0);
  const totalCircuits = state.circuits.length;
  const totalZones = state.zones.length;

  // --- VALIDATION GATE LOGIC ---
  const validation = useMemo(() => {
      const errors: string[] = [];
      const warnings: string[] = [];

      if (state.zones.length === 0) errors.push("Nenhuma zona de influência definida.");
      state.zones.forEach(z => {
          const cats = new Set(z.influences.map(i => i.category));
          if (!cats.has('A') || !cats.has('B') || !cats.has('C')) {
              errors.push(`Zona '${z.name}' não possui definição completa de influências (A, B e C).`);
          }
      });

      if (state.circuits.length === 0) warnings.push("Nenhum circuito definido.");
      state.circuits.forEach(c => {
          if (!c.zoneId) errors.push(`Circuito ${c.identificador} não está associado a uma zona.`);
          if (!c.installationMethod) errors.push(`Circuito ${c.identificador} sem método de instalação.`);
          if (!c.powerVA && !c.currentA) errors.push(`Circuito ${c.identificador} sem carga definida.`);
          if (c.hasCustomInfluences && !c.customJustification) warnings.push(`Circuito ${c.identificador} possui override sem justificativa.`);
      });

      return { errors, warnings, valid: errors.length === 0 };
  }, [state]);

  // --- CALCULATION ENGINE ---
  const calculations: CalculationResult[] = useMemo(() => {
      if (!validation.valid) return [];
      
      return state.circuits.map(circuit => {
          const zone = state.zones.find(z => z.id === circuit.zoneId);
          if (!zone) return null;
          return calculateCircuit(circuit, zone);
      }).filter(Boolean) as CalculationResult[];
  }, [state, validation.valid]);

  const toggleExpand = (id: string) => {
      setExpandedId(prev => prev === id ? null : id);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      
      {/* 1. VALIDATION GATE BANNER */}
      <div className={`p-6 rounded-lg border-l-8 shadow-sm transition-all ${
          validation.valid 
          ? 'bg-green-50 border-green-500 dark:bg-green-900/10 dark:border-green-600'
          : 'bg-red-50 border-red-500 dark:bg-red-900/10 dark:border-red-600'
      }`}>
          <div className="flex items-start">
              <div className="flex-shrink-0 mr-4">
                  {validation.valid ? (
                      <ShieldCheck size={32} className="text-green-600 dark:text-green-400" />
                  ) : (
                      <AlertOctagon size={32} className="text-red-600 dark:text-red-400" />
                  )}
              </div>
              <div className="flex-1">
                  <h3 className={`text-lg font-bold ${validation.valid ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'}`}>
                      {validation.valid ? "Motor de Cálculo Ativo" : "Cálculo Bloqueado por Pendências"}
                  </h3>
                  <p className="text-sm mt-1 text-slate-600 dark:text-slate-400">
                      {validation.valid 
                        ? "O contexto normativo está válido. Os cálculos abaixo refletem o estado atual das Zonas e Circuitos."
                        : "Corrija os erros abaixo para permitir o dimensionamento."}
                  </p>

                  {(!validation.valid || validation.warnings.length > 0) && (
                      <ul className="mt-4 space-y-2">
                          {validation.errors.map((err, i) => (
                              <li key={`err-${i}`} className="flex items-center text-sm text-red-700 dark:text-red-400 font-medium">
                                  <AlertTriangle size={14} className="mr-2" /> {err}
                              </li>
                          ))}
                          {validation.warnings.map((warn, i) => (
                              <li key={`warn-${i}`} className="flex items-center text-sm text-amber-700 dark:text-amber-400">
                                  <ShieldAlert size={14} className="mr-2" /> {warn}
                              </li>
                          ))}
                      </ul>
                  )}
              </div>
          </div>
      </div>

      {validation.valid && (
        <>
            {/* 2. SUMMARY CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">Potência Total</div>
                    <div className="text-2xl font-bold text-brand-600 dark:text-brand-400 mt-1">{totalPower.toLocaleString()} VA</div>
                </div>
                <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">Circuitos</div>
                    <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{totalCircuits}</div>
                </div>
                 <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">Status Geral</div>
                    <div className="flex items-center mt-1">
                        {calculations.some(c => c.status === 'ERROR') ? (
                             <span className="text-red-600 font-bold flex items-center"><AlertCircle size={20} className="mr-1"/> Revisão Necessária</span>
                        ) : calculations.some(c => c.status === 'WARNING') ? (
                             <span className="text-amber-600 font-bold flex items-center"><AlertTriangle size={20} className="mr-1"/> Atenção</span>
                        ) : (
                             <span className="text-green-600 font-bold flex items-center"><CheckCircle size={20} className="mr-1"/> Conforme</span>
                        )}
                    </div>
                </div>
            </div>

            {/* 3. CALCULATION TABLE (ENGINE) */}
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
                    <h3 className="font-bold text-slate-700 dark:text-slate-300 flex items-center">
                        <Calculator size={18} className="mr-2"/> Memória de Cálculo e Resultados
                    </h3>
                    <span className="text-xs text-slate-500 italic">Baseado na NBR 5410:2004</span>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
                            <tr>
                                <th className="px-6 py-3 w-16">Status</th>
                                <th className="px-4 py-3">Circuito</th>
                                <th className="px-4 py-3 text-right" title="Corrente de Projeto">Ib (A)</th>
                                <th className="px-4 py-3 text-right" title="Corrente Corrigida Mínima">Iz' (A)</th>
                                <th className="px-4 py-3 text-center" title="Seção do Condutor">Seção (mm²)</th>
                                <th className="px-4 py-3 text-center" title="Disjuntor">Disjuntor</th>
                                <th className="px-4 py-3 text-right" title="Queda de Tensão">ΔU (%)</th>
                                <th className="px-4 py-3 text-center">Detalhes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {calculations.map(calc => {
                                const circuit = state.circuits.find(c => c.id === calc.circuitId);
                                const zone = state.zones.find(z => z.id === circuit?.zoneId);
                                const isExpanded = expandedId === calc.circuitId;

                                // Badge Logic
                                let StatusIcon = CheckCircle;
                                let statusColor = "text-green-500";
                                if (calc.status === 'ERROR') { StatusIcon = AlertCircle; statusColor = "text-red-500"; }
                                else if (calc.status === 'WARNING') { StatusIcon = AlertTriangle; statusColor = "text-amber-500"; }

                                return (
                                    <React.Fragment key={calc.circuitId}>
                                        {/* Main Row */}
                                        <tr 
                                            className={`hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer border-l-4 ${
                                                isExpanded ? 'bg-slate-50 dark:bg-slate-700/30 border-brand-500' : 'border-transparent'
                                            }`}
                                            onClick={() => toggleExpand(calc.circuitId)}
                                        >
                                            <td className="px-6 py-4">
                                                <StatusIcon className={statusColor} size={20} />
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="font-bold text-slate-800 dark:text-slate-200">{circuit?.identificador}</div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">{zone?.name} • {circuit?.installationMethod}</div>
                                                {calc.alerts.length > 0 && (
                                                     <div className="flex flex-wrap gap-1 mt-1">
                                                        {calc.alerts.map((alert, i) => (
                                                            <span key={i} className={`text-[10px] px-1.5 py-0.5 rounded border ${
                                                                alert.level === 'ERROR' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30' :
                                                                alert.level === 'WARNING' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30' :
                                                                'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30'
                                                            }`}>
                                                                {alert.source === 'ZONE' ? 'Zona' : 'Norma'}: {alert.message.substring(0, 30)}...
                                                            </span>
                                                        ))}
                                                     </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-right font-mono text-slate-700 dark:text-slate-300">
                                                {calc.ib.toFixed(1)}
                                            </td>
                                            <td className="px-4 py-4 text-right font-mono text-slate-500 dark:text-slate-400 text-xs">
                                                {calc.iz_corrected.toFixed(1)}
                                            </td>
                                            <td className="px-4 py-4 text-center">
                                                <span className="font-bold bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded text-slate-800 dark:text-slate-100 font-mono">
                                                    {calc.section}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-center">
                                                <span className="font-mono text-slate-700 dark:text-slate-300">{calc.breakerId} A</span>
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <span className={`font-mono font-bold ${
                                                    calc.voltageDropPercent > 4 ? 'text-red-600' : 'text-green-600'
                                                }`}>
                                                    {calc.voltageDropPercent.toFixed(1)}%
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-center">
                                                <button className="text-slate-400 hover:text-brand-600">
                                                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                                </button>
                                            </td>
                                        </tr>

                                        {/* Didactic Detail Row */}
                                        {isExpanded && (
                                            <tr>
                                                <td colSpan={8} className="p-0">
                                                    <div className="bg-slate-50 dark:bg-slate-900 border-y border-slate-200 dark:border-slate-700 p-6 animate-fade-in">
                                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                                            {/* LOGS / MATH */}
                                                            <div>
                                                                <h4 className="text-sm font-bold text-brand-700 dark:text-brand-400 mb-4 flex items-center uppercase tracking-wider">
                                                                    <BookOpen size={16} className="mr-2"/> Memória de Cálculo (Didático)
                                                                </h4>
                                                                <div className="space-y-4">
                                                                    {calc.logs.map((log, idx) => (
                                                                        <div key={idx} className="relative pl-4 border-l-2 border-slate-300 dark:border-slate-600">
                                                                            <div className="flex justify-between items-baseline mb-1">
                                                                                <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">{log.step}</span>
                                                                                <span className="font-mono text-sm font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 px-2 py-0.5 rounded border dark:border-slate-700">
                                                                                    {log.formula ? `${log.formula} = ` : ''}{log.value}
                                                                                </span>
                                                                            </div>
                                                                            <p className="text-xs text-slate-600 dark:text-slate-400">{log.justification}</p>
                                                                            {log.reference && (
                                                                                <span className="text-[10px] text-slate-400 uppercase tracking-widest mt-1 block">Ref: {log.reference}</span>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>

                                                            {/* ALERTS / CONTEXT */}
                                                            <div>
                                                                <h4 className="text-sm font-bold text-amber-700 dark:text-amber-500 mb-4 flex items-center uppercase tracking-wider">
                                                                    <Info size={16} className="mr-2"/> Contexto & Alertas Normativos
                                                                </h4>
                                                                {calc.alerts.length === 0 ? (
                                                                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded border border-green-100 dark:border-green-800 text-green-800 dark:text-green-300 text-sm flex items-center">
                                                                        <CheckCircle size={18} className="mr-2"/>
                                                                        Nenhum alerta normativo crítico encontrado para este circuito.
                                                                    </div>
                                                                ) : (
                                                                    <div className="space-y-2">
                                                                        {calc.alerts.map((alert, idx) => (
                                                                            <div key={idx} className={`p-3 rounded border text-sm flex items-start ${
                                                                                alert.level === 'ERROR' ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300' :
                                                                                alert.level === 'WARNING' ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-300' :
                                                                                'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300'
                                                                            }`}>
                                                                                <div className="mt-0.5 mr-2 flex-shrink-0">
                                                                                    {alert.level === 'ERROR' ? <AlertOctagon size={16} /> : <AlertTriangle size={16} />}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="font-bold text-xs uppercase opacity-75 block mb-0.5">{alert.source}</span>
                                                                                    {alert.message}
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
      )}
    </div>
  );
};