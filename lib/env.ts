export type DataMode = 'local' | 'cloud';

export function isCloudConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function defaultDataMode(): DataMode {
  return process.env.NEXT_PUBLIC_DATA_MODE === 'cloud' ? 'cloud' : 'local';
}

export class CloudConfigError extends Error {
  constructor() {
    super(
      'Cloud sync is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or use local-only mode (NEXT_PUBLIC_DATA_MODE=local).'
    );
    this.name = 'CloudConfigError';
  }
}
