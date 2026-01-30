// Enums for Domain Vocabulary
export enum ProjectType {
  RESIDENCIAL = 'RESIDENCIAL',
  COMERCIAL = 'COMERCIAL',
  INDUSTRIAL = 'INDUSTRIAL',
}

export enum ElectricalSystem {
  MONOFASICO = 'MONOFASICO',
  BIFASICO = 'BIFASICO',
  TRIFASICO = 'TRIFASICO',
}

export enum EarthingScheme {
  TN_S = 'TN-S',
  TN_C = 'TN-C',
  TN_C_S = 'TN-C-S',
  TT = 'TT',
  IT = 'IT',
}

export enum ZoneOrigin {
  PRESET = 'PRESET',
  CUSTOM = 'CUSTOM',
  ADJUSTED = 'ADJUSTED',
}

export enum CircuitType {
  ILUMINACAO = 'ILUMINACAO',
  TUG = 'TUG', // Tomada de Uso Geral
  TUE = 'TUE', // Tomada de Uso Específico
  DISTRIBUICAO = 'DISTRIBUICAO',
}

export enum ConductorMaterial {
  COBRE = 'COBRE',
  ALUMINIO = 'ALUMINIO',
}

export enum InsulationType {
  PVC = 'PVC',
  XLPE = 'XLPE',
  EPR = 'EPR'
}

export enum Criticality {
  NORMAL = 'Normal',
  IMPORTANTE = 'Importante',
  ESSENCIAL = 'Essencial'
}

// --- NEW ENTITIES FOR "LOCAL" LAYER ---

export enum RoomType {
  SALA_DORMITORIO = 'SALA_DORMITORIO', // Perim / 5m
  COZINHA_SERVICO = 'COZINHA_SERVICO', // Perim / 3.5m
  BANHEIRO = 'BANHEIRO', // Min 600VA
  HALL_CORREDOR = 'HALL_CORREDOR',
  VARANDA = 'VARANDA',
  OUTROS = 'OUTROS'
}

export enum LoadType {
  LIGHTING = 'LIGHTING',
  TUG = 'TUG',
  TUE = 'TUE'
}

export interface Load {
  id: string;
  name: string;
  type: LoadType;
  powerVA: number;
  voltage: number;
  origin: 'NORMATIVE' | 'MANUAL';
  description?: string;

  // Rastreabilidade de Ajustes (Separação Validação x Decisão)
  isAdjusted?: boolean;
  originalPowerVA?: number; // O valor que a norma calculou
  adjustmentJustification?: string; // Obrigatório se isAdjusted = true

  // Detailed TUE Data
  powerW?: number;
  powerFactor?: number;
  currentA?: number;
  phaseSystem?: 'MONO' | 'BIFASICO' | 'TRIFASICO';
  inputMode?: 'VA' | 'W_FP' | 'CURRENT';
}

export interface Local {
  id: string;
  name: string;
  roomType: RoomType;
  zoneId: string; // Mandatory Link to Zone
  
  // Physical Dimensions
  area: number; // m²
  perimeter: number; // m
  
  // Contained Loads
  loads: Load[];
}

// --- EXISTING ENTITIES ---

export interface Influence {
  category: 'A' | 'B' | 'C'; // A: Environment, B: Utilization, C: Construction
  code: string; // e.g., AC, BB, CA
  class: number; // e.g., 1, 2, 3
  description?: string;
}

export interface Zone {
  id: string;
  name: string;
  type: string; // e.g., "Dry Area", "Wet Area"
  origin: ZoneOrigin;
  influences: Influence[];
  description?: string;
}

export interface Circuit {
  id: string;
  identificador: string; // e.g., "C1", "TUG-02"
  type: CircuitType;
  zoneId: string; // Links to Zone
  
  // Electrical Data (Mutually Exclusive Logic applied in UI/Service)
  powerVA?: number;
  currentA?: number;
  voltageV: number;
  
  // Technical Physical Data
  conductorMaterial: ConductorMaterial;
  lengthMeters: number;
  installationMethod: string; // e.g., 'B1', 'C'
  insulationType: InsulationType;
  ambientTemp: number; // default 30
  groupingCount: number; // default 1
  
  criticality: Criticality;

  // Context / Influence Overrides
  hasCustomInfluences: boolean;
  customInfluences?: Influence[];
  customJustification?: string;

  description?: string;
}

export interface ProjectSettings {
  name: string;
  type: ProjectType;
  system: ElectricalSystem;
  voltage: string; // e.g. "127/220"
  earthing: EarthingScheme;
  description?: string;
}

export interface ProjectState {
  settings: ProjectSettings;
  zones: Zone[];
  locals: Local[]; // New Collection
  circuits: Circuit[];
}

// --- CALCULATION TYPES ---

export interface CalculationLog {
  step: string;
  formula?: string;
  value: string | number;
  justification: string;
  reference?: string; // NBR item
}

export interface CalculationAlert {
  level: 'INFO' | 'WARNING' | 'ERROR';
  message: string;
  source: 'ZONE' | 'CRITICALITY' | 'VOLTAGE_DROP' | 'METHOD';
}

export interface CalculationResult {
  circuitId: string;
  ib: number; // Design Current
  iz_corrected: number; // Corrected Ampacity Required
  fct: number; // Temp Factor
  fcg: number; // Grouping Factor
  section: number; // mm²
  breakerId: number; // Amps
  voltageDropPercent: number;
  status: 'OK' | 'WARNING' | 'ERROR';
  alerts: CalculationAlert[];
  logs: CalculationLog[];
}