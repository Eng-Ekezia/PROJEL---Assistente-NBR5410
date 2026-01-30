import { RoomType, Load, LoadType } from '../types';

export const generateId = () => Math.random().toString(36).substr(2, 9);

// NBR 5410 - 9.5.2.1.2 Lighting Logic (Individual Points)
export const calculateNormativeLighting = (area: number, voltage: number): Load[] => {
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

  if (area > 6) {
    // 2. Additional points - 60VA for each whole 4m² exceeded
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
};

// NBR 5410 - 9.5.2.2 TUG Logic (Individual Points)
export const calculateNormativeTUGs = (perimeter: number, roomType: RoomType, voltage: number): Load[] => {
  const loads: Load[] = [];

  // 9.5.2.2.1.d: Banheiros - Min 1 TUG 600VA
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

  // 9.5.2.2.1.b: Cozinhas/Serviço - 1 point per 3.5m perimeter
  if (roomType === RoomType.COZINHA_SERVICO) {
    const count = Math.ceil(perimeter / 3.5);
    
    // Power rule (9.5.2.2.2.b):
    // <= 6 points: 600VA for up to 3 points, 100VA for others
    // > 6 points: 600VA for first 2 points, 100VA for others
    
    let points600 = 0;
    let points100 = 0;

    if (count <= 6) {
        points600 = Math.min(count, 3);
        points100 = Math.max(0, count - 3);
    } else {
        points600 = 2;
        points100 = Math.max(0, count - 2);
    }

    // Generate individual 600VA loads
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

    // Generate individual 100VA loads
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

  // 9.5.2.2.1.a: Salas/Quartos - 1 point per 5m perimeter
  if (roomType === RoomType.SALA_DORMITORIO || roomType === RoomType.HALL_CORREDOR) {
    let count = Math.ceil(perimeter / 5);
    if (perimeter < 5 && perimeter > 0) count = 1; // Min 1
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

  // VARANDA / OUTROS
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
};