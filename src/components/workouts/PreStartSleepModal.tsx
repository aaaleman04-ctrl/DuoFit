'use client';

import { useState } from 'react';
import { Moon, Play } from 'lucide-react';
import { Button, Modal } from '@/components/ui/primitives';
import type { Routine } from '@/lib/types';

export function PreStartSleepModal({
  routine,
  onClose,
  onConfirm,
}: {
  routine: Routine | null;
  onClose: () => void;
  onConfirm: (sleepHours: number) => void;
}) {
  const [sleepHours, setSleepHours] = useState(7.5);

  if (!routine) return null;

  const qualityLabel =
    sleepHours < 6
      ? 'Recuperación baja — modera cargas si sientes fatiga'
      : sleepHours < 7
        ? 'Recuperación aceptable — buen enfoque técnico'
        : 'Recuperación óptima — excelente día para progresar';

  return (
    <Modal
      open={Boolean(routine)}
      onClose={onClose}
      title="Check-in de Recuperación"
      subtitle={`Antes de iniciar "${routine.name}"`}
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-bright)]">
            <Moon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--text)]">
              ¿Cuántas horas dormiste anoche?
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Vincularemos este dato a tu sesión para correlacionarlo con tu rendimiento.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-center">
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setSleepHours((v) => Math.max(2, Math.round((v - 0.5) * 10) / 10))}
              className="h-11 w-11 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-lg font-bold text-[var(--text)] cursor-pointer"
            >
              -
            </button>
            <div>
              <p className="text-4xl font-extrabold text-[var(--text)] tabular-nums">
                {sleepHours.toFixed(1)}
                <span className="ml-1 text-base font-semibold text-[var(--text-muted)]">hrs</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSleepHours((v) => Math.min(12, Math.round((v + 0.5) * 10) / 10))}
              className="h-11 w-11 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-lg font-bold text-[var(--text)] cursor-pointer"
            >
              +
            </button>
          </div>

          <input
            type="range"
            min={3}
            max={11}
            step={0.5}
            value={sleepHours}
            onChange={(e) => setSleepHours(Number(e.target.value))}
            className="accent-slider"
          />

          <p className="text-xs font-medium text-[var(--accent-bright)]">{qualityLabel}</p>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="lg" className="flex-1" onClick={() => onConfirm(sleepHours)}>
            <Play className="h-4 w-4 fill-current" />
            <span>Iniciar Rutina</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
