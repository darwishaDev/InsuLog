import { describe, expect, it } from 'vitest';
import { dailyTotals, isBasal, mealTotals } from '@/lib/domain/totals';
import type { DayRecords, InsulinEntry, Meal, MealItem } from '@/lib/types';

const base = {
  timezone: 'UTC',
  source: 'manual',
  notes: null,
  created_at: '2026-07-01T08:00:00Z',
  updated_at: '2026-07-01T08:00:00Z',
  deleted_at: null,
};

function item(partial: Partial<MealItem>): MealItem {
  return {
    id: 'i1',
    meal_id: 'm1',
    saved_food_id: null,
    name: 'food',
    quantity: 1,
    unit: 'serving',
    carbs_g: 0,
    protein_g: 0,
    fat_g: 0,
    fibre_g: 0,
    sugar_g: 0,
    calories: 0,
    sodium_mg: null,
    data_source: 'manual',
    notes: null,
    ...partial,
  };
}

function meal(items: MealItem[]): Meal {
  return {
    ...base,
    id: 'm1',
    occurred_at: '2026-07-01T08:00:00Z',
    category: 'breakfast',
    name: 'Test meal',
    description: null,
    meal_items: items,
  };
}

function insulin(partial: Partial<InsulinEntry>): InsulinEntry {
  return {
    ...base,
    id: 'ins1',
    occurred_at: '2026-07-01T08:00:00Z',
    insulin_name: 'Fictional',
    category: 'rapid',
    units: 1,
    delivery_method: 'pen',
    injection_site: null,
    purpose: null,
    related_meal_id: null,
    ...partial,
  };
}

function empty(): DayRecords {
  return { meals: [], insulin: [], glucose: [], exercise: [], ketones: [], events: [], notes: [] };
}

describe('mealTotals', () => {
  it('sums nutrition per meal with decimal safety', () => {
    const t = mealTotals(
      meal([
        item({ carbs_g: 30.1, protein_g: 10.2, fat_g: 5.5, fibre_g: 2.2, sugar_g: 8.8, calories: 220 }),
        item({ carbs_g: 15.2, protein_g: 4.8, fat_g: 0.5, fibre_g: 0.8, sugar_g: 1.2, calories: 80 }),
      ])
    );
    expect(t.carbs).toBe(45.3);
    expect(t.protein).toBe(15);
    expect(t.fat).toBe(6);
    expect(t.fibre).toBe(3);
    expect(t.sugar).toBe(10);
    expect(t.calories).toBe(300);
  });

  it('returns zeros for a meal without items', () => {
    expect(mealTotals(meal([]))).toEqual({
      carbs: 0,
      protein: 0,
      fat: 0,
      fibre: 0,
      sugar: 0,
      calories: 0,
    });
  });
});

describe('isBasal — purpose takes precedence over category', () => {
  it('classifies by explicit purpose first', () => {
    expect(isBasal(insulin({ purpose: 'basal', category: 'rapid' }))).toBe(true);
    expect(isBasal(insulin({ purpose: 'pump_basal', category: 'rapid' }))).toBe(true);
    expect(isBasal(insulin({ purpose: 'meal', category: 'long' }))).toBe(false);
    expect(isBasal(insulin({ purpose: 'correction', category: 'intermediate' }))).toBe(false);
  });

  it('falls back to category for missing or "other" purpose', () => {
    expect(isBasal(insulin({ purpose: null, category: 'long' }))).toBe(true);
    expect(isBasal(insulin({ purpose: null, category: 'intermediate' }))).toBe(true);
    expect(isBasal(insulin({ purpose: 'other', category: 'long' }))).toBe(true);
    expect(isBasal(insulin({ purpose: null, category: 'rapid' }))).toBe(false);
  });
});

describe('dailyTotals', () => {
  it('splits basal and bolus and sums decimal doses exactly', () => {
    const records = empty();
    records.insulin = [
      insulin({ units: 4.5, purpose: 'meal' }),
      insulin({ units: 1.5, purpose: 'correction' }),
      insulin({ units: 12.5, purpose: 'basal', category: 'long' }),
    ];
    const t = dailyTotals(records);
    expect(t.totalInsulin).toBe(18.5);
    expect(t.basalInsulin).toBe(12.5);
    expect(t.bolusInsulin).toBe(6);
  });

  it('computes glucose min/max/avg and skips missing values', () => {
    const records = empty();
    records.glucose = [
      { ...base, id: 'g1', occurred_at: '2026-07-01T07:00:00Z', value_mgdl: 90, entered_value: 90, entered_unit: 'mg/dL', reading_source: 'meter', meal_relation: null },
      { ...base, id: 'g2', occurred_at: '2026-07-01T12:00:00Z', value_mgdl: 150, entered_value: 150, entered_unit: 'mg/dL', reading_source: 'meter', meal_relation: null },
      { ...base, id: 'g3', occurred_at: '2026-07-01T18:00:00Z', value_mgdl: Number.NaN, entered_value: 0, entered_unit: 'mg/dL', reading_source: 'meter', meal_relation: null },
    ];
    const t = dailyTotals(records);
    expect(t.glucoseCount).toBe(2);
    expect(t.glucoseMin).toBe(90);
    expect(t.glucoseMax).toBe(150);
    expect(t.glucoseAvg).toBe(120);
  });

  it('returns null glucose stats — not zero — when there are no readings', () => {
    const t = dailyTotals(empty());
    expect(t.glucoseCount).toBe(0);
    expect(t.glucoseMin).toBeNull();
    expect(t.glucoseMax).toBeNull();
    expect(t.glucoseAvg).toBeNull();
    expect(t.totalInsulin).toBe(0);
    expect(t.carbs).toBe(0);
  });

  it('sums nutrition across meals', () => {
    const records = empty();
    records.meals = [
      meal([item({ carbs_g: 40, protein_g: 20, calories: 350 })]),
      { ...meal([item({ id: 'i2', carbs_g: 25.5, protein_g: 5.5, calories: 150 })]), id: 'm2' },
    ];
    const t = dailyTotals(records);
    expect(t.carbs).toBe(65.5);
    expect(t.protein).toBe(25.5);
    expect(t.calories).toBe(500);
    expect(t.mealCount).toBe(2);
  });

  it('counts exercise minutes and event categories', () => {
    const records = empty();
    records.exercise = [
      { ...base, id: 'e1', occurred_at: '2026-07-01T09:00:00Z', exercise_type: 'Walking', intensity: 'light', duration_minutes: 30, glucose_before_mgdl: null, glucose_after_mgdl: null, carbs_consumed_g: null },
      { ...base, id: 'e2', occurred_at: '2026-07-01T17:00:00Z', exercise_type: 'Cycling', intensity: 'moderate', duration_minutes: 45.5, glucose_before_mgdl: null, glucose_after_mgdl: null, carbs_consumed_g: null },
    ];
    records.events = [
      { ...base, id: 'ev1', occurred_at: '2026-07-01T10:00:00Z', event_type: 'hypo_symptoms', glucose_value_mgdl: null, symptoms: null, carbs_taken_g: null, followup_glucose_mgdl: null, assistance_required: null, glucagon_used: null },
      { ...base, id: 'ev2', occurred_at: '2026-07-01T15:00:00Z', event_type: 'hyper_symptoms', glucose_value_mgdl: null, symptoms: null, carbs_taken_g: null, followup_glucose_mgdl: null, assistance_required: null, glucagon_used: null },
    ];
    const t = dailyTotals(records);
    expect(t.exerciseMinutes).toBe(75.5);
    expect(t.lowEventCount).toBe(1);
    expect(t.highEventCount).toBe(1);
  });
});
