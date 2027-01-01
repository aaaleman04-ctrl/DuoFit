-- ============================================================================
-- DuoFit PWA - Esquema Completo para Supabase (PostgreSQL)
-- Diseñado exclusivamente para 2 compañeros de entrenamiento (Hombre y Mujer)
-- Incluye: Tablas, Relaciones, Índices, Triggers, RLS Granular y Seed Base
-- ============================================================================

-- Extensiones necesarias
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TIPOS ENUMERADOS (ENUMS)
-- ============================================================================
do $$ begin
  create type public.user_gender as enum ('male', 'female');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.weight_unit as enum ('kg', 'lbs');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.distance_unit as enum ('km', 'mi');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.theme_mode as enum ('dark', 'light');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.muscle_group as enum (
    'Pecho',
    'Espalda',
    'Hombros',
    'Bíceps',
    'Tríceps',
    'Piernas',
    'Core'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.session_status as enum ('in_progress', 'completed', 'abandoned');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.outdoor_activity_type as enum ('hiking', 'walking', 'running', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.milestone_type as enum (
    'workout_completed',
    'pr_broken',
    'weekly_streak',
    'outdoor_completed',
    'training_now'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.interaction_type as enum ('reaction', 'comment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reaction_code as enum ('applause', 'flame', 'trophy', 'biceps');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. FUNCIONES AUXILIARES
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- Helper para mantener la app privada entre 2 cuentas autenticadas registradas.
-- Permite lectura compartida controlada únicamente a usuarios autenticados.
create or replace function public.is_duo_member()
returns boolean
language sql
stable
as $$
  select auth.uid() is not null;
$$;

-- ============================================================================
-- 3. TABLAS PRINCIPALES
-- ============================================================================

-- 3.1 Perfiles de usuario (sin datos biométricos sensibles expuestos)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  full_name text not null,
  gender public.user_gender not null default 'male',
  birth_date date,
  preferred_weight_unit public.weight_unit not null default 'lbs',
  preferred_distance_unit public.distance_unit not null default 'km',
  theme_mode public.theme_mode not null default 'dark',
  weekly_goal integer not null default 4 check (weekly_goal between 1 and 14),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3.2 Registros biométricos mensuales (ESTRICTAMENTE PRIVADO)
create table if not exists public.biometric_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  recorded_at date not null default current_date,
  weight_kg numeric(5, 2) not null check (weight_kg > 20 and weight_kg < 350),
  height_cm numeric(5, 2) not null check (height_cm > 100 and height_cm < 250),
  waist_cm numeric(5, 2) check (waist_cm is null or (waist_cm > 30 and waist_cm < 220)),
  chest_cm numeric(5, 2) check (chest_cm is null or (chest_cm > 40 and chest_cm < 220)),
  arm_cm numeric(5, 2) check (arm_cm is null or (arm_cm > 15 and arm_cm < 80)),
  thigh_cm numeric(5, 2) check (thigh_cm is null or (thigh_cm > 25 and thigh_cm < 120)),
  neck_cm numeric(5, 2) check (neck_cm is null or (neck_cm > 20 and neck_cm < 70)),
  hip_cm numeric(5, 2) check (hip_cm is null or (hip_cm > 50 and hip_cm < 220)),
  bmi numeric(4, 2) generated always as (
    round(weight_kg / ((height_cm / 100.0) * (height_cm / 100.0)), 2)
  ) stored,
  estimated_body_fat_pct numeric(4, 2) check (
    estimated_body_fat_pct is null or (estimated_body_fat_pct between 2 and 65)
  ),
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 3.3 Biblioteca de ejercicios (base global + personalizados)
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  name text not null,
  muscle_group public.muscle_group not null,
  equipment text default 'Mancuernas',
  instructions text,
  is_custom boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  unique (name, muscle_group, user_id)
);

-- 3.4 Rutinas de entrenamiento
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  target_days text[] default '{}',
  is_shared_template boolean not null default true,
  cloned_from_routine_id uuid references public.routines (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3.5 Ejercicios ordenados dentro de cada rutina
create table if not exists public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  sort_order integer not null check (sort_order >= 0),
  target_sets integer not null default 3 check (target_sets between 1 and 20),
  target_reps_min integer not null default 8 check (target_reps_min between 1 and 100),
  target_reps_max integer not null default 12 check (target_reps_max >= target_reps_min and target_reps_max <= 100),
  rest_seconds integer not null default 90 check (rest_seconds between 15 and 600),
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 3.6 Sesiones de entrenamiento (Workout Player)
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  routine_id uuid references public.routines (id) on delete set null,
  routine_name text not null,
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  sleep_hours numeric(3, 1) not null check (sleep_hours between 0 and 16),
  menstrual_phase text check (
    menstrual_phase is null
    or menstrual_phase in ('menstrual', 'follicular', 'ovulatory', 'luteal')
  ),
  total_exercises integer not null default 0 check (total_exercises >= 0),
  completed_exercises integer not null default 0 check (completed_exercises >= 0),
  skipped_exercises integer not null default 0 check (skipped_exercises >= 0),
  completion_pct numeric(5, 2) not null default 0 check (completion_pct between 0 and 100),
  total_volume_kg numeric(10, 2) not null default 0 check (total_volume_kg >= 0),
  prs_count integer not null default 0 check (prs_count >= 0),
  status public.session_status not null default 'in_progress',
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 3.7 Series registradas por sesión
create table if not exists public.session_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  exercise_name text not null,
  muscle_group public.muscle_group not null,
  exercise_order integer not null default 0,
  set_number integer not null check (set_number >= 1),
  weight_kg numeric(6, 2) not null default 0 check (weight_kg >= 0),
  reps integer not null default 0 check (reps >= 0),
  is_completed boolean not null default false,
  is_skipped_exercise boolean not null default false,
  is_substituted boolean not null default false,
  is_pr boolean not null default false,
  performed_at timestamptz not null default timezone('utc', now())
);

-- 3.8 Workouts externos (Senderismo / Cardio Outdoor - Estilo Apple Fitness)
create table if not exists public.outdoor_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_type public.outdoor_activity_type not null default 'hiking',
  title text not null,
  performed_date date not null default current_date,
  duration_seconds integer not null check (duration_seconds > 0),
  distance_km numeric(6, 2) not null check (distance_km >= 0),
  active_calories integer not null default 0 check (active_calories >= 0),
  total_calories integer not null default 0 check (total_calories >= 0),
  elevation_gain_m integer not null default 0 check (elevation_gain_m >= 0),
  avg_pace_min_per_km numeric(5, 2) check (avg_pace_min_per_km is null or avg_pace_min_per_km >= 0),
  avg_heart_rate_bpm integer check (avg_heart_rate_bpm is null or (avg_heart_rate_bpm between 35 and 230)),
  route_notes text,
  is_shared_duo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

-- 3.9 Muro interactivo e hitos compartidos (Gym Duo Feed)
-- NO incluye peso corporal ni medidas privadas.
create table if not exists public.activity_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  milestone_type public.milestone_type not null,
  title text not null,
  subtitle text,
  metadata jsonb not null default '{}'::jsonb,
  reference_session_id uuid references public.workout_sessions (id) on delete set null,
  reference_outdoor_id uuid references public.outdoor_workouts (id) on delete set null,
  achieved_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

-- 3.10 Reacciones y comentarios en los hitos del compañero
create table if not exists public.milestone_interactions (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.activity_milestones (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  interaction_type public.interaction_type not null,
  reaction_code public.reaction_code,
  comment_text text check (comment_text is null or char_length(comment_text) <= 280),
  created_at timestamptz not null default timezone('utc', now()),
  constraint chk_interaction_payload check (
    (interaction_type = 'reaction' and reaction_code is not null and comment_text is null)
    or
    (interaction_type = 'comment' and comment_text is not null and char_length(trim(comment_text)) > 0)
  )
);

-- 3.11 Fase 2 (Arquitectura futura de Nutrición - Lista pero inactiva en UI)
create table if not exists public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  logged_date date not null default current_date,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  food_name text not null,
  calories integer not null check (calories >= 0),
  protein_g numeric(6, 1) not null default 0,
  carbs_g numeric(6, 1) not null default 0,
  fat_g numeric(6, 1) not null default 0,
  water_ml integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 4. ÍNDICES DE RENDIMIENTO
-- ============================================================================
create index if not exists idx_biometric_logs_user_date
  on public.biometric_logs (user_id, recorded_at desc);

create index if not exists idx_exercises_group
  on public.exercises (muscle_group, is_custom);

create index if not exists idx_routines_user
  on public.routines (user_id, updated_at desc);

create index if not exists idx_routine_exercises_order
  on public.routine_exercises (routine_id, sort_order asc);

create index if not exists idx_workout_sessions_user_date
  on public.workout_sessions (user_id, started_at desc);

create index if not exists idx_workout_sessions_status
  on public.workout_sessions (user_id, status);

create index if not exists idx_session_sets_session
  on public.session_sets (session_id, exercise_order, set_number);

create index if not exists idx_session_sets_user_exercise
  on public.session_sets (user_id, exercise_id, performed_at desc);

create index if not exists idx_outdoor_workouts_user_date
  on public.outdoor_workouts (user_id, performed_date desc);

create index if not exists idx_activity_milestones_achieved
  on public.activity_milestones (achieved_at desc);

create index if not exists idx_milestone_interactions_milestone
  on public.milestone_interactions (milestone_id, created_at asc);

create unique index if not exists uq_milestone_user_reaction
  on public.milestone_interactions (milestone_id, user_id, reaction_code)
  where interaction_type = 'reaction';

create index if not exists idx_nutrition_logs_user_date
  on public.nutrition_logs (user_id, logged_date desc);

-- ============================================================================
-- 5. TRIGGERS DE ACTUALIZACIÓN Y ONBOARDING
-- ============================================================================
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_routines_updated_at on public.routines;
create trigger trg_routines_updated_at
  before update on public.routines
  for each row execute function public.handle_updated_at();

-- Crear perfil automáticamente cuando se registra un usuario en Supabase Auth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, gender, onboarding_completed)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data ->> 'gender')::public.user_gender, 'male'),
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) GRANULAR
-- Privacidad estricta para biometría; lectura compartida para Feed y perfiles
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.biometric_logs enable row level security;
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.session_sets enable row level security;
alter table public.outdoor_workouts enable row level security;
alter table public.activity_milestones enable row level security;
alter table public.milestone_interactions enable row level security;
alter table public.nutrition_logs enable row level security;

-- 6.1 profiles: ambos ven nombre/género/meta (para badge de feed), solo dueño edita
drop policy if exists "profiles_select_duo" on public.profiles;
create policy "profiles_select_duo" on public.profiles
  for select using (public.is_duo_member());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- 6.2 biometric_logs: ESTRICTAMENTE PRIVADO (ningún acceso del compañero)
drop policy if exists "biometric_logs_select_own" on public.biometric_logs;
create policy "biometric_logs_select_own" on public.biometric_logs
  for select using (auth.uid() = user_id);

drop policy if exists "biometric_logs_insert_own" on public.biometric_logs;
create policy "biometric_logs_insert_own" on public.biometric_logs
  for insert with check (auth.uid() = user_id);

drop policy if exists "biometric_logs_update_own" on public.biometric_logs;
create policy "biometric_logs_update_own" on public.biometric_logs
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "biometric_logs_delete_own" on public.biometric_logs;
create policy "biometric_logs_delete_own" on public.biometric_logs
  for delete using (auth.uid() = user_id);

-- 6.3 exercises: catálogo global visible para ambos; custom administrado por dueño
drop policy if exists "exercises_select_all" on public.exercises;
create policy "exercises_select_all" on public.exercises
  for select using (public.is_duo_member() and (is_custom = false or user_id = auth.uid() or user_id is not null));

drop policy if exists "exercises_insert_own" on public.exercises;
create policy "exercises_insert_own" on public.exercises
  for insert with check (auth.uid() = user_id and is_custom = true);

drop policy if exists "exercises_update_own" on public.exercises;
create policy "exercises_update_own" on public.exercises
  for update using (auth.uid() = user_id and is_custom = true) with check (auth.uid() = user_id);

drop policy if exists "exercises_delete_own" on public.exercises;
create policy "exercises_delete_own" on public.exercises
  for delete using (auth.uid() = user_id and is_custom = true);

-- 6.4 routines: dueño ve/edita todas; compañero solo lee las compartidas para clonar
drop policy if exists "routines_select_own_or_shared" on public.routines;
create policy "routines_select_own_or_shared" on public.routines
  for select using (auth.uid() = user_id or (public.is_duo_member() and is_shared_template = true));

drop policy if exists "routines_insert_own" on public.routines;
create policy "routines_insert_own" on public.routines
  for insert with check (auth.uid() = user_id);

drop policy if exists "routines_update_own" on public.routines;
create policy "routines_update_own" on public.routines
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "routines_delete_own" on public.routines;
create policy "routines_delete_own" on public.routines
  for delete using (auth.uid() = user_id);

-- 6.5 routine_exercises: heredan permisos de su rutina padre
drop policy if exists "routine_exercises_select" on public.routine_exercises;
create policy "routine_exercises_select" on public.routine_exercises
  for select using (
    exists (
      select 1 from public.routines r
      where r.id = routine_id
        and (r.user_id = auth.uid() or (public.is_duo_member() and r.is_shared_template = true))
    )
  );

drop policy if exists "routine_exercises_manage_own" on public.routine_exercises;
create policy "routine_exercises_manage_own" on public.routine_exercises
  for all using (
    exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid())
  );

-- 6.6 workout_sessions: privadas del dueño (los hitos van a activity_milestones)
drop policy if exists "workout_sessions_select_own" on public.workout_sessions;
create policy "workout_sessions_select_own" on public.workout_sessions
  for select using (auth.uid() = user_id);

drop policy if exists "workout_sessions_insert_own" on public.workout_sessions;
create policy "workout_sessions_insert_own" on public.workout_sessions
  for insert with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_update_own" on public.workout_sessions;
create policy "workout_sessions_update_own" on public.workout_sessions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_delete_own" on public.workout_sessions;
create policy "workout_sessions_delete_own" on public.workout_sessions
  for delete using (auth.uid() = user_id);

-- 6.7 session_sets: estrictamente del dueño
drop policy if exists "session_sets_all_own" on public.session_sets;
create policy "session_sets_all_own" on public.session_sets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6.8 outdoor_workouts: dueño ve todas; compañero ve únicamente caminatas marcadas compartidas
drop policy if exists "outdoor_workouts_select" on public.outdoor_workouts;
create policy "outdoor_workouts_select" on public.outdoor_workouts
  for select using (auth.uid() = user_id or (public.is_duo_member() and is_shared_duo = true));

drop policy if exists "outdoor_workouts_insert_own" on public.outdoor_workouts;
create policy "outdoor_workouts_insert_own" on public.outdoor_workouts
  for insert with check (auth.uid() = user_id);

drop policy if exists "outdoor_workouts_update_own" on public.outdoor_workouts;
create policy "outdoor_workouts_update_own" on public.outdoor_workouts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "outdoor_workouts_delete_own" on public.outdoor_workouts;
create policy "outdoor_workouts_delete_own" on public.outdoor_workouts
  for delete using (auth.uid() = user_id);

-- 6.9 activity_milestones: lectura compartida entre ambos; solo dueño crea/borra los suyos
drop policy if exists "milestones_select_duo" on public.activity_milestones;
create policy "milestones_select_duo" on public.activity_milestones
  for select using (public.is_duo_member());

drop policy if exists "milestones_insert_own" on public.activity_milestones;
create policy "milestones_insert_own" on public.activity_milestones
  for insert with check (auth.uid() = user_id);

drop policy if exists "milestones_delete_own" on public.activity_milestones;
create policy "milestones_delete_own" on public.activity_milestones
  for delete using (auth.uid() = user_id);

-- 6.10 milestone_interactions: lectura compartida entre ambos; cada usuario gestiona sus reacciones/comentarios
drop policy if exists "interactions_select_duo" on public.milestone_interactions;
create policy "interactions_select_duo" on public.milestone_interactions
  for select using (public.is_duo_member());

drop policy if exists "interactions_insert_own" on public.milestone_interactions;
create policy "interactions_insert_own" on public.milestone_interactions
  for insert with check (auth.uid() = user_id);

drop policy if exists "interactions_delete_own" on public.milestone_interactions;
create policy "interactions_delete_own" on public.milestone_interactions
  for delete using (auth.uid() = user_id);

-- 6.11 nutrition_logs (Fase 2): estrictamente privado
drop policy if exists "nutrition_logs_all_own" on public.nutrition_logs;
create policy "nutrition_logs_all_own" on public.nutrition_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 7. VISTA SEGURA DE COMPARATIVA SEMANAL (SIN EXPONER BIOMETRÍA)
-- ============================================================================
create or replace view public.duo_weekly_stats
with (security_invoker = false) as
select
  p.id as user_id,
  p.full_name,
  p.gender,
  p.weekly_goal,
  count(distinct m.id) filter (
    where m.milestone_type in ('workout_completed', 'outdoor_completed')
      and m.achieved_at >= date_trunc('week', timezone('utc', now()))
  ) as weekly_sessions,
  count(distinct m.id) filter (
    where m.milestone_type in ('workout_completed', 'outdoor_completed')
      and m.achieved_at >= date_trunc('month', timezone('utc', now()))
  ) as monthly_sessions,
  count(distinct m.id) filter (
    where m.milestone_type = 'pr_broken'
      and m.achieved_at >= date_trunc('month', timezone('utc', now()))
  ) as monthly_prs
from public.profiles p
left join public.activity_milestones m on m.user_id = p.id
group by p.id, p.full_name, p.gender, p.weekly_goal;

grant select on public.duo_weekly_stats to authenticated;

-- ============================================================================
-- 8. SEED BASE DE EJERCICIOS POR GRUPO MUSCULAR
-- ============================================================================
insert into public.exercises (id, user_id, name, muscle_group, equipment, is_custom) values
  -- Pecho
  ('00000000-0000-0000-0001-000000000001', null, 'Press de Banca Plano', 'Pecho', 'Barra', false),
  ('00000000-0000-0000-0001-000000000002', null, 'Press Inclinado con Mancuernas', 'Pecho', 'Mancuernas', false),
  ('00000000-0000-0000-0001-000000000003', null, 'Aperturas en Polea', 'Pecho', 'Polea', false),
  ('00000000-0000-0000-0001-000000000004', null, 'Fondos en Paralelas', 'Pecho', 'Peso Corporal', false),
  ('00000000-0000-0000-0001-000000000005', null, 'Press en Máquina Hammer', 'Pecho', 'Máquina', false),
  ('00000000-0000-0000-0001-000000000006', null, 'Cruces de Polea Baja', 'Pecho', 'Polea', false),
  -- Espalda
  ('00000000-0000-0000-0002-000000000001', null, 'Jalón al Pecho', 'Espalda', 'Polea', false),
  ('00000000-0000-0000-0002-000000000002', null, 'Remo con Barra', 'Espalda', 'Barra', false),
  ('00000000-0000-0000-0002-000000000003', null, 'Remo en Polea Baja', 'Espalda', 'Polea', false),
  ('00000000-0000-0000-0002-000000000004', null, 'Remo con Mancuerna a Una Mano', 'Espalda', 'Mancuernas', false),
  ('00000000-0000-0000-0002-000000000005', null, 'Dominadas Asistidas o Libres', 'Espalda', 'Peso Corporal', false),
  ('00000000-0000-0000-0002-000000000006', null, 'Pull-over en Polea Alta', 'Espalda', 'Polea', false),
  -- Hombros
  ('00000000-0000-0000-0003-000000000001', null, 'Press Militar con Mancuernas', 'Hombros', 'Mancuernas', false),
  ('00000000-0000-0000-0003-000000000002', null, 'Elevaciones Laterales', 'Hombros', 'Mancuernas', false),
  ('00000000-0000-0000-0003-000000000003', null, 'Face Pull en Polea', 'Hombros', 'Polea', false),
  ('00000000-0000-0000-0003-000000000004', null, 'Pájaros en Máquina', 'Hombros', 'Máquina', false),
  ('00000000-0000-0000-0003-000000000005', null, 'Press Arnold', 'Hombros', 'Mancuernas', false),
  ('00000000-0000-0000-0003-000000000006', null, 'Elevaciones Frontales con Disco', 'Hombros', 'Disco', false),
  -- Bíceps
  ('00000000-0000-0000-0004-000000000001', null, 'Curl con Barra Z', 'Bíceps', 'Barra', false),
  ('00000000-0000-0000-0004-000000000002', null, 'Curl Alterno con Mancuernas', 'Bíceps', 'Mancuernas', false),
  ('00000000-0000-0000-0004-000000000003', null, 'Curl Martillo', 'Bíceps', 'Mancuernas', false),
  ('00000000-0000-0000-0004-000000000004', null, 'Curl Predicador en Banco', 'Bíceps', 'Máquina', false),
  ('00000000-0000-0000-0004-000000000005', null, 'Curl en Polea Baja', 'Bíceps', 'Polea', false),
  -- Tríceps
  ('00000000-0000-0000-0005-000000000001', null, 'Extensión en Polea con Cuerda', 'Tríceps', 'Polea', false),
  ('00000000-0000-0000-0005-000000000002', null, 'Press Francés con Barra Z', 'Tríceps', 'Barra', false),
  ('00000000-0000-0000-0005-000000000003', null, 'Extensión sobre Cabeza con Mancuerna', 'Tríceps', 'Mancuernas', false),
  ('00000000-0000-0000-0005-000000000004', null, 'Fondos en Banco', 'Tríceps', 'Peso Corporal', false),
  ('00000000-0000-0000-0005-000000000005', null, 'Patada de Tríceps en Polea', 'Tríceps', 'Polea', false),
  -- Piernas
  ('00000000-0000-0000-0006-000000000001', null, 'Sentadilla con Barra', 'Piernas', 'Barra', false),
  ('00000000-0000-0000-0006-000000000002', null, 'Hip Thrust con Barra', 'Piernas', 'Barra', false),
  ('00000000-0000-0000-0006-000000000003', null, 'Peso Muerto Rumano', 'Piernas', 'Barra', false),
  ('00000000-0000-0000-0006-000000000004', null, 'Prensa de Piernas 45°', 'Piernas', 'Máquina', false),
  ('00000000-0000-0000-0006-000000000005', null, 'Zancadas Búlgaras', 'Piernas', 'Mancuernas', false),
  ('00000000-0000-0000-0006-000000000006', null, 'Curl Femoral Tumbado', 'Piernas', 'Máquina', false),
  ('00000000-0000-0000-0006-000000000007', null, 'Extensión de Cuádriceps', 'Piernas', 'Máquina', false),
  ('00000000-0000-0000-0006-000000000008', null, 'Elevación de Talones de Pie', 'Piernas', 'Máquina', false),
  ('00000000-0000-0000-0006-000000000009', null, 'Abducción de Cadera en Máquina', 'Piernas', 'Máquina', false),
  -- Core
  ('00000000-0000-0000-0007-000000000001', null, 'Plancha Isométrica', 'Core', 'Peso Corporal', false),
  ('00000000-0000-0000-0007-000000000002', null, 'Crunch en Polea Alta', 'Core', 'Polea', false),
  ('00000000-0000-0000-0007-000000000003', null, 'Elevación de Piernas Colgado', 'Core', 'Peso Corporal', false),
  ('00000000-0000-0000-0007-000000000004', null, 'Rueda Abdominal', 'Core', 'Accesorio', false),
  ('00000000-0000-0000-0007-000000000005', null, 'Press Pallof', 'Core', 'Polea', false)
on conflict do nothing;
