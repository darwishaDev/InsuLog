import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CloudConfigError, isCloudConfigured } from './env';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!isCloudConfigured()) throw new CloudConfigError();
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return client;
}
