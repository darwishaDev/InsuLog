import { describe, expect, it } from 'vitest';
import { en } from '@/lib/i18n/en';
import {
  glucoseValueSchema,
  insulinUnitsSchema,
  numberInRange,
  occurredAtSchema,
  requiredText,
} from '@/lib/validation';

describe('glucoseValueSchema', () => {
  it('accepts plausible values per unit', () => {
    expect(glucoseValueSchema(en, 'mg/dL').safeParse(108).success).toBe(true);
    expect(glucoseValueSchema(en, 'mmol/L').safeParse(6).success).toBe(true);
  });

  it('rejects extreme or invalid values', () => {
    expect(glucoseValueSchema(en, 'mg/dL').safeParse(5).success).toBe(false);
    expect(glucoseValueSchema(en, 'mg/dL').safeParse(2000).success).toBe(false);
    expect(glucoseValueSchema(en, 'mmol/L').safeParse(0.1).success).toBe(false);
    expect(glucoseValueSchema(en, 'mmol/L').safeParse(80).success).toBe(false);
    expect(glucoseValueSchema(en, 'mg/dL').safeParse(null).success).toBe(false);
  });
});

describe('insulinUnitsSchema', () => {
  it('accepts positive decimal doses up to the storage boundary', () => {
    expect(insulinUnitsSchema(en).safeParse(0.5).success).toBe(true);
    expect(insulinUnitsSchema(en).safeParse(150).success).toBe(true);
  });

  it('rejects zero, negative and oversized values', () => {
    expect(insulinUnitsSchema(en).safeParse(0).success).toBe(false);
    expect(insulinUnitsSchema(en).safeParse(-2).success).toBe(false);
    expect(insulinUnitsSchema(en).safeParse(151).success).toBe(false);
  });
});

describe('occurredAtSchema', () => {
  it('accepts now and the recent past, rejects the future', () => {
    expect(occurredAtSchema(en).safeParse(new Date()).success).toBe(true);
    expect(occurredAtSchema(en).safeParse(new Date(Date.now() - 86_400_000)).success).toBe(true);
    expect(occurredAtSchema(en).safeParse(new Date(Date.now() + 3_600_000)).success).toBe(false);
  });
});

describe('validation messages contain no treatment advice', () => {
  it('uses neutral wording only', () => {
    const messages = [
      en.common.required,
      en.common.invalidNumber,
      en.common.mustBePositive,
      en.common.tooLarge,
      en.common.futureTime,
    ];
    for (const m of messages) {
      expect(m.toLowerCase()).not.toMatch(/dose|insulin|increase|decrease|should take/);
    }
  });
});

describe('numberInRange / requiredText', () => {
  it('enforces bounds and required text', () => {
    expect(numberInRange(en, 0, 100).safeParse(50).success).toBe(true);
    expect(numberInRange(en, 0, 100).safeParse(-1).success).toBe(false);
    expect(requiredText(en).safeParse('  ').success).toBe(false);
    expect(requiredText(en).safeParse('Chicken and rice').success).toBe(true);
  });
});
