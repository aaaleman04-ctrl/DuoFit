'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] shadow-sm active:scale-[0.98]',
    secondary:
      'bg-[var(--bg-subtle)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--border-strong)] active:scale-[0.98]',
    ghost:
      'bg-transparent text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-subtle)]',
    danger:
      'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/30 hover:bg-[var(--danger)] hover:text-white active:scale-[0.98]',
    success:
      'bg-[var(--success)] text-white hover:opacity-90 active:scale-[0.98]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3 text-xs font-semibold rounded-xl gap-1.5',
    md: 'h-11 px-4 text-sm font-semibold rounded-xl gap-2',
    lg: 'h-13 px-5 text-base font-bold rounded-2xl gap-2.5',
    icon: 'h-10 w-10 rounded-xl p-0 justify-center',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4',
        className
      )}
      style={{ boxShadow: 'var(--shadow-card)' }}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  className,
  tone = 'accent',
  children,
}: {
  className?: string;
  tone?: 'accent' | 'partner' | 'neutral' | 'success' | 'warning' | 'danger';
  children: React.ReactNode;
}) {
  const tones = {
    accent: 'bg-[var(--accent-soft)] text-[var(--accent-bright)] border-[var(--accent)]/30',
    partner: 'bg-[var(--partner-soft)] text-[var(--partner)] border-[var(--partner)]/30',
    neutral: 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border-[var(--border)]',
    success: 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/30',
    warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/30',
    danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function Input({ className, label, hint, id, ...props }: InputProps) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-[var(--text-muted)]">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          'h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-input)] px-3.5 text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] transition-all',
          className
        )}
        {...props}
      />
      {hint && <p className="text-[11px] text-[var(--text-soft)]">{hint}</p>}
    </div>
  );
}

export function Textarea({
  className,
  label,
  id,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-[var(--text-muted)]">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={cn(
          'w-full rounded-xl border border-[var(--border)] bg-[var(--bg-input)] p-3 text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] transition-all resize-none',
          className
        )}
        {...props}
      />
    </div>
  );
}

export function ProgressBar({
  value,
  className,
  barClassName,
}: {
  value: number;
  className?: string;
  barClassName?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        'h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]',
        className
      )}
    >
      <div
        className={cn(
          'h-full rounded-full bg-[var(--accent)] transition-all duration-300',
          barClassName
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  dismissible = true,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose?: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  dismissible?: boolean;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={dismissible ? onClose : undefined}
      />
      <div
        className={cn(
          'relative z-10 flex max-h-[92dvh] w-full flex-col rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl animate-fade-up',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--text)] leading-tight">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
          {dismissible && onClose && (
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
}

export function GenderAvatar({
  name,
  gender,
  size = 'md',
}: {
  name: string;
  gender: 'male' | 'female';
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
  };
  const palette =
    gender === 'male'
      ? 'bg-gradient-to-br from-blue-600 to-sky-400 text-white'
      : 'bg-gradient-to-br from-rose-600 to-pink-400 text-white';

  const initials = name
    .trim()
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-2xl font-bold shadow-sm select-none',
        sizes[size],
        palette
      )}
    >
      {initials || 'D'}
    </div>
  );
}
