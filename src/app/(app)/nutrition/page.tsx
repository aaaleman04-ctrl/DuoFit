'use client';

import { ArrowLeft, Database, Droplets, Flame, Utensils } from 'lucide-react';
import Link from 'next/link';
import { Badge, Button, Card } from '@/components/ui/primitives';

export default function NutritionPlaceholderPage() {
  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
              Nutrición y Macros
            </h1>
            <Badge tone="neutral">Fase 2</Badge>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Arquitectura escalable lista para incorporar seguimiento nutricional diario.
          </p>
        </div>
        <Link href="/">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            <span>Volver</span>
          </Button>
        </Link>
      </div>

      <Card className="p-6 text-center space-y-3">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-bright)]">
          <Utensils className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-extrabold text-[var(--text)]">Próximamente</h2>
        <p className="mx-auto max-w-sm text-xs text-[var(--text-muted)] leading-relaxed">
          Este módulo ya cuenta con su tabla `nutrition_logs` y políticas RLS estrictamente
          privadas en el esquema SQL de Supabase.
        </p>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 opacity-75">
        <Card className="p-4 space-y-1.5">
          <Flame className="h-4 w-4 text-amber-400" />
          <p className="text-xs font-bold text-[var(--text)]">Calorías Diarias</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Balance calórico conectado con tus salidas outdoor y días de fuerza.
          </p>
        </Card>
        <Card className="p-4 space-y-1.5">
          <Database className="h-4 w-4 text-[var(--accent-bright)]" />
          <p className="text-xs font-bold text-[var(--text)]">Macros (P / C / G)</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Desglose por comida (desayuno, almuerzo, cena y snacks).
          </p>
        </Card>
        <Card className="p-4 space-y-1.5">
          <Droplets className="h-4 w-4 text-sky-400" />
          <p className="text-xs font-bold text-[var(--text)]">Hidratación</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Registro rápido de agua en mililitros vinculado al día.
          </p>
        </Card>
      </div>
    </div>
  );
}
