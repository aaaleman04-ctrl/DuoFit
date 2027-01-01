'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { BASE_EXERCISES } from '@/lib/constants';
import {
  calculateBMI,
  estimateBodyFatPct,
  getBestWeightForExercise,
  getExerciseHistoryReference,
} from '@/lib/calculations';
import {
  createSeedBiometrics,
  createSeedInteractions,
  createSeedMilestones,
  createSeedOutdoorWorkouts,
  createSeedProfiles,
  createSeedRoutines,
  createSeedSessions,
  DEMO_FEMALE_ID,
  DEMO_MALE_ID,
} from '@/lib/seed-data';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  ActiveWorkoutDraft,
  ActivityMilestone,
  BiometricLog,
  DistanceUnit,
  Exercise,
  MenstrualPhase,
  MilestoneInteraction,
  MuscleGroup,
  OutdoorActivityType,
  OutdoorWorkout,
  Profile,
  ReactionCode,
  Routine,
  RoutineExercise,
  SessionSet,
  ThemeMode,
  UserGender,
  WeightUnit,
  WorkoutSession,
  WorkoutSummaryResult,
} from '@/lib/types';
import { displayToKg, kgToDisplay, toISODate, uid } from '@/lib/utils';

export interface BiometricInput {
  recorded_at?: string;
  weight_display: number;
  weight_unit: WeightUnit;
  height_cm: number;
  waist_cm?: number | null;
  chest_cm?: number | null;
  arm_cm?: number | null;
  thigh_cm?: number | null;
  neck_cm?: number | null;
  hip_cm?: number | null;
  notes?: string | null;
}

export interface RoutineSaveInput {
  id?: string;
  name: string;
  description?: string | null;
  target_days: string[];
  is_shared_template: boolean;
  exercises: Array<{
    exercise_id: string;
    target_sets: number;
    target_reps_min: number;
    target_reps_max: number;
    rest_seconds: number;
    notes?: string | null;
  }>;
}

export interface OutdoorInput {
  activity_type: OutdoorActivityType;
  title: string;
  performed_date: string;
  duration_seconds: number;
  distance_km: number;
  active_calories: number;
  total_calories: number;
  elevation_gain_m: number;
  avg_pace_min_per_km: number | null;
  avg_heart_rate_bpm: number | null;
  route_notes: string | null;
  is_shared_duo: boolean;
}

interface AppState {
  hydrated: boolean;
  mode: 'demo' | 'supabase';
  authReady: boolean;
  currentUserId: string | null;
  profiles: Profile[];
  biometrics: BiometricLog[];
  exercises: Exercise[];
  routines: Routine[];
  sessions: WorkoutSession[];
  outdoorWorkouts: OutdoorWorkout[];
  milestones: ActivityMilestone[];
  interactions: MilestoneInteraction[];
  activeWorkout: ActiveWorkoutDraft | null;
  lastSummary: WorkoutSummaryResult | null;

  // Hydration & Auth
  setHydrated: (v: boolean) => void;
  initFromSupabase: () => Promise<void>;
  signInDemo: (gender: UserGender) => void;
  switchDemoPartner: () => void;
  signInWithSupabase: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithSupabase: (params: {
    email: string;
    password: string;
    fullName: string;
    gender: UserGender;
  }) => Promise<{ error?: string; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  resetDemoData: () => void;

  // Profile & Preferences
  updateProfile: (
    patch: Partial<
      Pick<
        Profile,
        | 'full_name'
        | 'gender'
        | 'birth_date'
        | 'preferred_weight_unit'
        | 'preferred_distance_unit'
        | 'theme_mode'
        | 'weekly_goal'
        | 'onboarding_completed'
      >
    >
  ) => Promise<{ error?: string; profile?: Profile }>;
  toggleThemeMode: () => void;
  setWeightUnit: (u: WeightUnit) => void;
  setDistanceUnit: (u: DistanceUnit) => void;

  // Biometrics (strictly private)
  addBiometricLog: (input: BiometricInput) => Promise<BiometricLog | null>;

  // Exercises & Routines
  addCustomExercise: (params: { name: string; muscle_group: MuscleGroup; equipment: string }) => Promise<Exercise | null>;
  saveRoutine: (input: RoutineSaveInput) => Promise<Routine | null>;
  deleteRoutine: (routineId: string) => Promise<void>;
  duplicateRoutine: (routineId: string) => Promise<Routine | null>;
  clonePartnerRoutine: (routineId: string) => Promise<Routine | null>;

  // Active Workout Player
  startWorkout: (routineId: string, sleepHours: number, menstrualPhase?: MenstrualPhase | null) => boolean;
  substituteActiveExercise: (exerciseIdx: number, newExercise: Exercise) => void;
  updateActiveSet: (exerciseIdx: number, setIdx: number, patch: { weight_display?: string; reps?: string; is_completed?: boolean }) => void;
  addSetToActiveExercise: (exerciseIdx: number) => void;
  removeSetFromActiveExercise: (exerciseIdx: number, setIdx: number) => void;
  setActiveExerciseIndex: (idx: number) => void;
  completeActiveExercise: (exerciseIdx: number) => void;
  skipActiveExercise: (exerciseIdx: number) => void;
  startRestTimer: (seconds: number) => void;
  clearRestTimer: () => void;
  discardActiveWorkout: () => void;
  finishActiveWorkout: () => Promise<WorkoutSummaryResult | null>;
  clearLastSummary: () => void;

  // Outdoor Workouts
  addOutdoorWorkout: (input: OutdoorInput) => Promise<OutdoorWorkout | null>;
  deleteOutdoorWorkout: (id: string) => Promise<void>;

  // Feed Interactions
  toggleReaction: (milestoneId: string, code: ReactionCode) => Promise<void>;
  addComment: (milestoneId: string, text: string) => Promise<void>;
  publishTrainingNowStatus: (note?: string) => Promise<ActivityMilestone | null>;
}

function mapAuthErrorToSpanish(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials') || m.includes('invalid_credentials')) {
    return 'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.';
  }
  if (m.includes('user already registered') || m.includes('already been registered')) {
    return 'Este correo ya está registrado. Cambia a "Iniciar sesión" para entrar.';
  }
  if (m.includes('rate limit') || m.includes('too many requests') || m.includes('email rate limit')) {
    return 'Se alcanzó el límite temporal de solicitudes de correo. Espera unos minutos o desactiva la confirmación por correo en Supabase.';
  }
  if (m.includes('email not confirmed')) {
    return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o desactiva "Confirm email" en Supabase Auth.';
  }
  if (m.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  return message;
}

const seedProfiles = createSeedProfiles();
const seedBiometrics = createSeedBiometrics();
const seedRoutines = createSeedRoutines();
const seedSessions = createSeedSessions();
const seedOutdoor = createSeedOutdoorWorkouts();
const seedMilestones = createSeedMilestones();
const seedInteractions = createSeedInteractions();

const DEMO_COOKIE_NAME = 'duofit_demo_user';

function setDemoCookie(gender: UserGender | null) {
  if (typeof document === 'undefined') return;
  if (gender) {
    document.cookie = `${DEMO_COOKIE_NAME}=${gender}; path=/; max-age=604800; SameSite=Lax`;
  } else {
    document.cookie = `${DEMO_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  }
}

function getDemoCookie(): UserGender | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${DEMO_COOKIE_NAME}=([^;]*)`));
  const val = match ? decodeURIComponent(match[1]) : null;
  return val === 'male' || val === 'female' ? val : null;
}

function isDemoProfileId(id: string | null): boolean {
  return id === DEMO_MALE_ID || id === DEMO_FEMALE_ID;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      mode: 'demo',
      authReady: false,
      currentUserId: DEMO_MALE_ID,
      profiles: seedProfiles,
      biometrics: seedBiometrics,
      exercises: BASE_EXERCISES,
      routines: seedRoutines,
      sessions: seedSessions,
      outdoorWorkouts: seedOutdoor,
      milestones: seedMilestones,
      interactions: seedInteractions,
      activeWorkout: null,
      lastSummary: null,

      setHydrated: (v) => set({ hydrated: v }),

      initFromSupabase: async () => {
        // 1. Si el usuario entró con un Perfil Demo local, NO pisar su sesión con Supabase
        const demoCookie = getDemoCookie();
        const curState = get();
        if (demoCookie || (curState.mode === 'demo' && isDemoProfileId(curState.currentUserId) && !isSupabaseConfigured())) {
          const targetId =
            demoCookie === 'female'
              ? DEMO_FEMALE_ID
              : demoCookie === 'male'
                ? DEMO_MALE_ID
                : curState.currentUserId || DEMO_MALE_ID;
          const hasSeedProfiles = curState.profiles.some((p) => p.id === targetId);
          if (!hasSeedProfiles) {
            set({
              mode: 'demo',
              authReady: true,
              currentUserId: targetId,
              profiles: createSeedProfiles(),
              biometrics: createSeedBiometrics(),
              exercises: BASE_EXERCISES,
              routines: createSeedRoutines(),
              sessions: createSeedSessions(),
              outdoorWorkouts: createSeedOutdoorWorkouts(),
              milestones: createSeedMilestones(),
              interactions: createSeedInteractions(),
            });
          } else {
            set({ mode: 'demo', authReady: true, currentUserId: targetId });
          }
          return;
        }

        if (!isSupabaseConfigured()) {
          set({ mode: 'demo', authReady: true });
          return;
        }
        const supabase = createClient();
        if (!supabase) {
          set({ mode: 'demo', authReady: true });
          return;
        }

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          // Respaldo: si no hay sesión real pero el usuario estaba usando un perfil demo persistido en estado
          if (curState.mode === 'demo' && isDemoProfileId(curState.currentUserId)) {
            set({ mode: 'demo', authReady: true });
            return;
          }
          set({ mode: 'supabase', currentUserId: null, authReady: true });
          return;
        }

        try {
          // Verificar/crear fila en public.profiles usando maybeSingle() para evitar error si no existe aún
          const ownProfileRes = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

          if (!ownProfileRes.data) {
            const fallbackGender: UserGender =
              user.user_metadata?.gender === 'female' ? 'female' : 'male';
            const fallbackName =
              typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
                ? user.user_metadata.full_name.trim()
                : user.email?.split('@')[0] || 'Atleta';

            await supabase.from('profiles').upsert(
              {
                id: user.id,
                email: user.email ?? null,
                full_name: fallbackName,
                gender: fallbackGender,
                onboarding_completed: false,
              },
              { onConflict: 'id' }
            );
          }

          const [
            profilesRes,
            bioRes,
            exRes,
            rtRes,
            rtExRes,
            wsRes,
            setsRes,
            outRes,
            msRes,
            intRes,
          ] = await Promise.all([
            supabase.from('profiles').select('*'),
            supabase.from('biometric_logs').select('*').order('recorded_at', { ascending: false }),
            supabase.from('exercises').select('*').order('muscle_group'),
            supabase.from('routines').select('*').order('updated_at', { ascending: false }),
            supabase.from('routine_exercises').select('*').order('sort_order', { ascending: true }),
            supabase.from('workout_sessions').select('*').order('started_at', { ascending: false }),
            supabase.from('session_sets').select('*').order('exercise_order').order('set_number'),
            supabase.from('outdoor_workouts').select('*').order('performed_date', { ascending: false }),
            supabase.from('activity_milestones').select('*').order('achieved_at', { ascending: false }),
            supabase.from('milestone_interactions').select('*').order('created_at', { ascending: true }),
          ]);

          const loadedProfiles = (profilesRes.data || []) as Profile[];
          const hasMe = loadedProfiles.some((p) => p.id === user.id);
          const nowIso = new Date().toISOString();
          const finalProfiles: Profile[] = hasMe
            ? loadedProfiles
            : [
                ...loadedProfiles,
                {
                  id: user.id,
                  email: user.email || '',
                  full_name:
                    typeof user.user_metadata?.full_name === 'string'
                      ? user.user_metadata.full_name
                      : user.email?.split('@')[0] || 'Atleta',
                  gender: user.user_metadata?.gender === 'female' ? 'female' : 'male',
                  birth_date: null,
                  preferred_weight_unit: 'lbs',
                  preferred_distance_unit: 'km',
                  theme_mode: 'dark',
                  weekly_goal: 4,
                  onboarding_completed: false,
                  created_at: nowIso,
                  updated_at: nowIso,
                },
              ];

          const exercises: Exercise[] =
            exRes.data && exRes.data.length > 0 ? (exRes.data as Exercise[]) : BASE_EXERCISES;
          const exMap = new Map(exercises.map((e) => [e.id, e]));

          const routineExercises = (rtExRes.data || []) as RoutineExercise[];
          const routines: Routine[] = ((rtRes.data || []) as Omit<Routine, 'exercises'>[]).map((r) => ({
            ...r,
            exercises: routineExercises
              .filter((re) => re.routine_id === r.id)
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((re) => ({ ...re, exercise: exMap.get(re.exercise_id) })),
          }));

          const allSets = (setsRes.data || []) as SessionSet[];
          const sessions: WorkoutSession[] = ((wsRes.data || []) as Omit<WorkoutSession, 'sets'>[]).map(
            (ws) => ({
              ...ws,
              sets: allSets.filter((st) => st.session_id === ws.id),
            })
          );

          set({
            mode: 'supabase',
            authReady: true,
            currentUserId: user.id,
            profiles: finalProfiles,
            biometrics: (bioRes.data || []) as BiometricLog[],
            exercises,
            routines,
            sessions,
            outdoorWorkouts: (outRes.data || []) as OutdoorWorkout[],
            milestones: (msRes.data || []) as ActivityMilestone[],
            interactions: (intRes.data || []) as MilestoneInteraction[],
          });
        } catch {
          const nowIso = new Date().toISOString();
          set({
            mode: 'supabase',
            authReady: true,
            currentUserId: user.id,
            profiles: [
              {
                id: user.id,
                email: user.email || '',
                full_name: user.email?.split('@')[0] || 'Atleta',
                gender: user.user_metadata?.gender === 'female' ? 'female' : 'male',
                birth_date: null,
                preferred_weight_unit: 'lbs',
                preferred_distance_unit: 'km',
                theme_mode: 'dark',
                weekly_goal: 4,
                onboarding_completed: false,
                created_at: nowIso,
                updated_at: nowIso,
              },
            ],
          });
        }
      },

      signInDemo: (gender) => {
        setDemoCookie(gender);
        const cur = get();
        const targetId = gender === 'male' ? DEMO_MALE_ID : DEMO_FEMALE_ID;
        const hasSeed = cur.profiles.some((p) => p.id === targetId);
        set({
          mode: 'demo',
          authReady: true,
          currentUserId: targetId,
          ...(hasSeed
            ? {}
            : {
                profiles: createSeedProfiles(),
                biometrics: createSeedBiometrics(),
                exercises: BASE_EXERCISES,
                routines: createSeedRoutines(),
                sessions: createSeedSessions(),
                outdoorWorkouts: createSeedOutdoorWorkouts(),
                milestones: createSeedMilestones(),
                interactions: createSeedInteractions(),
              }),
          activeWorkout: null,
          lastSummary: null,
        });
      },

      switchDemoPartner: () => {
        const cur = get().currentUserId;
        const next = cur === DEMO_MALE_ID ? DEMO_FEMALE_ID : DEMO_MALE_ID;
        setDemoCookie(next === DEMO_MALE_ID ? 'male' : 'female');
        set({ currentUserId: next, lastSummary: null });
      },

      signInWithSupabase: async (email, password) => {
        setDemoCookie(null);
        const supabase = createClient();
        if (!supabase) return { error: 'Supabase no está configurado en .env.local.' };
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) return { error: mapAuthErrorToSpanish(error.message) };
        await get().initFromSupabase();
        return {};
      },

      signUpWithSupabase: async ({ email, password, fullName, gender }) => {
        setDemoCookie(null);
        const supabase = createClient();
        if (!supabase) return { error: 'Supabase no está configurado en .env.local.' };
        const siteUrl =
          (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '') ||
          (typeof window !== 'undefined' ? window.location.origin : '');
        const emailRedirectTo = siteUrl ? `${siteUrl}/auth/callback?next=/` : undefined;

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo,
            data: {
              full_name: fullName.trim(),
              gender,
            },
          },
        });
        if (error) return { error: mapAuthErrorToSpanish(error.message) };

        // Si la confirmación de correo está desactivada, Supabase devuelve sesión inmediata
        if (data.session) {
          await get().initFromSupabase();
          return { needsEmailConfirmation: false };
        }

        // Respaldo: intentar iniciar sesión inmediatamente por si la confirmación está desactivada
        const loginAttempt = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (!loginAttempt.error && loginAttempt.data.session) {
          await get().initFromSupabase();
          return { needsEmailConfirmation: false };
        }

        return { needsEmailConfirmation: true };
      },

      signOut: async () => {
        setDemoCookie(null);
        if (get().mode === 'supabase') {
          const supabase = createClient();
          await supabase?.auth.signOut();
        }
        set({ currentUserId: null, activeWorkout: null, lastSummary: null });
      },

      resetDemoData: () => {
        set({
          mode: 'demo',
          authReady: true,
          currentUserId: DEMO_MALE_ID,
          profiles: createSeedProfiles(),
          biometrics: createSeedBiometrics(),
          exercises: BASE_EXERCISES,
          routines: createSeedRoutines(),
          sessions: createSeedSessions(),
          outdoorWorkouts: createSeedOutdoorWorkouts(),
          milestones: createSeedMilestones(),
          interactions: createSeedInteractions(),
          activeWorkout: null,
          lastSummary: null,
        });
      },

      updateProfile: async (patch) => {
        const curState = get();
        let userId = curState.currentUserId;
        const now = new Date().toISOString();

        if (curState.mode === 'supabase') {
          const supabase = createClient();
          if (!supabase) {
            return { error: 'Cliente de Supabase no disponible.' };
          }

          // Garantizar que tenemos el userId real de auth.users incluso tras recargar /onboarding
          const {
            data: { user },
            error: userError,
          } = await supabase.auth.getUser();
          if (userError || !user) {
            return { error: 'Tu sesión expiró. Vuelve a iniciar sesión.' };
          }
          userId = user.id;

          const existingLocal = curState.profiles.find((p) => p.id === userId);
          const payload = {
            id: userId,
            email: existingLocal?.email || user.email || null,
            full_name:
              patch.full_name ??
              existingLocal?.full_name ??
              (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
                ? user.user_metadata.full_name.trim()
                : user.email?.split('@')[0] || 'Atleta'),
            gender:
              patch.gender ??
              existingLocal?.gender ??
              (user.user_metadata?.gender === 'female' ? 'female' : 'male'),
            birth_date: patch.birth_date !== undefined ? patch.birth_date : existingLocal?.birth_date ?? null,
            preferred_weight_unit:
              patch.preferred_weight_unit ?? existingLocal?.preferred_weight_unit ?? 'lbs',
            preferred_distance_unit:
              patch.preferred_distance_unit ?? existingLocal?.preferred_distance_unit ?? 'km',
            theme_mode: patch.theme_mode ?? existingLocal?.theme_mode ?? 'dark',
            weekly_goal: patch.weekly_goal ?? existingLocal?.weekly_goal ?? 4,
            onboarding_completed:
              patch.onboarding_completed !== undefined
                ? patch.onboarding_completed
                : existingLocal?.onboarding_completed ?? false,
            updated_at: now,
          };

          const { data, error } = await supabase
            .from('profiles')
            .upsert(payload, { onConflict: 'id' })
            .select()
            .single();

          if (error || !data) {
            return {
              error:
                error?.message ||
                'No se pudo guardar el perfil en Supabase. Verifica las políticas RLS de la tabla profiles.',
            };
          }

          const saved = data as Profile;
          set((s) => {
            const exists = s.profiles.some((p) => p.id === saved.id);
            return {
              currentUserId: saved.id,
              profiles: exists
                ? s.profiles.map((p) => (p.id === saved.id ? saved : p))
                : [...s.profiles, saved],
            };
          });
          return { profile: saved };
        }

        if (!userId) return { error: 'No hay perfil activo.' };
        let updatedProfile: Profile | undefined;
        set((s) => ({
          profiles: s.profiles.map((p) => {
            if (p.id !== userId) return p;
            updatedProfile = { ...p, ...patch, updated_at: now };
            return updatedProfile;
          }),
        }));
        return { profile: updatedProfile };
      },

      toggleThemeMode: () => {
        const userId = get().currentUserId;
        const profile = get().profiles.find((p) => p.id === userId);
        if (!profile) return;
        const next: ThemeMode = profile.theme_mode === 'dark' ? 'light' : 'dark';
        void get().updateProfile({ theme_mode: next });
      },

      setWeightUnit: (u) => {
        void get().updateProfile({ preferred_weight_unit: u });
      },

      setDistanceUnit: (u) => {
        void get().updateProfile({ preferred_distance_unit: u });
      },

      addBiometricLog: async (input) => {
        const userId = get().currentUserId;
        const profile = get().profiles.find((p) => p.id === userId);
        if (!userId || !profile) return null;

        const weightKg = displayToKg(input.weight_display, input.weight_unit);
        const bmi = calculateBMI(weightKg, input.height_cm);
        const bf = estimateBodyFatPct({
          gender: profile.gender,
          weightKg,
          heightCm: input.height_cm,
          birthDate: profile.birth_date,
          waistCm: input.waist_cm,
          neckCm: input.neck_cm,
          hipCm: input.hip_cm,
        });

        const newLog: BiometricLog = {
          id: uid('bio'),
          user_id: userId,
          recorded_at: input.recorded_at || toISODate(),
          weight_kg: weightKg,
          height_cm: input.height_cm,
          waist_cm: input.waist_cm ?? null,
          chest_cm: input.chest_cm ?? null,
          arm_cm: input.arm_cm ?? null,
          thigh_cm: input.thigh_cm ?? null,
          neck_cm: input.neck_cm ?? null,
          hip_cm: input.hip_cm ?? null,
          bmi,
          estimated_body_fat_pct: bf,
          notes: input.notes ?? null,
          created_at: new Date().toISOString(),
        };

        if (get().mode === 'supabase') {
          const supabase = createClient();
          const { data, error } = await supabase!
            .from('biometric_logs')
            .insert({
              user_id: newLog.user_id,
              recorded_at: newLog.recorded_at,
              weight_kg: newLog.weight_kg,
              height_cm: newLog.height_cm,
              waist_cm: newLog.waist_cm,
              chest_cm: newLog.chest_cm,
              arm_cm: newLog.arm_cm,
              thigh_cm: newLog.thigh_cm,
              neck_cm: newLog.neck_cm,
              hip_cm: newLog.hip_cm,
              estimated_body_fat_pct: newLog.estimated_body_fat_pct,
              notes: newLog.notes,
            })
            .select()
            .single();
          if (error) return null;
          const saved = data as BiometricLog;
          set((s) => ({ biometrics: [saved, ...s.biometrics] }));
          return saved;
        }

        set((s) => ({ biometrics: [newLog, ...s.biometrics] }));
        return newLog;
      },

      addCustomExercise: async ({ name, muscle_group, equipment }) => {
        const userId = get().currentUserId;
        if (!userId) return null;
        const clean = name.trim();
        if (!clean) return null;

        const ex: Exercise = {
          id: uid('ex'),
          user_id: userId,
          name: clean,
          muscle_group,
          equipment: equipment.trim() || 'Libre',
          is_custom: true,
          created_at: new Date().toISOString(),
        };

        if (get().mode === 'supabase') {
          const supabase = createClient();
          const { data, error } = await supabase!
            .from('exercises')
            .insert({
              user_id: userId,
              name: ex.name,
              muscle_group: ex.muscle_group,
              equipment: ex.equipment,
              is_custom: true,
            })
            .select()
            .single();
          if (error) return null;
          const saved = data as Exercise;
          set((s) => ({ exercises: [...s.exercises, saved] }));
          return saved;
        }

        set((s) => ({ exercises: [...s.exercises, ex] }));
        return ex;
      },

      saveRoutine: async (input) => {
        const userId = get().currentUserId;
        if (!userId) return null;
        const now = new Date().toISOString();
        const exMap = new Map(get().exercises.map((e) => [e.id, e]));
        const routineId = input.id || uid('rt');

        const builtExercises: RoutineExercise[] = input.exercises.map((item, idx) => ({
          id: uid('rex'),
          routine_id: routineId,
          exercise_id: item.exercise_id,
          sort_order: idx,
          target_sets: item.target_sets,
          target_reps_min: item.target_reps_min,
          target_reps_max: item.target_reps_max,
          rest_seconds: item.rest_seconds,
          notes: item.notes ?? null,
          exercise: exMap.get(item.exercise_id),
        }));

        const routineObj: Routine = {
          id: routineId,
          user_id: userId,
          name: input.name.trim(),
          description: input.description?.trim() || null,
          target_days: input.target_days,
          is_shared_template: input.is_shared_template,
          exercises: builtExercises,
          created_at: now,
          updated_at: now,
        };

        if (get().mode === 'supabase') {
          const supabase = createClient();
          let savedRoutineId = routineId;
          if (input.id) {
            await supabase!
              .from('routines')
              .update({
                name: routineObj.name,
                description: routineObj.description,
                target_days: routineObj.target_days,
                is_shared_template: routineObj.is_shared_template,
                updated_at: now,
              })
              .eq('id', input.id)
              .eq('user_id', userId);
            await supabase!.from('routine_exercises').delete().eq('routine_id', input.id);
          } else {
            const { data, error } = await supabase!
              .from('routines')
              .insert({
                user_id: userId,
                name: routineObj.name,
                description: routineObj.description,
                target_days: routineObj.target_days,
                is_shared_template: routineObj.is_shared_template,
              })
              .select()
              .single();
            if (error || !data) return null;
            savedRoutineId = data.id;
            routineObj.id = savedRoutineId;
          }

          if (builtExercises.length > 0) {
            await supabase!.from('routine_exercises').insert(
              builtExercises.map((be) => ({
                routine_id: savedRoutineId,
                exercise_id: be.exercise_id,
                sort_order: be.sort_order,
                target_sets: be.target_sets,
                target_reps_min: be.target_reps_min,
                target_reps_max: be.target_reps_max,
                rest_seconds: be.rest_seconds,
                notes: be.notes,
              }))
            );
          }
          await get().initFromSupabase();
          return routineObj;
        }

        set((s) => {
          const exists = s.routines.some((r) => r.id === routineObj.id);
          return {
            routines: exists
              ? s.routines.map((r) =>
                  r.id === routineObj.id ? { ...routineObj, created_at: r.created_at } : r
                )
              : [routineObj, ...s.routines],
          };
        });
        return routineObj;
      },

      deleteRoutine: async (routineId) => {
        const userId = get().currentUserId;
        set((s) => ({
          routines: s.routines.filter((r) => !(r.id === routineId && r.user_id === userId)),
        }));
        if (get().mode === 'supabase' && userId) {
          const supabase = createClient();
          await supabase!.from('routines').delete().eq('id', routineId).eq('user_id', userId);
        }
      },

      duplicateRoutine: async (routineId) => {
        const src = get().routines.find((r) => r.id === routineId);
        if (!src) return null;
        return get().saveRoutine({
          name: `${src.name} (Copia)`,
          description: src.description,
          target_days: [...src.target_days],
          is_shared_template: src.is_shared_template,
          exercises: src.exercises.map((e) => ({
            exercise_id: e.exercise_id,
            target_sets: e.target_sets,
            target_reps_min: e.target_reps_min,
            target_reps_max: e.target_reps_max,
            rest_seconds: e.rest_seconds,
            notes: e.notes,
          })),
        });
      },

      clonePartnerRoutine: async (routineId) => {
        const src = get().routines.find((r) => r.id === routineId);
        if (!src) return null;
        return get().saveRoutine({
          name: src.name,
          description: src.description ? `${src.description} (Clonada)` : 'Rutina compartida clonada',
          target_days: [...src.target_days],
          is_shared_template: false,
          exercises: src.exercises.map((e) => ({
            exercise_id: e.exercise_id,
            target_sets: e.target_sets,
            target_reps_min: e.target_reps_min,
            target_reps_max: e.target_reps_max,
            rest_seconds: e.rest_seconds,
            notes: e.notes,
          })),
        });
      },

      startWorkout: (routineId, sleepHours, menstrualPhase = null) => {
        const state = get();
        const userId = state.currentUserId;
        const profile = state.profiles.find((p) => p.id === userId);
        const routine = state.routines.find((r) => r.id === routineId);
        if (!userId || !profile || !routine || routine.exercises.length === 0) return false;

        const unit = profile.preferred_weight_unit;
        const userSessions = state.sessions.filter((s) => s.user_id === userId);
        const exMap = new Map(state.exercises.map((e) => [e.id, e]));

        const draft: ActiveWorkoutDraft = {
          session_id: uid('ws'),
          routine_id: routine.id,
          routine_name: routine.name,
          started_at: new Date().toISOString(),
          sleep_hours: Math.max(0, Math.min(16, sleepHours)),
          menstrual_phase: profile.gender === 'female' ? menstrualPhase ?? null : null,
          weight_unit: unit,
          current_exercise_index: 0,
          rest_timer_end_at: null,
          rest_timer_duration: 90,
          exercises: [...routine.exercises]
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((re, idx) => {
              const ex = re.exercise || exMap.get(re.exercise_id);
              const history = getExerciseHistoryReference(
                userSessions,
                re.exercise_id,
                re.target_reps_max,
                unit
              );
              const defaultWeight = history
                ? String(kgToDisplay(history.max_weight_kg, unit, unit === 'lbs' ? 0 : 1))
                : '';

              return {
                routine_exercise_id: re.id,
                exercise_id: re.exercise_id,
                exercise_name: ex?.name || 'Ejercicio',
                muscle_group: ex?.muscle_group || 'Pecho',
                equipment: ex?.equipment || 'Libre',
                sort_order: idx,
                target_sets: re.target_sets,
                target_reps_min: re.target_reps_min,
                target_reps_max: re.target_reps_max,
                rest_seconds: re.rest_seconds || 90,
                status: 'pending',
                sets: Array.from({ length: re.target_sets }, (_, sIdx) => ({
                  id: uid('set'),
                  set_number: sIdx + 1,
                  weight_display: defaultWeight,
                  reps: history?.sets[sIdx]?.reps
                    ? String(history.sets[sIdx].reps)
                    : String(re.target_reps_max),
                  is_completed: false,
                })),
              };
            }),
        };

        set({ activeWorkout: draft, lastSummary: null });
        return true;
      },

      substituteActiveExercise: (exerciseIdx, newExercise) => {
        const state = get();
        const draft = state.activeWorkout;
        const userId = state.currentUserId;
        if (!draft || !userId) return;
        const current = draft.exercises[exerciseIdx];
        if (!current) return;

        // Buscar referencia histórica del ejercicio sustituto seleccionado
        const userSessions = state.sessions.filter((s) => s.user_id === userId);
        const subHistory = getExerciseHistoryReference(
          userSessions,
          newExercise.id,
          current.target_reps_max,
          draft.weight_unit
        );
        const defaultWeight = subHistory
          ? String(kgToDisplay(subHistory.max_weight_kg, draft.weight_unit, draft.weight_unit === 'lbs' ? 0 : 1))
          : '';

        // Reemplazo EXCLUSIVO en el estado de la sesión activa (NO modifica routines ni routine_exercises)
        set((s) => {
          if (!s.activeWorkout) return {};
          const exercises = s.activeWorkout.exercises.map((ex, i) => {
            if (i !== exerciseIdx) return ex;
            return {
              ...ex,
              exercise_id: newExercise.id,
              exercise_name: newExercise.name,
              muscle_group: newExercise.muscle_group,
              equipment: newExercise.equipment || 'Libre',
              is_substituted: true,
              original_exercise_name: ex.original_exercise_name || ex.exercise_name,
              status: 'pending' as const,
              sets: Array.from({ length: ex.target_sets }, (_, sIdx) => ({
                id: uid('set'),
                set_number: sIdx + 1,
                weight_display: defaultWeight,
                reps: subHistory?.sets[sIdx]?.reps
                  ? String(subHistory.sets[sIdx].reps)
                  : String(ex.target_reps_max),
                is_completed: false,
              })),
            };
          });
          return { activeWorkout: { ...s.activeWorkout, exercises } };
        });
      },

      updateActiveSet: (exerciseIdx, setIdx, patch) => {
        set((s) => {
          if (!s.activeWorkout) return {};
          const exercises = s.activeWorkout.exercises.map((ex, i) => {
            if (i !== exerciseIdx) return ex;
            return {
              ...ex,
              sets: ex.sets.map((st, j) => (j === setIdx ? { ...st, ...patch } : st)),
            };
          });
          return { activeWorkout: { ...s.activeWorkout, exercises } };
        });
      },

      addSetToActiveExercise: (exerciseIdx) => {
        set((s) => {
          if (!s.activeWorkout) return {};
          const exercises = s.activeWorkout.exercises.map((ex, i) => {
            if (i !== exerciseIdx) return ex;
            const last = ex.sets[ex.sets.length - 1];
            return {
              ...ex,
              sets: [
                ...ex.sets,
                {
                  id: uid('set'),
                  set_number: ex.sets.length + 1,
                  weight_display: last?.weight_display || '',
                  reps: last?.reps || String(ex.target_reps_max),
                  is_completed: false,
                },
              ],
            };
          });
          return { activeWorkout: { ...s.activeWorkout, exercises } };
        });
      },

      removeSetFromActiveExercise: (exerciseIdx, setIdx) => {
        set((s) => {
          if (!s.activeWorkout) return {};
          const exercises = s.activeWorkout.exercises.map((ex, i) => {
            if (i !== exerciseIdx || ex.sets.length <= 1) return ex;
            const filtered = ex.sets
              .filter((_, j) => j !== setIdx)
              .map((st, idx) => ({ ...st, set_number: idx + 1 }));
            return { ...ex, sets: filtered };
          });
          return { activeWorkout: { ...s.activeWorkout, exercises } };
        });
      },

      setActiveExerciseIndex: (idx) => {
        set((s) => {
          if (!s.activeWorkout) return {};
          const safe = Math.max(0, Math.min(s.activeWorkout.exercises.length - 1, idx));
          return { activeWorkout: { ...s.activeWorkout, current_exercise_index: safe } };
        });
      },

      completeActiveExercise: (exerciseIdx) => {
        set((s) => {
          if (!s.activeWorkout) return {};
          const exercises = s.activeWorkout.exercises.map((ex, i) => {
            if (i !== exerciseIdx) return ex;
            // Ensure at least checked sets remain marked; if user presses complete with values filled, auto-check them if none checked
            const anyChecked = ex.sets.some((st) => st.is_completed);
            const sets = anyChecked
              ? ex.sets
              : ex.sets.map((st) => ({
                  ...st,
                  is_completed: Number(st.reps) > 0,
                }));
            return { ...ex, status: 'completed' as const, sets };
          });

          const nextPending = exercises.findIndex((ex, i) => i > exerciseIdx && ex.status === 'pending');
          const fallbackPending = exercises.findIndex((ex) => ex.status === 'pending');
          const nextIdx =
            nextPending !== -1
              ? nextPending
              : fallbackPending !== -1
                ? fallbackPending
                : exerciseIdx;

          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises,
              current_exercise_index: nextIdx,
            },
          };
        });
      },

      skipActiveExercise: (exerciseIdx) => {
        set((s) => {
          if (!s.activeWorkout) return {};
          const exercises = s.activeWorkout.exercises.map((ex, i) =>
            i === exerciseIdx
              ? {
                  ...ex,
                  status: 'skipped' as const,
                  sets: ex.sets.map((st) => ({ ...st, is_completed: false })),
                }
              : ex
          );
          const nextPending = exercises.findIndex((ex, i) => i > exerciseIdx && ex.status === 'pending');
          const fallbackPending = exercises.findIndex((ex) => ex.status === 'pending');
          const nextIdx =
            nextPending !== -1
              ? nextPending
              : fallbackPending !== -1
                ? fallbackPending
                : exerciseIdx;

          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises,
              current_exercise_index: nextIdx,
            },
          };
        });
      },

      startRestTimer: (seconds) => {
        set((s) => {
          if (!s.activeWorkout) return {};
          const end = new Date(Date.now() + seconds * 1000).toISOString();
          return {
            activeWorkout: {
              ...s.activeWorkout,
              rest_timer_end_at: end,
              rest_timer_duration: seconds,
            },
          };
        });
      },

      clearRestTimer: () => {
        set((s) => {
          if (!s.activeWorkout) return {};
          return { activeWorkout: { ...s.activeWorkout, rest_timer_end_at: null } };
        });
      },

      discardActiveWorkout: () => {
        set({ activeWorkout: null });
      },

      finishActiveWorkout: async () => {
        const state = get();
        const draft = state.activeWorkout;
        const userId = state.currentUserId;
        const profile = state.profiles.find((p) => p.id === userId);
        if (!draft || !userId || !profile) return null;

        const completedAt = new Date().toISOString();
        const durationSeconds = Math.max(
          60,
          Math.floor((new Date(completedAt).getTime() - new Date(draft.started_at).getTime()) / 1000)
        );
        const userSessions = state.sessions.filter((s) => s.user_id === userId);

        const sessionSets: SessionSet[] = [];
        const newPrs: WorkoutSummaryResult['new_prs'] = [];
        let totalVolumeKg = 0;
        let completedExercisesCount = 0;
        let skippedExercisesCount = 0;

        for (const ex of draft.exercises) {
          if (ex.status === 'skipped') {
            skippedExercisesCount++;
            sessionSets.push({
              id: uid('ss'),
              session_id: draft.session_id,
              user_id: userId,
              exercise_id: ex.exercise_id,
              exercise_name: ex.exercise_name,
              muscle_group: ex.muscle_group,
              exercise_order: ex.sort_order,
              set_number: 1,
              weight_kg: 0,
              reps: 0,
              is_completed: false,
              is_skipped_exercise: true,
              is_substituted: Boolean(ex.is_substituted),
              is_pr: false,
              performed_at: completedAt,
            });
            continue;
          }

          const checkedSets = ex.sets.filter((st) => st.is_completed);
          if (checkedSets.length > 0 || ex.status === 'completed') {
            completedExercisesCount++;
          }

          const prevBestKg = getBestWeightForExercise(userSessions, ex.exercise_id);
          let bestThisExKg = 0;
          let bestThisExReps = 0;

          for (const st of ex.sets) {
            const wDisplay = Number(st.weight_display) || 0;
            const reps = Number(st.reps) || 0;
            const weightKg = displayToKg(wDisplay, draft.weight_unit);
            const isDone = st.is_completed && reps > 0;
            const isPr = isDone && prevBestKg > 0 && weightKg > prevBestKg && weightKg > bestThisExKg;

            if (isDone) {
              totalVolumeKg += weightKg * reps;
              if (weightKg > bestThisExKg) {
                bestThisExKg = weightKg;
                bestThisExReps = reps;
              }
            }

            sessionSets.push({
              id: uid('ss'),
              session_id: draft.session_id,
              user_id: userId,
              exercise_id: ex.exercise_id,
              exercise_name: ex.exercise_name,
              muscle_group: ex.muscle_group,
              exercise_order: ex.sort_order,
              set_number: st.set_number,
              weight_kg: weightKg,
              reps,
              is_completed: isDone,
              is_skipped_exercise: false,
              is_substituted: Boolean(ex.is_substituted),
              is_pr: isPr,
              performed_at: completedAt,
            });
          }

          if (prevBestKg > 0 && bestThisExKg > prevBestKg) {
            newPrs.push({
              exercise_name: ex.exercise_name,
              weight_kg: bestThisExKg,
              reps: bestThisExReps,
              previous_best_kg: prevBestKg,
            });
          }
        }

        const totalExercises = draft.exercises.length;
        const completionPct =
          totalExercises > 0 ? Math.round((completedExercisesCount / totalExercises) * 100) : 0;

        const session: WorkoutSession = {
          id: draft.session_id,
          user_id: userId,
          routine_id: draft.routine_id,
          routine_name: draft.routine_name,
          started_at: draft.started_at,
          completed_at: completedAt,
          duration_seconds: durationSeconds,
          sleep_hours: draft.sleep_hours,
          menstrual_phase: profile.gender === 'female' ? draft.menstrual_phase ?? null : null,
          total_exercises: totalExercises,
          completed_exercises: completedExercisesCount,
          skipped_exercises: skippedExercisesCount,
          completion_pct: completionPct,
          total_volume_kg: Math.round(totalVolumeKg * 10) / 10,
          prs_count: newPrs.length,
          status: 'completed',
          sets: sessionSets,
        };

        // Generate automatic milestones for the Gym Duo Feed (strictly NO biometric data)
        const durationMin = Math.max(1, Math.round(durationSeconds / 60));
        const newMilestones: ActivityMilestone[] = [
          {
            id: uid('ms'),
            user_id: userId,
            milestone_type: 'workout_completed',
            title: `Completó Rutina: ${session.routine_name}`,
            subtitle: `${durationMin} min · ${completionPct}% completado${newPrs.length > 0 ? ` · ${newPrs.length} PR(s)` : ''}`,
            metadata: {
              duration_min: durationMin,
              completion_pct: completionPct,
              prs_count: newPrs.length,
            },
            reference_session_id: session.id,
            achieved_at: completedAt,
            created_at: completedAt,
          },
        ];

        for (const pr of newPrs) {
          const disp = kgToDisplay(
            pr.weight_kg,
            profile.preferred_weight_unit,
            profile.preferred_weight_unit === 'lbs' ? 0 : 1
          );
          newMilestones.push({
            id: uid('ms'),
            user_id: userId,
            milestone_type: 'pr_broken',
            title: `Nuevo PR en ${pr.exercise_name}: ${disp} ${profile.preferred_weight_unit}`,
            subtitle: `Superó su marca anterior en ${pr.reps} repeticiones`,
            metadata: {
              exercise_name: pr.exercise_name,
              weight_kg: pr.weight_kg,
              reps: pr.reps,
            },
            reference_session_id: session.id,
            achieved_at: completedAt,
            created_at: completedAt,
          });
        }

        // Weekly streak milestone check
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const weeklyCount =
          userSessions.filter(
            (s) => s.status === 'completed' && new Date(s.completed_at || s.started_at).getTime() >= weekAgo
          ).length + 1;

        if (weeklyCount === profile.weekly_goal) {
          newMilestones.push({
            id: uid('ms'),
            user_id: userId,
            milestone_type: 'weekly_streak',
            title: `Racha semanal cumplida: ${weeklyCount} entrenamientos`,
            subtitle: 'Alcanzó su objetivo de constancia de la semana',
            metadata: { weekly_count: weeklyCount },
            reference_session_id: session.id,
            achieved_at: completedAt,
            created_at: completedAt,
          });
        }

        if (get().mode === 'supabase') {
          const supabase = createClient();
          const { data: insertedSession } = await supabase!
            .from('workout_sessions')
            .insert({
              user_id: session.user_id,
              routine_id: session.routine_id,
              routine_name: session.routine_name,
              started_at: session.started_at,
              completed_at: session.completed_at,
              duration_seconds: session.duration_seconds,
              sleep_hours: session.sleep_hours,
              menstrual_phase: session.menstrual_phase ?? null,
              total_exercises: session.total_exercises,
              completed_exercises: session.completed_exercises,
              skipped_exercises: session.skipped_exercises,
              completion_pct: session.completion_pct,
              total_volume_kg: session.total_volume_kg,
              prs_count: session.prs_count,
              status: 'completed',
            })
            .select()
            .single();

          const sid = insertedSession?.id || session.id;
          await supabase!.from('session_sets').insert(
            sessionSets.map((st) => ({
              session_id: sid,
              user_id: st.user_id,
              exercise_id: st.exercise_id,
              exercise_name: st.exercise_name,
              muscle_group: st.muscle_group,
              exercise_order: st.exercise_order,
              set_number: st.set_number,
              weight_kg: st.weight_kg,
              reps: st.reps,
              is_completed: st.is_completed,
              is_skipped_exercise: st.is_skipped_exercise,
              is_substituted: Boolean(st.is_substituted),
              is_pr: st.is_pr,
            }))
          );
          await supabase!.from('activity_milestones').insert(
            newMilestones.map((m) => ({
              user_id: m.user_id,
              milestone_type: m.milestone_type,
              title: m.title,
              subtitle: m.subtitle,
              metadata: m.metadata,
              reference_session_id: sid,
              achieved_at: m.achieved_at,
            }))
          );
        }

        const summary: WorkoutSummaryResult = {
          session,
          new_prs: newPrs,
          weekly_count: weeklyCount,
        };

        set((s) => ({
          sessions: [session, ...s.sessions],
          milestones: [...newMilestones, ...s.milestones],
          activeWorkout: null,
          lastSummary: summary,
        }));

        return summary;
      },

      clearLastSummary: () => set({ lastSummary: null }),

      addOutdoorWorkout: async (input) => {
        const userId = get().currentUserId;
        if (!userId) return null;
        const now = new Date().toISOString();
        const computedPace =
          input.avg_pace_min_per_km && input.avg_pace_min_per_km > 0
            ? input.avg_pace_min_per_km
            : input.distance_km > 0
              ? Math.round((input.duration_seconds / 60 / input.distance_km) * 100) / 100
              : null;

        const record: OutdoorWorkout = {
          id: uid('out'),
          user_id: userId,
          ...input,
          avg_pace_min_per_km: computedPace,
          created_at: now,
        };

        const typeLabel: Record<OutdoorActivityType, string> = {
          hiking: 'Senderismo',
          walking: 'Caminata',
          running: 'Carrera',
          other: 'Cardio Outdoor',
        };

        const milestone: ActivityMilestone = {
          id: uid('ms'),
          user_id: userId,
          milestone_type: 'outdoor_completed',
          title: `${typeLabel[input.activity_type]}${input.is_shared_duo ? ' compartido' : ''}: ${input.distance_km.toFixed(1)} km`,
          subtitle: `${input.title} · +${input.elevation_gain_m} m elevación`,
          metadata: {
            distance_km: input.distance_km,
            elevation_m: input.elevation_gain_m,
            shared_duo: input.is_shared_duo,
          },
          reference_outdoor_id: record.id,
          achieved_at: now,
          created_at: now,
        };

        if (get().mode === 'supabase') {
          const supabase = createClient();
          const { data, error } = await supabase!
            .from('outdoor_workouts')
            .insert({
              user_id: userId,
              activity_type: record.activity_type,
              title: record.title,
              performed_date: record.performed_date,
              duration_seconds: record.duration_seconds,
              distance_km: record.distance_km,
              active_calories: record.active_calories,
              total_calories: record.total_calories,
              elevation_gain_m: record.elevation_gain_m,
              avg_pace_min_per_km: record.avg_pace_min_per_km,
              avg_heart_rate_bpm: record.avg_heart_rate_bpm,
              route_notes: record.route_notes,
              is_shared_duo: record.is_shared_duo,
            })
            .select()
            .single();
          if (error || !data) return null;
          record.id = data.id;
          milestone.reference_outdoor_id = data.id;
          await supabase!.from('activity_milestones').insert({
            user_id: milestone.user_id,
            milestone_type: milestone.milestone_type,
            title: milestone.title,
            subtitle: milestone.subtitle,
            metadata: milestone.metadata,
            reference_outdoor_id: data.id,
            achieved_at: milestone.achieved_at,
          });
        }

        set((s) => ({
          outdoorWorkouts: [record, ...s.outdoorWorkouts],
          milestones: [milestone, ...s.milestones],
        }));

        return record;
      },

      deleteOutdoorWorkout: async (id) => {
        const userId = get().currentUserId;
        set((s) => ({
          outdoorWorkouts: s.outdoorWorkouts.filter((o) => !(o.id === id && o.user_id === userId)),
        }));
        if (get().mode === 'supabase' && userId) {
          const supabase = createClient();
          await supabase!.from('outdoor_workouts').delete().eq('id', id).eq('user_id', userId);
        }
      },

      toggleReaction: async (milestoneId, code) => {
        const userId = get().currentUserId;
        if (!userId) return;
        const existing = get().interactions.find(
          (i) =>
            i.milestone_id === milestoneId &&
            i.user_id === userId &&
            i.interaction_type === 'reaction' &&
            i.reaction_code === code
        );

        if (existing) {
          set((s) => ({
            interactions: s.interactions.filter((i) => i.id !== existing.id),
          }));
          if (get().mode === 'supabase') {
            const supabase = createClient();
            await supabase!.from('milestone_interactions').delete().eq('id', existing.id);
          }
          return;
        }

        const item: MilestoneInteraction = {
          id: uid('int'),
          milestone_id: milestoneId,
          user_id: userId,
          interaction_type: 'reaction',
          reaction_code: code,
          comment_text: null,
          created_at: new Date().toISOString(),
        };
        set((s) => ({ interactions: [...s.interactions, item] }));
        if (get().mode === 'supabase') {
          const supabase = createClient();
          await supabase!.from('milestone_interactions').insert({
            milestone_id: milestoneId,
            user_id: userId,
            interaction_type: 'reaction',
            reaction_code: code,
          });
        }
      },

      addComment: async (milestoneId, text) => {
        const userId = get().currentUserId;
        const clean = text.trim();
        if (!userId || !clean) return;
        const item: MilestoneInteraction = {
          id: uid('int'),
          milestone_id: milestoneId,
          user_id: userId,
          interaction_type: 'comment',
          reaction_code: null,
          comment_text: clean,
          created_at: new Date().toISOString(),
        };
        set((s) => ({ interactions: [...s.interactions, item] }));
        if (get().mode === 'supabase') {
          const supabase = createClient();
          await supabase!.from('milestone_interactions').insert({
            milestone_id: milestoneId,
            user_id: userId,
            interaction_type: 'comment',
            comment_text: clean,
          });
        }
      },

      publishTrainingNowStatus: async (note) => {
        const userId = get().currentUserId;
        const profile = get().profiles.find((p) => p.id === userId);
        if (!userId || !profile) return null;

        const now = new Date().toISOString();
        const activeName = get().activeWorkout?.routine_name;
        const title = activeName
          ? `Está entrenando ahora: ${activeName}`
          : 'Estoy entrenando ahora';
        const subtitle =
          note?.trim() || 'Dejando el aviso en el Duo Feed para motivar la sesión de hoy.';

        const milestone: ActivityMilestone = {
          id: uid('ms'),
          user_id: userId,
          milestone_type: 'training_now',
          title,
          subtitle,
          metadata: {
            live_status: true,
            routine_name: activeName || null,
          },
          achieved_at: now,
          created_at: now,
        };

        if (get().mode === 'supabase') {
          const supabase = createClient();
          const { data } = await supabase!
            .from('activity_milestones')
            .insert({
              user_id: userId,
              milestone_type: milestone.milestone_type,
              title: milestone.title,
              subtitle: milestone.subtitle,
              metadata: milestone.metadata,
              achieved_at: milestone.achieved_at,
            })
            .select()
            .single();
          if (data?.id) {
            milestone.id = data.id;
          }
        }

        set((s) => ({
          milestones: [milestone, ...s.milestones],
        }));
        return milestone;
      },
    }),
    {
      name: 'duofit-pwa-storage-v1',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
      partialize: (state) => ({
        mode: state.mode,
        currentUserId: state.currentUserId,
        profiles: state.profiles,
        biometrics: state.biometrics,
        exercises: state.exercises,
        routines: state.routines,
        sessions: state.sessions,
        outdoorWorkouts: state.outdoorWorkouts,
        milestones: state.milestones,
        interactions: state.interactions,
        activeWorkout: state.activeWorkout,
      }),
    }
  )
);

export function useCurrentProfile(): Profile | null {
  return useAppStore((s) => s.profiles.find((p) => p.id === s.currentUserId) || null);
}

export function usePartnerProfile(): Profile | null {
  return useAppStore((s) => s.profiles.find((p) => p.id !== s.currentUserId) || null);
}
