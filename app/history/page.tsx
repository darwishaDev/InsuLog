'use client';

import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useApp } from '@/lib/app-context';
import {
  fetchRangeRecords,
  softDelete,
  restoreRecord,
  fetchRecentlyDeleted,
  type RecordTable,
} from '@/lib/data';
import { buildTimeline, TimelineList, type TimelineItem } from '@/components/timeline';
import { MealForm } from '@/components/forms/meal-form';
import {
  GlucoseForm,
  InsulinForm,
  ExerciseForm,
  KetoneForm,
  HealthEventForm,
  NoteForm,
} from '@/components/forms/entry-forms';
import { formatDate } from '@/lib/format';
import type {
  DayRecords,
  Meal,
  GlucoseEntry,
  InsulinEntry,
  ExerciseEntry,
  KetoneEntry,
  HealthEvent,
  NoteEntry,
} from '@/lib/types';

const TYPE_FILTERS: Array<{ value: RecordTable | 'all'; key: string }> = [
  { value: 'all', key: 'all' },
  { value: 'meals', key: 'meal' },
  { value: 'insulin_entries', key: 'insulin' },
  { value: 'glucose_entries', key: 'glucose' },
  { value: 'exercise_entries', key: 'exercise' },
  { value: 'ketone_entries', key: 'ketones' },
  { value: 'health_events', key: 'event' },
  { value: 'notes', key: 'note' },
];

export default function HistoryPage() {
  const { t, lang, prefs } = useApp();
  const unit = prefs?.glucose_unit ?? 'mg/dL';
  const [records, setRecords] = useState<DayRecords | null>(null);
  const [days, setDays] = useState('14');
  const [typeFilter, setTypeFilter] = useState<RecordTable | 'all'>('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState<TimelineItem | null>(null);
  const [deleted, setDeleted] = useState<
    Array<{ table: RecordTable; id: string; occurred_at: string; label: string }>
  >([]);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let cancelled = false;
    const end = new Date();
    end.setDate(end.getDate() + 1);
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setDate(start.getDate() - Number(days));
    fetchRangeRecords(start.toISOString(), end.toISOString())
      .then((r) => {
        if (!cancelled) {
          setRecords(r);
          setError(false);
        }
      })
      .catch(() => !cancelled && setError(true));
    fetchRecentlyDeleted().then((d) => !cancelled && setDeleted(d));
    return () => {
      cancelled = true;
    };
  }, [days, version]);

  let items = records ? buildTimeline(records, t, unit) : [];
  if (typeFilter !== 'all') items = items.filter((i) => i.table === typeFilter);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter(
      (i) => i.title.toLowerCase().includes(q) || i.detail.toLowerCase().includes(q)
    );
  }

  async function handleDelete(item: TimelineItem) {
    try {
      await softDelete(item.table, item.id);
      reload();
    } catch {
      setError(true);
    }
  }

  async function handleRestore(table: RecordTable, id: string) {
    try {
      await restoreRecord(table, id);
      reload();
    } catch {
      setError(true);
    }
  }

  const editProps = {
    onSaved: () => {
      setEditing(null);
      reload();
    },
    onCancel: () => setEditing(null),
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t.history.title}</h1>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.history.searchPlaceholder}
          aria-label={t.common.search}
          className="sm:max-w-xs"
        />
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as RecordTable | 'all')}>
          <SelectTrigger className="sm:w-44" aria-label={t.history.filterType}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPE_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.value === 'all'
                  ? t.common.all
                  : t.entry[f.key as keyof typeof t.entry]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="sm:w-36" aria-label={t.insights.period}>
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

      {error && <p className="text-sm text-destructive">{t.common.error}</p>}

      <Card>
        <CardContent className="pt-4">
          {records ? (
            items.length ? (
              <TimelineList
                items={items}
                lang={lang}
                t={t}
                showDate
                onDelete={handleDelete}
                onEdit={(item) => setEditing(item)}
              />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">{t.history.empty}</p>
            )
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">{t.common.loading}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t.history.deletedSection}</CardTitle>
        </CardHeader>
        <CardContent>
          {deleted.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {t.history.deletedEmpty}
            </p>
          ) : (
            <ul className="divide-y">
              {deleted.map((d) => (
                <li key={`${d.table}-${d.id}`} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{d.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(d.occurred_at, lang)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRestore(d.table, d.id)}
                  >
                    <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden />
                    {t.common.restore}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.common.edit}</DialogTitle>
          </DialogHeader>
          {editing?.table === 'glucose_entries' && (
            <GlucoseForm existing={editing.record as GlucoseEntry} {...editProps} />
          )}
          {editing?.table === 'insulin_entries' && (
            <InsulinForm existing={editing.record as InsulinEntry} {...editProps} />
          )}
          {editing?.table === 'exercise_entries' && (
            <ExerciseForm existing={editing.record as ExerciseEntry} {...editProps} />
          )}
          {editing?.table === 'ketone_entries' && (
            <KetoneForm existing={editing.record as KetoneEntry} {...editProps} />
          )}
          {editing?.table === 'health_events' && (
            <HealthEventForm existing={editing.record as HealthEvent} {...editProps} />
          )}
          {editing?.table === 'notes' && (
            <NoteForm existing={editing.record as NoteEntry} {...editProps} />
          )}
          {editing?.table === 'meals' && (
            <MealForm existing={editing.record as Meal} {...editProps} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
