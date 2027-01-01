'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Copy,
  Download,
  Dumbbell,
  Pencil,
  Play,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { RoutineBuilderModal } from '@/components/workouts/RoutineBuilderModal';
import { PreStartSleepModal } from '@/components/workouts/PreStartSleepModal';
import { ExercisePickerModal } from '@/components/workouts/ExercisePickerModal';
import { useAppStore, useCurrentProfile, usePartnerProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { MenstrualPhase, Routine } from '@/lib/types';

export default function RoutinesPage() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const partner = usePartnerProfile();
  const routines = useAppStore((s) => s.routines);
  const exercises = useAppStore((s) => s.exercises);
  const duplicateRoutine = useAppStore((s) => s.duplicateRoutine);
  const deleteRoutine = useAppStore((s) => s.deleteRoutine);
  const clonePartnerRoutine = useAppStore((s) => s.clonePartnerRoutine);
  const startWorkout = useAppStore((s) => s.startWorkout);
  const pushToast = useToastStore((s) => s.push);

  const [tab, setTab] = useState<'mine' | 'partner'>('mine');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editing, setEditing] = useState<Routine | null>(null);
  const [startTarget, setStartTarget] = useState<Routine | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const myRoutines = useMemo(
    () => routines.filter((r) => r.user_id === profile?.id),
    [routines, profile?.id]
  );

  const partnerSharedRoutines = useMemo(
    () =>
      routines.filter(
        (r) => r.user_id !== profile?.id && r.is_shared_template
      ),
    [routines, profile?.id]
  );

  const exMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const handleOpenCreate = () => {
    setEditing(null);
    setBuilderOpen(true);
  };

  const handleEdit = (rt: Routine) => {
    setEditing(rt);
    setBuilderOpen(true);
  };

  const handleDuplicate = async (rt: Routine) => {
    await duplicateRoutine(rt.id);
    pushToast({ title: 'Rutina duplicada', description: `Se creó una copia de ${rt.name}.`, type: 'success' });
  };

  const handleDelete = async (rt: Routine) => {
    await deleteRoutine(rt.id);
    pushToast({ title: 'Rutina eliminada', description: rt.name, type: 'info' });
  };

  const handleClone = async (rt: Routine) => {
    await clonePartnerRoutine(rt.id);
    setTab('mine');
    pushToast({
      title: 'Plantilla clonada',
      description: `"${rt.name}" ahora está en tus rutinas.`,
      type: 'success',
    });
  };

  const handleConfirmStart = (sleepHours: number, menstrualPhase?: MenstrualPhase | null) => {
    if (!startTarget) return;
    const ok = startWorkout(startTarget.id, sleepHours, menstrualPhase);
    setStartTarget(null);
    if (ok) {
      router.push('/workout');
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">Rutinas</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Orden exacto de ejecución, series objetivo y biblioteca ({exercises.length} ejercicios).
          </p>
        </div>
        <Button size="sm" onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          <span>Nueva</span>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              tab === 'mine'
                ? 'bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Mis Rutinas ({myRoutines.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('partner')}
            className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              tab === 'partner'
                ? 'bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            De {partner?.full_name || 'Dúo'} ({partnerSharedRoutines.length})
          </button>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setLibraryOpen(true)}>
          <Dumbbell className="h-4 w-4" />
          <span className="hidden sm:inline">Biblioteca</span>
        </Button>
      </div>

      {tab === 'mine' ? (
        <div className="space-y-3">
          {myRoutines.map((rt) => (
            <Card key={rt.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-extrabold text-[var(--text)]">{rt.name}</h2>
                    {rt.is_shared_template && (
                      <Badge tone="accent">
                        <Share2 className="h-3 w-3" />
                        Compartida
                      </Badge>
                    )}
                  </div>
                  {rt.description && (
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{rt.description}</p>
                  )}
                  {rt.target_days.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {rt.target_days.map((d) => (
                        <Badge key={d} tone="neutral">
                          {d}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <Button size="sm" onClick={() => setStartTarget(rt)}>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Iniciar</span>
                </Button>
              </div>

              <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-3">
                {[...rt.exercises]
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((re, idx) => {
                    const ex = re.exercise || exMap.get(re.exercise_id);
                    return (
                      <div
                        key={re.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-4 text-[11px] font-bold text-[var(--text-soft)] tabular-nums">
                            {idx + 1}.
                          </span>
                          <span className="truncate font-medium text-[var(--text)]">
                            {ex?.name || 'Ejercicio'}
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                          {re.target_sets} x {re.target_reps_min}
                          {re.target_reps_max !== re.target_reps_min
                            ? `-${re.target_reps_max}`
                            : ''}
                        </span>
                      </div>
                    );
                  })}
              </div>

              <div className="flex items-center justify-end gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => handleEdit(rt)}>
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Editar</span>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDuplicate(rt)}>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Duplicar</span>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(rt)}>
                  <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                </Button>
              </div>
            </Card>
          ))}

          {myRoutines.length === 0 && (
            <Card className="p-8 text-center space-y-3">
              <Dumbbell className="mx-auto h-8 w-8 text-[var(--text-soft)]" />
              <p className="text-sm font-bold text-[var(--text)]">Aún no tienes rutinas</p>
              <p className="text-xs text-[var(--text-muted)]">
                Crea tu primera rutina personalizada o clona una plantilla compartida.
              </p>
              <Button onClick={handleOpenCreate}>
                <Plus className="h-4 w-4" />
                <span>Crear Rutina</span>
              </Button>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {partnerSharedRoutines.map((rt) => (
            <Card key={rt.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-extrabold text-[var(--text)]">{rt.name}</h2>
                    <Badge tone="partner">{partner?.full_name || 'Dúo'}</Badge>
                  </div>
                  {rt.description && (
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{rt.description}</p>
                  )}
                </div>
                <Button size="sm" variant="secondary" onClick={() => handleClone(rt)}>
                  <Download className="h-3.5 w-3.5" />
                  <span>Clonar</span>
                </Button>
              </div>
              <div className="space-y-1 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-3">
                {rt.exercises.map((re, idx) => (
                  <p key={re.id} className="text-xs text-[var(--text-muted)]">
                    <span className="font-bold text-[var(--text-soft)] mr-1.5 tabular-nums">
                      {idx + 1}.
                    </span>
                    {re.exercise?.name || exMap.get(re.exercise_id)?.name} · {re.target_sets}x
                    {re.target_reps_min}-{re.target_reps_max}
                  </p>
                ))}
              </div>
            </Card>
          ))}
          {partnerSharedRoutines.length === 0 && (
            <Card className="p-8 text-center">
              <p className="text-xs text-[var(--text-muted)]">
                Tu compañero no ha compartido plantillas de rutina todavía.
              </p>
            </Card>
          )}
        </div>
      )}

      <RoutineBuilderModal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        editingRoutine={editing}
      />

      <PreStartSleepModal
        routine={startTarget}
        onClose={() => setStartTarget(null)}
        onConfirm={handleConfirmStart}
      />

      <ExercisePickerModal
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={(ex) => {
          pushToast({
            title: ex.name,
            description: `${ex.muscle_group} · ${ex.equipment}. Agrégalo desde el editor de rutinas.`,
            type: 'info',
          });
        }}
      />
    </div>
  );
}
