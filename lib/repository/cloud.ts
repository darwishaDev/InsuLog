import { getSupabase } from '../supabase';
import type { DayRecords, Meal, SavedFood, UserPreferences } from '../types';
import {
  BACKUP_TABLES,
  RECORD_TABLES,
  deletedLabel,
  isBackupData,
  type BackupData,
  type DeletedRecordSummary,
  type HealthRecordRepository,
  type MealItemInput,
  type RecordTable,
  type SavedFoodInput,
} from './types';

async function fetchTable<T>(
  table: RecordTable,
  startIso: string,
  endIso: string,
  select = '*'
): Promise<T[]> {
  const { data, error } = await getSupabase()
    .from(table)
    .select(select)
    .gte('occurred_at', startIso)
    .lt('occurred_at', endIso)
    .is('deleted_at', null)
    .order('occurred_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as T[];
}

export class SupabaseHealthRecordRepository implements HealthRecordRepository {
  async ensurePreferences(): Promise<UserPreferences> {
    const sb = getSupabase();
    const { data, error } = await sb.from('user_preferences').select('*').maybeSingle();
    if (error) throw error;
    if (data) return data as UserPreferences;
    const { data: created, error: insertError } = await sb
      .from('user_preferences')
      .insert({})
      .select()
      .maybeSingle();
    if (insertError || !created) throw insertError ?? new Error('Could not create preferences');
    return created as UserPreferences;
  }

  async updatePreferences(id: string, patch: Partial<UserPreferences>): Promise<void> {
    const { error } = await getSupabase().from('user_preferences').update(patch).eq('id', id);
    if (error) throw error;
  }

  async fetchRangeRecords(startIso: string, endIso: string): Promise<DayRecords> {
    const [meals, insulin, glucose, exercise, ketones, events, notes] = await Promise.all([
      fetchTable<Meal>('meals', startIso, endIso, '*, meal_items(*)'),
      fetchTable<DayRecords['insulin'][number]>('insulin_entries', startIso, endIso),
      fetchTable<DayRecords['glucose'][number]>('glucose_entries', startIso, endIso),
      fetchTable<DayRecords['exercise'][number]>('exercise_entries', startIso, endIso),
      fetchTable<DayRecords['ketones'][number]>('ketone_entries', startIso, endIso),
      fetchTable<DayRecords['events'][number]>('health_events', startIso, endIso),
      fetchTable<DayRecords['notes'][number]>('notes', startIso, endIso),
    ]);
    return { meals, insulin, glucose, exercise, ketones, events, notes };
  }

  async saveRecord(
    table: Exclude<RecordTable, 'meals'>,
    payload: Record<string, unknown>,
    existingId?: string
  ): Promise<void> {
    const sb = getSupabase();
    const { error } = existingId
      ? await sb.from(table).update(payload).eq('id', existingId)
      : await sb.from(table).insert(payload);
    if (error) throw error;
  }

  async saveMeal(
    payload: Record<string, unknown>,
    items: MealItemInput[],
    existingId?: string
  ): Promise<string> {
    const sb = getSupabase();
    let mealId = existingId;
    if (existingId) {
      const { error } = await sb.from('meals').update(payload).eq('id', existingId);
      if (error) throw error;
      const { error: delError } = await sb.from('meal_items').delete().eq('meal_id', existingId);
      if (delError) throw delError;
    } else {
      const { data, error } = await sb.from('meals').insert(payload).select('id').maybeSingle();
      if (error || !data) throw error ?? new Error('insert failed');
      mealId = data.id;
    }
    const { error: itemsError } = await sb
      .from('meal_items')
      .insert(items.map((item) => ({ ...item, meal_id: mealId })));
    if (itemsError) throw itemsError;
    return mealId!;
  }

  async softDelete(table: RecordTable, id: string): Promise<void> {
    const { error } = await getSupabase()
      .from(table)
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  }

  async restoreRecord(table: RecordTable, id: string): Promise<void> {
    const { error } = await getSupabase().from(table).update({ deleted_at: null }).eq('id', id);
    if (error) throw error;
  }

  async fetchRecentlyDeleted(): Promise<DeletedRecordSummary[]> {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const results: DeletedRecordSummary[] = [];
    for (const table of RECORD_TABLES) {
      const { data, error } = await getSupabase()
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
          label: deletedLabel(row, table),
        });
      }
    }
    return results.sort((a, b) => (a.occurred_at < b.occurred_at ? 1 : -1));
  }

  async listSavedFoods(): Promise<SavedFood[]> {
    const { data, error } = await getSupabase()
      .from('saved_foods')
      .select('*')
      .is('deleted_at', null)
      .order('name');
    if (error) throw error;
    return (data ?? []) as SavedFood[];
  }

  async insertSavedFoods(foods: SavedFoodInput[]): Promise<void> {
    const { error } = await getSupabase().from('saved_foods').insert(foods);
    if (error) throw error;
  }

  async exportBackup(): Promise<BackupData> {
    const tables: BackupData['tables'] = {};
    for (const table of BACKUP_TABLES) {
      const { data, error } = await getSupabase().from(table).select('*');
      if (error) throw error;
      tables[table] = (data ?? []) as Record<string, unknown>[];
    }
    return { app: 'insulog', format: 1, exported_at: new Date().toISOString(), tables };
  }

  async importBackup(backup: BackupData): Promise<void> {
    if (!isBackupData(backup)) throw new Error('Invalid backup file');
    // meals before meal_items so foreign keys resolve
    const ordered = ['meals', ...BACKUP_TABLES.filter((t) => t !== 'meals')];
    for (const table of ordered) {
      const rows = backup.tables[table];
      if (!Array.isArray(rows) || rows.length === 0) continue;
      const valid = rows
        .filter((r) => Boolean(r) && typeof r === 'object' && typeof r.id === 'string')
        // strip user_id so rows are re-owned by the importing account
        .map(({ user_id: _ignored, ...rest }) => rest);
      const { error } = await getSupabase().from(table).upsert(valid, { onConflict: 'id' });
      if (error) throw error;
    }
  }
}
