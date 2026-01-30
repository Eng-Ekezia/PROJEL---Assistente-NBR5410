import { Zone, ZoneOrigin, ConductorMaterial, InsulationType } from '../types';

// ============================================================================
// 1. TABELAS DE DADOS BRUTOS (NBR 5410)
// ============================================================================

export const NBR_TABLES = {
  /** TABELA 40 - Fatores de correção para temperatura ambiente */
  temperatureFactors: {
    PVC: { 10: 1.22, 15: 1.17, 20: 1.12, 25: 1.06, 30: 1.00, 35: 0.94, 40: 0.87, 45: 0.79, 50: 0.71, 55: 0.61, 60: 0.50, 65: 0.00, 70: 0.00, 75: 0.00, 80: 0.00 },
    XLPE_EPR: { 10: 1.15, 15: 1.12, 20: 1.08, 25: 1.04, 30: 1.00, 35: 0.96, 40: 0.91, 45: 0.87, 50: 0.82, 55: 0.76, 60: 0.71, 65: 0.65, 70: 0.58, 75: 0.50, 80: 0.41 }
  },

  /** TABELA 42 - Fatores de agrupamento de circuitos */
  groupingFactors: {
    1: 1.00, 2: 0.80, 3: 0.70, 4: 0.65, 5: 0.60, 6: 0.57, 7: 0.54, 8: 0.52, 9: 0.50, 
    10: 0.48, 11: 0.45, 12: 0.45, 13: 0.43, 14: 0.43, 15: 0.43, 16: 0.41, 17: 0.41, 18: 0.41, 19: 0.41, 20: 0.38
  },

  /** Tabela 30 - Valor de k (Curto-circuito) */
  kFactors: {
    [InsulationType.PVC]: { [ConductorMaterial.COBRE]: 115, [ConductorMaterial.ALUMINIO]: 76 },
    [InsulationType.XLPE]: { [ConductorMaterial.COBRE]: 143, [ConductorMaterial.ALUMINIO]: 94 },
    [InsulationType.EPR]: { [ConductorMaterial.COBRE]: 143, [ConductorMaterial.ALUMINIO]: 94 }
  },

  /** Resistividade (Ohm.mm²/m) */
  resistivity: {
    [ConductorMaterial.COBRE]: { 70: 0.0225, 90: 0.0239 },
    [ConductorMaterial.ALUMINIO]: { 70: 0.036, 90: 0.038 }
  },

  /** Disjuntores Comerciais (A) */
  breakers: [2, 4, 6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 150, 160, 175, 200, 225, 250, 300, 350, 400, 500, 630],

  /** 
   * AMPACIDADE (Simplificada para este arquivo, idealmente seria expandida com Tabela 36-39 completas)
   */
  ampacity: {
      [ConductorMaterial.COBRE]: {
          [InsulationType.PVC]: {
              0.5:  { A1: [7, 7],   B1: [9, 8],    C: [10, 9],    D: [12, 10],    E: [11, 10],   F: [12, 10] },
              0.75: { A1: [9, 8],   B1: [11, 10],  C: [13, 11],   D: [15, 12],    E: [14, 13],   F: [15, 13] },
              1.0:  { A1: [11, 10], B1: [14, 12],  C: [15, 14],   D: [18, 15],    E: [17, 15],   F: [18, 16] },
              1.5:  { A1: [14.5, 13.5], B1: [17.5, 15.5], C: [19.5, 17.5], D: [22, 18], E: [22, 19], F: [23, 20] },
              2.5:  { A1: [19.5, 18],   B1: [24, 21],     C: [27, 24],     D: [29, 24], E: [30, 25], F: [32, 27] },
              4.0:  { A1: [26, 24],     B1: [32, 28],     C: [36, 32],     D: [38, 31], E: [40, 34], F: [42, 36] },
              6.0:  { A1: [34, 31],     B1: [41, 36],     C: [46, 41],     D: [47, 39], E: [51, 43], F: [54, 46] },
              10:   { A1: [46, 42],     B1: [57, 50],     C: [63, 57],     D: [63, 52], E: [70, 60], F: [75, 63] },
              16:   { A1: [61, 56],     B1: [76, 68],     C: [85, 76],     D: [81, 67], E: [94, 80], F: [100, 85] },
              25:   { A1: [80, 73],     B1: [101, 89],    C: [112, 96],    D: [104, 86], E: [119, 101], F: [127, 107] },
              35:   { A1: [99, 89],     B1: [125, 110],   C: [138, 119],   D: [125, 103], E: [147, 126], F: [158, 132] },
              50:   { A1: [119, 108],   B1: [151, 134],   C: [168, 144],   D: [148, 122], E: [179, 153], F: [192, 165] },
              70:   { A1: [151, 136],   B1: [192, 171],   C: [213, 184],   D: [183, 151], E: [229, 196], F: [246, 210] }
          },
          [InsulationType.XLPE]: {
              1.5:  { A1: [19, 17],   B1: [23, 20],    C: [26, 23],     D: [27, 23],    E: [28, 24],   F: [30, 26] },
              2.5:  { A1: [26, 23],   B1: [31, 28],    C: [36, 32],     D: [37, 30],    E: [39, 33],   F: [41, 36] },
              4.0:  { A1: [35, 31],   B1: [42, 37],    C: [49, 42],     D: [48, 40],    E: [52, 45],   F: [55, 49] },
              6.0:  { A1: [45, 40],   B1: [54, 48],    C: [63, 54],     D: [60, 49],    E: [67, 58],   F: [72, 63] },
              10:   { A1: [61, 54],   B1: [75, 66],    C: [86, 75],     D: [79, 66],    E: [92, 80],   F: [99, 86] },
              16:   { A1: [81, 73],   B1: [100, 88],   C: [115, 100],   D: [102, 84],   E: [123, 107], F: [131, 115] },
              25:   { A1: [106, 95],  B1: [133, 117],  C: [149, 127],   D: [131, 108],  E: [159, 138], F: [173, 149] }
          }
      },
      [ConductorMaterial.ALUMINIO]: {
          [InsulationType.PVC]: {
              10:   { B1: [44, 38],    C: [49, 44],     D: [48, 40] },
              16:   { B1: [59, 52],    C: [66, 59],     D: [63, 52] }
          }
      }
  } as any
};

// ============================================================================
// 2. DOMÍNIO E CONFIGURAÇÕES (PRESETS)
// ============================================================================

export const INSTALLATION_METHODS = [
  { id: 'A1', label: 'A1 - Condutores isolados em eletroduto embutido em parede isolante' },
  { id: 'A2', label: 'A2 - Cabo multipolar em eletroduto embutido em parede isolante' },
  { id: 'B1', label: 'B1 - Condutores isolados em eletroduto embutido em alvenaria' },
  { id: 'B2', label: 'B2 - Cabo multipolar em eletroduto embutido em alvenaria' },
  { id: 'C', label: 'C - Cabos diretamente sobre a parede/alvenaria' },
  { id: 'D', label: 'D - Cabo em eletroduto enterrado' },
  { id: 'E', label: 'E - Cabo multipolar ao ar livre' },
  { id: 'F', label: 'F - Cabos unipolares justapostos ao ar livre' },
];

export const ZONE_PRESETS: Record<string, Partial<Zone>> = {
  RES_SECA: {
    name: "Área Seca (Sala/Quarto)",
    type: "Residencial Interna",
    origin: ZoneOrigin.PRESET,
    influences: [
      { category: 'A', code: 'AA', class: 1, description: 'Temp. Ambiente Normal' },
      { category: 'A', code: 'AD', class: 1, description: 'Presença de água desprezível' },
      { category: 'B', code: 'BA', class: 1, description: 'Pessoas comuns' },
      { category: 'C', code: 'CA', class: 1, description: 'Construção combustível' }
    ]
  },
  RES_MOLHADA: {
    name: "Área Molhada (Banheiro/Cozinha)",
    type: "Residencial Úmida",
    origin: ZoneOrigin.PRESET,
    influences: [
      { category: 'A', code: 'AD', class: 2, description: 'Queda vertical de gotas d\'água (Condensação/Respingos)' },
      { category: 'B', code: 'BA', class: 1, description: 'Pessoas comuns' },
      { category: 'C', code: 'BC', class: 3, description: 'Contato frequente com terra' }
    ]
  },
  RES_EXTERNA: {
    name: "Área Externa",
    type: "Externa",
    origin: ZoneOrigin.PRESET,
    influences: [
      { category: 'A', code: 'AD', class: 4, description: 'Precipitações ou aspersão de água' },
      { category: 'A', code: 'AQ', class: 2, description: 'Raios (Indireto)' },
      { category: 'B', code: 'BA', class: 1, description: 'Pessoas comuns' },
      { category: 'C', code: 'CA', class: 1, description: 'Construção não combustível' }
    ]
  },
  COM_ESCRITORIO: {
    name: "Escritório Administrativo",
    type: "Comercial Seca",
    origin: ZoneOrigin.PRESET,
    influences: [
      { category: 'A', code: 'AA', class: 1, description: 'Ambiente controlado' },
      { category: 'A', code: 'AD', class: 1, description: 'Seco' },
      { category: 'B', code: 'BA', class: 2, description: 'Crianças não esperadas' },
      { category: 'C', code: 'CA', class: 1, description: 'Construção não combustível' }
    ]
  }
};
