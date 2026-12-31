'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, Dumbbell, Home, Sparkles, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/routines', label: 'Rutinas', icon: Dumbbell },
  { href: '/feed', label: 'Duo Feed', icon: Users },
  { href: '/calendar', label: 'Progreso', icon: CalendarDays },
  { href: '/coach', label: 'Coach IA', icon: Sparkles },
];

export function BottomNav() {
  const pathname = usePathname();

  if (pathname === '/workout') {
    return null;
  }

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] backdrop-blur-xl pb-safe"
      style={{ backgroundColor: 'var(--nav-bg)' }}
    >
      <div className="mx-auto grid max-w-2xl grid-cols-5 px-2 pt-1.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 rounded-2xl py-2 transition-all',
                active
                  ? 'text-[var(--accent-bright)]'
                  : 'text-[var(--text-soft)] hover:text-[var(--text-muted)]'
              )}
            >
              <span
                className={cn(
                  'flex h-8 w-12 items-center justify-center rounded-full transition-all',
                  active && 'bg-[var(--accent-soft)]'
                )}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span className="text-[10px] font-semibold leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
