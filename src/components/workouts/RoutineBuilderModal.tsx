'use client';

import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Input, Modal } from '@/components/ui/primitives';
import { DAYS_OF_WEEK } from '@/lib/constants';
import type { Exercise, Routine } from '@/lib/types';
import { useAppStore } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import { ExercisePickerModal } from './ExercisePickerModal';
import { cn } from '@/lib/utils';

interface DraftItem {
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  rest_seconds: number;
}

export function RoutineBuilderModal({
  open,
  onClose,
  editingRoutine,
}: {
  open: boolean;
  onClose: () => void;
  editingRoutine: Routine | null;
}) {
  const exercises = useAppStore((s) => s.exercises);
  const saveRoutine = useAppStore((s) => s.saveRoutine);
  const pushToast = useToastStore((s) => s.push);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetDays, setTargetDays] = useState<string[]>([]);
  const [isShared, setIsShared] = useState(true);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingRoutine) {
      setName(editingRoutine.name);
      setDescription(editingRoutine.description || '');
      setTargetDays(editingRoutine.target_days || []);
      setIsShared(editingRoutine.is_shared_template);
      const exMap = new Map(exercises.map((e) => [e.id, e]));
      setItems(
        [...editingRoutine.exercises]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((re) => {
            const ex = re.exercise || exMap.get(re.exercise_id);
            return {
              exercise_id: re.exercise_id,
              exercise_name: ex?.name || 'Ejercicio',
              muscle_group: ex?.muscle_group || 'General',
              target_sets: re.target_sets,
              target_reps_min: re.target_reps_min,
              target_reps_max: re.target_reps_max,
              rest_seconds: re.rest_seconds,
            };
          })
      );
    } else {
      setName('');
      setDescription('');
      setTargetDays([]);
      setIsShared(true);
      setItems([]);
    }
  }, [open, editingRoutine, exercises]);

  const toggleDay = (d: string) => {
    setTargetDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleAddExercise = (ex: Exercise) => {
    setItems((prev) => [
      ...prev,
      {
        exercise_id: ex.id,
        exercise_name: ex.name,
        muscle_group: ex.muscle_group,
        target_sets: 3,
        target_reps_min: 8,
        target_reps_max: 12,
        rest_seconds: 90,
      },
    ]);
    setPickerOpen(false);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [removed] = next.splice(idx, 1);
      next.splice(target, 0, removed);
      return next;
    });
  };

  const updateItem = (idx: number, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      pushToast({ title: 'Asigna un nombre a tu rutina', type: 'warning' });
      return;
    }
    if (items.length === 0) {
      pushToast({ title: 'Agrega al menos un ejercicio', type: 'warning' });
      return;
    }
    await saveRoutine({
      id: editingRoutine?.id,
      name,
      description,
      target_days: targetDays,
      is_shared_template: isShared,
      exercises: items.map((it) => ({
        exercise_id: it.exercise_id,
        target_sets: Math.max(1, it.target_sets),
        target_reps_min: Math.max(1, it.target_reps_min),
        target_reps_max: Math.max(it.target_reps_min, it.target_reps_max),
        rest_seconds: Math.max(30, it.rest_seconds),
      })),
    });
    pushToast({
      title: editingRoutine ? 'Rutina actualizada' : 'Rutina creada',
      description: `${name} con ${items.length} ejercicio(s) ordenados.`,
      type: 'success',
    });
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={editingRoutine ? 'Editar Rutina' : 'Nueva Rutina'}
        subtitle="Define la secuencia exacta, series y repeticiones objetivo."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            id="rt-name"
            label="Nombre de la rutina *"
            placeholder="Ej. Día de Brazos, Pecho y Espalda"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Input
            id="rt-desc"
            label="Enfoque o notas (opcional)"
            placeholder="Ej. Hipertrofia controlada con énfasis excéntrico"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[var(--text-muted)]">
              Días sugeridos
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DAYS_OF_WEEK.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={cn(
                    'h-9 min-w-[44px] rounded-xl border px-2.5 text-xs font-bold transition-all cursor-pointer',
                    targetDays.includes(d)
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsShared((v) => !v)}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl border p-3 text-left transition-all cursor-pointer',
              isShared
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]'
                : 'border-[var(--border)] bg-[var(--bg-input)]'
            )}
          >
            <div className="flex items-center gap-2.5">
              <Share2
                className={cn(
                  'h-4 w-4',
                  isShared ? 'text-[var(--accent-bright)]' : 'text-[var(--text-soft)]'
                )}
              />
              <div>
                <p className="text-xs font-bold text-[var(--text)]">
                  Compartir como plantilla con mi compañero
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Podrá clonar esta rutina en su propio perfil sin alterar la tuya.
                </p>
              </div>
            </div>
            <Badge tone={isShared ? 'accent' : 'neutral'}>
              {isShared ? 'Activa' : 'Privada'}
            </Badge>
          </button>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[var(--text-muted)]">
                Secuencia de ejercicios ({items.length})
              </p>
              <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                <span>Agregar ejercicio</span>
              </Button>
            </div>

            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-6 text-center">
                <p className="text-xs text-[var(--text-muted)]">
                  Aún no hay ejercicios. Usa el botón para elegir de la biblioteca o crear uno propio.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((it, idx) => (
                  <div
                    key={`${it.exercise_id}-${idx}`}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--bg-input)] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[11px] font-extrabold text-[var(--accent-bright)] tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--text)]">
                            {it.exercise_name}
                          </p>
                          <p className="text-[10px] text-[var(--text-soft)]">{it.muscle_group}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Subir orden"
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 1)}
                          disabled={idx === items.length - 1}
                          aria-label="Bajar orden"
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Quitar ejercicio"
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--danger-soft)] text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-soft)]">
                          Series
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={it.target_sets}
                          onChange={(e) =>
                            updateItem(idx, { target_sets: Number(e.target.value) || 1 })
                          }
                          className="mt-0.5 h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-center text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-soft)]">
                          Reps mín
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={it.target_reps_min}
                          onChange={(e) =>
                            updateItem(idx, { target_reps_min: Number(e.target.value) || 1 })
                          }
                          className="mt-0.5 h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-center text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-soft)]">
                          Reps máx
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={it.target_reps_max}
                          onChange={(e) =>
                            updateItem(idx, { target_reps_max: Number(e.target.value) || 1 })
                          }
                          className="mt-0.5 h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-center text-xs font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-soft)]">
                          Desc (s)
                        </label>
                        <input
                          type="number"
                          min={30}
                          max={300}
                          step={15}
                          value={it.rest_seconds}
                          onChange={(e) =>
                            updateItem(idx, { rest_seconds: Number(e.target.value) || 60 })
                          }
                          className="mt-0.5 h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-center text-xs font-bold tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1">
              {editingRoutine ? 'Guardar cambios' : 'Crear Rutina'}
            </Button>
          </div>
        </form>
      </Modal>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleAddExercise}
        alreadySelectedIds={items.map((i) => i.exercise_id)}
      />
    </>
  );
}
