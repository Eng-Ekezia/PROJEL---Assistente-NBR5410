import { Zone, ZoneOrigin, ProjectType } from './types';

export const VOLTAGE_OPTIONS = [
  "127/220 V",
  "220/380 V",
  "380/660 V"
];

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

// Presets for Zones based on NBR 5410 typical scenarios
export const ZONE_PRESETS: Record<string, Partial<Zone>> = {
  RES_SECA: {
    name: "Área Seca (Sala/Quarto)",
    type: "Residencial Interna",
    origin: ZoneOrigin.PRESET,
    influences: [
      { category: 'A', code: 'AA', class: 1, description: 'Temperatura ambiente e desprezível presença de água' }, // AA1 implies AC1 implicitly in some interpretations, explicit here
      { category: 'B', code: 'BA', class: 1, description: 'Pessoas comuns (leigos)' },
      { category: 'C', code: 'CA', class: 1, description: 'Construção combustível' }
    ]
  },
  RES_MOLHADA: {
    name: "Área Molhada (Banheiro/Cozinha)",
    type: "Residencial Úmida",
    origin: ZoneOrigin.PRESET,
    influences: [
      { category: 'A', code: 'AC', class: 3, description: 'Molhada (Presença frequente de água)' }, // Requires DR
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
      { category: 'C', code: 'CA', class: 1, description: 'Construção não combustível (Alvenaria/Solo)' } // Fixed: Added Category C
    ]
  },
  COM_ESCRITORIO: {
    name: "Escritório Administrativo",
    type: "Comercial Seca",
    origin: ZoneOrigin.PRESET,
    influences: [
      { category: 'A', code: 'AA', class: 1, description: 'Ambiente controlado' },
      { category: 'B', code: 'BA', class: 2, description: 'Crianças não esperadas' },
      { category: 'C', code: 'CA', class: 1, description: 'Construção não combustível' } // Fixed: Added Category C
    ]
  }
};

export const INITIAL_PROJECT_STATE = {
  settings: {
    name: "Novo Projeto Elétrico",
    type: ProjectType.RESIDENCIAL,
    system: "TRIFASICO",
    voltage: "127/220 V",
    earthing: "TN-S"
  },
  zones: [],
  circuits: []
};