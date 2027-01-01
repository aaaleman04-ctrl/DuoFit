'use client';

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/primitives';
import { MENSTRUAL_PHASES } from '@/lib/constants';
import type {
  BiometricLog,
  DistanceUnit,
  MenstrualPhase,
  OutdoorWorkout,
  WeightUnit,
  WorkoutSession,
} from '@/lib/types';
import { formatDateShort, kgToDisplay, kmToDisplay } from '@/lib/utils';

const tooltipStyle = {
  backgroundColor: 'var(--bg-elevated)',
  border: '1px solid var(--border-strong)',
  borderRadius: '12px',
  fontSize: '12px',
  color: 'var(--text)',
};

export function BiometricTrendChart({
  logs,
  unit,
}: {
  logs: BiometricLog[];
  unit: WeightUnit;
}) {
  const data = useMemo(
    () =>
      [...logs]
        .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
        .map((l) => ({
          date: formatDateShort(l.recorded_at),
          peso: kgToDisplay(l.weight_kg, unit, 1),
          imc: l.bmi,
          grasa: l.estimated_body_fat_pct ?? 0,
        })),
    [logs, unit]
  );

  if (data.length === 0) {
    return (
      <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
        Aún no hay registros biométricos para graficar.
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-[var(--text)]">Evolución de Peso ({unit}) y Grasa (%)</h3>
        <p className="text-[11px] text-[var(--text-muted)]">Historial estrictamente privado</p>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="left" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="peso"
              name={`Peso (${unit})`}
              stroke="var(--accent)"
              fill="var(--accent-soft)"
              strokeWidth={2.5}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="grasa"
              name="% Grasa Est."
              stroke="var(--accent-bright)"
              strokeWidth={2}
              dot={{ r: 4, fill: 'var(--accent-bright)' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function StrengthProgressionChart({
  sessions,
  unit,
}: {
  sessions: WorkoutSession[];
  unit: WeightUnit;
}) {
  const exerciseNames = useMemo(() => {
    const set = new Set<string>();
    sessions
      .filter((s) => s.status === 'completed')
      .forEach((s) =>
        s.sets.forEach((st) => {
          if (st.is_completed && !st.is_skipped_exercise) set.add(st.exercise_name);
        })
      );
    return Array.from(set).sort();
  }, [sessions]);

  const [selected, setSelected] = useState<string>(exerciseNames[0] || '');
  const activeEx = exerciseNames.includes(selected) ? selected : exerciseNames[0] || '';

  const data = useMemo(() => {
    if (!activeEx) return [];
    const points: Array<{ date: string; maxPeso: number; volumen: number }> = [];
    const ordered = [...sessions]
      .filter((s) => s.status === 'completed')
      .sort((a, b) => (a.completed_at || a.started_at).localeCompare(b.completed_at || b.started_at));

    for (const s of ordered) {
      const sets = s.sets.filter(
        (st) => st.exercise_name === activeEx && st.is_completed && !st.is_skipped_exercise
      );
      if (sets.length === 0) continue;
      const maxKg = Math.max(...sets.map((st) => st.weight_kg));
      const volKg = sets.reduce((sum, st) => sum + st.weight_kg * st.reps, 0);
      points.push({
        date: formatDateShort(s.completed_at || s.started_at),
        maxPeso: kgToDisplay(maxKg, unit, 1),
        volumen: Math.round(kgToDisplay(volKg, unit, 0)),
      });
    }
    return points;
  }, [sessions, activeEx, unit]);

  if (exerciseNames.length === 0) {
    return (
      <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
        Completa entrenamientos para analizar tu progresión de fuerza por ejercicio.
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--text)]">Progresión de Fuerza</h3>
          <p className="text-[11px] text-[var(--text-muted)]">Peso máximo y volumen por sesión</p>
        </div>
        <select
          value={activeEx}
          onChange={(e) => setSelected(e.target.value)}
          className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] px-3 text-xs font-semibold text-[var(--text)]"
        >
          {exerciseNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="left" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar
              yAxisId="right"
              dataKey="volumen"
              name={`Volumen (${unit})`}
              fill="var(--accent-soft)"
              radius={[6, 6, 0, 0]}
              barSize={24}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="maxPeso"
              name={`Peso máx (${unit})`}
              stroke="var(--accent-bright)"
              strokeWidth={2.5}
              dot={{ r: 4, fill: 'var(--accent-bright)' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function SleepVolumeCorrelationChart({
  sessions,
  unit,
}: {
  sessions: WorkoutSession[];
  unit: WeightUnit;
}) {
  const data = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.status === 'completed')
        .sort((a, b) => (a.completed_at || a.started_at).localeCompare(b.completed_at || b.started_at))
        .slice(-8)
        .map((s) => ({
          date: formatDateShort(s.completed_at || s.started_at),
          sueno: s.sleep_hours,
          volumen: Math.round(kgToDisplay(s.total_volume_kg, unit, 0)),
        })),
    [sessions, unit]
  );

  if (data.length === 0) return null;

  return (
    <Card className="p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-[var(--text)]">Sueño vs Volumen Levantado</h3>
        <p className="text-[11px] text-[var(--text-muted)]">
          Visualiza cómo impacta tu descanso en el rendimiento total
        </p>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="left" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 12]} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar
              yAxisId="right"
              dataKey="volumen"
              name={`Volumen (${unit})`}
              fill="var(--accent)"
              opacity={0.75}
              radius={[6, 6, 0, 0]}
              barSize={20}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="sueno"
              name="Horas de sueño"
              stroke="var(--success)"
              strokeWidth={2.5}
              dot={{ r: 4, fill: 'var(--success)' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function OutdoorElevationChart({
  outdoor,
  distanceUnit,
}: {
  outdoor: OutdoorWorkout[];
  distanceUnit: DistanceUnit;
}) {
  const data = useMemo(
    () =>
      [...outdoor]
        .sort((a, b) => a.performed_date.localeCompare(b.performed_date))
        .map((o) => ({
          date: formatDateShort(o.performed_date),
          distancia: kmToDisplay(o.distance_km, distanceUnit, 2),
          elevacion: o.elevation_gain_m,
        })),
    [outdoor, distanceUnit]
  );

  const totalDist = outdoor.reduce((s, o) => s + o.distance_km, 0);
  const totalElev = outdoor.reduce((s, o) => s + o.elevation_gain_m, 0);

  if (data.length === 0) return null;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--text)]">Senderismo y Outdoor</h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Acumulado: {kmToDisplay(totalDist, distanceUnit, 1)} {distanceUnit} · +{totalElev} m elevación
          </p>
        </div>
      </div>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar
              dataKey="distancia"
              name={`Distancia (${distanceUnit})`}
              fill="var(--accent-bright)"
              radius={[6, 6, 0, 0]}
              barSize={26}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function CyclePhasePerformanceChart({
  sessions,
  unit,
}: {
  sessions: WorkoutSession[];
  unit: WeightUnit;
}) {
  const data = useMemo(() => {
    const map = new Map<
      MenstrualPhase,
      { volumesKg: number[]; completions: number[]; count: number }
    >();
    for (const p of MENSTRUAL_PHASES) {
      map.set(p.value, { volumesKg: [], completions: [], count: 0 });
    }
    for (const s of sessions) {
      if (s.status !== 'completed' || !s.menstrual_phase) continue;
      const bucket = map.get(s.menstrual_phase);
      if (!bucket) continue;
      bucket.volumesKg.push(s.total_volume_kg);
      bucket.completions.push(s.completion_pct);
      bucket.count += 1;
    }

    return MENSTRUAL_PHASES.map((p) => {
      const b = map.get(p.value)!;
      const avgVolKg =
        b.count > 0 ? b.volumesKg.reduce((a, c) => a + c, 0) / b.count : 0;
      const avgComp =
        b.count > 0 ? b.completions.reduce((a, c) => a + c, 0) / b.count : 0;
      return {
        phase: p.shortLabel,
        volumenPromedio: Math.round(kgToDisplay(avgVolKg, unit, 0)),
        cumplimientoPct: Math.round(avgComp),
        sesiones: b.count,
      };
    });
  }, [sessions, unit]);

  const totalTagged = data.reduce((sum, d) => sum + d.sesiones, 0);

  return (
    <Card className="p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-[var(--text)]">
          Rendimiento y Fuerza por Fase del Ciclo
        </h3>
        <p className="text-[11px] text-[var(--text-muted)]">
          Volumen promedio ({unit}) y cumplimiento de rutina según la fase registrada
        </p>
      </div>

      {totalTagged === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-5 text-center text-xs text-[var(--text-muted)]">
          Selecciona tu fase del ciclo al iniciar tus próximas rutinas para ver cómo varía tu fuerza durante el mes.
        </div>
      ) : (
        <>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="phase" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-soft)', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  yAxisId="left"
                  dataKey="volumenPromedio"
                  name={`Vol. prom (${unit})`}
                  fill="var(--accent)"
                  radius={[6, 6, 0, 0]}
                  barSize={26}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumplimientoPct"
                  name="% Cumplimiento"
                  stroke="var(--accent-bright)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: 'var(--accent-bright)' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {data.map((item) => (
              <div key={item.phase} className="rounded-xl bg-[var(--bg-input)] p-2">
                <p className="text-[10px] font-semibold text-[var(--text-soft)] truncate">
                  {item.phase}
                </p>
                <p className="text-xs font-extrabold text-[var(--text)] tabular-nums">
                  {item.sesiones} {item.sesiones === 1 ? 'ses.' : 'ses.'}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
