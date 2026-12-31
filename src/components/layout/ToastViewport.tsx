'use client';

import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/lib/utils';

export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (toasts.length === 0) return null;

  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0" />,
    info: <Info className="h-4 w-4 text-[var(--accent-bright)] shrink-0" />,
    warning: <AlertTriangle className="h-4 w-4 text-[var(--warning)] shrink-0" />,
    error: <XCircle className="h-4 w-4 text-[var(--danger)] shrink-0" />,
  };

  return (
    <div className="fixed top-4 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex items-start gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 shadow-xl animate-fade-up'
          )}
        >
          <div className="mt-0.5">{iconMap[t.type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--text)] leading-tight">{t.title}</p>
            {t.description && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.description}</p>
            )}
          </div>
          <button
            onClick={() => dismiss(t.id)}
            aria-label="Descartar aviso"
            className="text-[var(--text-soft)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
