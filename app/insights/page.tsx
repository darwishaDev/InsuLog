'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { dailyTotals, isBasal, type DailyTotals } from '@/lib/domain/totals';
import { fromMgdl } from '@/lib/domain/units';
import { sumDecimal } from '@/lib/domain/decimal';
import { isoDay, formatShortDate, formatTime } from '@/lib/format';
import type { DayRecords } from '@/lib/types';

function emptyDay(): DayRecords {
  return { meals: [], insulin: [], glucose: [], exercise: [], ketones: [], events: [], notes: [] };
}

export default function InsightsPage() {
  const { t, lang, prefs } = useApp();
  const unit = prefs?.glucose_unit ?? 'mg/dL';
  const [days, setDays] = useState('7');
  const [records, setRecords] = useState<DayRecords | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const end = new Date();
    end.setDate(end.getDate() + 1);
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setDate(start.getDate() - Number(days));
    fetchRangeRecords(start.toISOString(), end.toISOString())
      .then((r) => !cancelled && setRecords(r))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [days]);

  const byDay = useMemo(() => {
    const map = new Map<string, DayRecords>();
    if (!records) return map;
    const n = Number(days);
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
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
    return map;
  }, [records, days]);

  const dayRows = useMemo(
    () =>
      Array.from(byDay.entries()).map(([day, recs]) => ({
        day,
        label: formatShortDate(new Date(`${day}T12:00:00`), lang),
        totals: dailyTotals(recs),
      })),
    [byDay, lang]
  );

  const daysWithRecords = dayRows.filter(
    (r) =>
      r.totals.mealCount ||
      r.totals.glucoseCount ||
      r.totals.totalInsulin ||
      r.totals.exerciseMinutes
  ).length;

  const avg = (pick: (t: DailyTotals) => number) => {
    if (!daysWithRecords) return null;
    const activeRows = dayRows.filter(
      (r) =>
        r.totals.mealCount ||
        r.totals.glucoseCount ||
        r.totals.totalInsulin ||
        r.totals.exerciseMinutes
    );
    return Math.round((sumDecimal(activeRows.map((r) => pick(r.totals))) / activeRows.length) * 10) / 10;
  };

  const totalInsulinAll = sumDecimal(dayRows.map((r) => r.totals.totalInsulin));
  const basalAll = sumDecimal(dayRows.map((r) => r.totals.basalInsulin));
  const bolusAll = sumDecimal(dayRows.map((r) => r.totals.bolusInsulin));

  const glucosePoints = useMemo(
    () =>
      (records?.glucose ?? []).map((g) => ({
        time: new Date(g.occurred_at).getTime(),
        label: `${formatShortDate(g.occurred_at, lang)} ${formatTime(g.occurred_at, lang)}`,
        value: fromMgdl(g.value_mgdl, unit),
      })),
    [records, unit, lang]
  );

  const glucoseByHour = useMemo(() => {
    const buckets: Array<{ hour: string; values: number[] }> = Array.from({ length: 8 }, (_, i) => ({
      hour: `${String(i * 3).padStart(2, '0')}:00`,
      values: [],
    }));
    for (const g of records?.glucose ?? []) {
      const h = new Date(g.occurred_at).getHours();
      const v = fromMgdl(g.value_mgdl, unit);
      if (v != null) buckets[Math.floor(h / 3)].values.push(v);
    }
    return buckets.map((b) => ({
      hour: b.hour,
      avg: b.values.length
        ? Math.round((sumDecimal(b.values) / b.values.length) * 10) / 10
        : null,
      count: b.values.length,
    }));
  }, [records, unit]);

  const basedOnDays = t.insights.basedOnDays.replace('{n}', String(daysWithRecords));
  const basedOnReadings = t.insights.basedOnReadings.replace(
    '{n}',
    String(records?.glucose.length ?? 0)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t.insights.title}</h1>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="w-32" aria-label={t.insights.period}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">{t.insights.periods.d7}</SelectItem>
            <SelectItem value="14">{t.insights.periods.d14}</SelectItem>
            <SelectItem value="30">{t.insights.periods.d30}</SelectItem>
            <SelectItem value="90">{t.insights.periods.d90}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="rounded-lg bg-secondary p-3 text-xs leading-relaxed text-secondary-foreground">
        {t.insights.descriptiveOnly} {t.insights.discuss}
      </p>

      {error && <p className="text-sm text-destructive">{t.common.error}</p>}
      {!records && !error && <p className="text-sm text-muted-foreground">{t.common.loading}</p>}

      {records && daysWithRecords === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t.insights.insufficient}
          </CardContent>
        </Card>
      )}

      {records && daysWithRecords > 0 && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label={t.insights.avgCarbs} value={`${avg((x) => x.carbs) ?? 0} ${t.common.grams}`} />
            <StatCard
              label={t.insights.avgProtein}
              value={`${avg((x) => x.protein) ?? 0} ${t.common.grams}`}
            />
            <StatCard
              label={t.insights.avgInsulin}
              value={`${avg((x) => x.totalInsulin) ?? 0} ${t.common.units}`}
              note={t.insulin.historicalOnly}
            />
            <StatCard label={t.insights.daysLogged} value={`${daysWithRecords} / ${days}`} />
          </div>

          <ChartCard
            title={t.insights.dailyCarbs}
            note={basedOnDays}
            t={t}
            table={{
              headers: [t.reports.day, `${t.today.carbs} (${t.common.grams})`],
              rows: dayRows.map((r) => [r.label, String(r.totals.carbs)]),
            }}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={dayRows.map((r) => ({ name: r.label, carbs: r.totals.carbs }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} width={36} />
                <Tooltip />
                <Bar dataKey="carbs" name={t.today.carbs} fill="hsl(174 62% 32%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title={`${t.insights.dailyInsulin} \u2014 ${t.insights.basalBolus}`}
            note={`${basedOnDays} ${t.insulin.historicalOnly}`}
            t={t}
            table={{
              headers: [
                t.reports.day,
                `${t.today.basal} (${t.common.units})`,
                `${t.today.bolus} (${t.common.units})`,
              ],
              rows: dayRows.map((r) => [
                r.label,
                String(r.totals.basalInsulin),
                String(r.totals.bolusInsulin),
              ]),
            }}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={dayRows.map((r) => ({
                  name: r.label,
                  basal: r.totals.basalInsulin,
                  bolus: r.totals.bolusInsulin,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} width={36} />
                <Tooltip />
                <Legend />
                <Bar dataKey="basal" name={t.today.basal} stackId="a" fill="hsl(205 70% 45%)" />
                <Bar
                  dataKey="bolus"
                  name={t.today.bolus}
                  stackId="a"
                  fill="hsl(174 62% 32%)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {totalInsulinAll > 0 && (
            <p className="text-xs text-muted-foreground">
              {t.insights.recordsShow} {t.today.basal}: {basalAll} {t.common.units}
              {' \u00b7 '}
              {t.today.bolus}: {bolusAll} {t.common.units}. {t.insulin.historicalOnly}
            </p>
          )}

          <ChartCard
            title={`${t.insights.glucoseTimeline} (${unit})`}
            note={`${basedOnReadings} ${t.glucose.rangeNote}`}
            t={t}
            table={{
              headers: [t.common.time, `${t.entry.glucose} (${unit})`],
              rows: glucosePoints.map((p) => [p.label, String(p.value ?? '')]),
            }}
          >
            {glucosePoints.length >= 2 ? (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={glucosePoints}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" fontSize={10} minTickGap={30} />
                  <YAxis fontSize={11} width={36} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name={t.entry.glucose}
                    stroke="hsl(350 60% 50%)"
                    dot={{ r: 3 }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t.insights.insufficient}
              </p>
            )}
          </ChartCard>

          <ChartCard
            title={`${t.insights.glucoseByHour} (${unit})`}
            note={basedOnReadings}
            t={t}
            table={{
              headers: [t.common.time, t.reports.avg, t.reports.readings],
              rows: glucoseByHour.map((b) => [b.hour, String(b.avg ?? ''), String(b.count)]),
            }}
          >
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={glucoseByHour}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="hour" fontSize={11} />
                <YAxis fontSize={11} width={36} />
                <Tooltip />
                <Bar dataKey="avg" name={t.reports.avg} fill="hsl(32 90% 48%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title={t.insights.exerciseChart}
            note={basedOnDays}
            t={t}
            table={{
              headers: [t.reports.day, `${t.today.exercise} (${t.common.minutes})`],
              rows: dayRows.map((r) => [r.label, String(r.totals.exerciseMinutes)]),
            }}
          >
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={dayRows.map((r) => ({ name: r.label, minutes: r.totals.exerciseMinutes }))}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} width={36} />
                <Tooltip />
                <Bar
                  dataKey="minutes"
                  name={t.today.exercise}
                  fill="hsl(150 45% 40%)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-semibold tabular-nums">{value}</p>
        {note && <p className="mt-1 text-[10px] leading-snug text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  note,
  children,
  table,
  t,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
  table: { headers: string[]; rows: string[][] };
  t: { common: { table: string; chart: string } };
}) {
  const [showTable, setShowTable] = useState(false);
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <Button variant="outline" size="sm" onClick={() => setShowTable((v) => !v)}>
          {showTable ? t.common.chart : t.common.table}
        </Button>
      </CardHeader>
      <CardContent>
        {showTable ? (
          <div className="max-h-72 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {table.headers.map((h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((row, i) => (
                  <TableRow key={i}>
                    {row.map((cell, j) => (
                      <TableCell key={j} className="tabular-nums">
                        {cell}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          children
        )}
        <p className="mt-2 text-xs text-muted-foreground">{note}</p>
      </CardContent>
    </Card>
  );
}
