'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Activity } from 'lucide-react';
import { useAppStore, useCurrentProfile } from '@/store/useAppStore';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';
import { ActiveWorkoutBanner } from './ActiveWorkoutBanner';
import { ToastViewport } from './ToastViewport';
import { PwaRegister } from './PwaRegister';
import { BiometricGateModal } from '@/components/auth/BiometricGateModal';

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useAppStore((s) => s.hydrated);
  const authReady = useAppStore((s) => s.authReady);
  const initFromSupabase = useAppStore((s) => s.initFromSupabase);
  const profile = useCurrentProfile();

  useEffect(() => {
    void initFromSupabase();
  }, [initFromSupabase]);

  // Apply dynamic gender & theme tokens to <html> and meta theme-color
  useEffect(() => {
    const gender = profile?.gender || 'male';
    const mode = profile?.theme_mode || 'dark';
    const html = document.documentElement;
    html.setAttribute('data-gender', gender);
    html.setAttribute('data-theme', mode);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const color =
        mode === 'dark'
          ? gender === 'male'
            ? '#0F172A'
            : '#111118'
          : gender === 'male'
            ? '#F1F5F9'
            : '#FBF6F8';
      metaTheme.setAttribute('content', color);
    }
  }, [profile?.gender, profile?.theme_mode]);

  useEffect(() => {
    if (!hydrated || !authReady) return;
    if (!profile) {
      router.replace('/login');
      return;
    }
    if (!profile.onboarding_completed && pathname !== '/onboarding') {
      router.replace('/onboarding');
    }
  }, [hydrated, authReady, profile, pathname, router]);

  if (!hydrated || !authReady || !profile) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--bg)] text-[var(--text-muted)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-bright)]">
          <Activity className="h-6 w-6 animate-pulse" />
        </div>
        <p className="text-sm font-medium">Cargando DuoFit...</p>
      </div>
    );
  }

  const isWorkoutPlayer = pathname === '/workout';

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--text)]">
      <PwaRegister />
      <ToastViewport />
      <TopBar />
      <main
        className={
          isWorkoutPlayer
            ? 'mx-auto w-full max-w-2xl flex-1'
            : 'mx-auto w-full max-w-2xl flex-1 px-4 pb-28 pt-4'
        }
      >
        {children}
      </main>
      <ActiveWorkoutBanner />
      <BottomNav />
      {!isWorkoutPlayer && <BiometricGateModal />}
    </div>
  );
}
