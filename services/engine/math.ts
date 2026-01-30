// CAMADA 3: CÁLCULO PURO
// Responsabilidade: Executar operações matemáticas e físicas.
// Proibido: Tomar decisões ou consultar tabelas normativas.

export const MathEngine = {
  /**
   * Calcula Corrente de Projeto (Ib) para sistema monofásico/bifásico simples
   * Fórmula: Ib = S / V
   */
  calculateDesignCurrent: (powerVA: number, voltage: number): number => {
    if (voltage === 0) return 0;
    return powerVA / voltage;
  },

  /**
   * Calcula a Corrente Corrigida (Iz') necessária
   * Fórmula: Iz' = Ib / (Fct * Fcg)
   */
  calculateRequiredAmpacity: (ib: number, fct: number, fcg: number): number => {
    const factors = fct * fcg;
    if (factors === 0) return ib; // Evitar divisão por zero
    return ib / factors;
  },

  /**
   * Calcula Queda de Tensão percentual (ΔU%)
   * Fórmula Simplificada (AC): ΔU% = (2 * L * Ib * rho / S) / V * 100
   * rho (cobre) estimado em 0.0172 Ohm.mm²/m a 20°C (didático)
   */
  calculateVoltageDropPercent: (
    lengthMeters: number, 
    currentIb: number, 
    sectionMm2: number, 
    voltage: number
  ): number => {
    if (sectionMm2 === 0 || voltage === 0) return 0;
    const rho = 0.0172; 
    const dropVolts = (2 * lengthMeters * currentIb * rho) / sectionMm2;
    return (dropVolts / voltage) * 100;
  },

  /**
   * Calcula a capacidade real instalada do cabo (Iz instalada)
   * Fórmula: Iz_inst = Capacidade_Tabela * Fct * Fcg
   */
  calculateInstalledAmpacity: (
    tableCapacity: number,
    fct: number,
    fcg: number
  ): number => {
    return tableCapacity * fct * fcg;
  }
};