'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { supabase } from './supabase';
import { en, type Dictionary } from './i18n/en';
import { ar } from './i18n/ar';
import { DISCLAIMER_EN, DISCLAIMER_AR } from './config';
import type { UserPreferences } from './types';

interface AppContextValue {
  prefs: UserPreferences | null;
  loading: boolean;
  loadError: boolean;
  t: Dictionary;
  lang: 'en' | 'ar';
  dir: 'ltr' | 'rtl';
  disclaimer: string;
  updatePrefs: (patch: Partial<UserPreferences>) => Promise<void>;
  refreshKey: number;
  bumpRefresh: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        setLoadError(true);
        setLoading(false);
        return;
      }
      if (data) {
        setPrefs(data as UserPreferences);
        setLoading(false);
        return;
      }
      const { data: created, error: insertError } = await supabase
        .from('user_preferences')
        .insert({})
        .select()
        .maybeSingle();
      if (cancelled) return;
      if (insertError || !created) {
        setLoadError(true);
      } else {
        setPrefs(created as UserPreferences);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updatePrefs = useCallback(
    async (patch: Partial<UserPreferences>) => {
      if (!prefs) return;
      const next = { ...prefs, ...patch };
      setPrefs(next);
      const { error } = await supabase
        .from('user_preferences')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', prefs.id);
      if (error) setPrefs(prefs);
    },
    [prefs]
  );

  const lang = prefs?.language ?? 'en';
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  return (
    <AppContext.Provider
      value={{
        prefs,
        loading,
        loadError,
        t: lang === 'ar' ? ar : en,
        lang,
        dir,
        disclaimer: lang === 'ar' ? DISCLAIMER_AR : DISCLAIMER_EN,
        updatePrefs,
        refreshKey,
        bumpRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
