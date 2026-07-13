import type { DayRecords } from './types';
import { mealTotals } from './domain/totals';
import { APP_CONFIG } from './config';

function csvEscape(value: unknown): string {
  const s = value == null ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowsToCsv(headers: string[], rows: Array<Array<unknown>>): string {
  return [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
}

export function buildCsv(records: DayRecords): string {
  const sections: string[] = [];

  sections.push(
    rowsToCsv(
      ['record_type', 'occurred_at', 'timezone', 'name', 'category', 'carbs_g', 'protein_g', 'fat_g', 'fibre_g', 'sugar_g', 'calories', 'source', 'notes'],
      records.meals.map((m) => {
        const t = mealTotals(m);
        return ['meal', m.occurred_at, m.timezone, m.name, m.category, t.carbs, t.protein, t.fat, t.fibre, t.sugar, t.calories, m.source, m.notes];
      })
    )
  );
  sections.push(
    rowsToCsv(
      ['record_type', 'occurred_at', 'timezone', 'insulin_name', 'category', 'units', 'delivery_method', 'purpose', 'source', 'notes'],
      records.insulin.map((i) => ['insulin', i.occurred_at, i.timezone, i.insulin_name, i.category, i.units, i.delivery_method, i.purpose, i.source, i.notes])
    )
  );
  sections.push(
    rowsToCsv(
      ['record_type', 'occurred_at', 'timezone', 'value_mgdl', 'entered_value', 'entered_unit', 'reading_source', 'meal_relation', 'source', 'notes'],
      records.glucose.map((g) => ['glucose', g.occurred_at, g.timezone, g.value_mgdl, g.entered_value, g.entered_unit, g.reading_source, g.meal_relation, g.source, g.notes])
    )
  );
  sections.push(
    rowsToCsv(
      ['record_type', 'occurred_at', 'timezone', 'exercise_type', 'intensity', 'duration_minutes', 'glucose_before_mgdl', 'glucose_after_mgdl', 'carbs_consumed_g', 'notes'],
      records.exercise.map((e) => ['exercise', e.occurred_at, e.timezone, e.exercise_type, e.intensity, e.duration_minutes, e.glucose_before_mgdl, e.glucose_after_mgdl, e.carbs_consumed_g, e.notes])
    )
  );
  sections.push(
    rowsToCsv(
      ['record_type', 'occurred_at', 'timezone', 'ketone_type', 'blood_value_mmol', 'urine_result', 'reason', 'notes'],
      records.ketones.map((k) => ['ketone', k.occurred_at, k.timezone, k.ketone_type, k.blood_value_mmol, k.urine_result, k.reason, k.notes])
    )
  );
  sections.push(
    rowsToCsv(
      ['record_type', 'occurred_at', 'timezone', 'event_type', 'glucose_value_mgdl', 'symptoms', 'carbs_taken_g', 'followup_glucose_mgdl', 'assistance_required', 'glucagon_used', 'notes'],
      records.events.map((e) => ['health_event', e.occurred_at, e.timezone, e.event_type, e.glucose_value_mgdl, e.symptoms, e.carbs_taken_g, e.followup_glucose_mgdl, e.assistance_required, e.glucagon_used, e.notes])
    )
  );
  sections.push(
    rowsToCsv(
      ['record_type', 'occurred_at', 'timezone', 'body'],
      records.notes.map((n) => ['note', n.occurred_at, n.timezone, n.body])
    )
  );

  return sections.join('\n\n');
}

export function buildJson(records: DayRecords, from: string, to: string, disclaimer: string): string {
  return JSON.stringify(
    {
      application: APP_CONFIG.name,
      version: APP_CONFIG.version,
      exported_at: new Date().toISOString(),
      range: { from, to },
      disclaimer,
      records,
    },
    null,
    2
  );
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
