import type { Exercise, MenstrualPhase, MuscleGroup, OutdoorActivityType, ReactionCode } from './types';

export const MENSTRUAL_PHASES: Array<{
  value: MenstrualPhase;
  label: string;
  shortLabel: string;
  hint: string;
}> = [
  { value: 'menstrual', label: 'Menstrual', shortLabel: 'Menstrual', hint: 'Prioriza técnica y recuperación' },
  { value: 'follicular', label: 'Folicular', shortLabel: 'Folicular', hint: 'Buena energía para progresar' },
  { value: 'ovulatory', label: 'Ovulatoria', shortLabel: 'Ovulatoria', hint: 'Pico potencial de fuerza' },
  { value: 'luteal', label: 'Lútea', shortLabel: 'Lútea', hint: 'Escucha tu nivel de fatiga' },
];

export const MENSTRUAL_PHASE_LABELS: Record<MenstrualPhase, string> = {
  menstrual: 'Menstrual',
  follicular: 'Folicular',
  ovulatory: 'Ovulatoria',
  luteal: 'Lútea',
};

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Piernas',
  'Core',
];

export const DAYS_OF_WEEK = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const OUTDOOR_ACTIVITY_OPTIONS: Array<{
  value: OutdoorActivityType;
  label: string;
  description: string;
}> = [
  { value: 'hiking', label: 'Senderismo', description: 'Rutas con desnivel y montaña' },
  { value: 'walking', label: 'Caminata', description: 'Paso moderado al aire libre' },
  { value: 'running', label: 'Carrera', description: 'Trote o running en exteriores' },
  { value: 'other', label: 'Otro', description: 'Ciclismo, escaleras o cardio libre' },
];

export const REACTION_OPTIONS: Array<{
  code: ReactionCode;
  label: string;
}> = [
  { code: 'applause', label: 'Aplausos' },
  { code: 'flame', label: 'Fuego' },
  { code: 'trophy', label: 'Trofeo' },
  { code: 'biceps', label: 'Fuerza' },
];

export const REST_PRESETS = [60, 90, 120, 180];

export const BASE_EXERCISES: Exercise[] = [
  // Pecho
  { id: '00000000-0000-0000-0001-000000000001', user_id: null, name: 'Press de Banca Plano', muscle_group: 'Pecho', equipment: 'Barra', is_custom: false },
  { id: '00000000-0000-0000-0001-000000000002', user_id: null, name: 'Press Inclinado con Mancuernas', muscle_group: 'Pecho', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0001-000000000003', user_id: null, name: 'Aperturas en Polea', muscle_group: 'Pecho', equipment: 'Polea', is_custom: false },
  { id: '00000000-0000-0000-0001-000000000004', user_id: null, name: 'Fondos en Paralelas', muscle_group: 'Pecho', equipment: 'Peso Corporal', is_custom: false },
  { id: '00000000-0000-0000-0001-000000000005', user_id: null, name: 'Press en Máquina Hammer', muscle_group: 'Pecho', equipment: 'Máquina', is_custom: false },
  { id: '00000000-0000-0000-0001-000000000006', user_id: null, name: 'Cruces de Polea Baja', muscle_group: 'Pecho', equipment: 'Polea', is_custom: false },
  // Espalda
  { id: '00000000-0000-0000-0002-000000000001', user_id: null, name: 'Jalón al Pecho', muscle_group: 'Espalda', equipment: 'Polea', is_custom: false },
  { id: '00000000-0000-0000-0002-000000000002', user_id: null, name: 'Remo con Barra', muscle_group: 'Espalda', equipment: 'Barra', is_custom: false },
  { id: '00000000-0000-0000-0002-000000000003', user_id: null, name: 'Remo en Polea Baja', muscle_group: 'Espalda', equipment: 'Polea', is_custom: false },
  { id: '00000000-0000-0000-0002-000000000004', user_id: null, name: 'Remo con Mancuerna a Una Mano', muscle_group: 'Espalda', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0002-000000000005', user_id: null, name: 'Dominadas Asistidas o Libres', muscle_group: 'Espalda', equipment: 'Peso Corporal', is_custom: false },
  { id: '00000000-0000-0000-0002-000000000006', user_id: null, name: 'Pull-over en Polea Alta', muscle_group: 'Espalda', equipment: 'Polea', is_custom: false },
  // Hombros
  { id: '00000000-0000-0000-0003-000000000001', user_id: null, name: 'Press Militar con Mancuernas', muscle_group: 'Hombros', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0003-000000000002', user_id: null, name: 'Elevaciones Laterales', muscle_group: 'Hombros', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0003-000000000003', user_id: null, name: 'Face Pull en Polea', muscle_group: 'Hombros', equipment: 'Polea', is_custom: false },
  { id: '00000000-0000-0000-0003-000000000004', user_id: null, name: 'Pájaros en Máquina', muscle_group: 'Hombros', equipment: 'Máquina', is_custom: false },
  { id: '00000000-0000-0000-0003-000000000005', user_id: null, name: 'Press Arnold', muscle_group: 'Hombros', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0003-000000000006', user_id: null, name: 'Elevaciones Frontales con Disco', muscle_group: 'Hombros', equipment: 'Disco', is_custom: false },
  // Bíceps
  { id: '00000000-0000-0000-0004-000000000001', user_id: null, name: 'Curl con Barra Z', muscle_group: 'Bíceps', equipment: 'Barra', is_custom: false },
  { id: '00000000-0000-0000-0004-000000000002', user_id: null, name: 'Curl Alterno con Mancuernas', muscle_group: 'Bíceps', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0004-000000000003', user_id: null, name: 'Curl Martillo', muscle_group: 'Bíceps', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0004-000000000004', user_id: null, name: 'Curl Predicador en Banco', muscle_group: 'Bíceps', equipment: 'Máquina', is_custom: false },
  { id: '00000000-0000-0000-0004-000000000005', user_id: null, name: 'Curl en Polea Baja', muscle_group: 'Bíceps', equipment: 'Polea', is_custom: false },
  // Tríceps
  { id: '00000000-0000-0000-0005-000000000001', user_id: null, name: 'Extensión en Polea con Cuerda', muscle_group: 'Tríceps', equipment: 'Polea', is_custom: false },
  { id: '00000000-0000-0000-0005-000000000002', user_id: null, name: 'Press Francés con Barra Z', muscle_group: 'Tríceps', equipment: 'Barra', is_custom: false },
  { id: '00000000-0000-0000-0005-000000000003', user_id: null, name: 'Extensión sobre Cabeza con Mancuerna', muscle_group: 'Tríceps', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0005-000000000004', user_id: null, name: 'Fondos en Banco', muscle_group: 'Tríceps', equipment: 'Peso Corporal', is_custom: false },
  { id: '00000000-0000-0000-0005-000000000005', user_id: null, name: 'Patada de Tríceps en Polea', muscle_group: 'Tríceps', equipment: 'Polea', is_custom: false },
  // Piernas
  { id: '00000000-0000-0000-0006-000000000001', user_id: null, name: 'Sentadilla con Barra', muscle_group: 'Piernas', equipment: 'Barra', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000002', user_id: null, name: 'Hip Thrust con Barra', muscle_group: 'Piernas', equipment: 'Barra', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000003', user_id: null, name: 'Peso Muerto Rumano', muscle_group: 'Piernas', equipment: 'Barra', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000004', user_id: null, name: 'Prensa de Piernas 45°', muscle_group: 'Piernas', equipment: 'Máquina', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000005', user_id: null, name: 'Zancadas Búlgaras', muscle_group: 'Piernas', equipment: 'Mancuernas', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000006', user_id: null, name: 'Curl Femoral Tumbado', muscle_group: 'Piernas', equipment: 'Máquina', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000007', user_id: null, name: 'Extensión de Cuádriceps', muscle_group: 'Piernas', equipment: 'Máquina', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000008', user_id: null, name: 'Elevación de Talones de Pie', muscle_group: 'Piernas', equipment: 'Máquina', is_custom: false },
  { id: '00000000-0000-0000-0006-000000000009', user_id: null, name: 'Abducción de Cadera en Máquina', muscle_group: 'Piernas', equipment: 'Máquina', is_custom: false },
  // Core
  { id: '00000000-0000-0000-0007-000000000001', user_id: null, name: 'Plancha Isométrica', muscle_group: 'Core', equipment: 'Peso Corporal', is_custom: false },
  { id: '00000000-0000-0000-0007-000000000002', user_id: null, name: 'Crunch en Polea Alta', muscle_group: 'Core', equipment: 'Polea', is_custom: false },
  { id: '00000000-0000-0000-0007-000000000003', user_id: null, name: 'Elevación de Piernas Colgado', muscle_group: 'Core', equipment: 'Peso Corporal', is_custom: false },
  { id: '00000000-0000-0000-0007-000000000004', user_id: null, name: 'Rueda Abdominal', muscle_group: 'Core', equipment: 'Accesorio', is_custom: false },
  { id: '00000000-0000-0000-0007-000000000005', user_id: null, name: 'Press Pallof', muscle_group: 'Core', equipment: 'Polea', is_custom: false },
];
