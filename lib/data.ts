import { supabase } from './supabase';
import type {
  DayRecords,
  Meal,
  InsulinEntry,
  GlucoseEntry,
  ExerciseEntry,
  KetoneEntry,
  HealthEvent,
  NoteEntry,
} from './types';

export type RecordTable =
  | 'meals'
  | 'insulin_entries'
  | 'glucose_entries'
  | 'exercise_entries'
  | 'ketone_entries'
  | 'health_events'
  | 'notes';

export const RECORD_TABLES: RecordTable[] = [
  'meals',
  'insulin_entries',
  'glucose_entries',
  'exercise_entries',
  'ketone_entries',
  'health_events',
  'notes',
];

export function localTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function dayBounds(date: Date): { start: string; end: string } {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

async function fetchTable<T>(
  table: RecordTable,
  startIso: string,
  endIso: string,
  extraSelect = '*'
): Promise<T[]> {
  const { data, error } = await supabase
    .from(table)
    .select(extraSelect)
    .gte('occurred_at', startIso)
    .lt('occurred_at', endIso)
    .is('deleted_at', null)
    .order('occurred_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as T[];
}

export async function fetchRangeRecords(startIso: string, endIso: string): Promise<DayRecords> {
  const [meals, insulin, glucose, exercise, ketones, events, notes] = await Promise.all([
    fetchTable<Meal>('meals', startIso, endIso, '*, meal_items(*)'),
    fetchTable<InsulinEntry>('insulin_entries', startIso, endIso),
    fetchTable<GlucoseEntry>('glucose_entries', startIso, endIso),
    fetchTable<ExerciseEntry>('exercise_entries', startIso, endIso),
    fetchTable<KetoneEntry>('ketone_entries', startIso, endIso),
    fetchTable<HealthEvent>('health_events', startIso, endIso),
    fetchTable<NoteEntry>('notes', startIso, endIso),
  ]);
  return { meals, insulin, glucose, exercise, ketones, events, notes };
}

export async function softDelete(table: RecordTable, id: string): Promise<void> {
  const { error } = await supabase
    .from(table)
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function restoreRecord(table: RecordTable, id: string): Promise<void> {
  const { error } = await supabase.from(table).update({ deleted_at: null }).eq('id', id);
  if (error) throw error;
}

export async function fetchRecentlyDeleted(): Promise<
  Array<{ table: RecordTable; id: string; occurred_at: string; label: string }>
> {
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const results: Array<{ table: RecordTable; id: string; occurred_at: string; label: string }> = [];
  for (const table of RECORD_TABLES) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .not('deleted_at', 'is', null)
      .gte('deleted_at', since.toISOString())
      .order('deleted_at', { ascending: false })
      .limit(20);
    if (error) continue;
    for (const row of data ?? []) {
      results.push({
        table,
        id: row.id,
        occurred_at: row.occurred_at,
        label:
          row.name ??
          row.insulin_name ??
          row.exercise_type ??
          row.event_type ??
          (row.entered_value != null ? `${row.entered_value} ${row.entered_unit}` : null) ??
          (row.body ? String(row.body).slice(0, 40) : null) ??
          row.ketone_type ??
          table,
      });
    }
  }
  return results.sort((a, b) => (a.occurred_at < b.occurred_at ? 1 : -1));
}
