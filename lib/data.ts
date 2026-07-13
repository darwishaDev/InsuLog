import { getRepository } from './repository';
import type {
  DeletedRecordSummary,
  MealItemInput,
  RecordTable,
  SavedFoodInput,
} from './repository';
import type { DayRecords, SavedFood } from './types';

export { RECORD_TABLES } from './repository';
export type { RecordTable } from './repository';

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

export function fetchRangeRecords(startIso: string, endIso: string): Promise<DayRecords> {
  return getRepository().fetchRangeRecords(startIso, endIso);
}

export function saveRecord(
  table: Exclude<RecordTable, 'meals'>,
  payload: Record<string, unknown>,
  existingId?: string
): Promise<void> {
  return getRepository().saveRecord(table, payload, existingId);
}

export function saveMeal(
  payload: Record<string, unknown>,
  items: MealItemInput[],
  existingId?: string
): Promise<string> {
  return getRepository().saveMeal(payload, items, existingId);
}

export function softDelete(table: RecordTable, id: string): Promise<void> {
  return getRepository().softDelete(table, id);
}

export function restoreRecord(table: RecordTable, id: string): Promise<void> {
  return getRepository().restoreRecord(table, id);
}

export function fetchRecentlyDeleted(): Promise<DeletedRecordSummary[]> {
  return getRepository().fetchRecentlyDeleted();
}

export function listSavedFoods(): Promise<SavedFood[]> {
  return getRepository().listSavedFoods();
}

export function insertSavedFoods(foods: SavedFoodInput[]): Promise<void> {
  return getRepository().insertSavedFoods(foods);
}
