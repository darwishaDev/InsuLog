import { defaultDataMode, isCloudConfigured, type DataMode } from '../env';
import { IndexedDbHealthRecordRepository } from './local';
import { SupabaseHealthRecordRepository } from './cloud';
import type { HealthRecordRepository } from './types';

export * from './types';
export type { DataMode } from '../env';

const MODE_STORAGE_KEY = 'insulog.data-mode';

const localRepo = new IndexedDbHealthRecordRepository();
let cloudRepo: SupabaseHealthRecordRepository | null = null;

export function getDataMode(): DataMode {
  if (typeof window === 'undefined') return 'local';
  const stored = window.localStorage.getItem(MODE_STORAGE_KEY);
  if (stored === 'local' || stored === 'cloud') return stored;
  return defaultDataMode();
}

export function setDataMode(mode: DataMode): void {
  window.localStorage.setItem(MODE_STORAGE_KEY, mode);
}

export function getRepository(): HealthRecordRepository {
  if (getDataMode() === 'cloud') {
    if (!isCloudConfigured()) {
      // fail safe: never silently write health data anywhere unexpected
      throw new Error(
        'Cloud mode is selected but Supabase is not configured. Switch to local mode or set the environment variables.'
      );
    }
    if (!cloudRepo) cloudRepo = new SupabaseHealthRecordRepository();
    return cloudRepo;
  }
  return localRepo;
}
