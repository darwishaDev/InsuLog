/*
# Open Diabetes Logbook — core schema (single-tenant, no auth)

1. New Tables
- `user_preferences` — single-row app settings: language, glucose unit, weight unit,
  diabetes type, insulin delivery method, onboarding completion, display ranges.
- `saved_foods` — reusable food definitions with per-serving nutrition values.
- `meals` — a logged meal (category, name, occurred_at, timezone, source, notes, soft delete).
- `meal_items` — food items inside a meal with quantity, unit, and nutrition values
  (carbs, protein, fat, fibre, sugar, calories, sodium) plus data-source labelling.
- `insulin_entries` — insulin the user reports having taken: name, category, units,
  delivery method, injection site, purpose. Input record only — never a recommendation.
- `glucose_entries` — glucose readings stored canonically in mg/dL with the originally
  entered value and unit preserved for transparency; reading source and meal relation.
- `exercise_entries` — exercise with type, intensity, duration, optional before/after
  glucose and carbs consumed.
- `ketone_entries` — blood or urine ketone results with reason for testing.
- `health_events` — contextual events (illness, stress, hypoglycaemia with detail
  fields: symptoms, carbs taken, follow-up glucose, assistance/glucagon flags, etc.).
- `notes` — free-text notes on the timeline.

2. Common record metadata
Every health record has: uuid primary key, occurred_at (timestamptz), timezone (text),
source (text, default 'manual'), notes, created_at, updated_at, deleted_at (soft delete).
All numeric health values use `numeric` for decimal-safe arithmetic.

3. Security
- RLS enabled on every table.
- This is a single-tenant personal app with no sign-in screen, so all policies are
  `TO anon, authenticated` with USING (true) — the data is intentionally accessible
  to the device owner via the anon key. Optional account mode is a roadmap item.

4. Important notes
- No table stores real names, dates of birth, addresses, or identifiers.
- Soft deletion (`deleted_at`) supports "restore recently deleted records".
*/

CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  language text NOT NULL DEFAULT 'en',
  glucose_unit text NOT NULL DEFAULT 'mg/dL',
  weight_unit text NOT NULL DEFAULT 'g',
  diabetes_type text,
  insulin_delivery text,
  reminders_enabled boolean NOT NULL DEFAULT false,
  display_range_low numeric,
  display_range_high numeric,
  onboarding_complete boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS saved_foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  brand text,
  serving_quantity numeric NOT NULL DEFAULT 1,
  serving_unit text NOT NULL DEFAULT 'serving',
  carbs_g numeric NOT NULL DEFAULT 0,
  protein_g numeric NOT NULL DEFAULT 0,
  fat_g numeric NOT NULL DEFAULT 0,
  fibre_g numeric NOT NULL DEFAULT 0,
  sugar_g numeric NOT NULL DEFAULT 0,
  calories numeric NOT NULL DEFAULT 0,
  sodium_mg numeric,
  data_source text NOT NULL DEFAULT 'manual',
  source_name text,
  source_record_id text,
  retrieved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  timezone text NOT NULL DEFAULT 'UTC',
  category text NOT NULL DEFAULT 'other',
  name text NOT NULL,
  description text,
  source text NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS meal_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id uuid NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  saved_food_id uuid REFERENCES saved_foods(id),
  name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 1,
  unit text NOT NULL DEFAULT 'serving',
  carbs_g numeric NOT NULL DEFAULT 0,
  protein_g numeric NOT NULL DEFAULT 0,
  fat_g numeric NOT NULL DEFAULT 0,
  fibre_g numeric NOT NULL DEFAULT 0,
  sugar_g numeric NOT NULL DEFAULT 0,
  calories numeric NOT NULL DEFAULT 0,
  sodium_mg numeric,
  data_source text NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS insulin_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  timezone text NOT NULL DEFAULT 'UTC',
  insulin_name text NOT NULL,
  category text NOT NULL DEFAULT 'rapid',
  units numeric NOT NULL,
  delivery_method text NOT NULL DEFAULT 'pen',
  injection_site text,
  purpose text,
  related_meal_id uuid REFERENCES meals(id),
  source text NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS glucose_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  timezone text NOT NULL DEFAULT 'UTC',
  value_mgdl numeric NOT NULL,
  entered_value numeric NOT NULL,
  entered_unit text NOT NULL DEFAULT 'mg/dL',
  reading_source text NOT NULL DEFAULT 'meter',
  meal_relation text,
  source text NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS exercise_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  timezone text NOT NULL DEFAULT 'UTC',
  exercise_type text NOT NULL,
  intensity text NOT NULL DEFAULT 'moderate',
  duration_minutes numeric NOT NULL,
  glucose_before_mgdl numeric,
  glucose_after_mgdl numeric,
  carbs_consumed_g numeric,
  source text NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS ketone_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  timezone text NOT NULL DEFAULT 'UTC',
  ketone_type text NOT NULL DEFAULT 'blood',
  blood_value_mmol numeric,
  urine_result text,
  reason text,
  source text NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS health_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  timezone text NOT NULL DEFAULT 'UTC',
  event_type text NOT NULL,
  glucose_value_mgdl numeric,
  symptoms text,
  carbs_taken_g numeric,
  followup_glucose_mgdl numeric,
  assistance_required boolean,
  glucagon_used boolean,
  source text NOT NULL DEFAULT 'manual',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  timezone text NOT NULL DEFAULT 'UTC',
  body text NOT NULL,
  source text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_meals_occurred ON meals (occurred_at);
CREATE INDEX IF NOT EXISTS idx_meal_items_meal ON meal_items (meal_id);
CREATE INDEX IF NOT EXISTS idx_insulin_occurred ON insulin_entries (occurred_at);
CREATE INDEX IF NOT EXISTS idx_glucose_occurred ON glucose_entries (occurred_at);
CREATE INDEX IF NOT EXISTS idx_exercise_occurred ON exercise_entries (occurred_at);
CREATE INDEX IF NOT EXISTS idx_ketone_occurred ON ketone_entries (occurred_at);
CREATE INDEX IF NOT EXISTS idx_health_events_occurred ON health_events (occurred_at);
CREATE INDEX IF NOT EXISTS idx_notes_occurred ON notes (occurred_at);

ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE insulin_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE glucose_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ketone_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user_preferences','saved_foods','meals','meal_items','insulin_entries','glucose_entries','exercise_entries','ketone_entries','health_events','notes']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "select_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "select_%s" ON %I FOR SELECT TO anon, authenticated USING (true)', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "insert_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "insert_%s" ON %I FOR INSERT TO anon, authenticated WITH CHECK (true)', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "update_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "update_%s" ON %I FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true)', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "delete_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "delete_%s" ON %I FOR DELETE TO anon, authenticated USING (true)', t, t);
  END LOOP;
END $$;