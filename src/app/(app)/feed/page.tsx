'use client';

import { useMemo, useState } from 'react';
import { Flame, Lock, Radio, Target, Trophy } from 'lucide-react';
import { Badge, Button, Card, GenderAvatar, ProgressBar } from '@/components/ui/primitives';
import { MilestoneCard } from '@/components/feed/MilestoneCard';
import { calculateStreakMetrics } from '@/lib/calculations';
import { useAppStore, useCurrentProfile, usePartnerProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { MilestoneType } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function FeedPage() {
  const profile = useCurrentProfile();
  const partner = usePartnerProfile();
  const profiles = useAppStore((s) => s.profiles);
  const sessions = useAppStore((s) => s.sessions);
  const outdoorWorkouts = useAppStore((s) => s.outdoorWorkouts);
  const milestones = useAppStore((s) => s.milestones);
  const interactions = useAppStore((s) => s.interactions);
  const toggleReaction = useAppStore((s) => s.toggleReaction);
  const addComment = useAppStore((s) => s.addComment);
  const publishTrainingNowStatus = useAppStore((s) => s.publishTrainingNowStatus);
  const pushToast = useToastStore((s) => s.push);

  const [filter, setFilter] = useState<MilestoneType | 'all'>('all');
  const [postingStatus, setPostingStatus] = useState(false);

  const filtered = useMemo(
    () =>
      [...milestones]
        .filter((m) => filter === 'all' || m.milestone_type === filter)
        .sort((a, b) => b.achieved_at.localeCompare(a.achieved_at)),
    [milestones, filter]
  );

  const myStats = useMemo(
    () => (profile ? calculateStreakMetrics(sessions, outdoorWorkouts, profile.id) : null),
    [sessions, outdoorWorkouts, profile]
  );
  const partnerStats = useMemo(
    () => (partner ? calculateStreakMetrics(sessions, outdoorWorkouts, partner.id) : null),
    [sessions, outdoorWorkouts, partner]
  );

  if (!profile) return null;

  const duoWeeklyTotal = (myStats?.weeklyTotal || 0) + (partnerStats?.weeklyTotal || 0);
  const duoWeeklyGoal = profile.weekly_goal + (partner?.weekly_goal || 0);
  const duoWeeklyPct = duoWeeklyGoal > 0 ? Math.round((duoWeeklyTotal / duoWeeklyGoal) * 100) : 0;

  const handleTrainingNow = async () => {
    setPostingStatus(true);
    const created = await publishTrainingNowStatus();
    setPostingStatus(false);
    if (created) {
      pushToast({
        title: 'Aviso publicado en el Duo Feed',
        description: `${partner?.full_name || 'Tu compañero'} verá que estás entrenando ahora.`,
        type: 'success',
      });
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
            Gym Duo Feed
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Espacio privado entre ambos para celebrar constancia y récords.
          </p>
        </div>
        <Badge tone="neutral">
          <Lock className="h-3 w-3" />
          Sin biometría
        </Badge>
      </div>

      {/* Meta Semanal Dúo + Quick "Estoy entrenando" Action */}
      <Card className="p-4 space-y-3 border-[var(--accent)]/35 bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--accent-soft)]">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-bright)]">
              <Target className="h-4 w-4" />
              <span>Meta Semanal Dúo</span>
            </div>
            <p className="text-2xl font-extrabold text-[var(--text)] tabular-nums">
              {duoWeeklyTotal}
              <span className="ml-1 text-sm font-semibold text-[var(--text-muted)]">
                / {duoWeeklyGoal} sesiones
              </span>
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {duoWeeklyPct >= 100
                ? 'Objetivo conjunto superado esta semana.'
                : `Progreso conjunto: ${duoWeeklyPct}% completado esta semana.`}
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => void handleTrainingNow()}
            disabled={postingStatus}
            className="shrink-0"
          >
            <Radio className="h-3.5 w-3.5" />
            <span>{postingStatus ? 'Publicando...' : 'Estoy entrenando'}</span>
          </Button>
        </div>
        <ProgressBar value={duoWeeklyPct} />
      </Card>

      {/* Friendly Weekly Comparison */}
      {myStats && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text)]">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span>Comparativa Amistosa</span>
            </div>
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">Esta semana / Mes</span>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <GenderAvatar name={profile.full_name} gender={profile.gender} size="sm" />
                  <span className="font-bold text-[var(--text)]">{profile.full_name}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="inline-flex items-center gap-1 font-extrabold text-[var(--accent-bright)]">
                    <Flame className="h-3.5 w-3.5" />
                    {myStats.weeklyTotal}/{profile.weekly_goal}
                  </span>
                  <span className="text-[11px] text-[var(--text-soft)]">
                    ({myStats.monthlyTotal} mes)
                  </span>
                </div>
              </div>
              <ProgressBar value={(myStats.weeklyTotal / profile.weekly_goal) * 100} />
            </div>

            {partner && partnerStats && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <GenderAvatar name={partner.full_name} gender={partner.gender} size="sm" />
                    <span className="font-bold text-[var(--text)]">{partner.full_name}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-extrabold text-[var(--partner)]">
                      <Flame className="h-3.5 w-3.5" />
                      {partnerStats.weeklyTotal}/{partner.weekly_goal}
                    </span>
                    <span className="text-[11px] text-[var(--text-soft)]">
                      ({partnerStats.monthlyTotal} mes)
                    </span>
                  </div>
                </div>
                <ProgressBar
                  value={(partnerStats.weeklyTotal / partner.weekly_goal) * 100}
                  barClassName="bg-[var(--partner)]"
                />
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {[
          { key: 'all', label: 'Todos' },
          { key: 'training_now', label: 'En Vivo' },
          { key: 'pr_broken', label: 'PRs' },
          { key: 'workout_completed', label: 'Rutinas' },
          { key: 'outdoor_completed', label: 'Outdoor' },
          { key: 'weekly_streak', label: 'Rachas' },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key as MilestoneType | 'all')}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
              filter === f.key
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Milestone Feed Cards */}
      <div className="space-y-3">
        {filtered.map((ms) => (
          <MilestoneCard
            key={ms.id}
            milestone={ms}
            author={profiles.find((p) => p.id === ms.user_id)}
            currentUserId={profile.id}
            profiles={profiles}
            interactions={interactions.filter((i) => i.milestone_id === ms.id)}
            onToggleReaction={(id, code) => void toggleReaction(id, code)}
            onAddComment={(id, text) => void addComment(id, text)}
          />
        ))}
        {filtered.length === 0 && (
          <Card className="p-8 text-center text-xs text-[var(--text-muted)]">
            No hay hitos registrados en esta categoría todavía.
          </Card>
        )}
      </div>
    </div>
  );
}
