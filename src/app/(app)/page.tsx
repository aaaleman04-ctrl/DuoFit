'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ChevronRight,
  Dumbbell,
  Flame,
  Lock,
  Mountain,
  Play,
  Scale,
  Sparkles,
  Trophy,
  Utensils,
} from 'lucide-react';
import { Badge, Button, Card, GenderAvatar, ProgressBar } from '@/components/ui/primitives';
import { PreStartSleepModal } from '@/components/workouts/PreStartSleepModal';
import {
  calculateStreakMetrics,
  computeBiometricDelta,
  generateLocalCoachInsights,
  isBiometricCheckInRequired,
} from '@/lib/calculations';
import { useAppStore, useCurrentProfile, usePartnerProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import { formatDateShort, formatWeight, kgToDisplay } from '@/lib/utils';
import type { MenstrualPhase, Routine } from '@/lib/types';

export default function DashboardPage() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const partner = usePartnerProfile();
  const routines = useAppStore((s) => s.routines);
  const sessions = useAppStore((s) => s.sessions);
  const outdoorWorkouts = useAppStore((s) => s.outdoorWorkouts);
  const biometrics = useAppStore((s) => s.biometrics);
  const milestones = useAppStore((s) => s.milestones);
  const profiles = useAppStore((s) => s.profiles);
  const startWorkout = useAppStore((s) => s.startWorkout);
  const pushToast = useToastStore((s) => s.push);

  const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);

  const myRoutines = useMemo(
    () => routines.filter((r) => r.user_id === profile?.id),
    [routines, profile?.id]
  );

  const mySessions = useMemo(
    () => sessions.filter((s) => s.user_id === profile?.id),
    [sessions, profile?.id]
  );

  const myOutdoor = useMemo(
    () => outdoorWorkouts.filter((o) => o.user_id === profile?.id),
    [outdoorWorkouts, profile?.id]
  );

  const myBiometrics = useMemo(
    () =>
      biometrics
        .filter((b) => b.user_id === profile?.id)
        .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at)),
    [biometrics, profile?.id]
  );

  const myStreak = useMemo(
    () => (profile ? calculateStreakMetrics(sessions, outdoorWorkouts, profile.id) : null),
    [sessions, outdoorWorkouts, profile]
  );

  const partnerStreak = useMemo(
    () => (partner ? calculateStreakMetrics(sessions, outdoorWorkouts, partner.id) : null),
    [sessions, outdoorWorkouts, partner]
  );

  const bioStatus = useMemo(() => isBiometricCheckInRequired(myBiometrics), [myBiometrics]);
  const bioDelta = useMemo(
    () => computeBiometricDelta(myBiometrics[0] || null, myBiometrics[1] || null),
    [myBiometrics]
  );

  const topCoachAlert = useMemo(() => {
    if (!profile) return null;
    const list = generateLocalCoachInsights({
      sessions: mySessions,
      outdoor: myOutdoor,
      biometrics: myBiometrics,
      unit: profile.preferred_weight_unit,
      weeklyGoal: profile.weekly_goal,
    });
    return list[0] || null;
  }, [profile, mySessions, myOutdoor, myBiometrics]);

  const recentMilestones = useMemo(
    () =>
      [...milestones]
        .sort((a, b) => b.achieved_at.localeCompare(a.achieved_at))
        .slice(0, 3),
    [milestones]
  );

  if (!profile) return null;

  const unit = profile.preferred_weight_unit;
  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Buenos días' : greetingHour < 19 ? 'Buenas tardes' : 'Buenas noches';

  const handleConfirmStart = (sleepHours: number, menstrualPhase?: MenstrualPhase | null) => {
    if (!selectedRoutine) return;
    const ok = startWorkout(selectedRoutine.id, sleepHours, menstrualPhase);
    setSelectedRoutine(null);
    if (ok) {
      router.push('/workout');
    } else {
      pushToast({
        title: 'No se pudo iniciar la rutina',
        description: 'Verifica que la rutina tenga al menos un ejercicio.',
        type: 'warning',
      });
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Greeting & Quick Action */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[var(--text-muted)]">{greeting}</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
            {profile.full_name}
          </h1>
        </div>
        <Link href="/outdoor">
          <Button variant="secondary" size="sm">
            <Mountain className="h-4 w-4 text-[var(--accent-bright)]" />
            <span>Outdoor</span>
          </Button>
        </Link>
      </div>

      {/* Friendly Duo Comparison Widget */}
      {myStreak && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[var(--accent-bright)]" />
              <h2 className="text-sm font-bold text-[var(--text)]">Constancia del Dúo</h2>
            </div>
            <Link
              href="/feed"
              className="flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-bright)]"
            >
              <span>Ver Feed</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GenderAvatar name={profile.full_name} gender={profile.gender} size="sm" />
                  <div>
                    <p className="text-xs font-bold text-[var(--text)]">{profile.full_name}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {myStreak.monthlyTotal} este mes
                    </p>
                  </div>
                </div>
                <p className="text-sm font-extrabold text-[var(--text)] tabular-nums">
                  {myStreak.weeklyTotal}/{profile.weekly_goal}
                </p>
              </div>
              <ProgressBar value={(myStreak.weeklyTotal / profile.weekly_goal) * 100} />
            </div>

            {partner && partnerStreak && (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GenderAvatar name={partner.full_name} gender={partner.gender} size="sm" />
                    <div>
                      <p className="text-xs font-bold text-[var(--text)]">{partner.full_name}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {partnerStreak.monthlyTotal} este mes
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-extrabold text-[var(--text)] tabular-nums">
                    {partnerStreak.weeklyTotal}/{partner.weekly_goal}
                  </p>
                </div>
                <ProgressBar
                  value={(partnerStreak.weeklyTotal / partner.weekly_goal) * 100}
                  barClassName="bg-[var(--partner)]"
                />
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Quick Start Routines */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text)]">Inicio Rápido en el Gym</h2>
          <Link
            href="/routines"
            className="text-xs font-semibold text-[var(--accent-bright)] hover:underline"
          >
            Gestionar ({myRoutines.length})
          </Link>
        </div>

        <div className="space-y-2.5">
          {myRoutines.slice(0, 3).map((rt) => (
            <Card
              key={rt.id}
              className="flex items-center justify-between gap-3 p-3.5 hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-bright)]">
                  <Dumbbell className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text)]">{rt.name}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {rt.exercises.length} ejercicios
                    {rt.target_days.length > 0 ? ` · ${rt.target_days.join(', ')}` : ''}
                  </p>
                </div>
              </div>
              <Button size="sm" onClick={() => setSelectedRoutine(rt)}>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Iniciar</span>
              </Button>
            </Card>
          ))}
          {myRoutines.length === 0 && (
            <Card className="p-5 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text)]">Crea tu primera rutina</p>
              <Link href="/routines">
                <Button size="sm">Ir a Rutinas</Button>
              </Link>
            </Card>
          )}
        </div>
      </section>

      {/* Private Biometric Snapshot + Coach Alert */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link href="/profile" className="block">
          <Card className="h-full p-4 space-y-2 hover:border-[var(--border-strong)] transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                <Scale className="h-4 w-4 text-[var(--accent-bright)]" />
                <span>Biometría Privada</span>
              </div>
              <Lock className="h-3.5 w-3.5 text-[var(--text-soft)]" />
            </div>
            {myBiometrics[0] ? (
              <>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-extrabold text-[var(--text)] tabular-nums">
                    {formatWeight(myBiometrics[0].weight_kg, unit)}
                  </p>
                  {bioDelta && (
                    <Badge tone={bioDelta.weightDiffKg <= 0 ? 'success' : 'accent'}>
                      {bioDelta.weightDiffKg > 0 ? '+' : ''}
                      {kgToDisplay(bioDelta.weightDiffKg, unit, 1)} {unit}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  IMC {myBiometrics[0].bmi} · Grasa est. {myBiometrics[0].estimated_body_fat_pct}% ·{' '}
                  {bioStatus.required
                    ? 'Check-in pendiente'
                    : `Al día (${formatDateShort(myBiometrics[0].recorded_at)})`}
                </p>
              </>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Registra tu primer control mensual.
              </p>
            )}
          </Card>
        </Link>

        <Link href="/coach" className="block">
          <Card className="h-full p-4 space-y-2 hover:border-[var(--border-strong)] transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                <Sparkles className="h-4 w-4 text-[var(--accent-bright)]" />
                <span>Coach IA</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--text-soft)]" />
            </div>
            {topCoachAlert ? (
              <>
                <p className="text-sm font-bold text-[var(--text)] leading-snug line-clamp-2">
                  {topCoachAlert.title}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                  {topCoachAlert.description}
                </p>
              </>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Completa sesiones para desbloquear análisis automático.
              </p>
            )}
          </Card>
        </Link>
      </div>

      {/* Recent Milestones Strip */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text)]">Últimos Hitos del Dúo</h2>
          <Link href="/feed" className="text-xs font-semibold text-[var(--accent-bright)]">
            Ver todos
          </Link>
        </div>
        <div className="space-y-2">
          {recentMilestones.map((ms) => {
            const author = profiles.find((p) => p.id === ms.user_id);
            return (
              <Link key={ms.id} href="/feed" className="block">
                <Card className="flex items-center gap-3 p-3 hover:border-[var(--border-strong)] transition-colors">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      ms.milestone_type === 'pr_broken'
                        ? 'bg-amber-500/15 text-amber-400'
                        : author?.gender === 'male'
                          ? 'bg-blue-500/15 text-sky-400'
                          : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {ms.milestone_type === 'pr_broken' ? (
                      <Trophy className="h-4 w-4" />
                    ) : ms.milestone_type === 'outdoor_completed' ? (
                      <Mountain className="h-4 w-4" />
                    ) : (
                      <Activity className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[var(--text)]">{ms.title}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {author?.full_name || 'Atleta'} · {formatDateShort(ms.achieved_at)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-soft)]" />
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Phase 2 Future Module Preview */}
      <Link href="/nutrition" className="block">
        <Card className="flex items-center justify-between gap-3 p-3.5 opacity-85 hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              <Utensils className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[var(--text)]">Nutrición y Macros</p>
                <Badge tone="neutral">Próximamente</Badge>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Fase 2: estructura de base de datos lista para registro diario.
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--text-soft)]" />
        </Card>
      </Link>

      <PreStartSleepModal
        routine={selectedRoutine}
        onClose={() => setSelectedRoutine(null)}
        onConfirm={handleConfirmStart}
      />
    </div>
  );
}
