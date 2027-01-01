'use client';

import { useEffect, useState } from 'react';
import { CalendarHeart, Moon, Play } from 'lucide-react';
import { Button, Modal } from '@/components/ui/primitives';
import { MENSTRUAL_PHASES } from '@/lib/constants';
import { useCurrentProfile } from '@/store/useAppStore';
import type { MenstrualPhase, Routine } from '@/lib/types';
import { cn } from '@/lib/utils';

export function PreStartSleepModal({
  routine,
  onClose,
  onConfirm,
}: {
  routine: Routine | null;
  onClose: () => void;
  onConfirm: (sleepHours: number, menstrualPhase?: MenstrualPhase | null) => void;
}) {
  const profile = useCurrentProfile();
  const [sleepHours, setSleepHours] = useState(7.5);
  const [menstrualPhase, setMenstrualPhase] = useState<MenstrualPhase | null>(null);

  const isFemale = profile?.gender === 'female';

  useEffect(() => {
    if (routine) {
      setSleepHours(7.5);
      setMenstrualPhase(null);
    }
  }, [routine]);

  if (!routine) return null;

  const qualityLabel =
    sleepHours < 6
      ? 'Recuperación baja — modera cargas si sientes fatiga'
      : sleepHours < 7
        ? 'Recuperación aceptable — buen enfoque técnico'
        : 'Recuperación óptima — excelente día para progresar';

  const selectedPhaseMeta = MENSTRUAL_PHASES.find((p) => p.value === menstrualPhase);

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

        {/* Exclusivo Perfil Femenino: selector de 1 toque para fase del ciclo */}
        {isFemale && (
          <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
            <div className="flex items-center gap-2">
              <CalendarHeart className="h-4 w-4 text-[var(--accent-bright)]" />
              <p className="text-sm font-bold text-[var(--text)]">
                ¿En qué fase de tu ciclo estás hoy?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MENSTRUAL_PHASES.map((phase) => {
                const active = menstrualPhase === phase.value;
                return (
                  <button
                    key={phase.value}
                    type="button"
                    onClick={() =>
                      setMenstrualPhase((prev) => (prev === phase.value ? null : phase.value))
                    }
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer active:scale-[0.98]',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                        : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                    )}
                  >
                    <p className="text-xs font-bold leading-tight">{phase.label}</p>
                    <p className="mt-0.5 text-[10px] opacity-80 leading-tight">{phase.hint}</p>
                  </button>
                );
              })}
            </div>
            {selectedPhaseMeta && (
              <p className="text-[11px] font-medium text-[var(--accent-bright)]">
                Fase registrada: {selectedPhaseMeta.label} — se comparará en tus estadísticas.
              </p>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            size="lg"
            className="flex-1"
            onClick={() => onConfirm(sleepHours, isFemale ? menstrualPhase : null)}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Iniciar Rutina</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
