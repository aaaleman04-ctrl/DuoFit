'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, Lock, Ruler, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge, Button, Input, Modal } from '@/components/ui/primitives';
import {
  calculateBMI,
  estimateBodyFatPct,
  getBMICategory,
  isBiometricCheckInRequired,
} from '@/lib/calculations';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import { displayToKg, kgToDisplay } from '@/lib/utils';

export function BiometricGateModal({
  forceOpen = false,
  onForceClose,
}: {
  forceOpen?: boolean;
  onForceClose?: () => void;
}) {
  const profile = useCurrentProfile();
  const biometrics = useAppStore((s) => s.biometrics);
  const addBiometricLog = useAppStore((s) => s.addBiometricLog);
  const pushToast = useToastStore((s) => s.push);

  const userLogs = useMemo(
    () =>
      biometrics
        .filter((b) => b.user_id === profile?.id)
        .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at)),
    [biometrics, profile?.id]
  );

  const gate = useMemo(() => isBiometricCheckInRequired(userLogs), [userLogs]);
  const isOpen = forceOpen || (Boolean(profile?.onboarding_completed) && gate.required);

  const unit = profile?.preferred_weight_unit || 'lbs';
  const lastLog = gate.lastLog;

  const [weight, setWeight] = useState(
    lastLog ? String(kgToDisplay(lastLog.weight_kg, unit, 1)) : ''
  );
  const [heightCm, setHeightCm] = useState(lastLog ? String(lastLog.height_cm) : '');
  const [waistCm, setWaistCm] = useState(lastLog?.waist_cm ? String(lastLog.waist_cm) : '');
  const [chestCm, setChestCm] = useState(lastLog?.chest_cm ? String(lastLog.chest_cm) : '');
  const [armCm, setArmCm] = useState(lastLog?.arm_cm ? String(lastLog.arm_cm) : '');
  const [thighCm, setThighCm] = useState(lastLog?.thigh_cm ? String(lastLog.thigh_cm) : '');
  const [hipCm, setHipCm] = useState(lastLog?.hip_cm ? String(lastLog.hip_cm) : '');
  const [neckCm, setNeckCm] = useState(lastLog?.neck_cm ? String(lastLog.neck_cm) : '');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setWeight(lastLog ? String(kgToDisplay(lastLog.weight_kg, unit, 1)) : '');
    setHeightCm(lastLog ? String(lastLog.height_cm) : '');
    setWaistCm(lastLog?.waist_cm ? String(lastLog.waist_cm) : '');
    setChestCm(lastLog?.chest_cm ? String(lastLog.chest_cm) : '');
    setArmCm(lastLog?.arm_cm ? String(lastLog.arm_cm) : '');
    setThighCm(lastLog?.thigh_cm ? String(lastLog.thigh_cm) : '');
    setHipCm(lastLog?.hip_cm ? String(lastLog.hip_cm) : '');
    setNeckCm(lastLog?.neck_cm ? String(lastLog.neck_cm) : '');
    setNotes('');
  }, [profile?.id, isOpen, lastLog, unit]);

  const previewWeightKg = displayToKg(Number(weight) || 0, unit);
  const previewHeight = Number(heightCm) || 0;
  const previewBmi = calculateBMI(previewWeightKg, previewHeight);
  const previewBf =
    previewWeightKg > 0 && previewHeight > 0 && profile
      ? estimateBodyFatPct({
          gender: profile.gender,
          weightKg: previewWeightKg,
          heightCm: previewHeight,
          birthDate: profile.birth_date,
          waistCm: Number(waistCm) || null,
          neckCm: Number(neckCm) || null,
          hipCm: Number(hipCm) || null,
        })
      : 0;
  const bmiCat = previewBmi > 0 ? getBMICategory(previewBmi) : null;
  const weightDeltaKg =
    lastLog && previewWeightKg > 0 ? previewWeightKg - lastLog.weight_kg : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weight || Number(weight) <= 0 || !heightCm || Number(heightCm) < 100) {
      pushToast({
        title: 'Datos incompletos',
        description: 'Ingresa un peso y una altura válidos (cm).',
        type: 'warning',
      });
      return;
    }

    setSaving(true);
    const saved = await addBiometricLog({
      weight_display: Number(weight),
      weight_unit: unit,
      height_cm: Number(heightCm),
      waist_cm: waistCm ? Number(waistCm) : null,
      chest_cm: chestCm ? Number(chestCm) : null,
      arm_cm: armCm ? Number(armCm) : null,
      thigh_cm: thighCm ? Number(thighCm) : null,
      neck_cm: neckCm ? Number(neckCm) : null,
      hip_cm: hipCm ? Number(hipCm) : null,
      notes: notes.trim() || null,
    });
    setSaving(false);

    if (saved) {
      pushToast({
        title: 'Check-in biométrico guardado',
        description: `IMC: ${saved.bmi} · Grasa est.: ${saved.estimated_body_fat_pct}% (estrictamente privado).`,
        type: 'success',
      });
      onForceClose?.();
    }
  };

  if (!isOpen || !profile) return null;

  return (
    <Modal
      open={isOpen}
      onClose={forceOpen ? onForceClose : undefined}
      dismissible={forceOpen}
      title={forceOpen ? 'Nuevo Registro Biométrico' : 'Check-in Biométrico Mensual'}
      subtitle={
        forceOpen
          ? 'Actualiza tus medidas corporales privadas cuando lo necesites.'
          : gate.reason || 'Registro mensual obligatorio para mantener tu historial continuo.'
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
          <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-bright)]">
              <Lock className="h-4 w-4" />
            </div>
            <p className="leading-snug">
              <strong className="text-[var(--text)]">Privacidad estricta:</strong> tu peso y medidas
              solo son visibles para ti. Nunca aparecen en el Duo Feed.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            id="bio-weight"
            label={`Peso corporal (${unit}) *`}
            type="number"
            step="0.1"
            inputMode="decimal"
            placeholder={unit === 'lbs' ? '165.0' : '75.0'}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            required
          />
          <Input
            id="bio-height"
            label="Altura (cm) *"
            type="number"
            step="0.5"
            inputMode="decimal"
            placeholder="175"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            required
          />
        </div>

        {/* Live Automatic Calculations Preview */}
        {previewBmi > 0 && (
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                IMC
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {previewBmi}
              </p>
              {bmiCat && (
                <p className="text-[10px] font-medium text-[var(--accent-bright)]">{bmiCat.label}</p>
              )}
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                % Grasa Est.
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {previewBf}%
              </p>
              <p className="text-[10px] font-medium text-[var(--text-muted)]">
                {waistCm && neckCm ? 'Método US Navy' : 'Fórmula Deurenberg'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Variación
              </p>
              {weightDeltaKg !== null ? (
                <div className="mt-0.5 flex items-center gap-1">
                  {weightDeltaKg <= 0 ? (
                    <TrendingDown className="h-4 w-4 text-[var(--success)]" />
                  ) : (
                    <TrendingUp className="h-4 w-4 text-[var(--accent-bright)]" />
                  )}
                  <span className="text-sm font-extrabold text-[var(--text)] tabular-nums">
                    {weightDeltaKg > 0 ? '+' : ''}
                    {kgToDisplay(weightDeltaKg, unit, 1)} {unit}
                  </span>
                </div>
              ) : (
                <p className="mt-1 text-xs font-semibold text-[var(--text-muted)]">Base inicial</p>
              )}
              <p className="text-[10px] text-[var(--text-muted)]">vs mes anterior</p>
            </div>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
            <Ruler className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
            <span>Medidas opcionales (cm)</span>
            <Badge tone="neutral">Opcional</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Input
              id="bio-waist"
              label="Cintura"
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="82.0"
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
            />
            <Input
              id="bio-chest"
              label="Pecho"
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="98.0"
              value={chestCm}
              onChange={(e) => setChestCm(e.target.value)}
            />
            <Input
              id="bio-arm"
              label="Brazo"
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="34.0"
              value={armCm}
              onChange={(e) => setArmCm(e.target.value)}
            />
            <Input
              id="bio-thigh"
              label="Pierna"
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="55.0"
              value={thighCm}
              onChange={(e) => setThighCm(e.target.value)}
            />
            <Input
              id="bio-neck"
              label="Cuello"
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="37.0"
              value={neckCm}
              onChange={(e) => setNeckCm(e.target.value)}
            />
            {profile.gender === 'female' && (
              <Input
                id="bio-hip"
                label="Cadera"
                type="number"
                step="0.1"
                inputMode="decimal"
                placeholder="95.0"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
              />
            )}
          </div>
        </div>

        <Input
          id="bio-notes"
          label="Nota rápida del mes (opcional)"
          placeholder="Ej. Mayor energía, mejor postura o meta del próximo mes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex items-center gap-2 pt-2">
          {forceOpen && onForceClose && (
            <Button variant="secondary" className="flex-1" onClick={onForceClose}>
              Cancelar
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1" disabled={saving}>
            {saving ? (
              <Activity className="h-4 w-4 animate-pulse" />
            ) : (
              <Scale className="h-4 w-4" />
            )}
            <span>{saving ? 'Guardando...' : 'Guardar Check-in Mensual'}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
}
