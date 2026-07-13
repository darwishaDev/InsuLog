import { describe, expect, it } from 'vitest';
import { dayBounds, localTimezone } from '@/lib/data';
import { deletedLabel, isBackupData } from '@/lib/repository/types';

describe('dayBounds', () => {
  it('starts at local midnight', () => {
    const { start } = dayBounds(new Date('2026-07-01T15:30:00'));
    const s = new Date(start);
    expect(s.getHours()).toBe(0);
    expect(s.getMinutes()).toBe(0);
    expect(s.getSeconds()).toBe(0);
  });

  it('spans exactly one calendar day (23-25h across DST changes)', () => {
    for (const day of ['2026-01-15', '2026-03-29', '2026-07-01', '2026-10-25']) {
      const { start, end } = dayBounds(new Date(`${day}T12:00:00`));
      const hours = (new Date(end).getTime() - new Date(start).getTime()) / 3_600_000;
      expect(hours).toBeGreaterThanOrEqual(23);
      expect(hours).toBeLessThanOrEqual(25);
    }
  });

  it('produces half-open ISO bounds (start inclusive, end exclusive)', () => {
    const { start, end } = dayBounds(new Date('2026-07-01T00:00:00'));
    expect(new Date(start).getTime()).toBeLessThan(new Date(end).getTime());
  });
});

describe('localTimezone', () => {
  it('returns a non-empty IANA timezone string', () => {
    expect(localTimezone().length).toBeGreaterThan(0);
  });
});

describe('backup validation', () => {
  it('accepts a well-formed backup', () => {
    expect(
      isBackupData({ app: 'insulog', format: 1, exported_at: 'x', tables: { meals: [] } })
    ).toBe(true);
  });

  it('rejects malformed or foreign files', () => {
    expect(isBackupData(null)).toBe(false);
    expect(isBackupData({})).toBe(false);
    expect(isBackupData({ app: 'other', format: 1, tables: {} })).toBe(false);
    expect(isBackupData({ app: 'insulog', format: 2, tables: {} })).toBe(false);
    expect(isBackupData({ app: 'insulog', format: 1 })).toBe(false);
  });
});

describe('deletedLabel', () => {
  it('picks the most descriptive field available', () => {
    expect(deletedLabel({ name: 'Lunch' }, 'meals')).toBe('Lunch');
    expect(deletedLabel({ insulin_name: 'Fictional' }, 'insulin_entries')).toBe('Fictional');
    expect(deletedLabel({ entered_value: 6, entered_unit: 'mmol/L' }, 'glucose_entries')).toBe(
      '6 mmol/L'
    );
    expect(deletedLabel({}, 'notes')).toBe('notes');
  });
});
