import { describe, expect, it } from 'vitest';
import { buildCsv, buildJson } from '@/lib/export';
import type { DayRecords } from '@/lib/types';

const base = {
  timezone: 'UTC',
  source: 'manual',
  notes: null,
  created_at: '2026-07-01T08:00:00Z',
  updated_at: '2026-07-01T08:00:00Z',
  deleted_at: null,
};

function records(): DayRecords {
  return {
    meals: [
      {
        ...base,
        id: 'm1',
        occurred_at: '2026-07-01T08:00:00Z',
        category: 'breakfast',
        name: 'Oats, honey "special"',
        description: null,
        meal_items: [
          {
            id: 'i1',
            meal_id: 'm1',
            saved_food_id: null,
            name: 'Oats',
            quantity: 1,
            unit: 'bowl',
            carbs_g: 40,
            protein_g: 8,
            fat_g: 4,
            fibre_g: 5,
            sugar_g: 1,
            calories: 250,
            sodium_mg: null,
            data_source: 'manual',
            notes: null,
          },
        ],
      },
    ],
    insulin: [
      {
        ...base,
        id: 'ins1',
        occurred_at: '2026-07-01T08:05:00Z',
        insulin_name: 'Fictional rapid',
        category: 'rapid',
        units: 4.5,
        delivery_method: 'pen',
        injection_site: null,
        purpose: 'meal',
        related_meal_id: null,
      },
    ],
    glucose: [
      {
        ...base,
        id: 'g1',
        occurred_at: '2026-07-01T07:55:00Z',
        value_mgdl: 108,
        entered_value: 6,
        entered_unit: 'mmol/L',
        reading_source: 'meter',
        meal_relation: 'before_meal',
      },
    ],
    exercise: [],
    ketones: [],
    events: [],
    notes: [],
  };
}

describe('buildCsv', () => {
  it('contains all record sections with values', () => {
    const csv = buildCsv(records());
    expect(csv).toContain('record_type');
    expect(csv).toContain('meal,2026-07-01T08:00:00Z');
    expect(csv).toContain('insulin,2026-07-01T08:05:00Z');
    expect(csv).toContain('glucose,2026-07-01T07:55:00Z');
    expect(csv).toContain('4.5');
    expect(csv).toContain('108');
  });

  it('escapes commas and quotes correctly', () => {
    const csv = buildCsv(records());
    expect(csv).toContain('"Oats, honey ""special"""');
  });
});

describe('buildJson', () => {
  it('produces valid JSON with disclaimer, range and records', () => {
    const json = buildJson(records(), '2026-07-01', '2026-07-01', 'Test disclaimer.');
    const parsed = JSON.parse(json);
    expect(parsed.disclaimer).toBe('Test disclaimer.');
    expect(parsed.range).toEqual({ from: '2026-07-01', to: '2026-07-01' });
    expect(parsed.records.meals).toHaveLength(1);
    expect(parsed.records.glucose[0].value_mgdl).toBe(108);
    expect(parsed.records.glucose[0].entered_unit).toBe('mmol/L');
  });
});
