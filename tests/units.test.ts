import { describe, expect, it } from 'vitest';
import { MMOL_TO_MGDL, formatGlucose, fromMgdl, round, toMgdl } from '@/lib/domain/units';

describe('glucose unit conversion', () => {
  it('uses the documented conversion factor', () => {
    expect(MMOL_TO_MGDL).toBe(18.0182);
  });

  it('converts mmol/L to mg/dL rounded to 0 decimals', () => {
    expect(toMgdl(10, 'mmol/L')).toBe(180);
    expect(toMgdl(5.5, 'mmol/L')).toBe(99);
    expect(toMgdl(0, 'mmol/L')).toBe(0);
  });

  it('passes mg/dL through with 0-decimal rounding', () => {
    expect(toMgdl(120, 'mg/dL')).toBe(120);
    expect(toMgdl(120.6, 'mg/dL')).toBe(121);
  });

  it('converts mg/dL back to mmol/L rounded to 1 decimal', () => {
    expect(fromMgdl(180, 'mmol/L')).toBe(10);
    expect(fromMgdl(100, 'mmol/L')).toBe(5.5);
    expect(fromMgdl(72, 'mg/dL')).toBe(72);
  });

  it('round-trips within rounding tolerance', () => {
    for (const v of [2, 4.4, 5.5, 7.8, 10, 15.2, 22.2]) {
      const mgdl = toMgdl(v, 'mmol/L')!;
      const back = fromMgdl(mgdl, 'mmol/L')!;
      expect(Math.abs(back - v)).toBeLessThanOrEqual(0.1);
    }
  });

  it('returns null for missing or invalid input', () => {
    expect(toMgdl(null, 'mg/dL')).toBeNull();
    expect(toMgdl(undefined, 'mmol/L')).toBeNull();
    expect(toMgdl(Number.NaN, 'mmol/L')).toBeNull();
    expect(fromMgdl(null, 'mmol/L')).toBeNull();
    expect(fromMgdl(Number.NaN, 'mg/dL')).toBeNull();
  });

  it('formats missing values as an em dash, never zero', () => {
    expect(formatGlucose(null, 'mg/dL')).toBe('\u2014');
    expect(formatGlucose(99, 'mg/dL')).toBe('99 mg/dL');
    expect(formatGlucose(100, 'mmol/L')).toBe('5.5 mmol/L');
  });
});

describe('round', () => {
  it('rounds half away from zero at the requested precision', () => {
    expect(round(2.345, 2)).toBe(2.35);
    expect(round(2.344, 2)).toBe(2.34);
    expect(round(99.5, 0)).toBe(100);
    expect(round(1.05, 1)).toBe(1.1);
  });
});
