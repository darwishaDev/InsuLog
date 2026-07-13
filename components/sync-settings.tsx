'use client';

import { useEffect, useRef, useState } from 'react';
import { CloudOff, Cloud, Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useApp } from '@/lib/app-context';
import { isCloudConfigured } from '@/lib/env';
import { getRepository, isBackupData } from '@/lib/repository';
import { getSupabase } from '@/lib/supabase';
import { downloadFile } from '@/lib/export';

export function SyncSettings() {
  const { t, dataMode, changeDataMode, bumpRefresh } = useApp();
  const cloudAvailable = isCloudConfigured();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!cloudAvailable) return;
    getSupabase()
      .auth.getSession()
      .then(({ data }) => setSessionEmail(data.session?.user.email ?? null))
      .catch(() => setSessionEmail(null));
  }, [cloudAvailable]);

  async function signIn(mode: 'in' | 'up') {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const auth = getSupabase().auth;
      const { data, error } =
        mode === 'in'
          ? await auth.signInWithPassword({ email, password })
          : await auth.signUp({ email, password });
      if (error || !data.session) {
        setAuthError(mode === 'in' ? t.sync.authError : t.sync.signUpError);
        return;
      }
      setSessionEmail(data.session.user.email ?? null);
      changeDataMode('cloud');
    } catch {
      setAuthError(t.sync.authError);
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    try {
      await getSupabase().auth.signOut();
    } catch {
      // session is discarded locally either way
    }
    setSessionEmail(null);
    changeDataMode('local');
  }

  async function exportBackup() {
    setBackupError(null);
    setBackupMessage(null);
    try {
      const backup = await getRepository().exportBackup();
      downloadFile(
        `insulog-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(backup, null, 2),
        'application/json'
      );
    } catch {
      setBackupError(t.common.error);
    }
  }

  async function restoreBackup(file: File) {
    setBackupError(null);
    setBackupMessage(null);
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!isBackupData(parsed)) {
        setBackupError(t.backup.restoreError);
        return;
      }
      await getRepository().importBackup(parsed);
      setBackupMessage(t.backup.restored);
      bumpRefresh();
    } catch {
      setBackupError(t.backup.restoreError);
    }
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.sync.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border p-3">
            {dataMode === 'local' ? (
              <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            ) : (
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            )}
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {t.sync.currentMode}: {dataMode === 'local' ? t.sync.localMode : t.sync.cloudMode}
              </p>
              <p className="text-xs text-muted-foreground">
                {dataMode === 'local' ? t.sync.localBody : t.sync.cloudBody}
              </p>
            </div>
          </div>

          {!cloudAvailable && (
            <p className="text-xs text-muted-foreground">{t.sync.notConfigured}</p>
          )}

          {cloudAvailable && dataMode === 'local' && (
            <div className="max-w-md space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="sync-email">{t.sync.email}</Label>
                <Input
                  id="sync-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sync-password">{t.sync.password}</Label>
                <Input
                  id="sync-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {authError && (
                <p role="alert" className="text-sm text-destructive">
                  {authError}
                </p>
              )}
              <div className="flex gap-2">
                <Button disabled={authBusy || !email || !password} onClick={() => signIn('in')}>
                  {t.sync.signIn}
                </Button>
                <Button
                  variant="outline"
                  disabled={authBusy || !email || !password}
                  onClick={() => signIn('up')}
                >
                  {t.sync.signUp}
                </Button>
              </div>
            </div>
          )}

          {cloudAvailable && dataMode === 'cloud' && (
            <div className="space-y-3">
              {sessionEmail && (
                <p className="text-sm text-muted-foreground">
                  {t.sync.signedInAs} <span className="font-medium">{sessionEmail}</span>
                </p>
              )}
              <Button variant="outline" onClick={signOut}>
                {t.sync.signOut}
              </Button>
            </div>
          )}

          <p className="text-xs text-muted-foreground">{t.sync.switchNote}</p>
          <p className="text-xs font-medium text-amber-700">{t.sync.demoWarning}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.backup.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">{t.backup.body}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportBackup}>
              <Download className="me-1.5 h-4 w-4" aria-hidden />
              {t.backup.export}
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="me-1.5 h-4 w-4" aria-hidden />
              {t.backup.restore}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) restoreBackup(file);
                e.target.value = '';
              }}
            />
          </div>
          {backupMessage && <p className="text-sm text-emerald-700">{backupMessage}</p>}
          {backupError && (
            <p role="alert" className="text-sm text-destructive">
              {backupError}
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
