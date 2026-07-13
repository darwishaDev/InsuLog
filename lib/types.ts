import type { GlucoseUnit } from './domain/units';

export interface UserPreferences {
  id: string;
  language: 'en' | 'ar';
  glucose_unit: GlucoseUnit;
  weight_unit: string;
  diabetes_type: string | null;
  insulin_delivery: string | null;
  reminders_enabled: boolean;
  display_range_low: number | null;
  display_range_high: number | null;
  onboarding_complete: boolean;
}

interface BaseRecord {
  id: string;
  occurred_at: string;
  timezone: string;
  source: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Meal extends BaseRecord {
  category: string;
  name: string;
  description: string | null;
  meal_items?: MealItem[];
}

export interface MealItem {
  id: string;
  meal_id: string;
  saved_food_id: string | null;
  name: string;
  quantity: number;
  unit: string;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  fibre_g: number;
  sugar_g: number;
  calories: number;
  sodium_mg: number | null;
  data_source: string;
  notes: string | null;
}

export interface SavedFood {
  id: string;
  name: string;
  brand: string | null;
  serving_quantity: number;
  serving_unit: string;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  fibre_g: number;
  sugar_g: number;
  calories: number;
  sodium_mg: number | null;
  data_source: string;
  deleted_at: string | null;
}

export interface InsulinEntry extends BaseRecord {
  insulin_name: string;
  category: 'rapid' | 'short' | 'intermediate' | 'long' | 'mixed' | 'other';
  units: number;
  delivery_method: string;
  injection_site: string | null;
  purpose: string | null;
  related_meal_id: string | null;
}

export interface GlucoseEntry extends BaseRecord {
  value_mgdl: number;
  entered_value: number;
  entered_unit: GlucoseUnit;
  reading_source: string;
  meal_relation: string | null;
}

export interface ExerciseEntry extends BaseRecord {
  exercise_type: string;
  intensity: 'light' | 'moderate' | 'intense';
  duration_minutes: number;
  glucose_before_mgdl: number | null;
  glucose_after_mgdl: number | null;
  carbs_consumed_g: number | null;
}

export interface KetoneEntry extends BaseRecord {
  ketone_type: 'blood' | 'urine';
  blood_value_mmol: number | null;
  urine_result: string | null;
  reason: string | null;
}

export interface HealthEvent extends BaseRecord {
  event_type: string;
  glucose_value_mgdl: number | null;
  symptoms: string | null;
  carbs_taken_g: number | null;
  followup_glucose_mgdl: number | null;
  assistance_required: boolean | null;
  glucagon_used: boolean | null;
}

export interface NoteEntry {
  id: string;
  occurred_at: string;
  timezone: string;
  body: string;
  source: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface DayRecords {
  meals: Meal[];
  insulin: InsulinEntry[];
  glucose: GlucoseEntry[];
  exercise: ExerciseEntry[];
  ketones: KetoneEntry[];
  events: HealthEvent[];
  notes: NoteEntry[];
}
