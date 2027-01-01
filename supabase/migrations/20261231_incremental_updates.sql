-- ============================================================================
-- DuoFit PWA - Migración Incremental (NO destructiva)
-- Ejecutar en el SQL Editor de Supabase sin borrar datos existentes.
-- ============================================================================

-- 1. TAREA 2: Flag para ejercicios sustituidos en vivo dentro de session_sets
alter table public.session_sets
  add column if not exists is_substituted boolean not null default false;

-- 2. TAREA 3: Seguimiento opcional de fase del ciclo menstrual en workout_sessions
alter table public.workout_sessions
  add column if not exists menstrual_phase text;

do $$ begin
  alter table public.workout_sessions
    add constraint chk_workout_sessions_menstrual_phase
    check (
      menstrual_phase is null
      or menstrual_phase in ('menstrual', 'follicular', 'ovulatory', 'luteal')
    );
exception when duplicate_object then null; end $$;

-- 3. TAREA 4: Nuevo tipo de hito para estado en vivo "Estoy entrenando" en Duo Feed
alter type public.milestone_type add value if not exists 'training_now';
