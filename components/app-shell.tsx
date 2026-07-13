'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Plus,
  Clock,
  LineChart,
  FileText,
  Settings,
  BookHeart,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useApp } from '@/lib/app-context';
import { APP_CONFIG } from '@/lib/config';
import { Onboarding } from '@/components/onboarding';

const NAV = [
  { href: '/', key: 'today', icon: Home },
  { href: '/history', key: 'history', icon: Clock },
  { href: '/add', key: 'add', icon: Plus },
  { href: '/insights', key: 'insights', icon: LineChart },
  { href: '/reports', key: 'reports', icon: FileText },
  { href: '/settings', key: 'settings', icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t, prefs, loading, loadError, disclaimer } = useApp();
  const pathname = usePathname();

  if (pathname?.startsWith('/reports/print')) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <BookHeart className="h-8 w-8 animate-pulse text-primary" aria-hidden />
          <span>{t.common.loading}</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-xl border bg-card p-6 text-center shadow-sm">
          <p className="font-medium">{t.common.error}</p>
        </div>
      </div>
    );
  }

  if (prefs && !prefs.onboarding_complete) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold text-primary">
            <BookHeart className="h-6 w-6" aria-hidden />
            <span>{APP_CONFIG.name}</span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map(({ href, key, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {t.nav[key]}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:pb-16">{children}</main>

      <footer className="no-print mx-auto max-w-5xl px-4 pb-24 md:pb-8">
        <p className="text-xs leading-relaxed text-muted-foreground">{disclaimer}</p>
      </footer>

      <nav
        aria-label="Main"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-6">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = pathname === href;
            const isAdd = key === 'add';
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[60px] flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium transition-colors',
                    active ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {isAdd ? (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                  ) : (
                    <Icon className="h-5 w-5" aria-hidden />
                  )}
                  {!isAdd && <span>{t.nav[key]}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
