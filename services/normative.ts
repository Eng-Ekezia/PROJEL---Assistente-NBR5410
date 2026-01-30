import { CircuitType, InsulationType, ConductorMaterial, RoomType, Load, LoadType, Zone, Influence } from '../types';
import { NBR_TABLES } from '../data/nbr5410';

export type InstallationMethod = 'A1' | 'A2' | 'B1' | 'B2' | 'C' | 'D' | 'E' | 'F';
export type ConductorCount = 2 | 3;

export const generateId = () => Math.random().toString(36).substr(2, 9);

export const NormativeService = {
  
  // ============================================================================
  // 1. LÓGICA DE CARGAS (ILUMINAÇÃO E TUGs) - 9.5.2
  // ============================================================================

  calculateLightingLoads: (area: number, voltage: number): Load[] => {
    const loads: Load[] = [];
    if (area <= 0) return [];

    // 1. First point (Main) - 100VA for first 6m²
    loads.push({
      id: generateId(),
      name: 'Ponto de Luz Principal',
      type: LoadType.LIGHTING,
      powerVA: 100,
      originalPowerVA: 100,
      voltage: voltage,
      origin: 'NORMATIVE',
      description: 'Mínimo para os primeiros 6m²',
      isAdjusted: false
    });

    // 2. Additional points - 60VA for each whole 4m² exceeded
    if (area > 6) {
      const remaining = area - 6;
      const steps = Math.floor(remaining / 4);
      for (let i = 0; i < steps; i++) {
          loads.push({
              id: generateId(),
              name: `Ponto de Luz Adicional ${i + 1}`,
              type: LoadType.LIGHTING,
              powerVA: 60,
              originalPowerVA: 60,
              voltage: voltage,
              origin: 'NORMATIVE',
              description: 'Adicional de 60VA para cada 4m² inteiros excedentes',
              isAdjusted: false
          });
      }
    }
    return loads;
  },

  calculateTUGLoads: (perimeter: number, roomType: RoomType, voltage: number): Load[] => {
    const loads: Load[] = [];

    // BANHEIROS (9.5.2.2.1.d): Min 1 TUG 600VA
    if (roomType === RoomType.BANHEIRO) {
      loads.push({
        id: generateId(),
        name: 'TUG Lavatório',
        type: LoadType.TUG,
        powerVA: 600,
        originalPowerVA: 600,
        voltage,
        origin: 'NORMATIVE',
        description: 'Mínimo 600VA junto ao lavatório',
        isAdjusted: false
      });
      return loads;
    }

    // COZINHAS / SERVIÇO (9.5.2.2.1.b)
    if (roomType === RoomType.COZINHA_SERVICO) {
      const count = Math.ceil(perimeter / 3.5);
      let points600 = 0;
      let points100 = 0;

      // Regra de potência (9.5.2.2.2.b)
      if (count <= 6) {
          points600 = Math.min(count, 3);
          points100 = Math.max(0, count - 3);
      } else {
          points600 = 2;
          points100 = Math.max(0, count - 2);
      }

      for (let i = 0; i < points600; i++) {
          loads.push({
              id: generateId(),
              name: `TUG Cozinha (600VA) - ${i + 1}`,
              type: LoadType.TUG,
              powerVA: 600,
              originalPowerVA: 600,
              voltage,
              origin: 'NORMATIVE',
              description: 'Tomada de uso específico previsto (ex: Eletrodomésticos)',
              isAdjusted: false
          });
      }
      for (let i = 0; i < points100; i++) {
          loads.push({
              id: generateId(),
              name: `TUG Cozinha (100VA) - ${i + 1}`,
              type: LoadType.TUG,
              powerVA: 100,
              originalPowerVA: 100,
              voltage,
              origin: 'NORMATIVE',
              description: 'Tomada de uso geral excedente',
              isAdjusted: false
          });
      }
      return loads;
    }

    // SALAS / QUARTOS (9.5.2.2.1.a)
    if (roomType === RoomType.SALA_DORMITORIO || roomType === RoomType.HALL_CORREDOR) {
      let count = Math.ceil(perimeter / 5);
      if (perimeter < 5 && perimeter > 0) count = 1;
      if (perimeter === 0) count = 0;

      for (let i = 0; i < count; i++) {
          loads.push({
              id: generateId(),
              name: `TUG Geral - ${i + 1}`,
              type: LoadType.TUG,
              powerVA: 100,
              originalPowerVA: 100,
              voltage,
              origin: 'NORMATIVE',
              description: 'Tomada de uso geral (1 a cada 5m)',
              isAdjusted: false
          });
      }
      return loads;
    }

    // OUTROS
    if (perimeter > 0) {
        loads.push({
            id: generateId(),
            name: 'TUG Geral',
            type: LoadType.TUG,
            powerVA: 100,
            originalPowerVA: 100,
            voltage,
            origin: 'NORMATIVE',
            description: 'Pelo menos 1 ponto de tomada',
            isAdjusted: false
      });
  }
    return loads;
  },

  // ============================================================================
  // 2. VALIDAÇÃO DE CONTEXTO (ZONA X AMBIENTE)
  // ============================================================================

  validateZoneRoomCompatibility: (roomType: RoomType, zone: Zone): string | null => {
      const isWetRoom = [RoomType.BANHEIRO, RoomType.COZINHA_SERVICO, RoomType.VARANDA].includes(roomType);
      
      // Busca influência de Água (AD)
      const waterInfluence = zone.influences.find(i => i.category === 'A' && i.code === 'AD');
      const waterClass = waterInfluence ? waterInfluence.class : 1; // Default AD1 (Seco)

      // Se o ambiente é molhado, a zona NÃO pode ser estritamente seca (AD1).
      // Mas se a zona for AD2, AD3, AD4, etc., é compatível.
      // O erro anterior bloqueava se (isWetRoom && !isDryZone) estava mal formulado.
      // Correção: Bloquear apenas se isWetRoom e waterClass === 1.
      
      if (isWetRoom && waterClass === 1) {
          return `Incompatibilidade Normativa: O ambiente '${roomType}' é considerado úmido/molhado, mas a Zona '${zone.name}' está definida como Seca (AD1). Selecione uma Zona com classificação AD2 ou superior, ou ajuste as influências da Zona.`;
      }

      return null;
  }
};