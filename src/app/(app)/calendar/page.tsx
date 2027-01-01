'use client';

import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import {
  ArrowLeftRight,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Moon,
  Mountain,
  Trophy,
} from 'lucide-react';
import { Badge, Card, Modal } from '@/components/ui/primitives';
import {
  BiometricTrendChart,
  CyclePhasePerformanceChart,
  OutdoorElevationChart,
  SleepVolumeCorrelationChart,
  StrengthProgressionChart,
} from '@/components/charts/AnalyticsCharts';
import { MENSTRUAL_PHASE_LABELS } from '@/lib/constants';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import {
  cn,
  formatDateLong,
  formatDistance,
  formatDurationHuman,
  formatPace,
  formatVolume,
  formatWeight,
} from '@/lib/utils';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function CalendarAnalyticsPage() {
  const profile = useCurrentProfile();
  const sessions = useAppStore((s) => s.sessions);
  const outdoorWorkouts = useAppStore((s) => s.outdoorWorkouts);
  const biometrics = useAppStore((s) => s.biometrics);

  const [view, setView] = useState<'calendar' | 'analytics'>('calendar');
  const [monthCursor, setMonthCursor] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const mySessions = useMemo(
    () => sessions.filter((s) => s.user_id === profile?.id && s.status === 'completed'),
    [sessions, profile?.id]
  );

  const myOutdoor = useMemo(
    () => outdoorWorkouts.filter((o) => o.user_id === profile?.id),
    [outdoorWorkouts, profile?.id]
  );

  const myBiometrics = useMemo(
    () => biometrics.filter((b) => b.user_id === profile?.id),
    [biometrics, profile?.id]
  );

  const activityByDate = useMemo(() => {
    const map = new Map<
      string,
      { gym: typeof mySessions; outdoor: typeof myOutdoor }
    >();
    for (const s of mySessions) {
      const key = (s.completed_at || s.started_at).slice(0, 10);
      const entry = map.get(key) || { gym: [], outdoor: [] };
      entry.gym.push(s);
      map.set(key, entry);
    }
    for (const o of myOutdoor) {
      const key = o.performed_date;
      const entry = map.get(key) || { gym: [], outdoor: [] };
      entry.outdoor.push(o);
      map.set(key, entry);
    }
    return map;
  }, [mySessions, myOutdoor]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [monthCursor]);

  const monthStats = useMemo(() => {
    const gymCount = mySessions.filter((s) =>
      isSameMonth(new Date(s.completed_at || s.started_at), monthCursor)
    ).length;
    const outdoorCount = myOutdoor.filter((o) =>
      isSameMonth(new Date(`${o.performed_date}T12:00:00`), monthCursor)
    ).length;
    return { gymCount, outdoorCount };
  }, [mySessions, myOutdoor, monthCursor]);

  const selectedEntry = selectedDay ? activityByDate.get(selectedDay) : null;

  if (!profile) return null;

  const weightUnit = profile.preferred_weight_unit;
  const distanceUnit = profile.preferred_distance_unit;

  return (
    <div className="space-y-4 animate-fade-up">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          Calendario y Progreso
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Días coloreados con detalle completo y analíticas visuales.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
        <button
          type="button"
          onClick={() => setView('calendar')}
          className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            view === 'calendar'
              ? 'bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm'
              : 'text-[var(--text-muted)]'
          }`}
        >
          Calendario Mensual
        </button>
        <button
          type="button"
          onClick={() => setView('analytics')}
          className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            view === 'analytics'
              ? 'bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm'
              : 'text-[var(--text-muted)]'
          }`}
        >
          Estadísticas y Gráficas
        </button>
      </div>

      {view === 'calendar' ? (
        <div className="space-y-4">
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => setMonthCursor((d) => subMonths(d, 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="text-center">
                <p className="text-sm font-extrabold capitalize text-[var(--text)]">
                  {format(monthCursor, 'MMMM yyyy', { locale: es })}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {monthStats.gymCount} gym · {monthStats.outdoorCount} outdoor
                </p>
              </div>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => setMonthCursor((d) => addMonths(d, 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {WEEKDAYS.map((w) => (
                <span key={w} className="text-[10px] font-bold uppercase text-[var(--text-soft)]">
                  {w}
                </span>
              ))}

              {calendarDays.map((day) => {
                const key = format(day, 'yyyy-MM-dd');
                const entry = activityByDate.get(key);
                const hasGym = Boolean(entry && entry.gym.length > 0);
                const hasOutdoor = Boolean(entry && entry.outdoor.length > 0);
                const inMonth = isSameMonth(day, monthCursor);
                const today = isToday(day);

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!hasGym && !hasOutdoor}
                    onClick={() => setSelectedDay(key)}
                    className={cn(
                      'relative flex h-11 flex-col items-center justify-center rounded-2xl text-xs font-bold transition-all tabular-nums',
                      !inMonth && 'opacity-30',
                      hasGym
                        ? 'bg-[var(--accent)] text-white shadow-sm cursor-pointer active:scale-95'
                        : hasOutdoor
                          ? 'bg-[var(--accent-soft)] border border-[var(--accent)]/50 text-[var(--accent-bright)] cursor-pointer active:scale-95'
                          : 'bg-[var(--bg-input)] text-[var(--text-muted)] cursor-default',
                      today && !hasGym && 'ring-2 ring-[var(--accent-ring)]'
                    )}
                  >
                    <span>{format(day, 'd')}</span>
                    {(hasGym || hasOutdoor) && (
                      <span className="mt-0.5 flex gap-0.5">
                        {hasGym && <span className="h-1 w-1 rounded-full bg-white" />}
                        {hasOutdoor && (
                          <span
                            className={cn(
                              'h-1 w-1 rounded-full',
                              hasGym ? 'bg-amber-300' : 'bg-[var(--accent-bright)]'
                            )}
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[var(--accent)]" />
                Gym
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full border border-[var(--accent)] bg-[var(--accent-soft)]" />
                Outdoor
              </span>
            </div>
          </Card>

          <p className="text-center text-xs text-[var(--text-soft)]">
            Toca cualquier día coloreado para ver el detalle completo de tu jornada.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <BiometricTrendChart logs={myBiometrics} unit={weightUnit} />
          <StrengthProgressionChart sessions={mySessions} unit={weightUnit} />
          {profile.gender === 'female' && (
            <CyclePhasePerformanceChart sessions={mySessions} unit={weightUnit} />
          )}
          <SleepVolumeCorrelationChart sessions={mySessions} unit={weightUnit} />
          <OutdoorElevationChart outdoor={myOutdoor} distanceUnit={distanceUnit} />
        </div>
      )}

      {/* Day Detail Modal */}
      <Modal
        open={Boolean(selectedDay && selectedEntry)}
        onClose={() => setSelectedDay(null)}
        title={selectedDay ? formatDateLong(selectedDay) : ''}
        subtitle="Detalle completo de entrenamiento y actividad"
        maxWidth="max-w-lg"
      >
        {selectedEntry && (
          <div className="space-y-4">
            {selectedEntry.gym.map((s) => {
              const grouped = new Map<string, typeof s.sets>();
              for (const st of s.sets) {
                const list = grouped.get(st.exercise_name) || [];
                list.push(st);
                grouped.set(st.exercise_name, list);
              }

              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg-input)] p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Dumbbell className="h-4 w-4 text-[var(--accent-bright)]" />
                      <h3 className="text-sm font-extrabold text-[var(--text)]">{s.routine_name}</h3>
                      {s.menstrual_phase && profile.gender === 'female' && (
                        <Badge tone="partner">
                          <CalendarHeart className="h-3 w-3" />
                          {MENSTRUAL_PHASE_LABELS[s.menstrual_phase]}
                        </Badge>
                      )}
                    </div>
                    <Badge tone="accent">{s.completion_pct}%</Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-2">
                      <p className="text-[var(--text-soft)]">Tiempo</p>
                      <p className="font-bold text-[var(--text)] tabular-nums">
                        {formatDurationHuman(s.duration_seconds)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-2">
                      <p className="text-[var(--text-soft)]">Volumen</p>
                      <p className="font-bold text-[var(--text)] tabular-nums">
                        {formatVolume(s.total_volume_kg, weightUnit)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-2">
                      <p className="text-[var(--text-soft)] inline-flex items-center gap-1">
                        <Moon className="h-3 w-3" />
                        Sueño
                      </p>
                      <p className="font-bold text-[var(--text)] tabular-nums">
                        {s.sleep_hours.toFixed(1)}h
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {Array.from(grouped.entries()).map(([exName, sets]) => {
                      const skipped = sets.some((st) => st.is_skipped_exercise);
                      const hasPr = sets.some((st) => st.is_pr);
                      const substituted = sets.some((st) => st.is_substituted);
                      return (
                        <div
                          key={exName}
                          className="flex items-start justify-between gap-2 border-b border-[var(--border)]/60 pb-1.5 text-xs last:border-0 last:pb-0"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="truncate font-semibold text-[var(--text)]">{exName}</span>
                            {substituted && (
                              <span
                                title="Ejercicio sustituido en esta sesión"
                                className="inline-flex items-center text-[var(--warning)] shrink-0"
                              >
                                <ArrowLeftRight className="h-3 w-3" />
                              </span>
                            )}
                            {hasPr && <Trophy className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                          </div>
                          <span className="shrink-0 text-right text-[11px] text-[var(--text-muted)] tabular-nums">
                            {skipped
                              ? 'Omitido'
                              : sets
                                  .filter((st) => st.is_completed)
                                  .map((st) => `${formatWeight(st.weight_kg, weightUnit, false)}x${st.reps}`)
                                  .join(', ')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {selectedEntry.outdoor.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-input)] p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <Mountain className="h-4 w-4 text-[var(--accent-bright)]" />
                  <h3 className="text-sm font-extrabold text-[var(--text)]">{o.title}</h3>
                </div>
                <p className="text-xs text-[var(--text-muted)] tabular-nums">
                  {formatDistance(o.distance_km, distanceUnit)} · {formatDurationHuman(o.duration_seconds)} · +{o.elevation_gain_m} m · {formatPace(o.avg_pace_min_per_km, distanceUnit)} · {o.active_calories} kcal
                </p>
                {o.route_notes && (
                  <p className="text-xs text-[var(--text-soft)]">{o.route_notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
