import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { DistanceUnit, WeightUnit } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const KG_TO_LBS = 2.20462;
export const KM_TO_MI = 0.621371;

export function kgToDisplay(kg: number, unit: WeightUnit, decimals = 1): number {
  const val = unit === 'lbs' ? kg * KG_TO_LBS : kg;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function displayToKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const kg = unit === 'lbs' ? value / KG_TO_LBS : value;
  return Math.round(kg * 100) / 100;
}

export function kmToDisplay(km: number, unit: DistanceUnit, decimals = 2): number {
  const val = unit === 'mi' ? km * KM_TO_MI : km;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function displayToKm(value: number, unit: DistanceUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const km = unit === 'mi' ? value / KM_TO_MI : value;
  return Math.round(km * 100) / 100;
}

export function formatWeight(kg: number, unit: WeightUnit, showUnit = true): string {
  const v = kgToDisplay(kg, unit, unit === 'lbs' ? 0 : 1);
  return showUnit ? `${v} ${unit}` : `${v}`;
}

export function formatVolume(kg: number, unit: WeightUnit): string {
  const v = Math.round(kgToDisplay(kg, unit, 0));
  return `${v.toLocaleString('es-ES')} ${unit}`;
}

export function formatDistance(km: number, unit: DistanceUnit): string {
  const v = kmToDisplay(km, unit, 2);
  return `${v.toFixed(v % 1 === 0 ? 1 : 2)} ${unit}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationHuman(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  return `${mins} min`;
}

export function formatPace(minPerKm: number | null, unit: DistanceUnit): string {
  if (!minPerKm || !Number.isFinite(minPerKm) || minPerKm <= 0) return '--:--';
  const pace = unit === 'mi' ? minPerKm / KM_TO_MI : minPerKm;
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  if (secs === 60) {
    return `${mins + 1}:00 /${unit}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')} /${unit}`;
}

export function parseDurationInput(hhmmss: string): number {
  const clean = hhmmss.trim();
  if (!clean) return 0;
  const parts = clean.split(':').map((p) => Number(p) || 0);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] * 60;
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatDateLong(dateStr: string): string {
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  return d.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function roundWeightIncrement(value: number, unit: WeightUnit): number {
  const step = unit === 'lbs' ? 5 : 2.5;
  return Math.round(value / step) * step;
}
