/**
 * Decimal-safe summation for health values (insulin units, grams, calories).
 *
 * Values are scaled to integer hundredths before summation to avoid
 * floating-point drift (e.g. 0.1 + 0.2). Result is rounded to 2 decimals.
 * Null/undefined/NaN inputs are treated as missing and skipped.
 */

export function sumDecimal(values: Array<number | null | undefined>): number {
  let cents = 0;
  for (const v of values) {
    if (v == null || Number.isNaN(v)) continue;
    cents += Math.round(v * 100);
  }
  return cents / 100;
}

export function parseDecimal(input: string): number | null {
  const trimmed = input.trim().replace(',', '.');
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}
