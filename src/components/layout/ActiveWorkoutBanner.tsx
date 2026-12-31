'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Timer } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatDuration } from '@/lib/utils';

export function ActiveWorkoutBanner() {
  const pathname = usePathname();
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!activeWorkout) return;
    const calc = () =>
      Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000));
    setElapsed(calc());
    const id = setInterval(() => setElapsed(calc()), 1000);
    return () => clearInterval(id);
  }, [activeWorkout]);

  if (!activeWorkout || pathname === '/workout') return null;

  const done = activeWorkout.exercises.filter((e) => e.status === 'completed').length;
  const pct = Math.round((done / Math.max(1, activeWorkout.exercises.length)) * 100);

  return (
    <Link
      href="/workout"
      className="fixed bottom-20 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[var(--accent)]/50 bg-[var(--accent)] px-4 py-3 text-white shadow-xl animate-fade-up"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
          <Timer className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold leading-tight">
            {activeWorkout.routine_name}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-white/85 tabular-nums">
            {formatDuration(elapsed)} · {pct}% completado
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1 text-xs font-bold shrink-0">
        <span>Continuar</span>
        <ChevronRight className="h-4 w-4" />
      </div>
    </Link>
  );
}
