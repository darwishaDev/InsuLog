'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Utensils,
  Syringe,
  Droplet,
  Activity,
  TestTube,
  HeartPulse,
  StickyNote,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useApp } from '@/lib/app-context';
import { MealForm } from '@/components/forms/meal-form';
import {
  GlucoseForm,
  InsulinForm,
  ExerciseForm,
  KetoneForm,
  HealthEventForm,
  NoteForm,
} from '@/components/forms/entry-forms';
import { cn } from '@/lib/utils';

const TYPES = [
  { type: 'meal', icon: Utensils, key: 'meal' },
  { type: 'insulin', icon: Syringe, key: 'insulin' },
  { type: 'glucose', icon: Droplet, key: 'glucose' },
  { type: 'exercise', icon: Activity, key: 'exercise' },
  { type: 'ketones', icon: TestTube, key: 'ketones' },
  { type: 'event', icon: HeartPulse, key: 'event' },
  { type: 'note', icon: StickyNote, key: 'note' },
] as const;

function AddEntryInner() {
  const { t, bumpRefresh } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get('type');
  const [selected, setSelected] = useState<string>(
    TYPES.some((x) => x.type === initial) ? (initial as string) : 'meal'
  );

  function handleSaved() {
    bumpRefresh();
    router.push('/');
  }

  const formProps = { onSaved: handleSaved, onCancel: () => router.push('/') };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t.entry.whatToLog}</h1>

      <div role="tablist" aria-label={t.entry.whatToLog} className="flex flex-wrap gap-2">
        {TYPES.map(({ type, icon: Icon, key }) => (
          <button
            key={type}
            role="tab"
            aria-selected={selected === type}
            onClick={() => setSelected(type)}
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium transition-colors',
              selected === type
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {t.entry[key]}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">
            {t.entry[TYPES.find((x) => x.type === selected)!.key]}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {selected === 'meal' && <MealForm {...formProps} />}
          {selected === 'insulin' && <InsulinForm {...formProps} />}
          {selected === 'glucose' && <GlucoseForm {...formProps} />}
          {selected === 'exercise' && <ExerciseForm {...formProps} />}
          {selected === 'ketones' && <KetoneForm {...formProps} />}
          {selected === 'event' && <HealthEventForm {...formProps} />}
          {selected === 'note' && <NoteForm {...formProps} />}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AddEntryPage() {
  return (
    <Suspense fallback={null}>
      <AddEntryInner />
    </Suspense>
  );
}
