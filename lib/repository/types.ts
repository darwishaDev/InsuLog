import type { DayRecords, SavedFood, UserPreferences } from '../types';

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

export const BACKUP_TABLES = [
  ...RECORD_TABLES,
  'meal_items',
  'saved_foods',
] as const;

export interface DeletedRecordSummary {
  table: RecordTable;
  id: string;
  occurred_at: string;
  label: string;
}

export interface MealItemInput {
  name: string;
  quantity: number;
  unit: string;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  fibre_g: number;
  sugar_g: number;
  calories: number;
  data_source: string;
}

export interface SavedFoodInput {
  name: string;
  serving_quantity: number;
  serving_unit: string;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  fibre_g: number;
  sugar_g: number;
  calories: number;
  data_source: string;
}

export interface BackupData {
  app: 'insulog';
  format: 1;
  exported_at: string;
  tables: Record<string, Record<string, unknown>[]>;
}

export interface HealthRecordRepository {
  ensurePreferences(): Promise<UserPreferences>;
  updatePreferences(id: string, patch: Partial<UserPreferences>): Promise<void>;
  fetchRangeRecords(startIso: string, endIso: string): Promise<DayRecords>;
  saveRecord(
    table: Exclude<RecordTable, 'meals'>,
    payload: Record<string, unknown>,
    existingId?: string
  ): Promise<void>;
  saveMeal(
    payload: Record<string, unknown>,
    items: MealItemInput[],
    existingId?: string
  ): Promise<string>;
  softDelete(table: RecordTable, id: string): Promise<void>;
  restoreRecord(table: RecordTable, id: string): Promise<void>;
  fetchRecentlyDeleted(): Promise<DeletedRecordSummary[]>;
  listSavedFoods(): Promise<SavedFood[]>;
  insertSavedFoods(foods: SavedFoodInput[]): Promise<void>;
  exportBackup(): Promise<BackupData>;
  importBackup(backup: BackupData): Promise<void>;
}

export function deletedLabel(row: Record<string, unknown>, table: RecordTable): string {
  const s = (v: unknown) => (typeof v === 'string' && v ? v : null);
  return (
    s(row.name) ??
    s(row.insulin_name) ??
    s(row.exercise_type) ??
    s(row.event_type) ??
    (row.entered_value != null ? `${row.entered_value} ${row.entered_unit}` : null) ??
    (row.body ? String(row.body).slice(0, 40) : null) ??
    s(row.ketone_type) ??
    table
  );
}

export function isBackupData(value: unknown): value is BackupData {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return v.app === 'insulog' && v.format === 1 && typeof v.tables === 'object' && v.tables !== null;
}
