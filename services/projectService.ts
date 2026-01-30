import { Circuit, Zone, ConductorMaterial } from '../types';

// In a real app, this would be the bridge to the Python Backend
// Here it implements the "Contracts" defined in the architecture

export const generateId = () => Math.random().toString(36).substr(2, 9);

export const validateCircuit = (circuit: Partial<Circuit>, zones: Zone[]): string[] => {
  const errors: string[] = [];
  
  if (!circuit.identificador) errors.push("Identificador do circuito é obrigatório.");
  if (!circuit.zoneId) {
    errors.push("Todo circuito deve pertencer a uma Zona de Influência.");
  } else {
    const zone = zones.find(z => z.id === circuit.zoneId);
    if (!zone) errors.push("Zona vinculada não encontrada.");
  }
  
  if ((circuit.powerVA || 0) <= 0) errors.push("Potência deve ser maior que zero.");
  
  return errors;
};

export const parseBatchCircuits = (text: string, defaultZoneId: string): Partial<Circuit>[] => {
  // Enhanced to handle Excel paste (Tabs) and various separators
  const lines = text.trim().split(/\r?\n/);
  const circuits: Partial<Circuit>[] = [];

  lines.forEach(line => {
    // Skip empty lines
    if (!line.trim()) return;

    // Detect if line is a header (basic heuristic)
    const lowerLine = line.toLowerCase();
    if (lowerLine.includes('identificador') || lowerLine.includes('nome') || lowerLine.includes('potencia')) {
      return;
    }

    // Replace typical Excel number format 1.200,00 -> 1200.00 if strictly used, 
    // but here we keep it simple: assume dot for decimals or handle comma if unambiguous
    
    // Split by Tab (Excel default), Semicolon or Comma
    // We prioritize Tab if present, otherwise comma/semicolon
    let parts: string[];
    if (line.includes('\t')) {
      parts = line.split('\t');
    } else {
      parts = line.split(/[,;]+/);
    }
    
    // Clean parts
    const [identificador, typeRaw, powerRaw, voltageRaw] = parts.map(s => s ? s.trim() : '');
    
    // Parse Numbers (handling comma as decimal separator common in BR)
    const parseNumber = (val: string) => {
       if (!val) return 0;
       // Remove thousand separators (dot) if followed by comma, replace comma with dot
       const cleanVal = val.replace(/\./g, '').replace(',', '.');
       return parseFloat(cleanVal) || 0;
    };

    if (identificador) {
      circuits.push({
        id: generateId(),
        identificador,
        type: (typeRaw as any) || 'TUG',
        powerVA: parseNumber(powerRaw),
        voltageV: parseNumber(voltageRaw) || 127,
        conductorMaterial: ConductorMaterial.COBRE,
        lengthMeters: 10, // Default
        zoneId: defaultZoneId
      });
    }
  });

  return circuits;
};