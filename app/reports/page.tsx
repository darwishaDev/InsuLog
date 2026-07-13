'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FileDown, FileJson, Printer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useApp } from '@/lib/app-context';
import { fetchRangeRecords } from '@/lib/data';
import { dailyTotals } from '@/lib/domain/totals';
import { fromMgdl } from '@/lib/domain/units';
import { buildCsv, buildJson, downloadFile } from '@/lib/export';
import { isoDay, formatShortDate } from '@/lib/format';
import type { DayRecords } from '@/lib/types';

function emptyDay(): DayRecords {
  return { meals: [], insulin: [], glucose: [], exercise: [], ketones: [], events: [], notes: [] };
}

export default function ReportsPage() {
  const { t, lang, prefs, disclaimer } = useApp();
  const unit = prefs?.glucose_unit ?? 'mg/dL';
  const defaultTo = isoDay(new Date());
  const defaultFrom = isoDay(new Date(Date.now() - 13 * 86400000));
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [records, setRecords] = useState<DayRecords | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    end.setDate(end.getDate() + 1);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) return;
    fetchRangeRecords(start.toISOString(), end.toISOString())
      .then((r) => {
        if (!cancelled) {
          setRecords(r);
          setError(false);
        }
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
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
      label: formatShortDate(new Date(`${day}T12:00:00`), lang),
      totals: dailyTotals(recs),
    }));
  }, [records, from, to, lang]);

  const loggedDays = dayRows.filter(
    (r) =>
      r.totals.mealCount ||
      r.totals.glucoseCount ||
      r.totals.totalInsulin ||
      r.totals.exerciseMinutes
  ).length;

  const completeness = t.reports.completenessBody
    .replace('{logged}', String(loggedDays))
    .replace('{total}', String(dayRows.length));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.reports.title}</h1>
        <p className="text-sm text-muted-foreground">{t.reports.subtitle}</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.reports.range}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:max-w-md">
            <div className="space-y-1.5">
              <Label htmlFor="rep-from">{t.reports.from}</Label>
              <Input
                id="rep-from"
                type="date"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rep-to">{t.reports.to}</Label>
              <Input
                id="rep-to"
                type="date"
                value={to}
                min={from}
                max={defaultTo}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!records}
              onClick={() =>
                records &&
                downloadFile(`diabetes-logbook-${from}-to-${to}.csv`, buildCsv(records), 'text/csv')
              }
            >
              <FileDown className="me-1.5 h-4 w-4" aria-hidden />
              {t.reports.exportCsv}
            </Button>
            <Button
              variant="outline"
              disabled={!records}
              onClick={() =>
                records &&
                downloadFile(
                  `diabetes-logbook-${from}-to-${to}.json`,
                  buildJson(records, from, to, disclaimer),
                  'application/json'
                )
              }
            >
              <FileJson className="me-1.5 h-4 w-4" aria-hidden />
              {t.reports.exportJson}
            </Button>
            <Button asChild>
              <Link href={`/reports/print?from=${from}&to=${to}`}>
                <Printer className="me-1.5 h-4 w-4" aria-hidden />
                {t.reports.print}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{t.common.error}</p>}

      {records && (
        <>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t.reports.completeness}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{completeness}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t.reports.dailyTotals}</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.reports.day}</TableHead>
                    <TableHead>{t.today.carbs}</TableHead>
                    <TableHead>{t.today.protein}</TableHead>
                    <TableHead>{t.today.totalInsulin}</TableHead>
                    <TableHead>{t.today.basal}</TableHead>
                    <TableHead>{t.today.bolus}</TableHead>
                    <TableHead>{t.reports.readings}</TableHead>
                    <TableHead>{`${t.reports.avg} (${unit})`}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dayRows.map((r) => (
                    <TableRow key={r.day}>
                      <TableCell>{r.label}</TableCell>
                      <TableCell className="tabular-nums">{r.totals.carbs}</TableCell>
                      <TableCell className="tabular-nums">{r.totals.protein}</TableCell>
                      <TableCell className="tabular-nums">{r.totals.totalInsulin}</TableCell>
                      <TableCell className="tabular-nums">{r.totals.basalInsulin}</TableCell>
                      <TableCell className="tabular-nums">{r.totals.bolusInsulin}</TableCell>
                      <TableCell className="tabular-nums">{r.totals.glucoseCount}</TableCell>
                      <TableCell className="tabular-nums">
                        {r.totals.glucoseAvg != null ? fromMgdl(r.totals.glucoseAvg, unit) : '\u2014'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="mt-3 text-xs text-muted-foreground">{t.insulin.historicalOnly}</p>
            </CardContent>
          </Card>
        </>
      )}

      <p className="rounded-lg bg-secondary p-3 text-xs leading-relaxed text-secondary-foreground">
        {disclaimer}
      </p>
    </div>
  );
}
