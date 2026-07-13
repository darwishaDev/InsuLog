import Dexie, { type Table } from 'dexie';
import type { DayRecords, Meal, MealItem, SavedFood, UserPreferences } from '../types';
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

type Row = Record<string, unknown> & { id: string };

const LOCAL_PREFS_ID = 'local';

class InsuLogDb extends Dexie {
  preferences!: Table<UserPreferences & Row, string>;
  meals!: Table<Row, string>;
  meal_items!: Table<Row, string>;
  saved_foods!: Table<Row, string>;
  insulin_entries!: Table<Row, string>;
  glucose_entries!: Table<Row, string>;
  exercise_entries!: Table<Row, string>;
  ketone_entries!: Table<Row, string>;
  health_events!: Table<Row, string>;
  notes!: Table<Row, string>;

  constructor() {
    super('insulog');
    this.version(1).stores({
      preferences: 'id',
      saved_foods: 'id, name',
      meals: 'id, occurred_at',
      meal_items: 'id, meal_id',
      insulin_entries: 'id, occurred_at',
      glucose_entries: 'id, occurred_at',
      exercise_entries: 'id, occurred_at',
      ketone_entries: 'id, occurred_at',
      health_events: 'id, occurred_at',
      notes: 'id, occurred_at',
    });
  }
}

let db: InsuLogDb | null = null;
function getDb(): InsuLogDb {
  if (!db) db = new InsuLogDb();
  return db;
}

function newId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultPreferences(): UserPreferences {
  return {
    id: LOCAL_PREFS_ID,
    language: 'en',
    glucose_unit: 'mg/dL',
    weight_unit: 'g',
    diabetes_type: null,
    insulin_delivery: null,
    reminders_enabled: false,
    display_range_low: null,
    display_range_high: null,
    onboarding_complete: false,
  };
}

async function fetchTable<T>(table: RecordTable, startIso: string, endIso: string): Promise<T[]> {
  const rows = await getDb()
    .table<Row>(table)
    .where('occurred_at')
    .between(startIso, endIso, true, false)
    .filter((r) => r.deleted_at == null)
    .sortBy('occurred_at');
  return rows as T[];
}

export class IndexedDbHealthRecordRepository implements HealthRecordRepository {
  async ensurePreferences(): Promise<UserPreferences> {
    const existing = await getDb().preferences.get(LOCAL_PREFS_ID);
    if (existing) return existing;
    const prefs = defaultPreferences() as UserPreferences & Row;
    await getDb().preferences.put(prefs);
    return prefs;
  }

  async updatePreferences(id: string, patch: Partial<UserPreferences>): Promise<void> {
    await getDb().preferences.update(id, patch);
  }

  async fetchRangeRecords(startIso: string, endIso: string): Promise<DayRecords> {
    const [meals, insulin, glucose, exercise, ketones, events, notes] = await Promise.all([
      fetchTable<Meal>('meals', startIso, endIso),
      fetchTable<DayRecords['insulin'][number]>('insulin_entries', startIso, endIso),
      fetchTable<DayRecords['glucose'][number]>('glucose_entries', startIso, endIso),
      fetchTable<DayRecords['exercise'][number]>('exercise_entries', startIso, endIso),
      fetchTable<DayRecords['ketones'][number]>('ketone_entries', startIso, endIso),
      fetchTable<DayRecords['events'][number]>('health_events', startIso, endIso),
      fetchTable<DayRecords['notes'][number]>('notes', startIso, endIso),
    ]);
    for (const meal of meals) {
      meal.meal_items = (await getDb().meal_items
        .where('meal_id')
        .equals(meal.id)
        .toArray()) as unknown as MealItem[];
    }
    return { meals, insulin, glucose, exercise, ketones, events, notes };
  }

  async saveRecord(
    table: Exclude<RecordTable, 'meals'>,
    payload: Record<string, unknown>,
    existingId?: string
  ): Promise<void> {
    if (existingId) {
      await getDb().table<Row>(table).update(existingId, { ...payload, updated_at: nowIso() });
      return;
    }
    await getDb()
      .table<Row>(table)
      .add({
        id: newId(),
        source: 'manual',
        notes: null,
        created_at: nowIso(),
        updated_at: nowIso(),
        deleted_at: null,
        ...payload,
      } as Row);
  }

  async saveMeal(
    payload: Record<string, unknown>,
    items: MealItemInput[],
    existingId?: string
  ): Promise<string> {
    const d = getDb();
    let mealId = existingId;
    if (existingId) {
      await d.meals.update(existingId, { ...payload, updated_at: nowIso() });
      const oldItems = await d.meal_items.where('meal_id').equals(existingId).primaryKeys();
      await d.meal_items.bulkDelete(oldItems);
    } else {
      mealId = newId();
      await d.meals.add({
        id: mealId,
        source: 'manual',
        created_at: nowIso(),
        updated_at: nowIso(),
        deleted_at: null,
        ...payload,
      } as Row);
    }
    await d.meal_items.bulkAdd(
      items.map((item) => ({
        id: newId(),
        meal_id: mealId!,
        saved_food_id: null,
        sodium_mg: null,
        notes: null,
        created_at: nowIso(),
        ...item,
      }))
    );
    return mealId!;
  }

  async softDelete(table: RecordTable, id: string): Promise<void> {
    await getDb().table<Row>(table).update(id, { deleted_at: nowIso() });
  }

  async restoreRecord(table: RecordTable, id: string): Promise<void> {
    await getDb().table<Row>(table).update(id, { deleted_at: null });
  }

  async fetchRecentlyDeleted(): Promise<DeletedRecordSummary[]> {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const sinceIso = since.toISOString();
    const results: DeletedRecordSummary[] = [];
    for (const table of RECORD_TABLES) {
      const rows = await getDb()
        .table<Row>(table)
        .filter((r) => typeof r.deleted_at === 'string' && r.deleted_at >= sinceIso)
        .toArray();
      for (const row of rows) {
        results.push({
          table,
          id: row.id,
          occurred_at: String(row.occurred_at),
          label: deletedLabel(row, table),
        });
      }
    }
    return results.sort((a, b) => (a.occurred_at < b.occurred_at ? 1 : -1));
  }

  async listSavedFoods(): Promise<SavedFood[]> {
    const rows = await getDb()
      .saved_foods.filter((r) => r.deleted_at == null)
      .sortBy('name');
    return rows as unknown as SavedFood[];
  }

  async insertSavedFoods(foods: SavedFoodInput[]): Promise<void> {
    await getDb().saved_foods.bulkAdd(
      foods.map((food) => ({
        id: newId(),
        brand: null,
        sodium_mg: null,
        source_name: null,
        source_record_id: null,
        retrieved_at: null,
        notes: null,
        created_at: nowIso(),
        updated_at: nowIso(),
        deleted_at: null,
        ...food,
      }))
    );
  }

  async exportBackup(): Promise<BackupData> {
    const tables: BackupData['tables'] = {};
    for (const table of BACKUP_TABLES) {
      tables[table] = (await getDb().table<Row>(table).toArray()) as Record<string, unknown>[];
    }
    return { app: 'insulog', format: 1, exported_at: nowIso(), tables };
  }

  async importBackup(backup: BackupData): Promise<void> {
    if (!isBackupData(backup)) throw new Error('Invalid backup file');
    for (const table of BACKUP_TABLES) {
      const rows = backup.tables[table];
      if (!Array.isArray(rows)) continue;
      const valid = rows.filter(
        (r): r is Row => Boolean(r) && typeof r === 'object' && typeof r.id === 'string'
      );
      await getDb().table<Row>(table).bulkPut(valid);
    }
  }
}
