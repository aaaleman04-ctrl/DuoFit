import { differenceInCalendarDays, parseISO } from 'date-fns';
import type {
  BiometricLog,
  DistanceUnit,
  OutdoorWorkout,
  Profile,
  WeightUnit,
  WorkoutSession,
} from './types';
import {
  formatDistance,
  formatDurationHuman,
  formatPace,
  formatVolume,
  kgToDisplay,
} from './utils';

export interface CoachReportPayload {
  periodDays: number;
  profile: Profile;
  biometrics: BiometricLog[];
  sessions: WorkoutSession[];
  outdoor: OutdoorWorkout[];
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
}

export function filterLastDays<T>(items: T[], getDate: (item: T) => string, days: number): T[] {
  const now = new Date();
  return items.filter((item) => {
    const raw = getDate(item);
    const d = parseISO(raw.includes('T') ? raw : `${raw}T12:00:00`);
    return differenceInCalendarDays(now, d) <= days;
  });
}

export function buildCoachMarkdownReport(payload: CoachReportPayload): string {
  const { periodDays, profile, biometrics, sessions, outdoor, weightUnit, distanceUnit } = payload;

  const recentBio = [...biometrics].sort((a, b) => b.recorded_at.localeCompare(a.recorded_at)).slice(0, 4);
  const recentSessions = filterLastDays(
    sessions.filter((s) => s.status === 'completed'),
    (s) => s.completed_at || s.started_at,
    periodDays
  ).sort((a, b) => (b.completed_at || b.started_at).localeCompare(a.completed_at || a.started_at));
  const recentOutdoor = filterLastDays(
    outdoor,
    (o) => o.performed_date,
    periodDays
  ).sort((a, b) => b.performed_date.localeCompare(a.performed_date));

  const avgSleep =
    recentSessions.length > 0
      ? (recentSessions.reduce((sum, s) => sum + s.sleep_hours, 0) / recentSessions.length).toFixed(1)
      : 'N/D';
  const totalVolumeKg = recentSessions.reduce((sum, s) => sum + s.total_volume_kg, 0);
  const totalOutdoorKm = recentOutdoor.reduce((sum, o) => sum + o.distance_km, 0);
  const totalElev = recentOutdoor.reduce((sum, o) => sum + o.elevation_gain_m, 0);

  const lines: string[] = [
    '# Auditoría de Entrenamiento — DuoFit AI Export',
    '',
    '## Instrucciones para el Coach IA',
    'Actúa como un entrenador personal certificado de fuerza, hipertrofia y acondicionamiento físico. Analiza los datos de los últimos ' +
      `${periodDays} días que presento abajo y entrégame:`,
    '1. Diagnóstico de progresión de fuerza y posibles estancamientos por ejercicio.',
    '2. Impacto real de mis horas de sueño sobre el volumen levantado y signos de fatiga.',
    '3. Evaluación de mi tendencia biométrica mensual (peso, IMC y % grasa estimado).',
    '4. Recomendaciones concretas de ajustes de volumen, cargas (+peso/reps) y descarga para las próximas 4 semanas.',
    '5. Sugerencia de cómo equilibrar las rutinas de gimnasio con las salidas de senderismo/cardio.',
    '',
    '## Perfil',
    `- Nombre: ${profile.full_name}`,
    `- Sexo: ${profile.gender === 'male' ? 'Masculino' : 'Femenino'}`,
    `- Meta semanal: ${profile.weekly_goal} sesiones/semana`,
    `- Período analizado: Últimos ${periodDays} días`,
    `- Unidades preferidas: ${weightUnit} / ${distanceUnit}`,
    '',
    '## Resumen Rápido',
    `- Sesiones de gimnasio completadas: ${recentSessions.length}`,
    `- Volumen total acumulado: ${formatVolume(totalVolumeKg, weightUnit)}`,
    `- Promedio de sueño previo a entrenar: ${avgSleep} hrs`,
    `- Actividades outdoor: ${recentOutdoor.length} (${formatDistance(totalOutdoorKm, distanceUnit)}, +${totalElev} m elevación)`,
    '',
    '## Historial Biométrico Mensual (Privado)',
  ];

  if (recentBio.length === 0) {
    lines.push('- Sin registros biométricos disponibles.');
  } else {
    lines.push('| Fecha | Peso | Altura | IMC | % Grasa Est. | Cintura | Pecho | Brazo | Pierna |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const b of recentBio) {
      const w = `${kgToDisplay(b.weight_kg, weightUnit, 1)} ${weightUnit}`;
      lines.push(
        `| ${b.recorded_at} | ${w} | ${b.height_cm} cm | ${b.bmi} | ${b.estimated_body_fat_pct ?? '-'}% | ${b.waist_cm ?? '-'} cm | ${b.chest_cm ?? '-'} cm | ${b.arm_cm ?? '-'} cm | ${b.thigh_cm ?? '-'} cm |`
      );
    }
  }

  lines.push('', `## Sesiones de Gimnasio (${recentSessions.length})`);
  if (recentSessions.length === 0) {
    lines.push('- Sin sesiones registradas en este período.');
  } else {
    for (const s of recentSessions) {
      const dateStr = (s.completed_at || s.started_at).slice(0, 10);
      lines.push(
        `### ${dateStr} — ${s.routine_name} (${formatDurationHuman(s.duration_seconds)}, ${s.completion_pct}% completado, sueño: ${s.sleep_hours}h, volumen: ${formatVolume(s.total_volume_kg, weightUnit)})`
      );
      const grouped = new Map<string, string[]>();
      for (const st of s.sets) {
        if (st.is_skipped_exercise) {
          grouped.set(st.exercise_name, ['OMITIDO']);
          continue;
        }
        if (!st.is_completed) continue;
        const w = kgToDisplay(st.weight_kg, weightUnit, weightUnit === 'lbs' ? 0 : 1);
        const list = grouped.get(st.exercise_name) || [];
        list.push(`${w}${weightUnit} x ${st.reps}${st.is_pr ? ' [PR]' : ''}`);
        grouped.set(st.exercise_name, list);
      }
      for (const [ex, sets] of grouped.entries()) {
        lines.push(`- **${ex}**: ${sets.join(', ')}`);
      }
      lines.push('');
    }
  }

  lines.push(`## Workouts Externos / Senderismo (${recentOutdoor.length})`);
  if (recentOutdoor.length === 0) {
    lines.push('- Sin salidas registradas en este período.');
  } else {
    for (const o of recentOutdoor) {
      lines.push(
        `- **${o.performed_date} | ${o.title}** (${o.activity_type}): ${formatDistance(o.distance_km, distanceUnit)}, ${formatDurationHuman(o.duration_seconds)}, +${o.elevation_gain_m} m elevación, ritmo ${formatPace(o.avg_pace_min_per_km, distanceUnit)}, ${o.active_calories} kcal activas${o.avg_heart_rate_bpm ? `, FC prom ${o.avg_heart_rate_bpm} bpm` : ''}`
      );
    }
  }

  return lines.join('\n');
}

export function buildCoachJsonReport(payload: CoachReportPayload): string {
  const { periodDays, profile, biometrics, sessions, outdoor, weightUnit, distanceUnit } = payload;

  const recentSessions = filterLastDays(
    sessions.filter((s) => s.status === 'completed'),
    (s) => s.completed_at || s.started_at,
    periodDays
  );
  const recentOutdoor = filterLastDays(outdoor, (o) => o.performed_date, periodDays);

  const report = {
    prompt: `Actúa como un Coach de fuerza e hipertrofia. Analiza este historial JSON de los últimos ${periodDays} días y entrega diagnóstico de progresión, estancamientos, impacto del sueño, evolución biométrica y plan de ajustes para las próximas 4 semanas.`,
    generated_at: new Date().toISOString(),
    period_days: periodDays,
    units: { weight: weightUnit, distance: distanceUnit },
    profile: {
      name: profile.full_name,
      gender: profile.gender,
      weekly_goal: profile.weekly_goal,
    },
    biometrics: [...biometrics]
      .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at))
      .slice(0, 6)
      .map((b) => ({
        date: b.recorded_at,
        weight: kgToDisplay(b.weight_kg, weightUnit, 1),
        weight_unit: weightUnit,
        height_cm: b.height_cm,
        bmi: b.bmi,
        estimated_body_fat_pct: b.estimated_body_fat_pct,
        waist_cm: b.waist_cm,
        chest_cm: b.chest_cm,
        arm_cm: b.arm_cm,
        thigh_cm: b.thigh_cm,
      })),
    workout_sessions: recentSessions.map((s) => ({
      date: (s.completed_at || s.started_at).slice(0, 10),
      routine: s.routine_name,
      duration_seconds: s.duration_seconds,
      sleep_hours: s.sleep_hours,
      completion_pct: s.completion_pct,
      total_volume: Math.round(kgToDisplay(s.total_volume_kg, weightUnit, 0)),
      sets: s.sets
        .filter((st) => st.is_completed || st.is_skipped_exercise)
        .map((st) => ({
          exercise: st.exercise_name,
          muscle_group: st.muscle_group,
          weight: kgToDisplay(st.weight_kg, weightUnit, 1),
          reps: st.reps,
          skipped: st.is_skipped_exercise,
          is_pr: st.is_pr,
        })),
    })),
    outdoor_workouts: recentOutdoor.map((o) => ({
      date: o.performed_date,
      type: o.activity_type,
      title: o.title,
      duration_seconds: o.duration_seconds,
      distance_km: o.distance_km,
      elevation_gain_m: o.elevation_gain_m,
      active_calories: o.active_calories,
      total_calories: o.total_calories,
      avg_pace_min_per_km: o.avg_pace_min_per_km,
      avg_heart_rate_bpm: o.avg_heart_rate_bpm,
      shared_duo: o.is_shared_duo,
    })),
  };

  return JSON.stringify(report, null, 2);
}
