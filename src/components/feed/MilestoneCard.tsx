'use client';

import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Dumbbell,
  Flame,
  Hand,
  MessageCircle,
  Mountain,
  Radio,
  Send,
  Trophy,
} from 'lucide-react';
import { Badge, Card, GenderAvatar } from '@/components/ui/primitives';
import { REACTION_OPTIONS } from '@/lib/constants';
import type { ActivityMilestone, MilestoneInteraction, Profile, ReactionCode } from '@/lib/types';
import { cn, formatDateTime } from '@/lib/utils';

const REACTION_ICONS: Record<ReactionCode, typeof Flame> = {
  applause: Hand,
  flame: Flame,
  trophy: Trophy,
  biceps: Dumbbell,
};

const MILESTONE_META = {
  workout_completed: { label: 'Rutina Completada', icon: CheckCircle2 },
  pr_broken: { label: 'Récord Personal', icon: Trophy },
  weekly_streak: { label: 'Racha Semanal', icon: Flame },
  outdoor_completed: { label: 'Outdoor', icon: Mountain },
  training_now: { label: 'En Vivo', icon: Radio },
};

export function MilestoneCard({
  milestone,
  author,
  currentUserId,
  profiles,
  interactions,
  onToggleReaction,
  onAddComment,
}: {
  milestone: ActivityMilestone;
  author: Profile | undefined;
  currentUserId: string;
  profiles: Profile[];
  interactions: MilestoneInteraction[];
  onToggleReaction: (milestoneId: string, code: ReactionCode) => void;
  onAddComment: (milestoneId: string, text: string) => void;
}) {
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(
    interactions.some((i) => i.interaction_type === 'comment')
  );

  const meta = MILESTONE_META[milestone.milestone_type];
  const MetaIcon = meta.icon;
  const isMale = author?.gender === 'male';

  const reactions = interactions.filter((i) => i.interaction_type === 'reaction');
  const comments = interactions.filter((i) => i.interaction_type === 'comment');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(milestone.id, commentText.trim());
    setCommentText('');
    setShowComments(true);
  };

  return (
    <Card className="p-4 space-y-3.5 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <GenderAvatar
            name={author?.full_name || 'Atleta'}
            gender={author?.gender || 'male'}
            size="md"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-[var(--text)] truncate">
                {author?.full_name || 'Compañero'}
              </p>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                  isMale
                    ? 'bg-blue-500/15 text-sky-400'
                    : 'bg-rose-500/15 text-rose-400'
                )}
              >
                <MetaIcon className="h-3 w-3" />
                {meta.label}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--text-soft)]">
              {formatDateTime(milestone.achieved_at)}
            </p>
          </div>
        </div>
        {milestone.milestone_type === 'pr_broken' && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Award className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-3">
        <p className="text-sm font-bold text-[var(--text)] leading-snug">{milestone.title}</p>
        {milestone.subtitle && (
          <p className="mt-1 text-xs text-[var(--text-muted)]">{milestone.subtitle}</p>
        )}
      </div>

      {/* Quick Lucide Reactions */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {REACTION_OPTIONS.map(({ code, label }) => {
            const Icon = REACTION_ICONS[code];
            const count = reactions.filter((r) => r.reaction_code === code).length;
            const active = reactions.some(
              (r) => r.reaction_code === code && r.user_id === currentUserId
            );
            return (
              <button
                key={code}
                type="button"
                title={label}
                onClick={() => onToggleReaction(milestone.id, code)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-bold transition-all cursor-pointer active:scale-95',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                    : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {count > 0 && <span className="tabular-nums">{count}</span>}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span className="tabular-nums">{comments.length}</span>
        </button>
      </div>

      {showComments && (
        <div className="space-y-2.5 border-t border-[var(--border)] pt-3">
          {comments.map((c) => {
            const commenter = profiles.find((p) => p.id === c.user_id);
            return (
              <div key={c.id} className="flex items-start gap-2.5">
                <GenderAvatar
                  name={commenter?.full_name || 'A'}
                  gender={commenter?.gender || 'male'}
                  size="sm"
                />
                <div className="min-w-0 flex-1 rounded-xl bg-[var(--bg-subtle)] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-[var(--text)]">
                      {commenter?.full_name || 'Compañero'}
                    </span>
                    <Badge tone={commenter?.gender === 'male' ? 'accent' : 'partner'}>
                      {formatDateTime(c.created_at).split(',')[0]}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)] leading-snug">
                    {c.comment_text}
                  </p>
                </div>
              </div>
            );
          })}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Deja un mensaje de ánimo..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={280}
              className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] px-3 text-xs text-[var(--text)] placeholder:text-[var(--text-soft)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Enviar comentario"
              disabled={!commentText.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </Card>
  );
}
