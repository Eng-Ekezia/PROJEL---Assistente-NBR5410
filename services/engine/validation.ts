import { Circuit, Zone, CalculationAlert } from '../../types';

// CAMADA 1: VALIDAÇÃO ESTRUTURAL E DE CONTEXTO
// Responsabilidade: Verificar integridade dos dados e gerar alertas baseados em regras.
// Proibido: Calcular ou selecionar cabos.

export const ValidationEngine = {
  /**
   * Valida se o circuito tem dados mínimos para cálculo
   */
  validateStructure: (circuit: Circuit): string[] => {
    const errors: string[] = [];
    if (!circuit.installationMethod) errors.push('Método de instalação não definido.');
    if (!circuit.voltageV || circuit.voltageV <= 0) errors.push('Tensão inválida.');
    
    const hasPower = circuit.powerVA && circuit.powerVA > 0;
    const hasCurrent = circuit.currentA && circuit.currentA > 0;
    
    if (!hasPower && !hasCurrent) errors.push('Potência ou Corrente deve ser definida.');
    
    return errors;
  },

  /**
   * Verifica alertas de contexto (Zonas e Influências)
   */
  checkContextAlerts: (circuit: Circuit, zone: Zone): CalculationAlert[] => {
    const alerts: CalculationAlert[] = [];
    
    // Determinar influências ativas
    const influences = circuit.hasCustomInfluences && circuit.customInfluences 
      ? circuit.customInfluences 
      : zone.influences;

    // Regra: Água (AD2+) -> DR
    const waterInf = influences.find(i => i.category === 'A' && i.code === 'AD');
    if (waterInf && waterInf.class >= 2) {
      alerts.push({
        level: 'INFO',
        message: `Influência ${waterInf.code}${waterInf.class} detectada. Proteção Diferencial Residual (DR) é mandatória em áreas úmidas.`,
        source: 'ZONE'
      });
    }

    // Regra: Pessoas (BA2 - Crianças) -> Proteção mecânica
    const peopleInf = influences.find(i => i.category === 'B' && i.code === 'BA');
    if (peopleInf && peopleInf.class === 2) {
      alerts.push({
        level: 'INFO',
        message: 'Presença de crianças (BA2). Tomadas devem ter obturadores ou proteção equivalente.',
        source: 'ZONE'
      });
    }

    return alerts;
  },

  /**
   * Verifica limites matemáticos finais
   */
  checkLimits: (dropPercent: number, iz_corrected: number, maxCapacityTable: number): CalculationAlert[] => {
    const alerts: CalculationAlert[] = [];

    if (dropPercent > 4) {
      alerts.push({
        level: 'WARNING',
        message: `Queda de tensão de ${dropPercent.toFixed(2)}% excede o limite recomendado de 4%.`,
        source: 'VOLTAGE_DROP'
      });
    }

    if (iz_corrected > maxCapacityTable) {
      alerts.push({
        level: 'ERROR',
        message: 'Corrente corrigida excede a capacidade das tabelas disponíveis no sistema.',
        source: 'METHOD'
      });
    }

    return alerts;
  }
};