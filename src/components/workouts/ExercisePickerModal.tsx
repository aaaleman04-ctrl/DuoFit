'use client';

import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Badge, Button, Input, Modal } from '@/components/ui/primitives';
import { MUSCLE_GROUPS } from '@/lib/constants';
import type { Exercise, MuscleGroup } from '@/lib/types';
import { useAppStore } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/lib/utils';

export function ExercisePickerModal({
  open,
  onClose,
  onSelect,
  alreadySelectedIds = [],
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
  alreadySelectedIds?: string[];
}) {
  const exercises = useAppStore((s) => s.exercises);
  const addCustomExercise = useAppStore((s) => s.addCustomExercise);
  const pushToast = useToastStore((s) => s.push);

  const [group, setGroup] = useState<MuscleGroup | 'Todos'>('Todos');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState<MuscleGroup>('Pecho');
  const [customEq, setCustomEq] = useState('Mancuernas');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      const matchGroup = group === 'Todos' || ex.muscle_group === group;
      const matchSearch =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.muscle_group.toLowerCase().includes(q);
      return matchGroup && matchSearch;
    });
  }, [exercises, group, search]);

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const created = await addCustomExercise({
      name: customName,
      muscle_group: customGroup,
      equipment: customEq,
    });
    if (created) {
      pushToast({
        title: 'Ejercicio creado',
        description: `${created.name} agregado a tu biblioteca.`,
        type: 'success',
      });
      onSelect(created);
      setCustomName('');
      setCreating(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Biblioteca de Ejercicios"
      subtitle="Filtra por grupo muscular o crea un ejercicio personalizado."
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-soft)]" />
            <input
              type="text"
              placeholder="Buscar ejercicio o equipo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-input)] pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <Button
            size="sm"
            variant={creating ? 'primary' : 'secondary'}
            onClick={() => setCreating((v) => !v)}
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo</span>
          </Button>
        </div>

        {creating && (
          <form
            onSubmit={handleCreateCustom}
            className="space-y-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3.5"
          >
            <p className="text-xs font-bold text-[var(--accent-bright)]">
              Crear ejercicio personalizado
            </p>
            <Input
              id="custom-ex-name"
              placeholder="Ej. Remo T en Máquina"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={customGroup}
                onChange={(e) => setCustomGroup(e.target.value as MuscleGroup)}
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] px-3 text-sm text-[var(--text)]"
              >
                {MUSCLE_GROUPS.map((mg) => (
                  <option key={mg} value={mg}>
                    {mg}
                  </option>
                ))}
              </select>
              <Input
                id="custom-ex-eq"
                placeholder="Equipo (Barra, Polea...)"
                value={customEq}
                onChange={(e) => setCustomEq(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => setCreating(false)}>
                Cancelar
              </Button>
              <Button size="sm" type="submit">
                Guardar y agregar
              </Button>
            </div>
          </form>
        )}

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {(['Todos', ...MUSCLE_GROUPS] as Array<MuscleGroup | 'Todos'>).map((mg) => (
            <button
              key={mg}
              type="button"
              onClick={() => setGroup(mg)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                group === mg
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
              )}
            >
              {mg}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-[45dvh] overflow-y-auto pr-1">
          {filtered.map((ex) => {
            const added = alreadySelectedIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelect(ex)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-input)] p-3 text-left transition-all hover:border-[var(--accent)]/60 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text)] truncate">{ex.name}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Badge tone="accent">{ex.muscle_group}</Badge>
                    <Badge tone="neutral">{ex.equipment}</Badge>
                    {ex.is_custom && <Badge tone="warning">Personalizado</Badge>}
                  </div>
                </div>
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold',
                    added
                      ? 'bg-[var(--success-soft)] text-[var(--success)]'
                      : 'bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                  )}
                >
                  <Plus className="h-4 w-4" />
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              No se encontraron ejercicios con ese filtro.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
