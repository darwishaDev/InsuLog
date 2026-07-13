'use client';

import {
  Utensils,
  Syringe,
  Droplet,
  Activity,
  TestTube,
  HeartPulse,
  StickyNote,
  Trash2,
  Pencil,
} from 'lucide-react';
import type { Dictionary } from '@/lib/i18n/en';
import type { DayRecords } from '@/lib/types';
import type { GlucoseUnit } from '@/lib/domain/units';
import { formatGlucose } from '@/lib/domain/units';
import { mealTotals } from '@/lib/domain/totals';
import { formatTime, formatDate } from '@/lib/format';
import type { RecordTable } from '@/lib/data';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export interface TimelineItem {
  table: RecordTable;
  id: string;
  occurredAt: string;
  edited: boolean;
  icon: 'meal' | 'insulin' | 'glucose' | 'exercise' | 'ketones' | 'event' | 'note';
  title: string;
  detail: string;
  record: unknown;
}

const ICONS = {
  meal: Utensils,
  insulin: Syringe,
  glucose: Droplet,
  exercise: Activity,
  ketones: TestTube,
  event: HeartPulse,
  note: StickyNote,
} as const;

const ICON_STYLES = {
  meal: 'bg-emerald-100 text-emerald-700',
  insulin: 'bg-sky-100 text-sky-700',
  glucose: 'bg-rose-100 text-rose-700',
  exercise: 'bg-amber-100 text-amber-700',
  ketones: 'bg-cyan-100 text-cyan-700',
  event: 'bg-orange-100 text-orange-700',
  note: 'bg-slate-100 text-slate-600',
} as const;

function lookup(dict: Record<string, string>, key: string | null | undefined): string {
  if (!key) return '';
  return dict[key] ?? key;
}

export function buildTimeline(
  records: DayRecords,
  t: Dictionary,
  unit: GlucoseUnit
): TimelineItem[] {
  const items: TimelineItem[] = [];
  const edited = (r: { created_at: string; updated_at: string }) =>
    r.updated_at.slice(0, 19) !== r.created_at.slice(0, 19);

  for (const m of records.meals) {
    const totals = mealTotals(m);
    items.push({
      table: 'meals',
      id: m.id,
      occurredAt: m.occurred_at,
      edited: edited(m),
      icon: 'meal',
      title: m.name,
      detail: `${lookup(t.meal.categories, m.category)} \u00b7 ${totals.carbs} ${t.common.grams} ${t.today.carbs} \u00b7 ${totals.protein} ${t.common.grams} ${t.today.protein}`,
      record: m,
    });
  }
  for (const i of records.insulin) {
    items.push({
      table: 'insulin_entries',
      id: i.id,
      occurredAt: i.occurred_at,
      edited: edited(i),
      icon: 'insulin',
      title: `${i.insulin_name} \u2014 ${i.units} ${t.common.units}`,
      detail: `${lookup(t.insulin.categories, i.category)} \u00b7 ${lookup(
        t.insulin.deliveries,
        i.delivery_method
      )}${i.purpose ? ` \u00b7 ${lookup(t.insulin.purposes, i.purpose)}` : ''}`,
      record: i,
    });
  }
  for (const g of records.glucose) {
    items.push({
      table: 'glucose_entries',
      id: g.id,
      occurredAt: g.occurred_at,
      edited: edited(g),
      icon: 'glucose',
      title: formatGlucose(g.value_mgdl, unit),
      detail: `${lookup(t.glucose.sources, g.reading_source)}${
        g.meal_relation ? ` \u00b7 ${lookup(t.glucose.relations, g.meal_relation)}` : ''
      }`,
      record: g,
    });
  }
  for (const e of records.exercise) {
    items.push({
      table: 'exercise_entries',
      id: e.id,
      occurredAt: e.occurred_at,
      edited: edited(e),
      icon: 'exercise',
      title: e.exercise_type,
      detail: `${e.duration_minutes} ${t.common.minutes} \u00b7 ${lookup(
        t.exercise.intensities,
        e.intensity
      )}`,
      record: e,
    });
  }
  for (const k of records.ketones) {
    items.push({
      table: 'ketone_entries',
      id: k.id,
      occurredAt: k.occurred_at,
      edited: edited(k),
      icon: 'ketones',
      title:
        k.ketone_type === 'blood'
          ? `${t.entry.ketones}: ${k.blood_value_mmol ?? '\u2014'} mmol/L`
          : `${t.entry.ketones}: ${lookup(t.ketones.urineResults, k.urine_result)}`,
      detail: `${lookup(t.ketones.types, k.ketone_type)}${
        k.reason ? ` \u00b7 ${lookup(t.ketones.reasons, k.reason)}` : ''
      }`,
      record: k,
    });
  }
  for (const ev of records.events) {
    items.push({
      table: 'health_events',
      id: ev.id,
      occurredAt: ev.occurred_at,
      edited: edited(ev),
      icon: 'event',
      title: lookup(t.events.types, ev.event_type),
      detail: ev.symptoms ?? ev.notes ?? '',
      record: ev,
    });
  }
  for (const n of records.notes) {
    items.push({
      table: 'notes',
      id: n.id,
      occurredAt: n.occurred_at,
      edited: edited(n),
      icon: 'note',
      title: n.body.length > 60 ? `${n.body.slice(0, 60)}\u2026` : n.body,
      detail: '',
      record: n,
    });
  }

  return items.sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1));
}

export function TimelineList({
  items,
  lang,
  t,
  showDate,
  onDelete,
  onEdit,
}: {
  items: TimelineItem[];
  lang: 'en' | 'ar';
  t: Dictionary;
  showDate?: boolean;
  onDelete?: (item: TimelineItem) => void;
  onEdit?: (item: TimelineItem) => void;
}) {
  if (items.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{t.common.noData}</p>;
  }
  return (
    <ul className="divide-y">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <li key={`${item.table}-${item.id}`} className="flex items-center gap-3 py-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${ICON_STYLES[item.icon]}`}
              aria-hidden
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {showDate
                  ? `${formatDate(item.occurredAt, lang)} \u00b7 ${formatTime(item.occurredAt, lang)}`
                  : formatTime(item.occurredAt, lang)}
                {item.detail ? ` \u00b7 ${item.detail}` : ''}
                {item.edited ? ` \u00b7 (${t.history.edited})` : ''}
              </p>
            </div>
            {onEdit && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.common.edit}
                onClick={() => onEdit(item)}
              >
                <Pencil className="h-4 w-4" aria-hidden />
              </Button>
            )}
            {onDelete && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={t.common.delete}>
                    <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t.common.confirmDeleteTitle}</AlertDialogTitle>
                    <AlertDialogDescription>{t.common.confirmDeleteBody}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete(item)}>
                      {t.common.delete}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </li>
        );
      })}
    </ul>
  );
}
