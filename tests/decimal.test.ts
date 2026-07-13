import { describe, expect, it } from 'vitest';
import { parseDecimal, sumDecimal } from '@/lib/domain/decimal';

describe('sumDecimal', () => {
  it('avoids floating-point drift', () => {
    expect(sumDecimal([0.1, 0.2])).toBe(0.3);
    expect(sumDecimal([0.1, 0.1, 0.1])).toBe(0.3);
    expect(sumDecimal([1.005, 2.005])).toBe(3.01);
  });

  it('skips missing values instead of treating them as zero readings', () => {
    expect(sumDecimal([1.5, null, undefined, Number.NaN, 2.5])).toBe(4);
    expect(sumDecimal([])).toBe(0);
    expect(sumDecimal([null, undefined])).toBe(0);
  });

  it('handles decimal insulin doses', () => {
    expect(sumDecimal([2.5, 3.5, 0.5])).toBe(6.5);
    expect(sumDecimal([10.25, 0.75])).toBe(11);
  });

  it('handles large and negative values deterministically', () => {
    expect(sumDecimal([5000, 5000])).toBe(10000);
    expect(sumDecimal([1.5, -0.5])).toBe(1);
  });
});

describe('parseDecimal', () => {
  it('parses plain and comma decimals', () => {
    expect(parseDecimal('1.5')).toBe(1.5);
    expect(parseDecimal('1,5')).toBe(1.5);
    expect(parseDecimal(' 42 ')).toBe(42);
  });

  it('returns null for empty or invalid input', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('   ')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('Infinity')).toBeNull();
  });
});
