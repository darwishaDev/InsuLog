'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Printer, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/lib/app-context';
import { fetchRangeRecords } from '@/lib/data';
import { dailyTotals, mealTotals } from '@/lib/domain/totals';
import { formatGlucose, fromMgdl } from '@/lib/domain/units';
import { isoDay, formatDate, formatTime, formatShortDate } from '@/lib/format';
import { APP_CONFIG } from '@/lib/config';
import type { DayRecords } from '@/lib/types';

function emptyDay(): DayRecords {
  return { meals: [], insulin: [], glucose: [], exercise: [], ketones: [], events: [], notes: [] };
}

function PrintReportInner() {
  const { t, lang, prefs, disclaimer } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const unit = prefs?.glucose_unit ?? 'mg/dL';
  const from = params.get('from') ?? isoDay(new Date(Date.now() - 13 * 86400000));
  const to = params.get('to') ?? isoDay(new Date());
  const [records, setRecords] = useState<DayRecords | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    end.setDate(end.getDate() + 1);
    fetchRangeRecords(start.toISOString(), end.toISOString())
      .then(setRecords)
      .catch(() => setError(true));
  }, [from, to]);

  const dayRows = useMemo(() => {
    if (!records) return [];
    const map = new Map<string, DayRecords>();
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      map.set(isoDay(d), emptyDay());
    }
    const put = <K extends keyof DayRecords>(key: K, list: DayRecords[K]) => {
      for (const rec of list) {
        const day = isoDay(new Date((rec as { occurred_at: string }).occurred_at));
        const bucket = map.get(day);
        if (bucket) (bucket[key] as unknown[]).push(rec);
      }
    };
    put('meals', records.meals);
    put('insulin', records.insulin);
    put('glucose', records.glucose);
    put('exercise', records.exercise);
    put('ketones', records.ketones);
    put('events', records.events);
    put('notes', records.notes);
    return Array.from(map.entries()).map(([day, recs]) => ({
      day,
      totals: dailyTotals(recs),
    }));
  }, [records, from, to]);

  const loggedDays = dayRows.filter(
    (r) =>
      r.totals.mealCount ||
      r.totals.glucoseCount ||
      r.totals.totalInsulin ||
      r.totals.exerciseMinutes
  ).length;

  const th = 'border-b border-slate-300 px-2 py-1.5 text-start text-xs font-semibold';
  const td = 'border-b border-slate-100 px-2 py-1 text-xs tabular-nums';

  return (
    <div className="mx-auto max-w-3xl bg-white p-6 text-slate-900 print:p-0">
      <div className="no-print mb-6 flex gap-2">
        <Button variant="outline" onClick={() => router.push('/reports')}>
          <ArrowLeft className="me-1.5 h-4 w-4" aria-hidden />
          {t.common.back}
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="me-1.5 h-4 w-4" aria-hidden />
          {t.reports.print}
        </Button>
      </div>

      <header className="mb-6 border-b pb-4">
        <h1 className="text-xl font-bold">{APP_CONFIG.name}</h1>
        <p className="text-sm text-slate-600">
          {t.reports.range}: {formatDate(`${from}T12:00:00`, lang)}
          {' \u2013 '}
          {formatDate(`${to}T12:00:00`, lang)}
        </p>
        <p className="text-xs text-slate-500">
          {t.reports.generatedOn} {formatDate(new Date(), lang)}
          {' \u00b7 '}
          {t.reports.sourceStatement}
        </p>
      </header>

      {error && <p className="text-sm text-red-700">{t.common.error}</p>}
      {!records && !error && <p className="text-sm">{t.common.loading}</p>}

      {records && (
        <div className="space-y-6">
          <section>
            <h2 className="mb-1 text-sm font-bold">{t.reports.completeness}</h2>
            <p className="text-xs">
              {t.reports.completenessBody
                .replace('{logged}', String(loggedDays))
                .replace('{total}', String(dayRows.length))}
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold">{t.reports.dailyTotals}</h2>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={th}>{t.reports.day}</th>
                  <th className={th}>{`${t.today.carbs} (${t.common.grams})`}</th>
                  <th className={th}>{`${t.today.protein} (${t.common.grams})`}</th>
                  <th className={th}>{t.today.totalInsulin}</th>
                  <th className={th}>{t.today.basal}</th>
                  <th className={th}>{t.today.bolus}</th>
                  <th className={th}>{t.reports.readings}</th>
                  <th className={th}>{`${t.reports.min}/${t.reports.max}/${t.reports.avg} (${unit})`}</th>
                </tr>
              </thead>
              <tbody>
                {dayRows.map((r) => (
                  <tr key={r.day}>
                    <td className={td}>{formatShortDate(`${r.day}T12:00:00`, lang)}</td>
                    <td className={td}>{r.totals.carbs}</td>
                    <td className={td}>{r.totals.protein}</td>
                    <td className={td}>{r.totals.totalInsulin}</td>
                    <td className={td}>{r.totals.basalInsulin}</td>
                    <td className={td}>{r.totals.bolusInsulin}</td>
                    <td className={td}>{r.totals.glucoseCount}</td>
                    <td className={td}>
                      {r.totals.glucoseCount
                        ? `${fromMgdl(r.totals.glucoseMin, unit)} / ${fromMgdl(
                            r.totals.glucoseMax,
                            unit
                          )} / ${fromMgdl(r.totals.glucoseAvg, unit)}`
                        : '\u2014'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-[10px] text-slate-500">{t.insulin.historicalOnly}</p>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold">{t.reports.mealsSection}</h2>
            {records.meals.length ? (
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={th}>{t.common.date}</th>
                    <th className={th}>{t.meal.name}</th>
                    <th className={th}>{t.meal.category}</th>
                    <th className={th}>{`${t.today.carbs} (${t.common.grams})`}</th>
                    <th className={th}>{`${t.today.protein} (${t.common.grams})`}</th>
                    <th className={th}>{t.today.calories}</th>
                  </tr>
                </thead>
                <tbody>
                  {records.meals.map((m) => {
                    const mt = mealTotals(m);
                    return (
                      <tr key={m.id}>
                        <td className={td}>
                          {formatShortDate(m.occurred_at, lang)} {formatTime(m.occurred_at, lang)}
                        </td>
                        <td className={td}>{m.name}</td>
                        <td className={td}>
                          {t.meal.categories[m.category as keyof typeof t.meal.categories] ??
                            m.category}
                        </td>
                        <td className={td}>{mt.carbs}</td>
                        <td className={td}>{mt.protein}</td>
                        <td className={td}>{mt.calories}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-slate-500">{t.reports.noRecords}</p>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold">{t.reports.insulinSection}</h2>
            {records.insulin.length ? (
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={th}>{t.common.date}</th>
                    <th className={th}>{t.insulin.name}</th>
                    <th className={th}>{t.insulin.category}</th>
                    <th className={th}>{t.insulin.unitsTaken}</th>
                    <th className={th}>{t.insulin.delivery}</th>
                  </tr>
                </thead>
                <tbody>
                  {records.insulin.map((i) => (
                    <tr key={i.id}>
                      <td className={td}>
                        {formatShortDate(i.occurred_at, lang)} {formatTime(i.occurred_at, lang)}
                      </td>
                      <td className={td}>{i.insulin_name}</td>
                      <td className={td}>
                        {t.insulin.categories[i.category] ?? i.category}
                      </td>
                      <td className={td}>{i.units}</td>
                      <td className={td}>
                        {t.insulin.deliveries[
                          i.delivery_method as keyof typeof t.insulin.deliveries
                        ] ?? i.delivery_method}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-slate-500">{t.reports.noRecords}</p>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold">{t.reports.eventsSection}</h2>
            {records.events.length ? (
              <ul className="space-y-1 text-xs">
                {records.events.map((e) => (
                  <li key={e.id}>
                    {formatShortDate(e.occurred_at, lang)} {formatTime(e.occurred_at, lang)}
                    {' \u2014 '}
                    {t.events.types[e.event_type as keyof typeof t.events.types] ?? e.event_type}
                    {e.glucose_value_mgdl != null &&
                      ` (${formatGlucose(e.glucose_value_mgdl, unit)})`}
                    {e.symptoms ? ` \u2014 ${e.symptoms}` : ''}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">{t.reports.noRecords}</p>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold">{t.reports.exerciseSection}</h2>
            {records.exercise.length ? (
              <ul className="space-y-1 text-xs">
                {records.exercise.map((e) => (
                  <li key={e.id}>
                    {formatShortDate(e.occurred_at, lang)}
                    {' \u2014 '}
                    {e.exercise_type}, {e.duration_minutes} {t.common.minutes}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">{t.reports.noRecords}</p>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold">{t.reports.ketonesSection}</h2>
            {records.ketones.length ? (
              <ul className="space-y-1 text-xs">
                {records.ketones.map((k) => (
                  <li key={k.id}>
                    {formatShortDate(k.occurred_at, lang)} {formatTime(k.occurred_at, lang)}
                    {' \u2014 '}
                    {k.ketone_type === 'blood'
                      ? `${k.blood_value_mmol ?? '\u2014'} mmol/L`
                      : t.ketones.urineResults[
                          k.urine_result as keyof typeof t.ketones.urineResults
                        ] ?? k.urine_result}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">{t.reports.noRecords}</p>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold">{t.reports.notesSection}</h2>
            {records.notes.length ? (
              <ul className="space-y-1 text-xs">
                {records.notes.map((n) => (
                  <li key={n.id}>
                    {formatShortDate(n.occurred_at, lang)}
                    {' \u2014 '}
                    {n.body}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">{t.reports.noRecords}</p>
            )}
          </section>

          <footer className="border-t pt-3">
            <p className="text-[10px] leading-relaxed text-slate-500">{disclaimer}</p>
          </footer>
        </div>
      )}
    </div>
  );
}

export default function PrintReportPage() {
  return (
    <Suspense fallback={null}>
      <PrintReportInner />
    </Suspense>
  );
}
