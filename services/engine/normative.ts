import { CircuitType, InsulationType, ConductorMaterial } from '../../types';

// ============================================================================
// DEFINIÇÕES DE TIPOS NORMATIVOS (NBR 5410)
// ============================================================================

export type InstallationMethod = 'A1' | 'A2' | 'B1' | 'B2' | 'C' | 'D' | 'E' | 'F' | 'G';
export type ConductorCount = 2 | 3; // 2 (F+N ou F+F) ou 3 (3F ou 3F+N - o neutro não conta como carregado se equilibrado)

// ============================================================================
// TABELAS NORMATIVAS (DADOS REAIS NBR 5410:2004)
// ============================================================================

const TABLES = {
  /**
   * TABELA 40 - Fatores de correção para temperatura ambiente (Ar)
   */
  temperatureFactors: {
    PVC: {
      10: 1.22, 15: 1.17, 20: 1.12, 25: 1.06, 30: 1.00, 35: 0.94, 40: 0.87, 45: 0.79, 
      50: 0.71, 55: 0.61, 60: 0.50, 65: 0.00, 70: 0.00, 75: 0.00, 80: 0.00
    },
    XLPE_EPR: {
      10: 1.15, 15: 1.12, 20: 1.08, 25: 1.04, 30: 1.00, 35: 0.96, 40: 0.91, 45: 0.87, 
      50: 0.82, 55: 0.76, 60: 0.71, 65: 0.65, 70: 0.58, 75: 0.50, 80: 0.41
    }
  } as Record<string, Record<number, number>>,

  /**
   * TABELA 42 - Fatores de agrupamento de circuitos (Feixe ao ar livre, sobre superfície, embutido)
   */
  groupingFactors: {
    1: 1.00, 2: 0.80, 3: 0.70, 4: 0.65, 5: 0.60, 6: 0.57, 7: 0.54, 8: 0.52, 9: 0.50, 
    10: 0.48, 11: 0.45, 12: 0.45, 13: 0.43, 14: 0.43, 15: 0.43, 16: 0.41, 17: 0.41, 18: 0.41, 19: 0.41, 20: 0.38
  } as Record<number, number>,

  /**
   * TABELAS DE AMPACIDADE (NBR 5410 Tabela 36, 37, 38, 39 consolidadas)
   * Estrutura: { Material: { Isolação: { Seção: { Método: [2 condutores, 3 condutores] } } } }
   */
  ampacity: {
    [ConductorMaterial.COBRE]: {
      [InsulationType.PVC]: {
        // Tabela 36 - Cobre / PVC / 70°C
        0.5:  { A1: [7, 7],   A2: [7, 6],   B1: [9, 8],    B2: [8, 7],    C: [10, 9],    D: [12, 10],    E: [11, 10],   F: [12, 10] },
        0.75: { A1: [9, 8],   A2: [8, 7],   B1: [11, 10],  B2: [10, 9],   C: [13, 11],   D: [15, 12],    E: [14, 13],   F: [15, 13] },
        1.0:  { A1: [11, 10], A2: [10, 9],  B1: [14, 12],  B2: [12, 11],  C: [15, 14],   D: [18, 15],    E: [17, 15],   F: [18, 16] },
        1.5:  { A1: [14.5, 13.5], A2: [13.5, 12], B1: [17.5, 15.5], B2: [15.5, 14], C: [19.5, 17.5], D: [22, 18], E: [22, 19], F: [23, 20] },
        2.5:  { A1: [19.5, 18],   A2: [18, 16.5], B1: [24, 21],     B2: [21, 19],   C: [27, 24],     D: [29, 24], E: [30, 25], F: [32, 27] },
        4.0:  { A1: [26, 24],     A2: [24, 22],   B1: [32, 28],     B2: [28, 25],   C: [36, 32],     D: [38, 31], E: [40, 34], F: [42, 36] },
        6.0:  { A1: [34, 31],     A2: [31, 28],   B1: [41, 36],     B2: [36, 32],   C: [46, 41],     D: [47, 39], E: [51, 43], F: [54, 46] },
        10:   { A1: [46, 42],     A2: [42, 39],   B1: [57, 50],     B2: [50, 46],   C: [63, 57],     D: [63, 52], E: [70, 60], F: [75, 63] },
        16:   { A1: [61, 56],     A2: [56, 51],   B1: [76, 68],     B2: [68, 60],   C: [85, 76],     D: [81, 67], E: [94, 80], F: [100, 85] },
        25:   { A1: [80, 73],     A2: [73, 66],   B1: [101, 89],    B2: [89, 78],   C: [112, 96],    D: [104, 86], E: [119, 101], F: [127, 107] },
        35:   { A1: [99, 89],     A2: [89, 80],   B1: [125, 110],   B2: [110, 96],  C: [138, 119],   D: [125, 103], E: [147, 126], F: [158, 132] },
        50:   { A1: [119, 108],   A2: [108, 98],  B1: [151, 134],   B2: [134, 117], C: [168, 144],   D: [148, 122], E: [179, 153], F: [192, 165] },
        70:   { A1: [151, 136],   A2: [136, 122], B1: [192, 171],   B2: [171, 150], C: [213, 184],   D: [183, 151], E: [229, 196], F: [246, 210] },
        95:   { A1: [182, 164],   A2: [164, 147], B1: [232, 207],   B2: [207, 183], C: [258, 223],   D: [216, 179], E: [278, 238], F: [298, 255] },
        120:  { A1: [210, 188],   A2: [188, 169], B1: [269, 239],   B2: [239, 212], C: [299, 259],   D: [246, 203], E: [322, 276], F: [346, 296] },
        150:  { A1: [240, 216],   A2: [216, 193], B1: [309, 275],   B2: [275, 245], C: [344, 299],   D: [278, 230], E: [371, 319], F: [399, 343] },
        185:  { A1: [273, 245],   A2: [245, 220], B1: [353, 314],   B2: [314, 280], C: [392, 341],   D: [312, 258], E: [424, 364], F: [456, 395] },
        240:  { A1: [321, 286],   A2: [286, 255], B1: [415, 370],   B2: [370, 330], C: [461, 403],   D: [361, 297], E: [500, 430], F: [538, 465] },
        300:  { A1: [367, 328],   A2: [328, 293], B1: [477, 426],   B2: [426, 381], C: [530, 464],   D: [408, 336], E: [576, 497], F: [621, 538] }
      },
      [InsulationType.XLPE]: { // Tabela 37 - XLPE/EPR
        0.5:  { A1: [10, 9],    A2: [9, 8],     B1: [12, 11],    B2: [11, 10],    C: [13, 12],     D: [16, 13],    E: [14, 13],   F: [16, 13] },
        0.75: { A1: [12, 11],   A2: [11, 10],   B1: [15, 13],    B2: [14, 12],    C: [17, 15],     D: [19, 16],    E: [18, 17],   F: [20, 17] },
        1.0:  { A1: [15, 13],   A2: [13, 12],   B1: [18, 16],    B2: [16, 15],    C: [20, 18],     D: [23, 19],    E: [22, 19],   F: [24, 21] },
        1.5:  { A1: [19, 17],   A2: [17, 16],   B1: [23, 20],    B2: [20, 19],    C: [26, 23],     D: [27, 23],    E: [28, 24],   F: [30, 26] },
        2.5:  { A1: [26, 23],   A2: [23, 21],   B1: [31, 28],    B2: [28, 26],    C: [36, 32],     D: [37, 30],    E: [39, 33],   F: [41, 36] },
        4.0:  { A1: [35, 31],   A2: [31, 28],   B1: [42, 37],    B2: [37, 34],    C: [49, 42],     D: [48, 40],    E: [52, 45],   F: [55, 49] },
        6.0:  { A1: [45, 40],   A2: [40, 36],   B1: [54, 48],    B2: [48, 44],    C: [63, 54],     D: [60, 49],    E: [67, 58],   F: [72, 63] },
        10:   { A1: [61, 54],   A2: [54, 49],   B1: [75, 66],    B2: [66, 60],    C: [86, 75],     D: [79, 66],    E: [92, 80],   F: [99, 86] },
        16:   { A1: [81, 73],   A2: [73, 65],   B1: [100, 88],   B2: [88, 80],    C: [115, 100],   D: [102, 84],   E: [123, 107], F: [131, 115] },
        25:   { A1: [106, 95],  A2: [95, 85],   B1: [133, 117],  B2: [117, 105],  C: [149, 127],   D: [131, 108],  E: [159, 138], F: [173, 149] },
        35:   { A1: [131, 117], A2: [117, 105], B1: [164, 144],  B2: [144, 128],  C: [185, 158],   D: [159, 130],  E: [195, 171], F: [213, 185] },
        50:   { A1: [158, 141], A2: [141, 125], B1: [198, 175],  B2: [175, 154],  C: [225, 192],   D: [187, 153],  E: [237, 209], F: [260, 225] },
        70:   { A1: [200, 179], A2: [179, 160], B1: [253, 222],  B2: [222, 194],  C: [289, 246],   D: [232, 190],  E: [304, 269], F: [333, 289] },
        95:   { A1: [241, 216], A2: [216, 194], B1: [306, 269],  B2: [269, 235],  C: [352, 298],   D: [273, 224],  E: [369, 328], F: [405, 352] },
        120:  { A1: [278, 249], A2: [249, 223], B1: [354, 312],  B2: [312, 273],  C: [410, 346],   D: [311, 255],  E: [427, 382], F: [473, 410] },
        150:  { A1: [318, 285], A2: [285, 256], B1: [407, 358],  B2: [358, 316],  C: [473, 399],   D: [352, 289],  E: [493, 441], F: [546, 473] },
        185:  { A1: [362, 324], A2: [324, 291], B1: [464, 408],  B2: [408, 357],  C: [542, 456],   D: [395, 324],  E: [563, 506], F: [625, 542] },
        240:  { A1: [424, 380], A2: [380, 341], B1: [546, 481],  B2: [481, 423],  C: [641, 538],   D: [458, 375],  E: [665, 600], F: [739, 641] },
        300:  { A1: [486, 435], A2: [435, 390], B1: [628, 553],  B2: [553, 486],  C: [741, 621],   D: [517, 424],  E: [767, 694], F: [852, 741] }
      }
    },
    [ConductorMaterial.ALUMINIO]: {
      [InsulationType.PVC]: {
        // Tabela 38 - Alumínio / PVC / 70°C
        10:   { A1: [35, 31],   A2: [31, 29],   B1: [44, 38],    B2: [38, 35],    C: [49, 44],     D: [48, 40],    E: [54, 47],   F: [58, 49] },
        16:   { A1: [47, 42],   A2: [42, 39],   B1: [59, 52],    B2: [52, 46],    C: [66, 59],     D: [63, 52],    E: [73, 62],   F: [77, 66] },
        25:   { A1: [61, 56],   A2: [56, 51],   B1: [78, 69],    B2: [69, 60],    C: [87, 74],     D: [81, 67],    E: [92, 79],   F: [99, 83] },
        35:   { A1: [77, 69],   A2: [69, 61],   B1: [96, 85],    B2: [85, 74],    C: [107, 92],    D: [97, 80],    E: [114, 98],  F: [123, 103] },
        50:   { A1: [93, 83],   A2: [83, 76],   B1: [117, 103],  B2: [103, 90],   C: [131, 112],   D: [115, 95],   E: [138, 118], F: [149, 129] },
        70:   { A1: [117, 105], A2: [105, 94],  B1: [149, 132],  B2: [132, 116],  C: [166, 143],   D: [142, 117],  E: [176, 151], F: [192, 164] },
        95:   { A1: [142, 128], A2: [128, 114], B1: [180, 160],  B2: [160, 141],  C: [201, 174],   D: [167, 139],  E: [215, 184], F: [233, 199] },
        120:  { A1: [164, 147], A2: [147, 132], B1: [208, 185],  B2: [185, 164],  C: [233, 202],   D: [191, 157],  E: [249, 213], F: [270, 231] },
        150:  { A1: [187, 168], A2: [168, 150], B1: [240, 213],  B2: [213, 189],  C: [268, 233],   D: [216, 178],  E: [287, 247], F: [311, 268] },
        185:  { A1: [213, 191], A2: [191, 172], B1: [274, 244],  B2: [244, 217],  C: [306, 266],   D: [242, 200],  E: [327, 282], F: [356, 308] },
        240:  { A1: [250, 223], A2: [223, 199], B1: [322, 287],  B2: [287, 256],  C: [359, 314],   D: [280, 230],  E: [386, 333], F: [419, 363] },
        300:  { A1: [286, 256], A2: [256, 229], B1: [370, 331],  B2: [331, 296],  C: [413, 362],   D: [316, 261],  E: [445, 386], F: [484, 420] }
      },
      [InsulationType.XLPE]: { // Tabela 39 - Alumínio / XLPE ou EPR / 90°C
        10:   { A1: [47, 42],   A2: [42, 38],   B1: [58, 51],    B2: [51, 46],    C: [67, 58],     D: [61, 51],    E: [71, 62],   F: [77, 67] },
        16:   { A1: [63, 56],   A2: [56, 50],   B1: [77, 68],    B2: [68, 62],    C: [89, 77],     D: [79, 65],    E: [95, 83],   F: [102, 90] },
        25:   { A1: [82, 73],   A2: [73, 65],   B1: [103, 91],   B2: [91, 81],    C: [116, 99],    D: [101, 84],   E: [123, 107], F: [135, 116] },
        35:   { A1: [102, 90],  A2: [90, 80],   B1: [127, 112],  B2: [112, 99],   C: [144, 123],   D: [123, 101],  E: [151, 132], F: [166, 144] },
        50:   { A1: [123, 110], A2: [110, 98],  B1: [153, 136],  B2: [136, 120],  C: [175, 149],   D: [145, 119],  E: [184, 162], F: [203, 175] },
        70:   { A1: [156, 140], A2: [140, 125], B1: [196, 172],  B2: [172, 151],  C: [225, 191],   D: [179, 147],  E: [236, 208], F: [260, 226] },
        95:   { A1: [188, 168], A2: [168, 151], B1: [237, 209],  B2: [209, 183],  C: [274, 232],   D: [211, 173],  E: [286, 254], F: [316, 275] },
        120:  { A1: [217, 194], A2: [194, 174], B1: [274, 242],  B2: [242, 212],  C: [319, 269],   D: [241, 197],  E: [331, 296], F: [370, 320] },
        150:  { A1: [248, 222], A2: [222, 199], B1: [316, 278],  B2: [278, 245],  C: [368, 310],   D: [272, 223],  E: [382, 342], F: [427, 369] },
        185:  { A1: [282, 253], A2: [253, 227], B1: [359, 317],  B2: [317, 277],  C: [422, 355],   D: [305, 250],  E: [437, 393], F: [489, 423] },
        240:  { A1: [331, 296], A2: [296, 266], B1: [423, 373],  B2: [373, 329],  C: [499, 419],   D: [354, 290],  E: [516, 466], F: [578, 501] },
        300:  { A1: [379, 339], A2: [339, 304], B1: [487, 429],  B2: [429, 378],  C: [577, 483],   D: [400, 328],  E: [595, 538], F: [667, 578] }
      }
    }
  } as Record<ConductorMaterial, Partial<Record<InsulationType, Record<number, Record<string, [number, number]>>>>>,

  /**
   * Disjuntores Comerciais (DIN padrão)
   */
  breakers: [
    2, 4, 6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 150, 160, 175, 200, 225, 250, 300, 350, 400, 500, 630
  ],

  /**
   * Tabela 30 - Valor de k (Constante para cálculo de curto-circuito)
   */
  kFactors: {
    [InsulationType.PVC]: { [ConductorMaterial.COBRE]: 115, [ConductorMaterial.ALUMINIO]: 76 },
    [InsulationType.XLPE]: { [ConductorMaterial.COBRE]: 143, [ConductorMaterial.ALUMINIO]: 94 },
    [InsulationType.EPR]: { [ConductorMaterial.COBRE]: 143, [ConductorMaterial.ALUMINIO]: 94 }
  },

  /**
   * Resistividade a 70°C e 90°C (Ohm.mm²/m)
   * PVC (70C) / XLPE (90C)
   */
  resistivity: {
    [ConductorMaterial.COBRE]: { 70: 0.0225, 90: 0.0239 }, // Ref: ~1/58 * 1.28
    [ConductorMaterial.ALUMINIO]: { 70: 0.036, 90: 0.038 }
  }
};

// ============================================================================
// MOTOR NORMATIVO (ENGINE)
// ============================================================================

export const NormativeEngine = {
  
  /**
   * 6.2.5.2 Fatores de correção de temperatura
   */
  getTemperatureFactor: (ambientTemp: number, insulation: InsulationType = InsulationType.PVC): { factor: number, ref: string } => {
    const tempStep = 5;
    const lookupTemp = Math.round(ambientTemp / tempStep) * tempStep;
    
    // Select Table based on Insulation
    const table = insulation === InsulationType.PVC 
      ? TABLES.temperatureFactors.PVC 
      : TABLES.temperatureFactors.XLPE_EPR; // Both XLPE and EPR share 90C limit

    const factor = table[lookupTemp];
    
    if (factor === undefined) {
      // Conservative bounds
      if (lookupTemp < 10) return { factor: table[10], ref: 'NBR 5410 Tab. 40 (<10°C)' };
      if (lookupTemp > 80) return { factor: 0.00, ref: 'NBR 5410 Tab. 40 (>80°C - Proibido)' };
      return { factor: 1.0, ref: 'NBR 5410 Tab. 40 (Ref)' }; 
    }
    return { factor, ref: 'NBR 5410 Tab. 40' };
  },

  /**
   * 6.2.5.3 Fatores de agrupamento
   */
  getGroupingFactor: (count: number): { factor: number, ref: string } => {
    if (count <= 1) return { factor: 1.00, ref: 'NBR 5410 Tab. 42' };
    
    const factor = TABLES.groupingFactors[count];
    
    if (factor === undefined) {
       return { factor: 0.38, ref: 'NBR 5410 Tab. 42 (>20)' }; 
    }
    return { factor, ref: 'NBR 5410 Tab. 42' };
  },

  /**
   * 6.2.6.1.1 Seções Mínimas dos Condutores
   */
  getMinimumSection: (type: CircuitType, material: ConductorMaterial = ConductorMaterial.COBRE): number => {
    if (material === ConductorMaterial.ALUMINIO) {
        return 10; // 10mm² is general minimum for Al, 16mm² often practical
    }
    switch (type) {
      case CircuitType.ILUMINACAO: return 1.5;
      case CircuitType.TUG: return 2.5; 
      case CircuitType.TUE: return 2.5; 
      case CircuitType.DISTRIBUICAO: return 6.0;
      default: return 1.5;
    }
  },

  /**
   * Obtém a capacidade de corrente tabelada (Iz)
   */
  getNominalAmpacity: (
      section: number, 
      method: InstallationMethod, 
      conductors: ConductorCount,
      material: ConductorMaterial,
      insulation: InsulationType
  ): number => {
    // Treat EPR as XLPE for table lookup (both 90C)
    const insKey = insulation === InsulationType.EPR ? InsulationType.XLPE : insulation;
    
    const matTable = TABLES.ampacity[material];
    if (!matTable) return 0;

    const insTable = matTable[insKey];
    if (!insTable) return 0;

    const sectionData = insTable[section];
    if (!sectionData) return 0;
    
    const methodData = sectionData[method];
    if (!methodData) return 0;

    // Index 0 = 2 conductors, Index 1 = 3 conductors
    return methodData[conductors === 2 ? 0 : 1];
  },

  /**
   * ADAPTER: Seleciona o cabo adequado baseando-se em tabelas complexas
   */
  selectCableByAmpacity: (
      requiredAmpacity: number, 
      minSection: number,
      method: InstallationMethod = 'B1',
      conductors: ConductorCount = 2,
      material: ConductorMaterial = ConductorMaterial.COBRE,
      insulation: InsulationType = InsulationType.PVC
  ): { section: number, nominalCapacity: number } => {
    
    // Treat EPR as XLPE
    const insKey = insulation === InsulationType.EPR ? InsulationType.XLPE : insulation;
    const table = TABLES.ampacity[material]?.[insKey];

    if (!table) return { section: 0, nominalCapacity: 0 };

    const availableSections = Object.keys(table)
                                    .map(Number)
                                    .sort((a, b) => a - b);
    
    let sectionIndex = availableSections.findIndex(s => s >= minSection);
    if (sectionIndex === -1) sectionIndex = 0;

    while (sectionIndex < availableSections.length) {
        const currentSection = availableSections[sectionIndex];
        const nominalCapacity = NormativeEngine.getNominalAmpacity(currentSection, method, conductors, material, insulation);
        
        if (nominalCapacity >= requiredAmpacity) {
            return { section: currentSection, nominalCapacity };
        }
        sectionIndex++;
    }

    // Fallback to largest
    const maxSection = availableSections[availableSections.length - 1];
    return { 
        section: maxSection, 
        nominalCapacity: NormativeEngine.getNominalAmpacity(maxSection, method, conductors, material, insulation) 
    };
  },

  /**
   * ADAPTER: Seleciona Disjuntor
   */
  selectBreaker: (ib: number, iz_installed: number): number | null => {
    const breaker = TABLES.breakers.find(In => In >= ib && In <= iz_installed);
    return breaker || null;
  },

  /**
   * 6.2.7 Queda de Tensão
   */
  calculateVoltageDrop: (
    current: number, 
    distance: number, 
    section: number, 
    voltage: number, 
    conductors: ConductorCount, // 2 (Mono/Bi) or 3 (Tri) used to determine K
    material: ConductorMaterial = ConductorMaterial.COBRE,
    insulation: InsulationType = InsulationType.PVC
  ): number => {
    // Determine K
    // If 3 charged conductors => Three phase => k=sqrt(3)
    // If 2 charged conductors => Single/Two phase => k=2
    const k = conductors === 3 ? 1.73205 : 2;
    
    // Determine Resistivity (Rho) based on Material and Temperature
    // PVC = 70C, XLPE/EPR = 90C
    const tempKey = insulation === InsulationType.PVC ? 70 : 90;
    const rho = TABLES.resistivity[material][tempKey];

    const dropV = (k * rho * distance * current) / section;
    return (dropV / voltage) * 100;
  },

  /**
   * 5.3.5.5.2 Verificação de Curto-Circuito (Integral de Joule)
   * I²t <= k²S²
   */
  verifyShortCircuit: (
      section: number, 
      icc: number, 
      timeS: number,
      material: ConductorMaterial,
      insulation: InsulationType
  ): boolean => {
    const k = TABLES.kFactors[insulation][material];
    const energy = Math.pow(icc, 2) * timeS;
    const withstand = Math.pow(k * section, 2);
    return energy <= withstand;
  }
};