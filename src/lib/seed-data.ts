import { subDays, format } from 'date-fns';
import { BASE_EXERCISES } from './constants';
import { calculateBMI, estimateBodyFatPct } from './calculations';
import type {
  ActivityMilestone,
  BiometricLog,
  MenstrualPhase,
  MilestoneInteraction,
  OutdoorWorkout,
  Profile,
  Routine,
  WorkoutSession,
} from './types';

export const DEMO_MALE_ID = 'demo-user-male-001';
export const DEMO_FEMALE_ID = 'demo-user-female-002';

function dAgo(days: number): string {
  return format(subDays(new Date(), days), 'yyyy-MM-dd');
}

function isoAgo(days: number, hour = 18): string {
  const dt = subDays(new Date(), days);
  dt.setHours(hour, 15, 0, 0);
  return dt.toISOString();
}

const byName = (name: string) => {
  const found = BASE_EXERCISES.find((e) => e.name === name);
  if (!found) {
    throw new Error(`Seed exercise not found: ${name}`);
  }
  return found;
};

export function createSeedProfiles(): Profile[] {
  const now = new Date().toISOString();
  return [
    {
      id: DEMO_MALE_ID,
      email: 'carlos@duofit.app',
      full_name: 'Carlos',
      gender: 'male',
      birth_date: '1994-05-14',
      preferred_weight_unit: 'lbs',
      preferred_distance_unit: 'km',
      theme_mode: 'dark',
      weekly_goal: 4,
      onboarding_completed: true,
      created_at: isoAgo(120),
      updated_at: now,
    },
    {
      id: DEMO_FEMALE_ID,
      email: 'sofia@duofit.app',
      full_name: 'Sofía',
      gender: 'female',
      birth_date: '1996-09-22',
      preferred_weight_unit: 'lbs',
      preferred_distance_unit: 'km',
      theme_mode: 'dark',
      weekly_goal: 4,
      onboarding_completed: true,
      created_at: isoAgo(120),
      updated_at: now,
    },
  ];
}

export function createSeedBiometrics(): BiometricLog[] {
  const maleLogs: Array<Omit<BiometricLog, 'bmi' | 'estimated_body_fat_pct'>> = [
    {
      id: 'bio-m-1',
      user_id: DEMO_MALE_ID,
      recorded_at: dAgo(65),
      weight_kg: 82.4,
      height_cm: 179,
      waist_cm: 88.5,
      chest_cm: 103,
      arm_cm: 36.2,
      thigh_cm: 58.5,
      neck_cm: 39,
      hip_cm: null,
      notes: 'Inicio de bloque de recomposición corporal.',
      created_at: isoAgo(65),
    },
    {
      id: 'bio-m-2',
      user_id: DEMO_MALE_ID,
      recorded_at: dAgo(33),
      weight_kg: 81.1,
      height_cm: 179,
      waist_cm: 86.2,
      chest_cm: 103.8,
      arm_cm: 36.6,
      thigh_cm: 59.0,
      neck_cm: 39,
      hip_cm: null,
      notes: 'Mejor definición abdominal y fuerza estable.',
      created_at: isoAgo(33),
    },
    {
      id: 'bio-m-3',
      user_id: DEMO_MALE_ID,
      recorded_at: dAgo(2),
      weight_kg: 80.2,
      height_cm: 179,
      waist_cm: 84.5,
      chest_cm: 104.5,
      arm_cm: 37.1,
      thigh_cm: 59.4,
      neck_cm: 39,
      hip_cm: null,
      notes: 'Excelente mes, subiendo marcas en press y remo.',
      created_at: isoAgo(2),
    },
  ];

  // Note: Sofia intentionally has her last log 34 days ago so the user can easily
  // test the critical monthly biometric check-in modal when switching to her profile!
  const femaleLogs: Array<Omit<BiometricLog, 'bmi' | 'estimated_body_fat_pct'>> = [
    {
      id: 'bio-f-1',
      user_id: DEMO_FEMALE_ID,
      recorded_at: dAgo(66),
      weight_kg: 61.5,
      height_cm: 165,
      waist_cm: 70.0,
      chest_cm: 89.0,
      arm_cm: 26.8,
      thigh_cm: 54.0,
      neck_cm: 32.0,
      hip_cm: 95.5,
      notes: 'Enfoque en fuerza de tren inferior y glúteos.',
      created_at: isoAgo(66),
    },
    {
      id: 'bio-f-2',
      user_id: DEMO_FEMALE_ID,
      recorded_at: dAgo(34),
      weight_kg: 60.8,
      height_cm: 165,
      waist_cm: 68.5,
      chest_cm: 89.5,
      arm_cm: 27.1,
      thigh_cm: 54.8,
      neck_cm: 32.0,
      hip_cm: 96.2,
      notes: 'Último registro hace 34 días (activa recordatorio mensual).',
      created_at: isoAgo(34),
    },
  ];

  return [
    ...maleLogs.map((l) => ({
      ...l,
      bmi: calculateBMI(l.weight_kg, l.height_cm),
      estimated_body_fat_pct: estimateBodyFatPct({
        gender: 'male',
        weightKg: l.weight_kg,
        heightCm: l.height_cm,
        birthDate: '1994-05-14',
        waistCm: l.waist_cm,
        neckCm: l.neck_cm,
      }),
    })),
    ...femaleLogs.map((l) => ({
      ...l,
      bmi: calculateBMI(l.weight_kg, l.height_cm),
      estimated_body_fat_pct: estimateBodyFatPct({
        gender: 'female',
        weightKg: l.weight_kg,
        heightCm: l.height_cm,
        birthDate: '1996-09-22',
        waistCm: l.waist_cm,
        neckCm: l.neck_cm,
        hipCm: l.hip_cm,
      }),
    })),
  ];
}

export function createSeedRoutines(): Routine[] {
  const mkItem = (
    routineId: string,
    idx: number,
    name: string,
    sets: number,
    min: number,
    max: number,
    rest = 90
  ) => {
    const ex = byName(name);
    return {
      id: `${routineId}-ex-${idx}`,
      routine_id: routineId,
      exercise_id: ex.id,
      sort_order: idx,
      target_sets: sets,
      target_reps_min: min,
      target_reps_max: max,
      rest_seconds: rest,
      exercise: ex,
    };
  };

  return [
    {
      id: 'rt-m-upper',
      user_id: DEMO_MALE_ID,
      name: 'Pecho y Espalda',
      description: 'Torso fuerza e hipertrofia con foco en press y tracciones pesadas.',
      target_days: ['Lun', 'Jue'],
      is_shared_template: true,
      exercises: [
        mkItem('rt-m-upper', 0, 'Press de Banca Plano', 3, 8, 10, 120),
        mkItem('rt-m-upper', 1, 'Remo con Barra', 3, 8, 10, 120),
        mkItem('rt-m-upper', 2, 'Press Inclinado con Mancuernas', 3, 10, 12, 90),
        mkItem('rt-m-upper', 3, 'Jalón al Pecho', 3, 10, 12, 90),
        mkItem('rt-m-upper', 4, 'Aperturas en Polea', 3, 12, 15, 60),
      ],
      created_at: isoAgo(90),
      updated_at: isoAgo(5),
    },
    {
      id: 'rt-m-arms',
      user_id: DEMO_MALE_ID,
      name: 'Día de Brazos y Hombros',
      description: 'Congestión controlada de hombros, bíceps y tríceps.',
      target_days: ['Mié'],
      is_shared_template: true,
      exercises: [
        mkItem('rt-m-arms', 0, 'Press Militar con Mancuernas', 3, 8, 10, 90),
        mkItem('rt-m-arms', 1, 'Elevaciones Laterales', 3, 12, 15, 60),
        mkItem('rt-m-arms', 2, 'Curl con Barra Z', 3, 10, 12, 60),
        mkItem('rt-m-arms', 3, 'Extensión en Polea con Cuerda', 3, 10, 12, 60),
        mkItem('rt-m-arms', 4, 'Curl Martillo', 3, 10, 12, 60),
      ],
      created_at: isoAgo(80),
      updated_at: isoAgo(10),
    },
    {
      id: 'rt-m-legs',
      user_id: DEMO_MALE_ID,
      name: 'Piernas y Core',
      description: 'Fuerza base de tren inferior con estabilidad de zona media.',
      target_days: ['Vie'],
      is_shared_template: true,
      exercises: [
        mkItem('rt-m-legs', 0, 'Sentadilla con Barra', 3, 6, 8, 120),
        mkItem('rt-m-legs', 1, 'Peso Muerto Rumano', 3, 8, 10, 120),
        mkItem('rt-m-legs', 2, 'Prensa de Piernas 45°', 3, 10, 12, 90),
        mkItem('rt-m-legs', 3, 'Elevación de Talones de Pie', 3, 12, 15, 60),
        mkItem('rt-m-legs', 4, 'Crunch en Polea Alta', 3, 12, 15, 60),
      ],
      created_at: isoAgo(75),
      updated_at: isoAgo(8),
    },
    {
      id: 'rt-f-glutes',
      user_id: DEMO_FEMALE_ID,
      name: 'Glúteos y Pierna',
      description: 'Prioridad en cadena posterior, control excéntrico y estabilidad.',
      target_days: ['Lun', 'Jue'],
      is_shared_template: true,
      exercises: [
        mkItem('rt-f-glutes', 0, 'Hip Thrust con Barra', 3, 8, 12, 120),
        mkItem('rt-f-glutes', 1, 'Peso Muerto Rumano', 3, 10, 12, 90),
        mkItem('rt-f-glutes', 2, 'Zancadas Búlgaras', 3, 10, 12, 90),
        mkItem('rt-f-glutes', 3, 'Abducción de Cadera en Máquina', 3, 12, 15, 60),
        mkItem('rt-f-glutes', 4, 'Plancha Isométrica', 3, 1, 1, 60),
      ],
      created_at: isoAgo(85),
      updated_at: isoAgo(3),
    },
    {
      id: 'rt-f-upper',
      user_id: DEMO_FEMALE_ID,
      name: 'Tren Superior Estilizado',
      description: 'Espalda, hombros y brazos con énfasis en postura.',
      target_days: ['Mié'],
      is_shared_template: true,
      exercises: [
        mkItem('rt-f-upper', 0, 'Jalón al Pecho', 3, 10, 12, 90),
        mkItem('rt-f-upper', 1, 'Remo en Polea Baja', 3, 10, 12, 90),
        mkItem('rt-f-upper', 2, 'Press Militar con Mancuernas', 3, 10, 12, 90),
        mkItem('rt-f-upper', 3, 'Elevaciones Laterales', 3, 12, 15, 60),
        mkItem('rt-f-upper', 4, 'Face Pull en Polea', 3, 12, 15, 60),
      ],
      created_at: isoAgo(70),
      updated_at: isoAgo(6),
    },
  ];
}

function buildSession(params: {
  id: string;
  userId: string;
  routineId: string;
  routineName: string;
  daysAgo: number;
  durationSec: number;
  sleepHours: number;
  menstrualPhase?: MenstrualPhase | null;
  completionPct?: number;
  exercises: Array<{ name: string; weightKg: number; reps: number[]; isPr?: boolean }>;
}): WorkoutSession {
  const started = isoAgo(params.daysAgo, 18);
  const completed = new Date(new Date(started).getTime() + params.durationSec * 1000).toISOString();
  const sets = params.exercises.flatMap((exEntry, exIdx) => {
    const ex = byName(exEntry.name);
    return exEntry.reps.map((r, sIdx) => ({
      id: `${params.id}-s-${exIdx}-${sIdx}`,
      session_id: params.id,
      user_id: params.userId,
      exercise_id: ex.id,
      exercise_name: ex.name,
      muscle_group: ex.muscle_group,
      exercise_order: exIdx,
      set_number: sIdx + 1,
      weight_kg: exEntry.weightKg,
      reps: r,
      is_completed: true,
      is_skipped_exercise: false,
      is_pr: Boolean(exEntry.isPr && sIdx === 0),
      performed_at: completed,
    }));
  });

  const totalVolumeKg = sets.reduce((sum, s) => sum + s.weight_kg * s.reps, 0);
  const prsCount = params.exercises.filter((e) => e.isPr).length;

  return {
    id: params.id,
    user_id: params.userId,
    routine_id: params.routineId,
    routine_name: params.routineName,
    started_at: started,
    completed_at: completed,
    duration_seconds: params.durationSec,
    sleep_hours: params.sleepHours,
    menstrual_phase: params.menstrualPhase ?? null,
    total_exercises: params.exercises.length,
    completed_exercises: params.exercises.length,
    skipped_exercises: 0,
    completion_pct: params.completionPct ?? 100,
    total_volume_kg: Math.round(totalVolumeKg * 10) / 10,
    prs_count: prsCount,
    status: 'completed',
    sets,
  };
}

export function createSeedSessions(): WorkoutSession[] {
  return [
    // Carlos progression over ~28 days
    buildSession({
      id: 'ws-m-1',
      userId: DEMO_MALE_ID,
      routineId: 'rt-m-upper',
      routineName: 'Pecho y Espalda',
      daysAgo: 21,
      durationSec: 3480,
      sleepHours: 7.0,
      exercises: [
        { name: 'Press de Banca Plano', weightKg: 77.1, reps: [10, 10, 9] }, // ~170 lbs
        { name: 'Remo con Barra', weightKg: 65.8, reps: [10, 10, 10] }, // ~145 lbs
        { name: 'Press Inclinado con Mancuernas', weightKg: 27.2, reps: [10, 10, 10] }, // ~60 lbs
        { name: 'Jalón al Pecho', weightKg: 59.0, reps: [12, 12, 11] },
      ],
    }),
    buildSession({
      id: 'ws-m-2',
      userId: DEMO_MALE_ID,
      routineId: 'rt-m-legs',
      routineName: 'Piernas y Core',
      daysAgo: 17,
      durationSec: 3650,
      sleepHours: 5.5,
      exercises: [
        { name: 'Sentadilla con Barra', weightKg: 95.3, reps: [8, 7, 7] }, // ~210 lbs
        { name: 'Peso Muerto Rumano', weightKg: 81.6, reps: [10, 9, 9] },
        { name: 'Prensa de Piernas 45°', weightKg: 145.1, reps: [12, 11, 10] },
      ],
    }),
    buildSession({
      id: 'ws-m-3',
      userId: DEMO_MALE_ID,
      routineId: 'rt-m-upper',
      routineName: 'Pecho y Espalda',
      daysAgo: 14,
      durationSec: 3420,
      sleepHours: 7.5,
      exercises: [
        { name: 'Press de Banca Plano', weightKg: 79.4, reps: [10, 10, 10] }, // ~175 lbs
        { name: 'Remo con Barra', weightKg: 68.0, reps: [10, 10, 10] }, // ~150 lbs
        { name: 'Press Inclinado con Mancuernas', weightKg: 29.5, reps: [12, 12, 12] }, // ~65 lbs
        { name: 'Jalón al Pecho', weightKg: 61.2, reps: [12, 12, 12] },
      ],
    }),
    buildSession({
      id: 'ws-m-4',
      userId: DEMO_MALE_ID,
      routineId: 'rt-m-arms',
      routineName: 'Día de Brazos y Hombros',
      daysAgo: 10,
      durationSec: 3250,
      sleepHours: 8.0,
      exercises: [
        { name: 'Press Militar con Mancuernas', weightKg: 22.7, reps: [10, 10, 10] },
        { name: 'Elevaciones Laterales', weightKg: 11.3, reps: [15, 15, 14] },
        { name: 'Curl con Barra Z', weightKg: 31.8, reps: [10, 10, 10] },
        { name: 'Extensión en Polea con Cuerda', weightKg: 27.2, reps: [12, 12, 12] },
      ],
    }),
    buildSession({
      id: 'ws-m-5',
      userId: DEMO_MALE_ID,
      routineId: 'rt-m-upper',
      routineName: 'Pecho y Espalda',
      daysAgo: 6,
      durationSec: 3540,
      sleepHours: 8.2,
      exercises: [
        { name: 'Press de Banca Plano', weightKg: 83.9, reps: [10, 10, 10], isPr: true }, // ~185 lbs PR!
        { name: 'Remo con Barra', weightKg: 70.3, reps: [10, 10, 10] }, // ~155 lbs
        { name: 'Press Inclinado con Mancuernas', weightKg: 29.5, reps: [12, 12, 12] }, // hit all max reps -> triggers coach suggestion
        { name: 'Jalón al Pecho', weightKg: 63.5, reps: [12, 11, 10] },
      ],
    }),
    buildSession({
      id: 'ws-m-6',
      userId: DEMO_MALE_ID,
      routineId: 'rt-m-arms',
      routineName: 'Día de Brazos y Hombros',
      daysAgo: 2,
      durationSec: 3480,
      sleepHours: 7.5,
      exercises: [
        { name: 'Press Militar con Mancuernas', weightKg: 24.9, reps: [10, 10, 10], isPr: true },
        { name: 'Elevaciones Laterales', weightKg: 11.3, reps: [15, 15, 15] },
        { name: 'Curl con Barra Z', weightKg: 34.0, reps: [12, 12, 12] },
        { name: 'Extensión en Polea con Cuerda', weightKg: 27.2, reps: [12, 12, 12] },
        { name: 'Curl Martillo', weightKg: 15.9, reps: [12, 12, 11] },
      ],
    }),

    // Sofia progression
    buildSession({
      id: 'ws-f-1',
      userId: DEMO_FEMALE_ID,
      routineId: 'rt-f-glutes',
      routineName: 'Glúteos y Pierna',
      daysAgo: 15,
      durationSec: 3200,
      sleepHours: 7.5,
      menstrualPhase: 'follicular',
      exercises: [
        { name: 'Hip Thrust con Barra', weightKg: 61.2, reps: [12, 12, 12] }, // ~135 lbs
        { name: 'Peso Muerto Rumano', weightKg: 43.1, reps: [12, 12, 11] },
        { name: 'Zancadas Búlgaras', weightKg: 13.6, reps: [10, 10, 10] },
      ],
    }),
    buildSession({
      id: 'ws-f-2',
      userId: DEMO_FEMALE_ID,
      routineId: 'rt-f-upper',
      routineName: 'Tren Superior Estilizado',
      daysAgo: 9,
      durationSec: 2940,
      sleepHours: 8.0,
      menstrualPhase: 'ovulatory',
      exercises: [
        { name: 'Jalón al Pecho', weightKg: 34.0, reps: [12, 12, 12] },
        { name: 'Remo en Polea Baja', weightKg: 31.8, reps: [12, 12, 11] },
        { name: 'Press Militar con Mancuernas', weightKg: 9.1, reps: [12, 12, 12] },
      ],
    }),
    buildSession({
      id: 'ws-f-3',
      userId: DEMO_FEMALE_ID,
      routineId: 'rt-f-glutes',
      routineName: 'Glúteos y Pierna',
      daysAgo: 3,
      durationSec: 3360,
      sleepHours: 7.8,
      menstrualPhase: 'luteal',
      exercises: [
        { name: 'Hip Thrust con Barra', weightKg: 70.3, reps: [12, 12, 12], isPr: true }, // ~155 lbs PR!
        { name: 'Peso Muerto Rumano', weightKg: 45.4, reps: [12, 12, 12] },
        { name: 'Zancadas Búlgaras', weightKg: 15.9, reps: [10, 10, 10] },
        { name: 'Abducción de Cadera en Máquina', weightKg: 49.9, reps: [15, 15, 15] },
      ],
    }),
  ];
}

export function createSeedOutdoorWorkouts(): OutdoorWorkout[] {
  return [
    {
      id: 'out-1',
      user_id: DEMO_MALE_ID,
      activity_type: 'hiking',
      title: 'Sendero El Mirador Norte',
      performed_date: dAgo(4),
      duration_seconds: 5160,
      distance_km: 6.4,
      active_calories: 540,
      total_calories: 690,
      elevation_gain_m: 380,
      avg_pace_min_per_km: 13.4,
      avg_heart_rate_bpm: 134,
      route_notes: 'Ruta al amanecer con pendiente sostenida en los últimos 2 km. Excelente clima.',
      is_shared_duo: true,
      created_at: isoAgo(4, 9),
    },
    {
      id: 'out-2',
      user_id: DEMO_FEMALE_ID,
      activity_type: 'hiking',
      title: 'Sendero El Mirador Norte',
      performed_date: dAgo(4),
      duration_seconds: 5160,
      distance_km: 6.4,
      active_calories: 465,
      total_calories: 595,
      elevation_gain_m: 380,
      avg_pace_min_per_km: 13.4,
      avg_heart_rate_bpm: 141,
      route_notes: 'Caminata compartida en pareja. Buen ritmo de subida sin fatiga excesiva.',
      is_shared_duo: true,
      created_at: isoAgo(4, 9),
    },
    {
      id: 'out-3',
      user_id: DEMO_FEMALE_ID,
      activity_type: 'walking',
      title: 'Caminata Activa Parque Central',
      performed_date: dAgo(1),
      duration_seconds: 2700,
      distance_km: 3.8,
      active_calories: 215,
      total_calories: 280,
      elevation_gain_m: 32,
      avg_pace_min_per_km: 11.8,
      avg_heart_rate_bpm: 112,
      route_notes: 'Recuperación activa de día de descanso.',
      is_shared_duo: false,
      created_at: isoAgo(1, 7),
    },
    {
      id: 'out-4',
      user_id: DEMO_MALE_ID,
      activity_type: 'running',
      title: 'Trote Aeróbico Zona 2',
      performed_date: dAgo(11),
      duration_seconds: 2160,
      distance_km: 5.0,
      active_calories: 380,
      total_calories: 450,
      elevation_gain_m: 45,
      avg_pace_min_per_km: 7.2,
      avg_heart_rate_bpm: 146,
      route_notes: 'Cadencia estable y buena respiración nasal.',
      is_shared_duo: false,
      created_at: isoAgo(11, 7),
    },
  ];
}

export function createSeedMilestones(): ActivityMilestone[] {
  return [
    {
      id: 'ms-1',
      user_id: DEMO_FEMALE_ID,
      milestone_type: 'outdoor_completed',
      title: 'Caminata: 3.8 km en Parque Central',
      subtitle: '45 min de recuperación activa al aire libre',
      metadata: { distance_km: 3.8, duration_min: 45, elevation_m: 32 },
      reference_outdoor_id: 'out-3',
      achieved_at: isoAgo(1, 8),
      created_at: isoAgo(1, 8),
    },
    {
      id: 'ms-2',
      user_id: DEMO_MALE_ID,
      milestone_type: 'workout_completed',
      title: 'Completó Rutina: Día de Brazos y Hombros',
      subtitle: '58 min · 100% completado · 1 PR nuevo',
      metadata: { duration_min: 58, completion_pct: 100, prs_count: 1 },
      reference_session_id: 'ws-m-6',
      achieved_at: isoAgo(2, 19),
      created_at: isoAgo(2, 19),
    },
    {
      id: 'ms-3',
      user_id: DEMO_FEMALE_ID,
      milestone_type: 'pr_broken',
      title: 'Nuevo PR en Hip Thrust con Barra: 155 lbs',
      subtitle: 'Completó 3x12 con técnica controlada',
      metadata: { exercise_name: 'Hip Thrust con Barra', weight_kg: 70.3, reps: 12 },
      reference_session_id: 'ws-f-3',
      achieved_at: isoAgo(3, 19),
      created_at: isoAgo(3, 19),
    },
    {
      id: 'ms-4',
      user_id: DEMO_MALE_ID,
      milestone_type: 'outdoor_completed',
      title: 'Senderismo compartido: 6.4 km',
      subtitle: 'Sendero El Mirador Norte · +380 m elevación',
      metadata: { distance_km: 6.4, elevation_m: 380, shared_duo: true },
      reference_outdoor_id: 'out-1',
      achieved_at: isoAgo(4, 11),
      created_at: isoAgo(4, 11),
    },
    {
      id: 'ms-5',
      user_id: DEMO_MALE_ID,
      milestone_type: 'pr_broken',
      title: 'Nuevo PR en Press de Banca Plano: 185 lbs',
      subtitle: 'Récord personal absoluto en 3 series de 10 reps',
      metadata: { exercise_name: 'Press de Banca Plano', weight_kg: 83.9, reps: 10 },
      reference_session_id: 'ws-m-5',
      achieved_at: isoAgo(6, 19),
      created_at: isoAgo(6, 19),
    },
  ];
}

export function createSeedInteractions(): MilestoneInteraction[] {
  return [
    {
      id: 'int-1',
      milestone_id: 'ms-5',
      user_id: DEMO_FEMALE_ID,
      interaction_type: 'reaction',
      reaction_code: 'flame',
      comment_text: null,
      created_at: isoAgo(6, 20),
    },
    {
      id: 'int-2',
      milestone_id: 'ms-5',
      user_id: DEMO_FEMALE_ID,
      interaction_type: 'comment',
      reaction_code: null,
      comment_text: 'Tremenda marca en banca, a por las 190 lbs la próxima.',
      created_at: isoAgo(6, 20),
    },
    {
      id: 'int-3',
      milestone_id: 'ms-3',
      user_id: DEMO_MALE_ID,
      interaction_type: 'reaction',
      reaction_code: 'trophy',
      comment_text: null,
      created_at: isoAgo(3, 20),
    },
    {
      id: 'int-4',
      milestone_id: 'ms-3',
      user_id: DEMO_MALE_ID,
      interaction_type: 'comment',
      reaction_code: null,
      comment_text: 'Imparable ese progreso en Hip Thrust.',
      created_at: isoAgo(3, 20),
    },
    {
      id: 'int-5',
      milestone_id: 'ms-2',
      user_id: DEMO_FEMALE_ID,
      interaction_type: 'reaction',
      reaction_code: 'biceps',
      comment_text: null,
      created_at: isoAgo(2, 20),
    },
  ];
}
