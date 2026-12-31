'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Flame,
  Footprints,
  Heart,
  Mountain,
  Plus,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, Textarea } from '@/components/ui/primitives';
import { OUTDOOR_ACTIVITY_OPTIONS } from '@/lib/constants';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { OutdoorActivityType } from '@/lib/types';
import {
  cn,
  displayToKm,
  formatDateShort,
  formatDistance,
  formatDuration,
  formatPace,
  kmToDisplay,
  parseDurationInput,
  toISODate,
} from '@/lib/utils';

const ACTIVITY_LABELS: Record<OutdoorActivityType, string> = {
  hiking: 'Senderismo',
  walking: 'Caminata',
  running: 'Carrera',
  other: 'Otro',
};

export default function OutdoorPage() {
  const profile = useCurrentProfile();
  const outdoorWorkouts = useAppStore((s) => s.outdoorWorkouts);
  const addOutdoorWorkout = useAppStore((s) => s.addOutdoorWorkout);
  const deleteOutdoorWorkout = useAppStore((s) => s.deleteOutdoorWorkout);
  const pushToast = useToastStore((s) => s.push);

  const [modalOpen, setModalOpen] = useState(false);
  const [activityType, setActivityType] = useState<OutdoorActivityType>('hiking');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toISODate());
  const [durationStr, setDurationStr] = useState('01:15:00');
  const [distance, setDistance] = useState('5.5');
  const [activeCal, setActiveCal] = useState('420');
  const [totalCal, setTotalCal] = useState('530');
  const [elevation, setElevation] = useState('280');
  const [avgHr, setAvgHr] = useState('');
  const [notes, setNotes] = useState('');
  const [sharedDuo, setSharedDuo] = useState(true);

  const distanceUnit = profile?.preferred_distance_unit || 'km';

  const visibleWorkouts = useMemo(
    () =>
      outdoorWorkouts
        .filter((o) => o.user_id === profile?.id || o.is_shared_duo)
        .sort((a, b) => b.performed_date.localeCompare(a.performed_date)),
    [outdoorWorkouts, profile?.id]
  );

  const myWorkouts = useMemo(
    () => outdoorWorkouts.filter((o) => o.user_id === profile?.id),
    [outdoorWorkouts, profile?.id]
  );

  const stats = useMemo(() => {
    const totalKm = myWorkouts.reduce((sum, o) => sum + o.distance_km, 0);
    const totalElev = myWorkouts.reduce((sum, o) => sum + o.elevation_gain_m, 0);
    const totalCalSum = myWorkouts.reduce((sum, o) => sum + o.active_calories, 0);
    return { totalKm, totalElev, totalCalSum };
  }, [myWorkouts]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const durationSec = parseDurationInput(durationStr);
    const distKm = displayToKm(Number(distance) || 0, distanceUnit);
    if (durationSec <= 0 || distKm < 0) {
      pushToast({
        title: 'Verifica la duración',
        description: 'Usa formato hh:mm:ss (ej. 01:15:00).',
        type: 'warning',
      });
      return;
    }

    await addOutdoorWorkout({
      activity_type: activityType,
      title: title.trim() || `${ACTIVITY_LABELS[activityType]} al aire libre`,
      performed_date: date,
      duration_seconds: durationSec,
      distance_km: distKm,
      active_calories: Number(activeCal) || 0,
      total_calories: Number(totalCal) || Number(activeCal) || 0,
      elevation_gain_m: Number(elevation) || 0,
      avg_pace_min_per_km: distKm > 0 ? Math.round((durationSec / 60 / distKm) * 100) / 100 : null,
      avg_heart_rate_bpm: avgHr ? Number(avgHr) : null,
      route_notes: notes.trim() || null,
      is_shared_duo: sharedDuo,
    });

    pushToast({
      title: 'Actividad externa guardada',
      description: 'Se publicó automáticamente un hito en el Duo Feed.',
      type: 'success',
    });
    setModalOpen(false);
    setTitle('');
    setNotes('');
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
            Cardio y Senderismo
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Métricas inspiradas en Apple Fitness para actividades fuera del gimnasio.
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Registrar</span>
        </Button>
      </div>

      {/* Apple Fitness Inspired Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <Card className="p-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[var(--text-soft)]">
            <Footprints className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
            <span>Distancia</span>
          </div>
          <p className="mt-1 text-lg font-extrabold text-[var(--text)] tabular-nums">
            {kmToDisplay(stats.totalKm, distanceUnit, 1)}
            <span className="ml-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
              {distanceUnit}
            </span>
          </p>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[var(--text-soft)]">
            <TrendingUp className="h-3.5 w-3.5 text-[var(--success)]" />
            <span>Elevación</span>
          </div>
          <p className="mt-1 text-lg font-extrabold text-[var(--text)] tabular-nums">
            {stats.totalElev}
            <span className="ml-0.5 text-[11px] font-semibold text-[var(--text-muted)]">m</span>
          </p>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[var(--text-soft)]">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            <span>Activas</span>
          </div>
          <p className="mt-1 text-lg font-extrabold text-[var(--text)] tabular-nums">
            {stats.totalCalSum.toLocaleString('es-ES')}
            <span className="ml-0.5 text-[11px] font-semibold text-[var(--text-muted)]">kcal</span>
          </p>
        </Card>
      </div>

      {/* Outdoor List */}
      <div className="space-y-3">
        {visibleWorkouts.map((o) => {
          const isMine = o.user_id === profile?.id;
          return (
            <Card key={o.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-bright)]">
                    <Mountain className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="truncate text-sm font-extrabold text-[var(--text)]">{o.title}</p>
                      <Badge tone="accent">{ACTIVITY_LABELS[o.activity_type]}</Badge>
                      {o.is_shared_duo && (
                        <Badge tone="success">
                          <Users className="h-3 w-3" />
                          En pareja
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {formatDateShort(o.performed_date)}
                    </p>
                  </div>
                </div>
                {isMine && (
                  <button
                    type="button"
                    aria-label="Eliminar registro"
                    onClick={() => {
                      void deleteOutdoorWorkout(o.id);
                      pushToast({ title: 'Actividad eliminada', type: 'info' });
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-soft)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-3 text-center">
                <div>
                  <p className="text-[10px] text-[var(--text-soft)]">Tiempo</p>
                  <p className="text-xs font-bold text-[var(--text)] tabular-nums">
                    {formatDuration(o.duration_seconds)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-soft)]">Distancia</p>
                  <p className="text-xs font-bold text-[var(--text)] tabular-nums">
                    {formatDistance(o.distance_km, distanceUnit)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-soft)]">Elevación</p>
                  <p className="text-xs font-bold text-[var(--success)] tabular-nums">
                    +{o.elevation_gain_m} m
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-soft)]">Cal. Act.</p>
                  <p className="text-xs font-bold text-amber-400 tabular-nums">
                    {o.active_calories} kcal
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-soft)]">Ritmo</p>
                  <p className="text-xs font-bold text-[var(--accent-bright)] tabular-nums">
                    {formatPace(o.avg_pace_min_per_km, distanceUnit)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-soft)]">FC Prom.</p>
                  <p className="text-xs font-bold text-[var(--text)] tabular-nums">
                    {o.avg_heart_rate_bpm ? `${o.avg_heart_rate_bpm} bpm` : '--'}
                  </p>
                </div>
              </div>

              {o.route_notes && (
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{o.route_notes}</p>
              )}
            </Card>
          );
        })}
      </div>

      {/* Add Outdoor Workout Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar Actividad Outdoor"
        subtitle="Formato estructurado compatible con tus métricas de iOS Fitness / Salud."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {OUTDOOR_ACTIVITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setActivityType(opt.value)}
                className={cn(
                  'rounded-xl border px-2 py-2.5 text-xs font-bold transition-all cursor-pointer',
                  activityType === opt.value
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                    : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="out-title"
              label="Nombre de ruta o actividad *"
              placeholder="Ej. Sendero Cerro Verde"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input
              id="out-date"
              label="Fecha"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Input
                id="out-dur"
                label="Duración (hh:mm:ss)"
                placeholder="01:15:00"
                value={durationStr}
                onChange={(e) => setDurationStr(e.target.value)}
                required
              />
              <Clock className="pointer-events-none absolute right-3 top-9 h-3.5 w-3.5 text-[var(--text-soft)]" />
            </div>
            <Input
              id="out-dist"
              label={`Distancia (${distanceUnit})`}
              type="number"
              step="0.01"
              inputMode="decimal"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              required
            />
            <Input
              id="out-elev"
              label="Elevación ganada (m)"
              type="number"
              inputMode="numeric"
              value={elevation}
              onChange={(e) => setElevation(e.target.value)}
            />
            <Input
              id="out-acal"
              label="Calorías activas (kcal)"
              type="number"
              inputMode="numeric"
              value={activeCal}
              onChange={(e) => setActiveCal(e.target.value)}
            />
            <Input
              id="out-tcal"
              label="Calorías totales (kcal)"
              type="number"
              inputMode="numeric"
              value={totalCal}
              onChange={(e) => setTotalCal(e.target.value)}
            />
            <div className="relative">
              <Input
                id="out-hr"
                label="FC promedio (bpm)"
                type="number"
                inputMode="numeric"
                placeholder="Opcional"
                value={avgHr}
                onChange={(e) => setAvgHr(e.target.value)}
              />
              <Heart className="pointer-events-none absolute right-3 top-9 h-3.5 w-3.5 text-[var(--text-soft)]" />
            </div>
          </div>

          <Textarea
            id="out-notes"
            label="Notas de la ruta o sendero"
            rows={2}
            placeholder="Clima, dificultad, tramos con pendiente o sensaciones..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <button
            type="button"
            onClick={() => setSharedDuo((v) => !v)}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl border p-3 text-left transition-all cursor-pointer',
              sharedDuo
                ? 'border-[var(--success)]/40 bg-[var(--success-soft)]'
                : 'border-[var(--border)] bg-[var(--bg-input)]'
            )}
          >
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-[var(--success)]" />
              <div>
                <p className="text-xs font-bold text-[var(--text)]">
                  Caminata compartida entre ambos
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Visible en el calendario y Duo Feed de tu compañero.
                </p>
              </div>
            </div>
            <Badge tone={sharedDuo ? 'success' : 'neutral'}>{sharedDuo ? 'Sí' : 'Solo yo'}</Badge>
          </button>

          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1">
              <Activity className="h-4 w-4" />
              <span>Guardar Actividad</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
