'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Lock,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Scale,
  Sun,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Badge, Button, Card, GenderAvatar, Input } from '@/components/ui/primitives';
import { BiometricGateModal } from '@/components/auth/BiometricGateModal';
import { computeBiometricDelta, estimateLeanMassKg, getBMICategory } from '@/lib/calculations';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { DistanceUnit, UserGender, WeightUnit } from '@/lib/types';
import { cn, formatDateShort, formatWeight, kgToDisplay } from '@/lib/utils';

export default function ProfilePage() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const mode = useAppStore((s) => s.mode);
  const biometrics = useAppStore((s) => s.biometrics);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setWeightUnit = useAppStore((s) => s.setWeightUnit);
  const setDistanceUnit = useAppStore((s) => s.setDistanceUnit);
  const toggleThemeMode = useAppStore((s) => s.toggleThemeMode);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const signOut = useAppStore((s) => s.signOut);
  const pushToast = useToastStore((s) => s.push);

  const [bioModalOpen, setBioModalOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile?.full_name || '');

  useEffect(() => {
    setNameDraft(profile?.full_name || '');
  }, [profile?.id, profile?.full_name]);

  const myLogs = useMemo(
    () =>
      biometrics
        .filter((b) => b.user_id === profile?.id)
        .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at)),
    [biometrics, profile?.id]
  );

  if (!profile) return null;

  const latest = myLogs[0] || null;
  const previous = myLogs[1] || null;
  const delta = computeBiometricDelta(latest, previous);
  const unit = profile.preferred_weight_unit;

  const handleSaveName = async () => {
    if (!nameDraft.trim()) return;
    await updateProfile({ full_name: nameDraft.trim() });
    pushToast({ title: 'Perfil actualizado', type: 'success' });
  };

  const handleLogout = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header Card */}
      <Card className="p-4 flex items-center gap-4">
        <GenderAvatar name={profile.full_name} gender={profile.gender} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-extrabold text-[var(--text)] truncate">
              {profile.full_name}
            </h1>
            <Badge tone="accent">
              {profile.gender === 'male' ? 'Azul Moderno' : 'Rose Moderno'}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">{profile.email}</p>
          <p className="mt-1 text-[11px] font-semibold text-[var(--text-soft)]">
            {mode === 'supabase' ? 'Cuenta Supabase sincronizada' : 'Modo Local / Demo'}
          </p>
        </div>
      </Card>

      {/* Appearance & Units */}
      <Card className="p-4 space-y-4">
        <h2 className="text-sm font-bold text-[var(--text)]">Preferencias y Tema Dinámico</h2>

        <div className="flex items-center gap-2">
          <Input
            id="prof-name"
            label="Nombre visible"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
          />
          <Button size="sm" variant="secondary" className="mt-6" onClick={handleSaveName}>
            Guardar
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {(['male', 'female'] as UserGender[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => void updateProfile({ gender: g })}
              className={cn(
                'rounded-xl border p-3 text-left transition-all cursor-pointer',
                profile.gender === g
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[var(--bg-input)]'
              )}
            >
              <p className="text-xs font-bold text-[var(--text)]">
                {g === 'male' ? 'Perfil Masculino' : 'Perfil Femenino'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {g === 'male' ? 'Azul eléctrico / pizarra' : 'Rose / berry sofisticado'}
              </p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={toggleThemeMode}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--text)] cursor-pointer"
          >
            {profile.theme_mode === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" />
                Claro
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                Oscuro
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setWeightUnit((unit === 'lbs' ? 'kg' : 'lbs') as WeightUnit)}
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--text)] cursor-pointer"
          >
            Peso: {unit.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={() =>
              setDistanceUnit(
                (profile.preferred_distance_unit === 'km' ? 'mi' : 'km') as DistanceUnit
              )
            }
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-xs font-bold text-[var(--text)] cursor-pointer"
          >
            Dist: {profile.preferred_distance_unit.toUpperCase()}
          </button>
        </div>
      </Card>

      {/* Private Biometric Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[var(--accent-bright)]" />
            <h2 className="text-sm font-bold text-[var(--text)]">Historial Biométrico</h2>
            <Badge tone="neutral">
              <Lock className="h-3 w-3" />
              Privado
            </Badge>
          </div>
          <Button size="sm" onClick={() => setBioModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Registrar</span>
          </Button>
        </div>

        {latest && (
          <Card className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase text-[var(--text-soft)]">Peso actual</p>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {formatWeight(latest.weight_kg, unit)}
              </p>
              {delta && (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-bright)] tabular-nums">
                  {delta.weightDiffKg <= 0 ? (
                    <TrendingDown className="h-3 w-3 text-[var(--success)]" />
                  ) : (
                    <TrendingUp className="h-3 w-3" />
                  )}
                  {delta.weightDiffPct > 0 ? '+' : ''}
                  {delta.weightDiffPct}%
                </p>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-[var(--text-soft)]">IMC</p>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {latest.bmi}
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                {getBMICategory(latest.bmi).label}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-[var(--text-soft)]">% Grasa Est.</p>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {latest.estimated_body_fat_pct ?? '--'}%
              </p>
              {delta?.bfDiff !== null && delta?.bfDiff !== undefined && (
                <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
                  {delta.bfDiff > 0 ? '+' : ''}
                  {delta.bfDiff}% vs prev
                </p>
              )}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-[var(--text-soft)]">Masa Magra</p>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {latest.estimated_body_fat_pct
                  ? formatWeight(
                      estimateLeanMassKg(latest.weight_kg, latest.estimated_body_fat_pct),
                      unit
                    )
                  : '--'}
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">estimada</p>
            </div>
          </Card>
        )}

        <div className="space-y-2">
          {myLogs.map((log, i) => {
            const prev = myLogs[i + 1] || null;
            const d = computeBiometricDelta(log, prev);
            return (
              <Card key={log.id} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text)]">
                    {formatDateShort(log.recorded_at)}
                  </span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-sm font-extrabold text-[var(--text)]">
                      {formatWeight(log.weight_kg, unit)}
                    </span>
                    {d && (
                      <Badge tone={d.weightDiffKg <= 0 ? 'success' : 'accent'}>
                        {d.weightDiffKg > 0 ? '+' : ''}
                        {kgToDisplay(d.weightDiffKg, unit, 1)} {unit}
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  IMC {log.bmi} · Grasa {log.estimated_body_fat_pct ?? '--'}%
                  {log.waist_cm ? ` · Cintura ${log.waist_cm} cm` : ''}
                  {log.chest_cm ? ` · Pecho ${log.chest_cm} cm` : ''}
                  {log.arm_cm ? ` · Brazo ${log.arm_cm} cm` : ''}
                  {log.thigh_cm ? ` · Pierna ${log.thigh_cm} cm` : ''}
                </p>
                {log.notes && <p className="text-[11px] text-[var(--text-soft)]">{log.notes}</p>}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Account Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
        {mode === 'demo' && (
          <Button
            variant="secondary"
            onClick={() => {
              resetDemoData();
              pushToast({ title: 'Datos demo restaurados', type: 'info' });
            }}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restaurar datos demo</span>
          </Button>
        )}
        <Button variant="danger" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          <span>Cerrar sesión</span>
        </Button>
      </div>

      <BiometricGateModal forceOpen={bioModalOpen} onForceClose={() => setBioModalOpen(false)} />
    </div>
  );
}
