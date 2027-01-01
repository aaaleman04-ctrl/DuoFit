'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, Dumbbell, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { Button, Card, Input } from '@/components/ui/primitives';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { useAppStore } from '@/store/useAppStore';
import { ToastViewport } from '@/components/layout/ToastViewport';
import { useToastStore } from '@/store/useToastStore';
import type { UserGender } from '@/lib/types';

export default function LoginPage() {
  const router = useRouter();
  const signInDemo = useAppStore((s) => s.signInDemo);
  const signInWithSupabase = useAppStore((s) => s.signInWithSupabase);
  const signUpWithSupabase = useAppStore((s) => s.signUpWithSupabase);
  const pushToast = useToastStore((s) => s.push);

  const supabaseReady = isSupabaseConfigured();

  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<UserGender>('male');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-gender', gender);
    document.documentElement.setAttribute('data-theme', 'dark');
  }, [gender]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!supabaseReady) {
      const msg =
        'Supabase no está configurado en .env.local. Usa los perfiles demo de abajo o verifica NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.';
      setInfoMsg(msg);
      pushToast({ title: 'Modo Demo activo', description: msg, type: 'info' });
      return;
    }

    setLoading(true);
    try {
      const res =
        tab === 'login'
          ? await signInWithSupabase(email, password)
          : await signUpWithSupabase({ email, password, fullName, gender });

      if (res.error) {
        setErrorMsg(res.error);
        pushToast({
          title: tab === 'login' ? 'No se pudo iniciar sesión' : 'No se pudo crear la cuenta',
          description: res.error,
          type: 'error',
        });
        return;
      }

      if (tab === 'signup' && 'needsEmailConfirmation' in res && res.needsEmailConfirmation) {
        const msg =
          'Te enviamos un enlace de confirmación. Si prefieres acceso inmediato, desactiva "Confirm email" en Supabase Auth.';
        setInfoMsg(msg);
        pushToast({ title: 'Revisa tu correo', description: msg, type: 'info' });
        setTab('login');
        return;
      }

      const target = tab === 'signup' ? '/onboarding' : '/';
      router.refresh();
      window.location.href = target;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Ocurrió un error inesperado al autenticar.';
      setErrorMsg(message);
      pushToast({ title: 'Error de autenticación', description: message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = (g: UserGender) => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      signInDemo(g);
      router.refresh();
      window.location.href = '/';
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo iniciar el perfil demo.';
      setErrorMsg(message);
      pushToast({ title: 'Error en modo demo', description: message, type: 'error' });
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col justify-center px-4 py-8">
      <ToastViewport />
      <div className="mx-auto w-full max-w-md space-y-6 animate-fade-up">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-500 to-rose-500 text-white shadow-xl">
            <Dumbbell className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">DuoFit</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Entrenamiento inteligente, control biométrico privado y logros compartidos para dos.
            </p>
          </div>
        </div>

        <Card className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                tab === 'login'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => setTab('signup')}
              className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                tab === 'signup'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'signup' && (
              <>
                <Input
                  id="full-name"
                  label="Nombre"
                  placeholder="Tu nombre"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-muted)]">
                    Perfil / Tema dinámico
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender('male')}
                      className={`h-11 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        gender === 'male'
                          ? 'border-blue-500 bg-blue-600/20 text-sky-400'
                          : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
                      }`}
                    >
                      <User className="h-3.5 w-3.5" />
                      Azul Moderno
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender('female')}
                      className={`h-11 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        gender === 'female'
                          ? 'border-rose-500 bg-rose-600/20 text-rose-400'
                          : 'border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-muted)]'
                      }`}
                    >
                      <User className="h-3.5 w-3.5" />
                      Rose Moderno
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="relative">
              <Input
                id="email"
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                placeholder="correo@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Mail className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[var(--text-soft)]" />
            </div>

            <div className="relative">
              <Input
                id="password"
                label="Contraseña"
                type="password"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
              <Lock className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[var(--text-soft)]" />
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

            {infoMsg && (
              <div
                role="status"
                className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3 text-xs text-[var(--accent-bright)] leading-snug font-medium"
              >
                {infoMsg}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              <span>{loading ? 'Verificando...' : tab === 'login' ? 'Entrar' : 'Registrarme'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="flex items-center gap-2 text-[11px] text-[var(--text-soft)] justify-center">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" />
            <span>
              {supabaseReady
                ? 'Conectado a Supabase Auth + Callback SSR'
                : 'Sin .env.local detectado · Acceso instantáneo local'}
            </span>
          </div>
        </Card>

        <Card className="p-4 space-y-3 border-dashed border-[var(--border-strong)]">
          <p className="text-center text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Explorar perfiles demo (datos completos)
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleDemo('male')}
              className="flex flex-col items-start gap-1 rounded-2xl border border-blue-500/40 bg-blue-600/15 p-3.5 text-left transition-all hover:bg-blue-600/25 cursor-pointer"
            >
              <span className="text-sm font-extrabold text-sky-400">Carlos</span>
              <span className="text-[11px] text-[var(--text-muted)]">Tema Azul · Al día</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemo('female')}
              className="flex flex-col items-start gap-1 rounded-2xl border border-rose-500/40 bg-rose-600/15 p-3.5 text-left transition-all hover:bg-rose-600/25 cursor-pointer"
            >
              <span className="text-sm font-extrabold text-rose-400">Sofía</span>
              <span className="text-[11px] text-[var(--text-muted)]">
                Tema Rose · Check-in pendiente
              </span>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
