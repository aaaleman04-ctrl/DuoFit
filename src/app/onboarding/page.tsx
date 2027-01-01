'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, Calendar, CheckCircle2, Palette, User } from 'lucide-react';
import { Button, Card, Input } from '@/components/ui/primitives';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import type { UserGender, WeightUnit } from '@/lib/types';

export default function OnboardingPage() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const initFromSupabase = useAppStore((s) => s.initFromSupabase);
  const updateProfile = useAppStore((s) => s.updateProfile);

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [gender, setGender] = useState<UserGender>(profile?.gender || 'male');
  const [birthDate, setBirthDate] = useState(profile?.birth_date || '1995-01-01');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(
    profile?.preferred_weight_unit || 'lbs'
  );
  const [weeklyGoal, setWeeklyGoal] = useState(String(profile?.weekly_goal || 4));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void initFromSupabase();
  }, [initFromSupabase]);

  useEffect(() => {
    if (!profile) return;
    setFullName((prev) => prev || profile.full_name || '');
    setGender(profile.gender || 'male');
    setBirthDate(profile.birth_date || '1995-01-01');
    setWeightUnit(profile.preferred_weight_unit || 'lbs');
    setWeeklyGoal(String(profile.weekly_goal || 4));
  }, [profile]);

  useEffect(() => {
    document.documentElement.setAttribute('data-gender', gender);
    document.documentElement.setAttribute('data-theme', 'dark');
  }, [gender]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const res = await updateProfile({
        full_name: fullName.trim() || 'Atleta',
        gender,
        birth_date: birthDate || null,
        preferred_weight_unit: weightUnit,
        weekly_goal: Math.max(1, Math.min(7, Number(weeklyGoal) || 4)),
        onboarding_completed: true,
      });

      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }

      router.refresh();
      window.location.href = '/';
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error inesperado al guardar tu perfil.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col justify-center px-4 py-8">
      <div className="mx-auto w-full max-w-md space-y-5 animate-fade-up">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-bright)]">
            Configuración inicial
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight">Personaliza tu experiencia</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Tu perfil define automáticamente la paleta de colores y los cálculos biométricos.
          </p>
        </div>

        <Card className="p-5">
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              id="onb-name"
              label="Tu nombre"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej. Carlos o Sofía"
              required
            />

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <Palette className="h-3.5 w-3.5" />
                <span>Género y tema visual</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    gender === 'male'
                      ? 'border-blue-500 bg-blue-600/20'
                      : 'border-[var(--border)] bg-[var(--bg-input)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <User className="h-4 w-4 text-sky-400" />
                    {gender === 'male' && <CheckCircle2 className="h-4 w-4 text-sky-400" />}
                  </div>
                  <p className="mt-2 text-sm font-bold text-[var(--text)]">Masculino</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Azul eléctrico / pizarra</p>
                </button>
                <button
                  type="button"
                  onClick={() => setGender('female')}
                  className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    gender === 'female'
                      ? 'border-rose-500 bg-rose-600/20'
                      : 'border-[var(--border)] bg-[var(--bg-input)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <User className="h-4 w-4 text-rose-400" />
                    {gender === 'female' && <CheckCircle2 className="h-4 w-4 text-rose-400" />}
                  </div>
                  <p className="mt-2 text-sm font-bold text-[var(--text)]">Femenino</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Rose / berry moderno</p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <Input
                  id="onb-birth"
                  label="Fecha de nacimiento"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  required
                />
                <Calendar className="pointer-events-none absolute right-3 top-9 h-4 w-4 text-[var(--text-soft)]" />
              </div>
              <Input
                id="onb-goal"
                label="Meta semanal (días)"
                type="number"
                min={1}
                max={7}
                value={weeklyGoal}
                onChange={(e) => setWeeklyGoal(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--text-muted)]">
                Unidad de peso preferida
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['lbs', 'kg'] as WeightUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setWeightUnit(u)}
                    className={`h-10 rounded-xl border text-xs font-bold uppercase cursor-pointer transition-all ${
                      weightUnit === u
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-bright)]'
                        : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
                    }`}
                  >
                    {u === 'lbs' ? 'Libras (lbs)' : 'Kilogramos (kg)'}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="leading-snug font-medium">{errorMsg}</p>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full mt-2" disabled={saving}>
              <span>{saving ? 'Guardando perfil...' : 'Continuar al Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
