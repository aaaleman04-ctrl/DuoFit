import {
  differenceInCalendarDays,
  isSameMonth,
  isSameWeek,
  parseISO,
  subDays,
} from 'date-fns';
import type {
  BiometricLog,
  CoachAlert,
  HistoricalExerciseReference,
  OutdoorWorkout,
  UserGender,
  WeightUnit,
  WorkoutSession,
} from './types';
import { kgToDisplay, roundWeightIncrement } from './utils';

export function calculateAge(birthDate: string | null): number {
  if (!birthDate) return 28;
  const birth = new Date(`${birthDate}T12:00:00`);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(14, Math.min(95, age));
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const hM = heightCm / 100;
  return Math.round((weightKg / (hM * hM)) * 100) / 100;
}

export function getBMICategory(bmi: number): { label: string; tone: 'good' | 'info' | 'warn' } {
  if (bmi < 18.5) return { label: 'Bajo peso', tone: 'warn' };
  if (bmi < 25) return { label: 'Rango saludable', tone: 'good' };
  if (bmi < 30) return { label: 'Sobrepeso', tone: 'info' };
  return { label: 'Obesidad', tone: 'warn' };
}

/**
 * Estimación de porcentaje de grasa corporal usando método US Navy si hay medidas
 * de cintura/cuello/(cadera para mujer), o fórmula de Deurenberg en base a IMC/edad/sexo.
 */
export function estimateBodyFatPct(params: {
  gender: UserGender;
  weightKg: number;
  heightCm: number;
  birthDate: string | null;
  waistCm?: number | null;
  neckCm?: number | null;
  hipCm?: number | null;
}): number {
  const { gender, weightKg, heightCm, birthDate, waistCm, neckCm, hipCm } = params;

  // US Navy formula when circumference measurements are valid
  if (gender === 'male' && waistCm && neckCm && waistCm > neckCm && heightCm > 0) {
    const val =
      495 /
        (1.0324 -
          0.19077 * Math.log10(waistCm - neckCm) +
          0.15456 * Math.log10(heightCm)) -
      450;
    if (Number.isFinite(val) && val >= 4 && val <= 55) {
      return Math.round(val * 10) / 10;
    }
  }

  if (
    gender === 'female' &&
    waistCm &&
    hipCm &&
    neckCm &&
    waistCm + hipCm > neckCm &&
    heightCm > 0
  ) {
    const val =
      495 /
        (1.29579 -
          0.35004 * Math.log10(waistCm + hipCm - neckCm) +
          0.221 * Math.log10(heightCm)) -
      450;
    if (Number.isFinite(val) && val >= 10 && val <= 60) {
      return Math.round(val * 10) / 10;
    }
  }

  // Fallback: Deurenberg formula
  const bmi = calculateBMI(weightKg, heightCm);
  const age = calculateAge(birthDate);
  const sexFactor = gender === 'male' ? 1 : 0;
  const bf = 1.2 * bmi + 0.23 * age - 10.8 * sexFactor - 5.4;
  return Math.round(Math.max(5, Math.min(55, bf)) * 10) / 10;
}

export function estimateLeanMassKg(weightKg: number, bodyFatPct: number): number {
  return Math.round(weightKg * (1 - bodyFatPct / 100) * 10) / 10;
}

export function isBiometricCheckInRequired(logs: BiometricLog[], now = new Date()): {
  required: boolean;
  reason: string | null;
  daysSinceLast: number | null;
  lastLog: BiometricLog | null;
} {
  if (logs.length === 0) {
    return {
      required: true,
      reason: 'Completa tu primer check-in biométrico mensual para iniciar tu historial.',
      daysSinceLast: null,
      lastLog: null,
    };
  }

  const sorted = [...logs]
    .filter((l) => Boolean(l.recorded_at))
    .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
  const lastLog = sorted[0];
  if (!lastLog) {
    return {
      required: true,
      reason: 'Completa tu primer check-in biométrico mensual para iniciar tu historial.',
      daysSinceLast: null,
      lastLog: null,
    };
  }

  // Usar solo la parte YYYY-MM-DD en mediodía local para evitar desfases UTC vs hora local
  const datePart = lastLog.recorded_at.slice(0, 10);
  const lastDate = parseISO(`${datePart}T12:00:00`);
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  const days = differenceInCalendarDays(todayLocal, lastDate);

  if (days >= 30) {
    return {
      required: true,
      reason: `Han pasado ${days} días desde tu último registro biométrico.`,
      daysSinceLast: days,
      lastLog,
    };
  }

  if (days > 0 && !isSameMonth(lastDate, todayLocal)) {
    return {
      required: true,
      reason: 'Ha iniciado un nuevo mes calendario sin registro biométrico.',
      daysSinceLast: days,
      lastLog,
    };
  }

  return { required: false, reason: null, daysSinceLast: Math.max(0, days), lastLog };
}

export function computeBiometricDelta(current: BiometricLog | null, previous: BiometricLog | null) {
  if (!current || !previous) return null;
  const weightDiffKg = Math.round((current.weight_kg - previous.weight_kg) * 100) / 100;
  const weightDiffPct =
    previous.weight_kg > 0
      ? Math.round(((current.weight_kg - previous.weight_kg) / previous.weight_kg) * 1000) / 10
      : 0;
  const bmiDiff = Math.round((current.bmi - previous.bmi) * 100) / 100;
  const bfDiff =
    current.estimated_body_fat_pct !== null && previous.estimated_body_fat_pct !== null
      ? Math.round((current.estimated_body_fat_pct - previous.estimated_body_fat_pct) * 10) / 10
      : null;
  const waistDiff =
    current.waist_cm !== null && previous.waist_cm !== null
      ? Math.round((current.waist_cm - previous.waist_cm) * 10) / 10
      : null;

  return { weightDiffKg, weightDiffPct, bmiDiff, bfDiff, waistDiff };
}

export function getExerciseHistoryReference(
  sessions: WorkoutSession[],
  exerciseId: string,
  targetRepsMax: number,
  unit: WeightUnit
): HistoricalExerciseReference | null {
  const completedSessions = [...sessions]
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (b.completed_at || b.started_at).localeCompare(a.completed_at || a.started_at));

  for (const session of completedSessions) {
    const sets = session.sets
      .filter((st) => st.exercise_id === exerciseId && st.is_completed && !st.is_skipped_exercise)
      .sort((a, b) => a.set_number - b.set_number);

    if (sets.length > 0) {
      const maxWeightKg = Math.max(...sets.map((s) => s.weight_kg));
      const allTargetMaxHit = sets.every((s) => s.reps >= targetRepsMax);
      const displayWeight = kgToDisplay(maxWeightKg, unit, unit === 'lbs' ? 0 : 1);
      const repsList = sets.map((s) => s.reps).join(', ');
      const inc = unit === 'lbs' ? '+5 lbs' : '+2.5 kg';
      const suggestedWeight = roundWeightIncrement(
        displayWeight + (unit === 'lbs' ? 5 : 2.5),
        unit
      );

      return {
        date: session.completed_at || session.started_at,
        sets: sets.map((s) => ({ weight_kg: s.weight_kg, reps: s.reps })),
        max_weight_kg: maxWeightKg,
        all_target_max_hit: allTargetMaxHit,
        summary_text: `Anterior: ${displayWeight} ${unit} x ${repsList}`,
        coach_suggestion: allTargetMaxHit
          ? `Sugerencia Coach: Intenta subir ${inc} hoy (${suggestedWeight} ${unit})`
          : null,
      };
    }
  }

  return null;
}

export function getBestWeightForExercise(
  sessions: WorkoutSession[],
  exerciseId: string,
  excludeSessionId?: string
): number {
  let max = 0;
  for (const s of sessions) {
    if (s.status !== 'completed' || s.id === excludeSessionId) continue;
    for (const st of s.sets) {
      if (st.exercise_id === exerciseId && st.is_completed && !st.is_skipped_exercise) {
        if (st.weight_kg > max) max = st.weight_kg;
      }
    }
  }
  return max;
}

export function calculateStreakMetrics(
  sessions: WorkoutSession[],
  outdoor: OutdoorWorkout[],
  userId: string,
  now = new Date()
) {
  const userSessions = sessions.filter((s) => s.user_id === userId && s.status === 'completed');
  const userOutdoor = outdoor.filter((o) => o.user_id === userId);

  const weeklyGym = userSessions.filter((s) =>
    isSameWeek(parseISO(s.completed_at || s.started_at), now, { weekStartsOn: 1 })
  ).length;

  const weeklyOutdoor = userOutdoor.filter((o) =>
    isSameWeek(parseISO(`${o.performed_date}T12:00:00`), now, { weekStartsOn: 1 })
  ).length;

  const monthlyGym = userSessions.filter((s) =>
    isSameMonth(parseISO(s.completed_at || s.started_at), now)
  ).length;

  const monthlyOutdoor = userOutdoor.filter((o) =>
    isSameMonth(parseISO(`${o.performed_date}T12:00:00`), now)
  ).length;

  // Calculate consecutive active days or recent 7-day count
  const activeDates = new Set<string>();
  userSessions.forEach((s) => activeDates.add((s.completed_at || s.started_at).slice(0, 10)));
  userOutdoor.forEach((o) => activeDates.add(o.performed_date));

  let currentDayStreak = 0;
  for (let i = 0; i < 60; i++) {
    const d = subDays(now, i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    if (activeDates.has(key)) {
      currentDayStreak++;
    } else if (i > 0) {
      break;
    }
  }

  return {
    weeklyTotal: weeklyGym + weeklyOutdoor,
    weeklyGym,
    weeklyOutdoor,
    monthlyTotal: monthlyGym + monthlyOutdoor,
    monthlyGym,
    monthlyOutdoor,
    currentDayStreak,
  };
}

export function generateLocalCoachInsights(params: {
  sessions: WorkoutSession[];
  outdoor: OutdoorWorkout[];
  biometrics: BiometricLog[];
  unit: WeightUnit;
  weeklyGoal: number;
}): CoachAlert[] {
  const { sessions, outdoor, biometrics, unit, weeklyGoal } = params;
  const alerts: CoachAlert[] = [];

  const completed = [...sessions]
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (b.completed_at || b.started_at).localeCompare(a.completed_at || a.started_at));

  // 1. Sleep / Fatigue analysis
  const recentSleep = completed.slice(0, 5).map((s) => s.sleep_hours);
  if (recentSleep.length >= 2) {
    const avgSleep = recentSleep.reduce((a, b) => a + b, 0) / recentSleep.length;
    if (avgSleep < 6) {
      alerts.push({
        id: 'sleep-low',
        severity: 'critical',
        category: 'sleep',
        title: `Alerta de fatiga: ${avgSleep.toFixed(1)} hrs de sueño promedio`,
        description:
          'En tus últimas sesiones dormiste menos de 6 horas en promedio. Esto eleva el cortisol y reduce la fuerza máxima y la recuperación muscular.',
        action: 'Prioriza 7–8 horas hoy o reduce el volumen total en un 15–20% (descarga ligera).',
      });
    } else if (avgSleep < 7) {
      alerts.push({
        id: 'sleep-mid',
        severity: 'warning',
        category: 'sleep',
        title: `Recuperación moderada (${avgSleep.toFixed(1)} hrs promedio)`,
        description: 'Tu descanso está ligeramente por debajo del rango óptimo para hipertrofia.',
        action: 'Intenta adelantar tu hora de descanso 30–45 min antes de días pesados de pierna o espalda.',
      });
    } else {
      alerts.push({
        id: 'sleep-good',
        severity: 'positive',
        category: 'sleep',
        title: `Recuperación óptima: ${avgSleep.toFixed(1)} hrs promedio`,
        description:
          'Tus horas de sueño sostienen una excelente síntesis proteica y tolerancia al volumen de entrenamiento.',
      });
    }
  }

  // 2. Group exercise history to detect overload vs plateau (3 consecutive sessions without progress)
  const exerciseLogs = new Map<
    string,
    Array<{ date: string; maxWeightKg: number; topVolume: number; avgReps: number }>
  >();

  for (const s of [...completed].reverse()) {
    const perEx = new Map<string, { name: string; maxW: number; vol: number; reps: number[] }>();
    for (const st of s.sets) {
      if (!st.is_completed || st.is_skipped_exercise) continue;
      const cur = perEx.get(st.exercise_name) || {
        name: st.exercise_name,
        maxW: 0,
        vol: 0,
        reps: [],
      };
      if (st.weight_kg > cur.maxW) cur.maxW = st.weight_kg;
      cur.vol += st.weight_kg * st.reps;
      cur.reps.push(st.reps);
      perEx.set(st.exercise_name, cur);
    }

    for (const [name, data] of perEx.entries()) {
      const list = exerciseLogs.get(name) || [];
      list.push({
        date: s.completed_at || s.started_at,
        maxWeightKg: data.maxW,
        topVolume: data.vol,
        avgReps: data.reps.reduce((a, b) => a + b, 0) / data.reps.length,
      });
      exerciseLogs.set(name, list);
    }
  }

  let overloadFound = 0;
  let plateauFound = 0;
  for (const [name, entries] of exerciseLogs.entries()) {
    if (entries.length >= 3) {
      const last3 = entries.slice(-3);
      const progressed =
        last3[2].maxWeightKg > last3[0].maxWeightKg ||
        last3[2].topVolume > last3[0].topVolume * 1.03;

      if (!progressed && plateauFound < 2) {
        plateauFound++;
        const disp = kgToDisplay(last3[2].maxWeightKg, unit, unit === 'lbs' ? 0 : 1);
        alerts.push({
          id: `plateau-${name}`,
          severity: 'warning',
          category: 'plateau',
          title: `Posible estancamiento en ${name}`,
          description: `Llevas 3 sesiones consecutivas alrededor de ${disp} ${unit} sin superar peso máximo ni volumen efectivo.`,
          action:
            unit === 'lbs'
              ? 'Prueba micro-progresión (+2.5 lbs), añade 1 repetición por serie o aplica una semana de descarga.'
              : 'Prueba micro-progresión (+1.25 kg), añade 1 repetición por serie o revisa tu tiempo de descanso.',
        });
      } else if (progressed && last3[2].maxWeightKg > last3[0].maxWeightKg && overloadFound < 2) {
        overloadFound++;
        const gain = kgToDisplay(
          last3[2].maxWeightKg - last3[0].maxWeightKg,
          unit,
          unit === 'lbs' ? 0 : 1
        );
        alerts.push({
          id: `overload-${name}`,
          severity: 'positive',
          category: 'overload',
          title: `Sobrecarga progresiva en ${name}`,
          description: `Has incrementado +${gain} ${unit} en tus últimas 3 sesiones. Excelente adaptación neuromuscular.`,
        });
      }
    }
  }

  // 3. Weekly consistency check
  const now = new Date();
  const weeklyDone =
    completed.filter((s) =>
      isSameWeek(parseISO(s.completed_at || s.started_at), now, { weekStartsOn: 1 })
    ).length +
    outdoor.filter((o) =>
      isSameWeek(parseISO(`${o.performed_date}T12:00:00`), now, { weekStartsOn: 1 })
    ).length;

  if (weeklyDone >= weeklyGoal) {
    alerts.push({
      id: 'consistency-goal',
      severity: 'positive',
      category: 'consistency',
      title: `Meta semanal cumplida (${weeklyDone}/${weeklyGoal} sesiones)`,
      description: 'Mantienes una consistencia sobresaliente esta semana. Prioriza descanso activo y buena hidratación.',
    });
  } else {
    const remaining = weeklyGoal - weeklyDone;
    alerts.push({
      id: 'consistency-pending',
      severity: 'info',
      category: 'consistency',
      title: `Te faltan ${remaining} ${remaining === 1 ? 'sesión' : 'sesiones'} para tu meta semanal`,
      description: `Llevas ${weeklyDone} de ${weeklyGoal} entrenamientos planificados esta semana.`,
      action: 'Agenda tu próxima rutina o una caminata al aire libre para mantener tu racha.',
    });
  }

  // 4. Outdoor cardio insight
  if (outdoor.length > 0) {
    const recentOutdoor = outdoor.filter(
      (o) => differenceInCalendarDays(now, parseISO(`${o.performed_date}T12:00:00`)) <= 30
    );
    const totalKm = recentOutdoor.reduce((sum, o) => sum + o.distance_km, 0);
    const totalElev = recentOutdoor.reduce((sum, o) => sum + o.elevation_gain_m, 0);
    if (totalKm > 0) {
      alerts.push({
        id: 'outdoor-summary',
        severity: 'info',
        category: 'outdoor',
        title: `Cardio exterior (30 días): ${totalKm.toFixed(1)} km`,
        description: `Acumulaste ${totalElev.toLocaleString('es-ES')} m de elevación en ${recentOutdoor.length} salida(s). Excelente base aeróbica.`,
      });
    }
  }

  // 5. Biometric trend note
  if (biometrics.length >= 2) {
    const sorted = [...biometrics].sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
    const delta = computeBiometricDelta(sorted[0], sorted[1]);
    if (delta && Math.abs(delta.weightDiffKg) >= 0.3) {
      const dispDiff = kgToDisplay(Math.abs(delta.weightDiffKg), unit, 1);
      const direction = delta.weightDiffKg > 0 ? 'subiste' : 'bajaste';
      alerts.push({
        id: 'bio-trend',
        severity: 'info',
        category: 'consistency',
        title: `Tendencia mensual: ${direction} ${dispDiff} ${unit}`,
        description: `Variación de ${delta.weightDiffPct > 0 ? '+' : ''}${delta.weightDiffPct}% respecto al check-in anterior. Solo visible para ti.`,
      });
    }
  }

  return alerts;
}
