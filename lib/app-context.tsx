'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { en, type Dictionary } from './i18n/en';
import { ar } from './i18n/ar';
import { DISCLAIMER_EN, DISCLAIMER_AR } from './config';
import { getDataMode, getRepository, setDataMode as persistDataMode } from './repository';
import { isCloudConfigured, type DataMode } from './env';
import { getSupabase } from './supabase';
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
  dataMode: DataMode;
  changeDataMode: (mode: DataMode) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dataMode, setDataMode] = useState<DataMode>('local');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let mode = getDataMode();
      if (mode === 'cloud') {
        // Cloud mode requires configuration AND a signed-in session;
        // otherwise fall back to local so health data is never sent anonymously.
        let hasSession = false;
        if (isCloudConfigured()) {
          try {
            const { data } = await getSupabase().auth.getSession();
            hasSession = Boolean(data.session);
          } catch {
            hasSession = false;
          }
        }
        if (!hasSession) {
          mode = 'local';
          persistDataMode('local');
        }
      }
      if (cancelled) return;
      setDataMode(mode);
      try {
        const loaded = await getRepository().ensurePreferences();
        if (cancelled) return;
        setPrefs(loaded);
      } catch {
        if (cancelled) return;
        setLoadError(true);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const updatePrefs = useCallback(
    async (patch: Partial<UserPreferences>) => {
      if (!prefs) return;
      const next = { ...prefs, ...patch };
      setPrefs(next);
      try {
        await getRepository().updatePreferences(prefs.id, patch);
      } catch {
        setPrefs(prefs);
      }
    },
    [prefs]
  );

  const changeDataMode = useCallback((mode: DataMode) => {
    persistDataMode(mode);
    setDataMode(mode);
    setPrefs(null);
    setLoading(true);
    setLoadError(false);
    setRefreshKey((k) => k + 1);
  }, []);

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
        dataMode,
        changeDataMode,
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
