/**
 * Deterministic daily-total calculations.
 *
 * Inputs: non-deleted records whose occurred_at falls inside the local day.
 * Soft-deleted records (deleted_at set) are excluded by the data layer.
 * All sums use decimal-safe integer scaling (sumDecimal).
 * Missing values are skipped, never treated as zero readings.
 *
 * These are historical summaries of user-entered data only.
 * Nothing here produces or implies an insulin recommendation.
 */

import { sumDecimal } from './decimal';
import type { DayRecords, Meal } from '../types';

export interface MealTotals {
  carbs: number;
  protein: number;
  fat: number;
  fibre: number;
  sugar: number;
  calories: number;
}

export function mealTotals(meal: Meal): MealTotals {
  const items = meal.meal_items ?? [];
  return {
    carbs: sumDecimal(items.map((i) => i.carbs_g)),
    protein: sumDecimal(items.map((i) => i.protein_g)),
    fat: sumDecimal(items.map((i) => i.fat_g)),
    fibre: sumDecimal(items.map((i) => i.fibre_g)),
    sugar: sumDecimal(items.map((i) => i.sugar_g)),
    calories: sumDecimal(items.map((i) => i.calories)),
  };
}

export interface DailyTotals extends MealTotals {
  totalInsulin: number;
  basalInsulin: number;
  bolusInsulin: number;
  mealCount: number;
  glucoseCount: number;
  glucoseMin: number | null;
  glucoseMax: number | null;
  glucoseAvg: number | null;
  exerciseMinutes: number;
  lowEventCount: number;
  highEventCount: number;
  ketoneCount: number;
}

const BASAL_CATEGORIES = new Set(['long', 'intermediate']);

export function isBasal(entry: { category: string; purpose: string | null }): boolean {
  if (entry.purpose === 'basal' || entry.purpose === 'pump_basal') return true;
  if (entry.purpose && entry.purpose !== 'other') return false;
  return BASAL_CATEGORIES.has(entry.category);
}

export function dailyTotals(records: DayRecords): DailyTotals {
  const allMealTotals = records.meals.map(mealTotals);
  const glucoseValues = records.glucose
    .map((g) => g.value_mgdl)
    .filter((v): v is number => v != null && !Number.isNaN(v));

  const basal = records.insulin.filter(isBasal);
  const bolus = records.insulin.filter((e) => !isBasal(e));

  return {
    carbs: sumDecimal(allMealTotals.map((t) => t.carbs)),
    protein: sumDecimal(allMealTotals.map((t) => t.protein)),
    fat: sumDecimal(allMealTotals.map((t) => t.fat)),
    fibre: sumDecimal(allMealTotals.map((t) => t.fibre)),
    sugar: sumDecimal(allMealTotals.map((t) => t.sugar)),
    calories: sumDecimal(allMealTotals.map((t) => t.calories)),
    totalInsulin: sumDecimal(records.insulin.map((i) => i.units)),
    basalInsulin: sumDecimal(basal.map((i) => i.units)),
    bolusInsulin: sumDecimal(bolus.map((i) => i.units)),
    mealCount: records.meals.length,
    glucoseCount: glucoseValues.length,
    glucoseMin: glucoseValues.length ? Math.min(...glucoseValues) : null,
    glucoseMax: glucoseValues.length ? Math.max(...glucoseValues) : null,
    glucoseAvg: glucoseValues.length
      ? Math.round(sumDecimal(glucoseValues) / glucoseValues.length)
      : null,
    exerciseMinutes: sumDecimal(records.exercise.map((e) => e.duration_minutes)),
    lowEventCount: records.events.filter(
      (e) => e.event_type === 'hypo_symptoms' || e.event_type === 'severe_hypo'
    ).length,
    highEventCount: records.events.filter((e) => e.event_type === 'hyper_symptoms').length,
    ketoneCount: records.ketones.length,
  };
}
