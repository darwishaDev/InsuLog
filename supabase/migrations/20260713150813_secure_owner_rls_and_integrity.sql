/*
# Secure owner-scoped RLS, data integrity constraints, triggers and indexes

## Why
The previous migration created policies with `USING (true)` granted to the `anon`
role on every table. In a publicly deployed demo this would let ANY anonymous
visitor read, modify and delete ALL health records in the shared database.
This migration removes all anonymous access to health data. Cloud storage is now
strictly opt-in and owner-scoped via Supabase Auth. The default application mode
stores records locally on the device (IndexedDB) and never contacts these tables.

## 1. Ownership columns
- Adds `user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE`
  to: saved_foods, meals, insulin_entries, glucose_entries, exercise_entries,
  ketone_entries, health_events, notes. (All these tables are empty, verified before
  this migration, so NOT NULL is safe.)
- Adds nullable `user_id` (same FK) to `user_preferences` because one legacy
  device-preferences row exists; the legacy row simply becomes invisible under the
  new policies (preferences now live on-device in local mode). A unique index on
  `user_id` guarantees one preferences row per user.
- `meal_items` does NOT get a user_id column; ownership is enforced through the
  parent meal (EXISTS check), which is the single source of truth.

## 2. Security (RLS)
- Drops every existing `USING (true)` anon policy on all 10 tables.
- Creates 4 owner-scoped policies (SELECT / INSERT / UPDATE / DELETE) per table,
  granted to `authenticated` ONLY, using
  `auth.uid() IS NOT NULL AND auth.uid() = user_id`.
- `meal_items` policies check ownership of the parent meal.
- The `anon` role can no longer read or write ANY health table.

## 3. Data integrity (CHECK constraints, documented storage boundaries)
- insulin_entries.units: > 0 and <= 200 (storage boundary, not a clinical limit).
- glucose_entries.value_mgdl: > 0 and <= 1000 mg/dL; entered_value > 0;
  entered_unit must be 'mg/dL' or 'mmol/L'.
- Nutrition values (meal_items, saved_foods): carbs/protein/fat/fibre/sugar/calories
  >= 0; sodium >= 0 when present; quantities > 0.
- exercise_entries: duration > 0 and <= 1440 minutes; optional glucose values
  bounded like glucose entries; carbs consumed >= 0; intensity enumerated.
- ketone_entries: type enumerated ('blood','urine'); blood value 0–30 mmol/L;
  urine result enumerated when present.
- health_events: optional glucose values bounded; carbs taken >= 0.
- Enumerated categories: meal category, insulin category, delivery method,
  glucose reading source left as free text where the UI offers 'other'.

## 4. Automation
- `set_updated_at()` trigger function + BEFORE UPDATE triggers on every table
  with an `updated_at` column.

## 5. Indexes
- Composite `(user_id, occurred_at)` indexes on every record table for the
  common "my records in a date range" query.

## Important notes
1. No data is deleted or altered; only columns, constraints, policies, triggers
   and indexes are added. All statements are idempotent and safe to re-run.
2. All boundaries are STORAGE limits to catch data-entry errors. They are not
   medical targets or recommendations.
*/

-- 1. Ownership columns ------------------------------------------------------

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['saved_foods','meals','insulin_entries','glucose_entries','exercise_entries','ketone_entries','health_events','notes']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = t AND column_name = 'user_id'
    ) THEN
      EXECUTE format(
        'ALTER TABLE %I ADD COLUMN user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE',
        t
      );
    END IF;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_preferences' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE user_preferences
      ADD COLUMN user_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_user_preferences_user
  ON user_preferences (user_id) WHERE user_id IS NOT NULL;

-- 2. Replace anon policies with owner-scoped authenticated policies ---------

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user_preferences','saved_foods','meals','insulin_entries','glucose_entries','exercise_entries','ketone_entries','health_events','notes']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "select_%s" ON %I', t, t);
    EXECUTE format(
      'CREATE POLICY "select_%s" ON %I FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL AND auth.uid() = user_id)',
      t, t);
    EXECUTE format('DROP POLICY IF EXISTS "insert_%s" ON %I', t, t);
    EXECUTE format(
      'CREATE POLICY "insert_%s" ON %I FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id)',
      t, t);
    EXECUTE format('DROP POLICY IF EXISTS "update_%s" ON %I', t, t);
    EXECUTE format(
      'CREATE POLICY "update_%s" ON %I FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL AND auth.uid() = user_id) WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id)',
      t, t);
    EXECUTE format('DROP POLICY IF EXISTS "delete_%s" ON %I', t, t);
    EXECUTE format(
      'CREATE POLICY "delete_%s" ON %I FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL AND auth.uid() = user_id)',
      t, t);
  END LOOP;
END $$;

-- meal_items: ownership through parent meal
DROP POLICY IF EXISTS "select_meal_items" ON meal_items;
CREATE POLICY "select_meal_items" ON meal_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM meals WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()));
DROP POLICY IF EXISTS "insert_meal_items" ON meal_items;
CREATE POLICY "insert_meal_items" ON meal_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM meals WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()));
DROP POLICY IF EXISTS "update_meal_items" ON meal_items;
CREATE POLICY "update_meal_items" ON meal_items FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM meals WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM meals WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()));
DROP POLICY IF EXISTS "delete_meal_items" ON meal_items;
CREATE POLICY "delete_meal_items" ON meal_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM meals WHERE meals.id = meal_items.meal_id AND meals.user_id = auth.uid()));

-- 3. Data integrity constraints ---------------------------------------------

ALTER TABLE insulin_entries DROP CONSTRAINT IF EXISTS chk_insulin_units_range;
ALTER TABLE insulin_entries ADD CONSTRAINT chk_insulin_units_range CHECK (units > 0 AND units <= 200);
ALTER TABLE insulin_entries DROP CONSTRAINT IF EXISTS chk_insulin_category;
ALTER TABLE insulin_entries ADD CONSTRAINT chk_insulin_category CHECK (category IN ('rapid','short','intermediate','long','mixed','other'));
ALTER TABLE insulin_entries DROP CONSTRAINT IF EXISTS chk_insulin_delivery;
ALTER TABLE insulin_entries ADD CONSTRAINT chk_insulin_delivery CHECK (delivery_method IN ('pen','syringe','pump','other'));

ALTER TABLE glucose_entries DROP CONSTRAINT IF EXISTS chk_glucose_value_range;
ALTER TABLE glucose_entries ADD CONSTRAINT chk_glucose_value_range CHECK (value_mgdl > 0 AND value_mgdl <= 1000);
ALTER TABLE glucose_entries DROP CONSTRAINT IF EXISTS chk_glucose_entered_value;
ALTER TABLE glucose_entries ADD CONSTRAINT chk_glucose_entered_value CHECK (entered_value > 0);
ALTER TABLE glucose_entries DROP CONSTRAINT IF EXISTS chk_glucose_entered_unit;
ALTER TABLE glucose_entries ADD CONSTRAINT chk_glucose_entered_unit CHECK (entered_unit IN ('mg/dL','mmol/L'));

ALTER TABLE meals DROP CONSTRAINT IF EXISTS chk_meal_category;
ALTER TABLE meals ADD CONSTRAINT chk_meal_category CHECK (category IN ('breakfast','lunch','dinner','snack','hypo_treatment','other'));

ALTER TABLE meal_items DROP CONSTRAINT IF EXISTS chk_meal_item_quantity;
ALTER TABLE meal_items ADD CONSTRAINT chk_meal_item_quantity CHECK (quantity > 0);
ALTER TABLE meal_items DROP CONSTRAINT IF EXISTS chk_meal_item_nutrition;
ALTER TABLE meal_items ADD CONSTRAINT chk_meal_item_nutrition CHECK (
  carbs_g >= 0 AND protein_g >= 0 AND fat_g >= 0 AND fibre_g >= 0
  AND sugar_g >= 0 AND calories >= 0 AND (sodium_mg IS NULL OR sodium_mg >= 0)
);

ALTER TABLE saved_foods DROP CONSTRAINT IF EXISTS chk_saved_food_serving;
ALTER TABLE saved_foods ADD CONSTRAINT chk_saved_food_serving CHECK (serving_quantity > 0);
ALTER TABLE saved_foods DROP CONSTRAINT IF EXISTS chk_saved_food_nutrition;
ALTER TABLE saved_foods ADD CONSTRAINT chk_saved_food_nutrition CHECK (
  carbs_g >= 0 AND protein_g >= 0 AND fat_g >= 0 AND fibre_g >= 0
  AND sugar_g >= 0 AND calories >= 0 AND (sodium_mg IS NULL OR sodium_mg >= 0)
);

ALTER TABLE exercise_entries DROP CONSTRAINT IF EXISTS chk_exercise_duration;
ALTER TABLE exercise_entries ADD CONSTRAINT chk_exercise_duration CHECK (duration_minutes > 0 AND duration_minutes <= 1440);
ALTER TABLE exercise_entries DROP CONSTRAINT IF EXISTS chk_exercise_intensity;
ALTER TABLE exercise_entries ADD CONSTRAINT chk_exercise_intensity CHECK (intensity IN ('light','moderate','intense'));
ALTER TABLE exercise_entries DROP CONSTRAINT IF EXISTS chk_exercise_glucose;
ALTER TABLE exercise_entries ADD CONSTRAINT chk_exercise_glucose CHECK (
  (glucose_before_mgdl IS NULL OR (glucose_before_mgdl > 0 AND glucose_before_mgdl <= 1000))
  AND (glucose_after_mgdl IS NULL OR (glucose_after_mgdl > 0 AND glucose_after_mgdl <= 1000))
  AND (carbs_consumed_g IS NULL OR carbs_consumed_g >= 0)
);

ALTER TABLE ketone_entries DROP CONSTRAINT IF EXISTS chk_ketone_type;
ALTER TABLE ketone_entries ADD CONSTRAINT chk_ketone_type CHECK (ketone_type IN ('blood','urine'));
ALTER TABLE ketone_entries DROP CONSTRAINT IF EXISTS chk_ketone_blood_value;
ALTER TABLE ketone_entries ADD CONSTRAINT chk_ketone_blood_value CHECK (blood_value_mmol IS NULL OR (blood_value_mmol >= 0 AND blood_value_mmol <= 30));
ALTER TABLE ketone_entries DROP CONSTRAINT IF EXISTS chk_ketone_urine_result;
ALTER TABLE ketone_entries ADD CONSTRAINT chk_ketone_urine_result CHECK (urine_result IS NULL OR urine_result IN ('negative','trace','small','moderate','large'));

ALTER TABLE health_events DROP CONSTRAINT IF EXISTS chk_event_values;
ALTER TABLE health_events ADD CONSTRAINT chk_event_values CHECK (
  (glucose_value_mgdl IS NULL OR (glucose_value_mgdl > 0 AND glucose_value_mgdl <= 1000))
  AND (followup_glucose_mgdl IS NULL OR (followup_glucose_mgdl > 0 AND followup_glucose_mgdl <= 1000))
  AND (carbs_taken_g IS NULL OR carbs_taken_g >= 0)
);

-- 4. updated_at triggers -----------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user_preferences','saved_foods','meals','insulin_entries','glucose_entries','exercise_entries','ketone_entries','health_events','notes']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON %I', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      t, t);
  END LOOP;
END $$;

-- 5. Owner + time composite indexes ------------------------------------------

CREATE INDEX IF NOT EXISTS idx_meals_user_occurred ON meals (user_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_insulin_user_occurred ON insulin_entries (user_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_glucose_user_occurred ON glucose_entries (user_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_exercise_user_occurred ON exercise_entries (user_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_ketone_user_occurred ON ketone_entries (user_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_events_user_occurred ON health_events (user_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_notes_user_occurred ON notes (user_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_saved_foods_user ON saved_foods (user_id);