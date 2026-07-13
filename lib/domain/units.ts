/**
 * Central, tested glucose-unit conversion utility.
 *
 * Canonical storage unit: mg/dL.
 * Conversion factor: 1 mmol/L = 18.0182 mg/dL (rounded standard 18.0).
 *
 * Rounding: mg/dL to 0 decimals, mmol/L to 1 decimal.
 * Missing data: returns null for null/undefined/NaN inputs.
 */

export type GlucoseUnit = 'mg/dL' | 'mmol/L';

export const MMOL_TO_MGDL = 18.0182;

export function toMgdl(value: number | null | undefined, unit: GlucoseUnit): number | null {
  if (value == null || Number.isNaN(value)) return null;
  if (unit === 'mg/dL') return round(value, 0);
  return round(value * MMOL_TO_MGDL, 0);
}

export function fromMgdl(valueMgdl: number | null | undefined, unit: GlucoseUnit): number | null {
  if (valueMgdl == null || Number.isNaN(valueMgdl)) return null;
  if (unit === 'mg/dL') return round(valueMgdl, 0);
  return round(valueMgdl / MMOL_TO_MGDL, 1);
}

export function formatGlucose(valueMgdl: number | null | undefined, unit: GlucoseUnit): string {
  const v = fromMgdl(valueMgdl, unit);
  return v == null ? '\u2014' : `${v} ${unit}`;
}

export function round(value: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * f) / f;
}
