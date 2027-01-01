-- ============================================================================
-- DuoFit PWA - Solución Definitiva de Permisos (GRANT + RLS) para Ambos Usuarios
-- Ejecutar UNA VEZ completo en el SQL Editor de tu proyecto Supabase.
-- Soluciona: "permission denied for table profiles" y previene errores en
-- TODAS las tablas (biometría, rutinas, sesiones, outdoor, feed y nutrición).
-- ============================================================================

-- 1. Permisos de esquema y tablas para el rol authenticated
grant usage on schema public to authenticated;
grant usage on schema public to anon;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.biometric_logs to authenticated;
grant select, insert, update, delete on table public.exercises to authenticated;
grant select, insert, update, delete on table public.routines to authenticated;
grant select, insert, update, delete on table public.routine_exercises to authenticated;
grant select, insert, update, delete on table public.workout_sessions to authenticated;
grant select, insert, update, delete on table public.session_sets to authenticated;
grant select, insert, update, delete on table public.outdoor_workouts to authenticated;
grant select, insert, update, delete on table public.activity_milestones to authenticated;
grant select, insert, update, delete on table public.milestone_interactions to authenticated;
grant select, insert, update, delete on table public.nutrition_logs to authenticated;

grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_duo_member() to authenticated;

-- 2. Permisos sobre la vista comparativa (si existe)
do $$ begin
  grant select on public.duo_weekly_stats to authenticated;
exception when undefined_table then null; end $$;

-- 3. Asegurar RLS habilitado en todas las tablas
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

-- 4. Políticas RLS limpias e idempotentes para ambos usuarios autenticados

-- 4.1 profiles: ambos leen nombre/género/meta; cada usuario crea/edita solo su perfil
drop policy if exists "profiles_select_duo" on public.profiles;
create policy "profiles_select_duo" on public.profiles
  for select to authenticated using (auth.uid() is not null);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- 4.2 biometric_logs: ESTRICTAMENTE PRIVADO (solo el dueño lee/escribe)
drop policy if exists "biometric_logs_select_own" on public.biometric_logs;
create policy "biometric_logs_select_own" on public.biometric_logs
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "biometric_logs_insert_own" on public.biometric_logs;
create policy "biometric_logs_insert_own" on public.biometric_logs
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "biometric_logs_update_own" on public.biometric_logs;
create policy "biometric_logs_update_own" on public.biometric_logs
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "biometric_logs_delete_own" on public.biometric_logs;
create policy "biometric_logs_delete_own" on public.biometric_logs
  for delete to authenticated using (auth.uid() = user_id);

-- 4.3 exercises: catálogo global + personalizados visibles para ambos; dueño gestiona los suyos
drop policy if exists "exercises_select_all" on public.exercises;
create policy "exercises_select_all" on public.exercises
  for select to authenticated using (auth.uid() is not null);

drop policy if exists "exercises_insert_own" on public.exercises;
create policy "exercises_insert_own" on public.exercises
  for insert to authenticated with check (auth.uid() = user_id and is_custom = true);

drop policy if exists "exercises_update_own" on public.exercises;
create policy "exercises_update_own" on public.exercises
  for update to authenticated using (auth.uid() = user_id and is_custom = true) with check (auth.uid() = user_id);

drop policy if exists "exercises_delete_own" on public.exercises;
create policy "exercises_delete_own" on public.exercises
  for delete to authenticated using (auth.uid() = user_id and is_custom = true);

-- 4.4 routines: dueño ve/edita todas; compañero lee las compartidas para clonar
drop policy if exists "routines_select_own_or_shared" on public.routines;
create policy "routines_select_own_or_shared" on public.routines
  for select to authenticated using (auth.uid() = user_id or is_shared_template = true);

drop policy if exists "routines_insert_own" on public.routines;
create policy "routines_insert_own" on public.routines
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "routines_update_own" on public.routines;
create policy "routines_update_own" on public.routines
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "routines_delete_own" on public.routines;
create policy "routines_delete_own" on public.routines
  for delete to authenticated using (auth.uid() = user_id);

-- 4.5 routine_exercises
drop policy if exists "routine_exercises_select" on public.routine_exercises;
create policy "routine_exercises_select" on public.routine_exercises
  for select to authenticated using (
    exists (
      select 1 from public.routines r
      where r.id = routine_id and (r.user_id = auth.uid() or r.is_shared_template = true)
    )
  );

drop policy if exists "routine_exercises_manage_own" on public.routine_exercises;
create policy "routine_exercises_manage_own" on public.routine_exercises
  for all to authenticated using (
    exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid())
  );

-- 4.6 workout_sessions: privadas del dueño
drop policy if exists "workout_sessions_select_own" on public.workout_sessions;
create policy "workout_sessions_select_own" on public.workout_sessions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "workout_sessions_insert_own" on public.workout_sessions;
create policy "workout_sessions_insert_own" on public.workout_sessions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_update_own" on public.workout_sessions;
create policy "workout_sessions_update_own" on public.workout_sessions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_delete_own" on public.workout_sessions;
create policy "workout_sessions_delete_own" on public.workout_sessions
  for delete to authenticated using (auth.uid() = user_id);

-- 4.7 session_sets: estrictamente del dueño
drop policy if exists "session_sets_all_own" on public.session_sets;
create policy "session_sets_all_own" on public.session_sets
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4.8 outdoor_workouts: dueño gestiona las suyas; compañero ve las compartidas
drop policy if exists "outdoor_workouts_select" on public.outdoor_workouts;
create policy "outdoor_workouts_select" on public.outdoor_workouts
  for select to authenticated using (auth.uid() = user_id or is_shared_duo = true);

drop policy if exists "outdoor_workouts_insert_own" on public.outdoor_workouts;
create policy "outdoor_workouts_insert_own" on public.outdoor_workouts
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "outdoor_workouts_update_own" on public.outdoor_workouts;
create policy "outdoor_workouts_update_own" on public.outdoor_workouts
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "outdoor_workouts_delete_own" on public.outdoor_workouts;
create policy "outdoor_workouts_delete_own" on public.outdoor_workouts
  for delete to authenticated using (auth.uid() = user_id);

-- 4.9 activity_milestones: lectura compartida entre ambos; dueño crea/borra
drop policy if exists "milestones_select_duo" on public.activity_milestones;
create policy "milestones_select_duo" on public.activity_milestones
  for select to authenticated using (auth.uid() is not null);

drop policy if exists "milestones_insert_own" on public.activity_milestones;
create policy "milestones_insert_own" on public.activity_milestones
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "milestones_delete_own" on public.activity_milestones;
create policy "milestones_delete_own" on public.activity_milestones
  for delete to authenticated using (auth.uid() = user_id);

-- 4.10 milestone_interactions: lectura compartida; cada usuario gestiona las suyas
drop policy if exists "interactions_select_duo" on public.milestone_interactions;
create policy "interactions_select_duo" on public.milestone_interactions
  for select to authenticated using (auth.uid() is not null);

drop policy if exists "interactions_insert_own" on public.milestone_interactions;
create policy "interactions_insert_own" on public.milestone_interactions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "interactions_delete_own" on public.milestone_interactions;
create policy "interactions_delete_own" on public.milestone_interactions
  for delete to authenticated using (auth.uid() = user_id);

-- 4.11 nutrition_logs (Fase 2): estrictamente privado
drop policy if exists "nutrition_logs_all_own" on public.nutrition_logs;
create policy "nutrition_logs_all_own" on public.nutrition_logs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Garantizar que los usuarios ya creados en auth.users tengan su fila en profiles
insert into public.profiles (id, email, full_name, gender, onboarding_completed)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1)),
  coalesce((u.raw_user_meta_data ->> 'gender')::public.user_gender, 'male'),
  false
from auth.users u
on conflict (id) do nothing;
