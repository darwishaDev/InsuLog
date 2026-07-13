'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Utensils,
  Syringe,
  Droplet,
  Activity,
  TestTube,
  StickyNote,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useApp } from '@/lib/app-context';
import { fetchRangeRecords, dayBounds } from '@/lib/data';
import { dailyTotals, type DailyTotals } from '@/lib/domain/totals';
import { formatGlucose } from '@/lib/domain/units';
import { formatDate, formatTime } from '@/lib/format';
import { buildTimeline, TimelineList } from '@/components/timeline';
import type { DayRecords } from '@/lib/types';

const QUICK_ACTIONS = [
  { type: 'meal', icon: Utensils, key: 'addMeal' },
  { type: 'insulin', icon: Syringe, key: 'addInsulin' },
  { type: 'glucose', icon: Droplet, key: 'addGlucose' },
  { type: 'exercise', icon: Activity, key: 'addExercise' },
  { type: 'ketones', icon: TestTube, key: 'addKetones' },
  { type: 'note', icon: StickyNote, key: 'addNote' },
] as const;

export default function TodayPage() {
  const { t, lang, prefs, refreshKey } = useApp();
  const [records, setRecords] = useState<DayRecords | null>(null);
  const [totals, setTotals] = useState<DailyTotals | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const { start, end } = dayBounds(new Date());
    fetchRangeRecords(start, end)
      .then((r) => {
        if (cancelled) return;
        setRecords(r);
        setTotals(dailyTotals(r));
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const unit = prefs?.glucose_unit ?? 'mg/dL';
  const latestGlucose = records?.glucose.length
    ? records.glucose[records.glucose.length - 1]
    : null;
  const totalCount = records
    ? records.meals.length +
      records.insulin.length +
      records.glucose.length +
      records.exercise.length +
      records.ketones.length +
      records.events.length +
      records.notes.length
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.today.title}</h1>
        <p className="text-sm text-muted-foreground">{formatDate(new Date(), lang)}</p>
      </div>

      <section aria-label={t.today.quickAdd}>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">{t.today.quickAdd}</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {QUICK_ACTIONS.map(({ type, icon: Icon, key }) => (
            <Link
              key={type}
              href={`/add?type=${type}`}
              className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border bg-card p-3 text-center text-xs font-medium shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow"
            >
              <Icon className="h-5 w-5 text-primary" aria-hidden />
              {t.entry[key]}
            </Link>
          ))}
        </div>
      </section>

      {error && <p className="text-sm text-destructive">{t.common.error}</p>}

      {totals && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t.today.nutrition}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                <Stat label={t.today.carbs} value={`${totals.carbs} ${t.common.grams}`} big />
                <Stat label={t.today.protein} value={`${totals.protein} ${t.common.grams}`} />
                <Stat label={t.today.fat} value={`${totals.fat} ${t.common.grams}`} />
                <Stat label={t.today.fibre} value={`${totals.fibre} ${t.common.grams}`} />
                <Stat label={t.today.calories} value={`${totals.calories} ${t.common.calories}`} />
                <Stat label={t.today.meals} value={String(totals.mealCount)} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t.today.insulinCard}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <dl className="grid grid-cols-3 gap-x-4 gap-y-3">
                <Stat
                  label={t.today.totalInsulin}
                  value={`${totals.totalInsulin} ${t.common.units}`}
                  big
                />
                <Stat label={t.today.bolus} value={`${totals.bolusInsulin} ${t.common.units}`} />
                <Stat label={t.today.basal} value={`${totals.basalInsulin} ${t.common.units}`} />
              </dl>
              <p className="text-xs text-muted-foreground">{t.today.insulinNote}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t.entry.glucose}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Stat
                  label={t.today.latestGlucose}
                  value={latestGlucose ? formatGlucose(latestGlucose.value_mgdl, unit) : '\u2014'}
                  big
                />
                <Stat label={t.today.glucoseReadings} value={String(totals.glucoseCount)} />
              </dl>
              {latestGlucose && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {formatTime(latestGlucose.occurred_at, lang)}
                  {' \u00b7 '}
                  {t.glucose.sources[
                    latestGlucose.reading_source as keyof typeof t.glucose.sources
                  ] ?? latestGlucose.reading_source}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t.today.exercise}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Stat
                  label={t.today.exercise}
                  value={`${totals.exerciseMinutes} ${t.common.minutes}`}
                  big
                />
                <Stat label={t.entry.ketones} value={String(totals.ketoneCount)} />
              </dl>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t.today.recent}</CardTitle>
        </CardHeader>
        <CardContent>
          {records ? (
            totalCount === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t.today.noEntries}</p>
            ) : (
              <TimelineList items={buildTimeline(records, t, unit)} lang={lang} t={t} />
            )
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">{t.common.loading}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={big ? 'text-2xl font-semibold tabular-nums' : 'text-lg font-medium tabular-nums'}
      >
        {value}
      </dd>
    </div>
  );
}
