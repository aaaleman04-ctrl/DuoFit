export type UserGender = 'male' | 'female';
export type WeightUnit = 'kg' | 'lbs';
export type DistanceUnit = 'km' | 'mi';
export type ThemeMode = 'dark' | 'light';

export type MuscleGroup =
  | 'Pecho'
  | 'Espalda'
  | 'Hombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Piernas'
  | 'Core';

export type SessionStatus = 'in_progress' | 'completed' | 'abandoned';
export type OutdoorActivityType = 'hiking' | 'walking' | 'running' | 'other';
export type MilestoneType =
  | 'workout_completed'
  | 'pr_broken'
  | 'weekly_streak'
  | 'outdoor_completed'
  | 'training_now';
export type MenstrualPhase = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal';
export type InteractionType = 'reaction' | 'comment';
export type ReactionCode = 'applause' | 'flame' | 'trophy' | 'biceps';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  gender: UserGender;
  birth_date: string | null;
  preferred_weight_unit: WeightUnit;
  preferred_distance_unit: DistanceUnit;
  theme_mode: ThemeMode;
  weekly_goal: number;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface BiometricLog {
  id: string;
  user_id: string;
  recorded_at: string; // YYYY-MM-DD
  weight_kg: number;
  height_cm: number;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  neck_cm: number | null;
  hip_cm: number | null;
  bmi: number;
  estimated_body_fat_pct: number | null;
  notes: string | null;
  created_at: string;
}

export interface Exercise {
  id: string;
  user_id: string | null;
  name: string;
  muscle_group: MuscleGroup;
  equipment: string;
  instructions?: string | null;
  is_custom: boolean;
  created_at?: string;
}

export interface RoutineExercise {
  id: string;
  routine_id: string;
  exercise_id: string;
  sort_order: number;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  rest_seconds: number;
  notes?: string | null;
  exercise?: Exercise;
}

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  target_days: string[];
  is_shared_template: boolean;
  cloned_from_routine_id?: string | null;
  exercises: RoutineExercise[];
  created_at: string;
  updated_at: string;
}

export interface SessionSet {
  id: string;
  session_id: string;
  user_id: string;
  exercise_id: string | null;
  exercise_name: string;
  muscle_group: MuscleGroup;
  exercise_order: number;
  set_number: number;
  weight_kg: number;
  reps: number;
  is_completed: boolean;
  is_skipped_exercise: boolean;
  is_substituted?: boolean;
  is_pr: boolean;
  performed_at: string;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  routine_id: string | null;
  routine_name: string;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number;
  sleep_hours: number;
  menstrual_phase?: MenstrualPhase | null;
  total_exercises: number;
  completed_exercises: number;
  skipped_exercises: number;
  completion_pct: number;
  total_volume_kg: number;
  prs_count: number;
  status: SessionStatus;
  notes?: string | null;
  sets: SessionSet[];
}

export interface OutdoorWorkout {
  id: string;
  user_id: string;
  activity_type: OutdoorActivityType;
  title: string;
  performed_date: string; // YYYY-MM-DD
  duration_seconds: number;
  distance_km: number;
  active_calories: number;
  total_calories: number;
  elevation_gain_m: number;
  avg_pace_min_per_km: number | null;
  avg_heart_rate_bpm: number | null;
  route_notes: string | null;
  is_shared_duo: boolean;
  created_at: string;
}

export interface MilestoneInteraction {
  id: string;
  milestone_id: string;
  user_id: string;
  interaction_type: InteractionType;
  reaction_code: ReactionCode | null;
  comment_text: string | null;
  created_at: string;
}

export interface ActivityMilestone {
  id: string;
  user_id: string;
  milestone_type: MilestoneType;
  title: string;
  subtitle: string | null;
  metadata: Record<string, string | number | boolean | null>;
  reference_session_id?: string | null;
  reference_outdoor_id?: string | null;
  achieved_at: string;
  created_at: string;
}

export interface ActiveWorkoutSetDraft {
  id: string;
  set_number: number;
  weight_display: string; // stored in user's preferred unit while typing
  reps: string;
  is_completed: boolean;
}

export interface ActiveWorkoutExerciseDraft {
  routine_exercise_id: string;
  exercise_id: string;
  exercise_name: string;
  muscle_group: MuscleGroup;
  equipment: string;
  sort_order: number;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  rest_seconds: number;
  status: 'pending' | 'completed' | 'skipped';
  is_substituted?: boolean;
  original_exercise_name?: string | null;
  sets: ActiveWorkoutSetDraft[];
}

export interface ActiveWorkoutDraft {
  session_id: string;
  routine_id: string | null;
  routine_name: string;
  started_at: string; // ISO
  sleep_hours: number;
  menstrual_phase?: MenstrualPhase | null;
  weight_unit: WeightUnit;
  current_exercise_index: number;
  exercises: ActiveWorkoutExerciseDraft[];
  rest_timer_end_at: string | null; // ISO timestamp for accurate background countdown
  rest_timer_duration: number;
}

export interface WorkoutSummaryResult {
  session: WorkoutSession;
  new_prs: Array<{
    exercise_name: string;
    weight_kg: number;
    reps: number;
    previous_best_kg: number;
  }>;
  weekly_count: number;
}

export interface CoachAlert {
  id: string;
  severity: 'positive' | 'warning' | 'info' | 'critical';
  category: 'overload' | 'plateau' | 'sleep' | 'consistency' | 'outdoor';
  title: string;
  description: string;
  action?: string;
}

export interface HistoricalExerciseReference {
  date: string;
  sets: Array<{ weight_kg: number; reps: number }>;
  max_weight_kg: number;
  all_target_max_hit: boolean;
  summary_text: string;
  coach_suggestion: string | null;
}
