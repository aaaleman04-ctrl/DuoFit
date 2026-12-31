'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, Dumbbell, Moon, Mountain, Sun } from 'lucide-react';
import { GenderAvatar } from '@/components/ui/primitives';
import { useAppStore, useCurrentProfile, usePartnerProfile } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';

export function TopBar() {
  const pathname = usePathname();
  const profile = useCurrentProfile();
  const partner = usePartnerProfile();
  const mode = useAppStore((s) => s.mode);
  const toggleThemeMode = useAppStore((s) => s.toggleThemeMode);
  const switchDemoPartner = useAppStore((s) => s.switchDemoPartner);
  const pushToast = useToastStore((s) => s.push);

  if (pathname === '/workout' || !profile) {
    return null;
  }

  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--border)] backdrop-blur-xl pt-safe"
      style={{ backgroundColor: 'var(--nav-bg)' }}
    >
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <p className="text-sm font-extrabold tracking-tight text-[var(--text)]">DuoFit</p>
            <p className="mt-0.5 text-[10px] font-medium text-[var(--text-soft)]">
              {profile.gender === 'male' ? 'Tema Azul' : 'Tema Rose'}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          <Link
            href="/outdoor"
            aria-label="Workouts al aire libre"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--accent-bright)] transition-colors"
            title="Senderismo y Cardio Outdoor"
          >
            <Mountain className="h-4 w-4" />
          </Link>

          {mode === 'demo' && partner && (
            <button
              onClick={() => {
                switchDemoPartner();
                pushToast({
                  title: `Perfil activo: ${partner.full_name}`,
                  description: `Tema cambiado a ${partner.gender === 'male' ? 'Azul Moderno' : 'Rose Moderno'}.`,
                  type: 'info',
                });
              }}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              title="Cambiar entre los dos perfiles demo"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--partner)]" />
              <span className="hidden sm:inline">{partner.full_name}</span>
            </button>
          )}

          <button
            onClick={toggleThemeMode}
            aria-label="Cambiar modo oscuro o claro"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            {profile.theme_mode === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <Link href="/profile" aria-label="Mi perfil" className="ml-0.5">
            <GenderAvatar name={profile.full_name} gender={profile.gender} size="sm" />
          </Link>
        </div>
      </div>
    </header>
  );
}
