import { Circuit, Zone, CalculationResult, CalculationLog, CalculationAlert } from '../types';
import { MathEngine } from './engine/math';
import { NormativeEngine, InstallationMethod } from './engine/normative';
import { ValidationEngine } from './engine/validation';

export const calculateCircuit = (circuit: Circuit, zone: Zone): CalculationResult | null => {
  const logs: CalculationLog[] = [];
  let alerts: CalculationAlert[] = [];

  // PASSO 1: Validação Estrutural
  const structErrors = ValidationEngine.validateStructure(circuit);
  if (structErrors.length > 0) {
    return {
      circuitId: circuit.id,
      status: 'ERROR',
      alerts: structErrors.map(msg => ({ level: 'ERROR', message: msg, source: 'METHOD' })),
      ib: 0, iz_corrected: 0, fct: 0, fcg: 0, section: 0, breakerId: 0, voltageDropPercent: 0, logs: []
    };
  }

  // PASSO 2: Determinar Ib (Cálculo Puro)
  let ib = 0;
  if (circuit.currentA && circuit.currentA > 0) {
    ib = circuit.currentA;
    logs.push({ step: 'Corrente de Projeto (Ib)', value: `${ib.toFixed(2)} A`, justification: 'Entrada manual.' });
  } else {
    ib = MathEngine.calculateDesignCurrent(circuit.powerVA || 0, circuit.voltageV);
    logs.push({ step: 'Corrente de Projeto (Ib)', formula: 'P / V', value: `${ib.toFixed(2)} A`, justification: 'Cálculo de potência ativa aparente.' });
  }

  // PASSO 3: Obter Fatores de Correção (Decisão Normativa)
  const tempInfo = NormativeEngine.getTemperatureFactor(circuit.ambientTemp, circuit.insulationType);
  const groupInfo = NormativeEngine.getGroupingFactor(circuit.groupingCount);
  
  logs.push({ 
    step: 'Fator de Temperatura (Fct)', 
    value: tempInfo.factor, 
    justification: `Temp: ${circuit.ambientTemp}°C, Isolação: ${circuit.insulationType}`,
    reference: tempInfo.ref
  });
  
  logs.push({ 
    step: 'Fator de Agrupamento (Fcg)', 
    value: groupInfo.factor, 
    justification: `Agrupamento: ${circuit.groupingCount} circuitos`,
    reference: groupInfo.ref 
  });

  // PASSO 4: Calcular Iz' (Cálculo Puro)
  const iz_corrected = MathEngine.calculateRequiredAmpacity(ib, tempInfo.factor, groupInfo.factor);
  logs.push({ 
    step: "Corrente Corrigida (Iz')", 
    formula: 'Ib / (Fct * Fcg)', 
    value: `${iz_corrected.toFixed(2)} A`, 
    justification: 'Capacidade mínima necessária do condutor.' 
  });

  // PASSO 5: Selecionar Condutor (Decisão Normativa)
  const minSection = NormativeEngine.getMinimumSection(circuit.type, circuit.conductorMaterial);
  
  // Determinando Método e Condutores
  const method = (circuit.installationMethod as InstallationMethod) || 'B1';
  
  // Heurística de Condutores Carregados
  // Se o circuito tiver tensão 380V ou 660V (comum em trifásico) OU se o usuário não especificou
  // Assumimos 2 por padrão para residencial monofásico/bifásico (F+N ou F+F).
  // Futuramente, adicionar campo explícito 'fases' no circuito.
  // Por enquanto: Se tensão > 250V (ex: 380/440) -> 3 condutores.
  const conductors = circuit.voltageV > 250 ? 3 : 2;

  const cableSelection = NormativeEngine.selectCableByAmpacity(
      iz_corrected, 
      minSection, 
      method, 
      conductors, 
      circuit.conductorMaterial,
      circuit.insulationType
  );
  
  logs.push({
    step: 'Seção Selecionada',
    value: `${cableSelection.section} mm²`,
    justification: `Iz Tabela (${cableSelection.nominalCapacity} A) ≥ Iz' (${iz_corrected.toFixed(2)} A) [${circuit.conductorMaterial}/${circuit.insulationType}/Met. ${method}/${conductors} cond.].`,
    reference: 'NBR 5410 Tabela 36-39'
  });

  // PASSO 6: Calcular Capacidade Instalada Real (Cálculo Puro)
  const iz_installed = MathEngine.calculateInstalledAmpacity(cableSelection.nominalCapacity, tempInfo.factor, groupInfo.factor);

  // PASSO 7: Selecionar Proteção (Decisão Normativa)
  const breaker = NormativeEngine.selectBreaker(ib, iz_installed);
  
  if (breaker) {
    logs.push({
      step: 'Disjuntor Selecionado (In)',
      value: `${breaker} A`,
      justification: `Coordenação: Ib (${ib.toFixed(1)}) ≤ In ≤ Iz Instalada (${iz_installed.toFixed(1)}).`,
      reference: 'NBR 5410 5.3.4'
    });
  } else {
    alerts.push({ level: 'WARNING', message: 'Falha na coordenação da proteção (Ib ≤ In ≤ Iz). Cabo superdimensionado necessário ou verifique carga.', source: 'METHOD' });
  }

  // PASSO 8: Verificar Queda de Tensão (Novo Motor Normativo)
  const dropPercent = NormativeEngine.calculateVoltageDrop(
      ib, 
      circuit.lengthMeters, 
      cableSelection.section, 
      circuit.voltageV, 
      conductors, // Passa 2 ou 3 para determinar k=2 ou k=1.732
      circuit.conductorMaterial,
      circuit.insulationType
  );

  logs.push({
    step: 'Queda de Tensão (ΔU)',
    formula: '(k * rho * L * I / S) / V %',
    value: `${dropPercent.toFixed(2)}%`,
    justification: `Cálculo com resistividade a regime (${circuit.insulationType === 'PVC' ? '70' : '90'}°C) para ${circuit.lengthMeters}m.`
  });

  // PASSO 9: Validações Finais
  const contextAlerts = ValidationEngine.checkContextAlerts(circuit, zone);
  const limitAlerts = ValidationEngine.checkLimits(dropPercent, iz_corrected, 800); // Expanded limit for XLPE/Large cables
  
  alerts = [...alerts, ...contextAlerts, ...limitAlerts];

  let status: 'OK' | 'WARNING' | 'ERROR' = 'OK';
  if (alerts.some(a => a.level === 'ERROR')) status = 'ERROR';
  else if (alerts.some(a => a.level === 'WARNING')) status = 'WARNING';

  return {
    circuitId: circuit.id,
    ib,
    iz_corrected,
    fct: tempInfo.factor,
    fcg: groupInfo.factor,
    section: cableSelection.section,
    breakerId: breaker || 0,
    voltageDropPercent: dropPercent,
    status,
    alerts,
    logs
  };
};