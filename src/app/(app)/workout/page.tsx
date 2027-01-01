'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowLeftRight,
  CalendarHeart,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Flag,
  Moon,
  Plus,
  SkipForward,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { Badge, Button, Card, ProgressBar } from '@/components/ui/primitives';
import { ExercisePickerModal } from '@/components/workouts/ExercisePickerModal';
import { MENSTRUAL_PHASE_LABELS, REST_PRESETS } from '@/lib/constants';
import { getExerciseHistoryReference } from '@/lib/calculations';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import {
  cn,
  formatDuration,
  formatDurationHuman,
  formatVolume,
  formatWeight,
} from '@/lib/utils';

type WakeLockSentinelLike = {
  release: () => Promise<void>;
};

export default function WorkoutPlayerPage() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const lastSummary = useAppStore((s) => s.lastSummary);
  const sessions = useAppStore((s) => s.sessions);

  const updateActiveSet = useAppStore((s) => s.updateActiveSet);
  const substituteActiveExercise = useAppStore((s) => s.substituteActiveExercise);
  const addSetToActiveExercise = useAppStore((s) => s.addSetToActiveExercise);
  const removeSetFromActiveExercise = useAppStore((s) => s.removeSetFromActiveExercise);
  const setActiveExerciseIndex = useAppStore((s) => s.setActiveExerciseIndex);
  const completeActiveExercise = useAppStore((s) => s.completeActiveExercise);
  const skipActiveExercise = useAppStore((s) => s.skipActiveExercise);
  const startRestTimer = useAppStore((s) => s.startRestTimer);
  const clearRestTimer = useAppStore((s) => s.clearRestTimer);
  const discardActiveWorkout = useAppStore((s) => s.discardActiveWorkout);
  const finishActiveWorkout = useAppStore((s) => s.finishActiveWorkout);
  const clearLastSummary = useAppStore((s) => s.clearLastSummary);
  const pushToast = useToastStore((s) => s.push);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [restRemaining, setRestRemaining] = useState(0);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [substituteOpen, setSubstituteOpen] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  // Global workout timer
  useEffect(() => {
    if (!activeWorkout) return;
    const calc = () =>
      Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000));
    setElapsedSec(calc());
    const id = setInterval(() => setElapsedSec(calc()), 1000);
    return () => clearInterval(id);
  }, [activeWorkout]);

  // Rest timer countdown (backed by ISO end timestamp so backgrounding iOS/Android doesn't drift)
  useEffect(() => {
    if (!activeWorkout?.rest_timer_end_at) {
      setRestRemaining(0);
      return;
    }
    const calc = () =>
      Math.max(
        0,
        Math.ceil((new Date(activeWorkout.rest_timer_end_at!).getTime() - Date.now()) / 1000)
      );
    setRestRemaining(calc());
    const id = setInterval(() => {
      const left = calc();
      setRestRemaining(left);
      if (left <= 0) {
        clearRestTimer();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate?.([180, 80, 180]);
        }
        pushToast({ title: 'Descanso finalizado', description: 'Listo para la siguiente serie.', type: 'info' });
      }
    }, 500);
    return () => clearInterval(id);
  }, [activeWorkout?.rest_timer_end_at, clearRestTimer, pushToast]);

  // Screen Wake Lock API while workout timer is running
  useEffect(() => {
    if (!activeWorkout) return;
    let mounted = true;
    const requestLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        };
        if (nav.wakeLock && document.visibilityState === 'visible') {
          const sentinel = await nav.wakeLock.request('screen');
          if (mounted) {
            wakeLockRef.current = sentinel;
            setWakeLockActive(true);
          }
        }
      } catch {
        setWakeLockActive(false);
      }
    };
    void requestLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') void requestLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      mounted = false;
      document.removeEventListener('visibilitychange', onVis);
      void wakeLockRef.current?.release().catch(() => undefined);
    };
  }, [activeWorkout]);

  const userSessions = useMemo(
    () => sessions.filter((s) => s.user_id === profile?.id),
    [sessions, profile?.id]
  );

  const currentIdx = activeWorkout?.current_exercise_index ?? 0;
  const currentEx = activeWorkout?.exercises[currentIdx] || null;
  const nextEx = activeWorkout?.exercises[currentIdx + 1] || null;

  const historyRef = useMemo(() => {
    if (!currentEx || !activeWorkout) return null;
    return getExerciseHistoryReference(
      userSessions,
      currentEx.exercise_id,
      currentEx.target_reps_max,
      activeWorkout.weight_unit
    );
  }, [userSessions, currentEx, activeWorkout]);

  // Post-Workout Summary Screen
  if (!activeWorkout && lastSummary && profile) {
    const { session, new_prs, weekly_count } = lastSummary;
    const unit = profile.preferred_weight_unit;

    return (
      <div className="min-h-dvh px-4 py-8 space-y-5 animate-fade-up">
        <div className="text-center space-y-3 pt-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--success-soft)] text-[var(--success)]">
            <Trophy className="h-8 w-8" />
          </div>
          <div>
            <Badge tone="success">Sesión guardada y publicada en Duo Feed</Badge>
            <h1 className="mt-2 text-2xl font-extrabold text-[var(--text)]">
              Entrenamiento Completado
            </h1>
            <p className="text-sm text-[var(--text-muted)]">{session.routine_name}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-[11px] font-semibold text-[var(--text-muted)]">Tiempo total</p>
            <p className="mt-1 text-xl font-extrabold text-[var(--text)] tabular-nums">
              {formatDurationHuman(session.duration_seconds)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-semibold text-[var(--text-muted)]">Rutina completada</p>
            <p className="mt-1 text-xl font-extrabold text-[var(--accent-bright)] tabular-nums">
              {session.completion_pct}%
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-semibold text-[var(--text-muted)]">Volumen levantado</p>
            <p className="mt-1 text-xl font-extrabold text-[var(--text)] tabular-nums">
              {formatVolume(session.total_volume_kg, unit)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-semibold text-[var(--text-muted)]">Sueño previo</p>
            <p className="mt-1 text-xl font-extrabold text-[var(--text)] tabular-nums">
              {session.sleep_hours.toFixed(1)} hrs
            </p>
          </Card>
        </div>

        {new_prs.length > 0 && (
          <Card className="p-4 space-y-2.5 border-amber-500/40 bg-amber-500/10">
            <div className="flex items-center gap-2 text-amber-400">
              <Trophy className="h-4 w-4" />
              <p className="text-xs font-extrabold uppercase tracking-wider">
                Récords Personales Batidos ({new_prs.length})
              </p>
            </div>
            {new_prs.map((pr, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text)]">{pr.exercise_name}</span>
                <span className="font-extrabold text-amber-400 tabular-nums">
                  {formatWeight(pr.weight_kg, unit)} x {pr.reps}
                </span>
              </div>
            ))}
          </Card>
        )}

        <Card className="flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-bold text-[var(--text)]">Racha semanal</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Llevas {weekly_count} sesión(es) en los últimos 7 días.
            </p>
          </div>
          <Badge tone="accent">{weekly_count}/{profile.weekly_goal}</Badge>
        </Card>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => {
              clearLastSummary();
              router.push('/feed');
            }}
          >
            Ver Duo Feed
          </Button>
          <Button
            size="lg"
            onClick={() => {
              clearLastSummary();
              router.push('/');
            }}
          >
            Ir al Inicio
          </Button>
        </div>
      </div>
    );
  }

  if (!activeWorkout || !currentEx || !profile) {
    return (
      <div className="flex min-h-[75dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--accent-soft)] text-[var(--accent-bright)]">
          <Dumbbell className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-extrabold text-[var(--text)]">
            No hay entrenamiento activo
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Elige una de tus rutinas para iniciar el modo Workout Player con cronómetro y guía.
          </p>
        </div>
        <Link href="/routines">
          <Button size="lg">Elegir Rutina</Button>
        </Link>
      </div>
    );
  }

  const completedCount = activeWorkout.exercises.filter((e) => e.status === 'completed').length;
  const skippedCount = activeWorkout.exercises.filter((e) => e.status === 'skipped').length;
  const totalEx = activeWorkout.exercises.length;
  const progressPct = Math.round((completedCount / Math.max(1, totalEx)) * 100);
  const unit = activeWorkout.weight_unit;

  const handleFinish = async () => {
    setFinishing(true);
    await finishActiveWorkout();
    setFinishing(false);
    pushToast({
      title: '¡Entrenamiento guardado!',
      description: 'Se publicó automáticamente en tu Duo Feed.',
      type: 'success',
    });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] pb-32">
      {/* Sticky Active Player Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-xl px-4 pb-3 pt-safe">
        <div className="flex items-center justify-between gap-2 py-2">
          <button
            type="button"
            onClick={() => router.push('/')}
            aria-label="Minimizar entrenamiento"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="text-center min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[var(--text)]">
              {activeWorkout.routine_name}
            </p>
            <div className="mt-0.5 flex items-center justify-center gap-2 text-[11px] font-bold text-[var(--accent-bright)] tabular-nums">
              <Timer className="h-3.5 w-3.5" />
              <span>{formatDuration(elapsedSec)}</span>
              <span className="text-[var(--text-soft)]">·</span>
              <Moon className="h-3 w-3 text-[var(--text-soft)]" />
              <span className="text-[var(--text-muted)]">{activeWorkout.sleep_hours}h</span>
            </div>
          </div>

          <Button
            size="sm"
            variant="danger"
            onClick={handleFinish}
            disabled={finishing}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Fin</span>
          </Button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-[var(--text-muted)]">
              {progressPct}% completado ({completedCount}/{totalEx}
              {skippedCount > 0 ? `, ${skippedCount} omitido${skippedCount > 1 ? 's' : ''}` : ''})
            </span>
            <span className="text-[var(--text-soft)]">
              {wakeLockActive ? 'Pantalla activa' : 'Modo normal'}
            </span>
          </div>
          <ProgressBar value={progressPct} />
        </div>

        {/* Horizontal Exercise Dots */}
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {activeWorkout.exercises.map((ex, i) => (
            <button
              key={ex.routine_exercise_id}
              type="button"
              onClick={() => setActiveExerciseIndex(i)}
              className={cn(
                'flex h-8 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold transition-all cursor-pointer tabular-nums',
                i === currentIdx
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : ex.status === 'completed'
                    ? 'border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--success)]'
                    : ex.status === 'skipped'
                      ? 'border-[var(--warning)]/40 bg-[var(--warning-soft)] text-[var(--warning)]'
                      : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
              )}
            >
              <span>{i + 1}</span>
              {ex.status === 'completed' && <Check className="h-3 w-3" />}
            </button>
          ))}
        </div>
      </header>

      {/* Main Current Exercise Panel */}
      <div className="flex-1 space-y-4 px-4 pt-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="accent">{currentEx.muscle_group}</Badge>
              <Badge tone="neutral">{currentEx.equipment}</Badge>
              <Badge tone="neutral">
                Obj: {currentEx.target_sets} x {currentEx.target_reps_min}–{currentEx.target_reps_max}
              </Badge>
              {currentEx.is_substituted && <Badge tone="warning">Sustituido</Badge>}
              {currentEx.status === 'skipped' && <Badge tone="warning">Omitido</Badge>}
              {currentEx.status === 'completed' && <Badge tone="success">Completado</Badge>}
              {activeWorkout.menstrual_phase && profile.gender === 'female' && (
                <Badge tone="partner">
                  <CalendarHeart className="h-3 w-3" />
                  {MENSTRUAL_PHASE_LABELS[activeWorkout.menstrual_phase]}
                </Badge>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSubstituteOpen(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 text-[11px] font-bold text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent-bright)] transition-colors cursor-pointer"
              title="Sustituir solo en esta sesión"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Sustituir</span>
            </button>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              {currentEx.exercise_name}
            </h1>
            {currentEx.is_substituted && currentEx.original_exercise_name && (
              <p className="mt-0.5 text-[11px] text-[var(--text-soft)]">
                Reemplaza a {currentEx.original_exercise_name} solo hoy (rutina base intacta)
              </p>
            )}
          </div>

          {/* Historical Reference + Smart Coach Suggestion */}
          <div className="space-y-1.5">
            {historyRef ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-bright)] shrink-0" />
                <span>{historyRef.summary_text}</span>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-soft)]">
                Primera vez que registras este ejercicio. Establece tu marca base hoy.
              </p>
            )}

            {historyRef?.coach_suggestion && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs font-bold text-[var(--accent-bright)]">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{historyRef.coach_suggestion}</span>
              </div>
            )}
          </div>
        </div>

        {/* Live Sets Table */}
        <Card className="p-3 space-y-2.5">
          <div className="grid grid-cols-[36px_1fr_1fr_48px_32px] gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-soft)]">
            <span>Set</span>
            <span className="text-center">Peso ({unit})</span>
            <span className="text-center">Reps</span>
            <span className="text-center">OK</span>
            <span />
          </div>

          {currentEx.sets.map((st, sIdx) => (
            <div
              key={st.id}
              className={cn(
                'grid grid-cols-[36px_1fr_1fr_48px_32px] items-center gap-2 rounded-xl p-1.5 transition-colors',
                st.is_completed ? 'bg-[var(--success-soft)]' : 'bg-[var(--bg-input)]'
              )}
            >
              <span className="text-center text-xs font-extrabold text-[var(--text-muted)] tabular-nums">
                {st.set_number}
              </span>
              <input
                type="number"
                step={unit === 'lbs' ? '2.5' : '1.25'}
                inputMode="decimal"
                placeholder="0"
                value={st.weight_display}
                onChange={(e) =>
                  updateActiveSet(currentIdx, sIdx, { weight_display: e.target.value })
                }
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-center text-base font-bold text-[var(--text)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
              />
              <input
                type="number"
                inputMode="numeric"
                placeholder="0"
                value={st.reps}
                onChange={(e) =>
                  updateActiveSet(currentIdx, sIdx, { reps: e.target.value })
                }
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-center text-base font-bold text-[var(--text)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                aria-label={`Marcar serie ${st.set_number}`}
                onClick={() => {
                  const next = !st.is_completed;
                  updateActiveSet(currentIdx, sIdx, { is_completed: next });
                  if (next) {
                    startRestTimer(currentEx.rest_seconds || 90);
                  }
                }}
                className={cn(
                  'flex h-11 w-12 items-center justify-center rounded-xl border transition-all cursor-pointer active:scale-95',
                  st.is_completed
                    ? 'border-[var(--success)] bg-[var(--success)] text-white'
                    : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-soft)]'
                )}
              >
                <Check className="h-5 w-5" strokeWidth={2.8} />
              </button>
              <button
                type="button"
                aria-label="Eliminar serie"
                disabled={currentEx.sets.length <= 1}
                onClick={() => removeSetFromActiveExercise(currentIdx, sIdx)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-soft)] hover:text-[var(--danger)] disabled:opacity-25 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}

          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => addSetToActiveExercise(currentIdx)}
          >
            <Plus className="h-4 w-4" />
            <span>Añadir serie</span>
          </Button>
        </Card>

        {/* Quick Rest Timer */}
        <Card className="p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
              <Timer className="h-4 w-4 text-[var(--accent-bright)]" />
              <span>Temporizador de Descanso</span>
            </div>
            {restRemaining > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold text-[var(--accent-bright)] tabular-nums">
                  {formatDuration(restRemaining)}
                </span>
                <button
                  type="button"
                  onClick={clearRestTimer}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
          {restRemaining > 0 && (
            <ProgressBar
              value={(restRemaining / Math.max(1, activeWorkout.rest_timer_duration)) * 100}
            />
          )}
          <div className="grid grid-cols-4 gap-2">
            {REST_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startRestTimer(sec)}
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer tabular-nums"
              >
                {sec}s
              </button>
            ))}
          </div>
        </Card>

        {/* Next Exercise Preview */}
        {nextEx && (
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-soft)]">
                Siguiente ejercicio
              </p>
              <p className="truncate text-xs font-bold text-[var(--text)]">
                {nextEx.exercise_name}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--text-soft)] shrink-0" />
          </div>
        )}

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => {
              discardActiveWorkout();
              router.push('/');
            }}
            className="text-xs font-semibold text-[var(--text-soft)] hover:text-[var(--danger)] cursor-pointer"
          >
            Descartar sesión en curso
          </button>
        </div>
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-xl px-4 pt-3 pb-safe">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <Button
            variant="secondary"
            size="lg"
            className="px-4"
            onClick={() => {
              skipActiveExercise(currentIdx);
              pushToast({
                title: 'Ejercicio omitido',
                description: `${currentEx.exercise_name} quedó registrado como omitido.`,
                type: 'warning',
              });
            }}
          >
            <SkipForward className="h-4 w-4" />
            <span>Omitir</span>
          </Button>

          <Button
            size="lg"
            className="flex-1"
            onClick={() => {
              completeActiveExercise(currentIdx);
              const remaining = activeWorkout.exercises.filter(
                (ex, i) => i !== currentIdx && ex.status === 'pending'
              );
              if (remaining.length === 0) {
                void handleFinish();
              }
            }}
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>
              {currentIdx === totalEx - 1 &&
              activeWorkout.exercises.every((e, i) => i === currentIdx || e.status !== 'pending')
                ? 'Finalizar Rutina'
                : 'Completar Ejercicio'}
            </span>
          </Button>
        </div>
      </div>

      <ExercisePickerModal
        open={substituteOpen}
        onClose={() => setSubstituteOpen(false)}
        alreadySelectedIds={[currentEx.exercise_id]}
        onSelect={(ex) => {
          substituteActiveExercise(currentIdx, ex);
          setSubstituteOpen(false);
          pushToast({
            title: 'Ejercicio sustituido solo para hoy',
            description: `Ahora ejecutando ${ex.name}. Tu rutina base no fue modificada.`,
            type: 'info',
          });
        }}
      />
    </div>
  );
}
