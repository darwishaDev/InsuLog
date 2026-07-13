'use client';

import { useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useApp } from '@/lib/app-context';
import { supabase } from '@/lib/supabase';
import { localTimezone } from '@/lib/data';
import { toDatetimeLocal } from '@/lib/format';
import { parseDecimal } from '@/lib/domain/decimal';
import { toMgdl, fromMgdl, type GlucoseUnit } from '@/lib/domain/units';
import {
  glucoseValueSchema,
  insulinUnitsSchema,
  numberInRange,
  occurredAtSchema,
  requiredText,
} from '@/lib/validation';
import {
  DateTimeField,
  NumberField,
  NotesField,
  SelectField,
  TextField,
  optionsFrom,
} from './fields';
import type {
  GlucoseEntry,
  InsulinEntry,
  ExerciseEntry,
  KetoneEntry,
  HealthEvent,
  NoteEntry,
} from '@/lib/types';

export interface FormProps<T> {
  existing?: T;
  onSaved: () => void;
  onCancel?: () => void;
}

function useSubmit() {
  const { t } = useApp();
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function run(fn: () => PromiseLike<{ error: unknown }>, onSaved: () => void) {
    setSaving(true);
    setSubmitError(null);
    const { error } = await fn();
    setSaving(false);
    if (error) {
      setSubmitError(t.common.error);
    } else {
      onSaved();
    }
  }
  return { saving, submitError, run };
}

function FormActions({
  saving,
  onCancel,
}: {
  saving: boolean;
  onCancel?: () => void;
}) {
  const { t } = useApp();
  return (
    <div className="flex justify-end gap-2 pt-2">
      {onCancel && (
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
      )}
      <Button type="submit" disabled={saving}>
        {t.common.save}
      </Button>
    </div>
  );
}

function SafetyNote({ text, warning }: { text: string; warning?: boolean }) {
  const Icon = warning ? AlertTriangle : Info;
  return (
    <p
      className={`flex items-start gap-2 rounded-lg p-3 text-xs leading-relaxed ${
        warning ? 'bg-amber-50 text-amber-900' : 'bg-secondary text-secondary-foreground'
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      {text}
    </p>
  );
}

function parseWhen(value: string): Date | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function GlucoseForm({ existing, onSaved, onCancel }: FormProps<GlucoseEntry>) {
  const { t, prefs } = useApp();
  const [when, setWhen] = useState(
    toDatetimeLocal(existing ? new Date(existing.occurred_at) : new Date())
  );
  const [unit, setUnit] = useState<GlucoseUnit>(existing?.entered_unit ?? prefs?.glucose_unit ?? 'mg/dL');
  const [value, setValue] = useState(existing ? String(existing.entered_value) : '');
  const [source, setSource] = useState(existing?.reading_source ?? 'meter');
  const [relation, setRelation] = useState(existing?.meal_relation ?? 'none');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { saving, submitError, run } = useSubmit();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const num = parseDecimal(value);
    const valueCheck = glucoseValueSchema(t, unit).safeParse(num);
    if (!valueCheck.success) errs.value = valueCheck.error.issues[0].message;
    const date = parseWhen(when);
    const whenCheck = occurredAtSchema(t).safeParse(date);
    if (!whenCheck.success) errs.when = whenCheck.error.issues[0]?.message ?? t.common.required;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      occurred_at: date!.toISOString(),
      timezone: localTimezone(),
      entered_value: num,
      entered_unit: unit,
      value_mgdl: toMgdl(num, unit),
      reading_source: source,
      meal_relation: relation === 'none' ? null : relation,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };
    await run(
      () =>
        existing
          ? supabase.from('glucose_entries').update(payload).eq('id', existing.id)
          : supabase.from('glucose_entries').insert(payload),
      onSaved
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <DateTimeField value={when} onChange={setWhen} error={errors.when} />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={t.glucose.value} value={value} onChange={setValue} error={errors.value} />
        <SelectField
          label={t.glucose.unit}
          value={unit}
          onChange={(v) => setUnit(v as GlucoseUnit)}
          options={[
            { value: 'mg/dL', label: 'mg/dL' },
            { value: 'mmol/L', label: 'mmol/L' },
          ]}
        />
      </div>
      <SelectField
        label={t.glucose.readingSource}
        value={source}
        onChange={setSource}
        options={optionsFrom(t.glucose.sources)}
      />
      <SelectField
        label={t.glucose.relation}
        value={relation}
        onChange={setRelation}
        options={optionsFrom(t.glucose.relations)}
        optional
        noneLabel={'\u2014'}
      />
      <NotesField value={notes} onChange={setNotes} />
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}

export function InsulinForm({ existing, onSaved, onCancel }: FormProps<InsulinEntry>) {
  const { t } = useApp();
  const [when, setWhen] = useState(
    toDatetimeLocal(existing ? new Date(existing.occurred_at) : new Date())
  );
  const [name, setName] = useState(existing?.insulin_name ?? '');
  const [category, setCategory] = useState(existing?.category ?? 'rapid');
  const [units, setUnits] = useState(existing ? String(existing.units) : '');
  const [delivery, setDelivery] = useState(existing?.delivery_method ?? 'pen');
  const [site, setSite] = useState(existing?.injection_site ?? '');
  const [purpose, setPurpose] = useState(existing?.purpose ?? 'none');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { saving, submitError, run } = useSubmit();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = requiredText(t).safeParse(name);
    if (!nameCheck.success) errs.name = nameCheck.error.issues[0].message;
    const num = parseDecimal(units);
    const unitsCheck = insulinUnitsSchema(t).safeParse(num);
    if (!unitsCheck.success) errs.units = unitsCheck.error.issues[0].message;
    const date = parseWhen(when);
    const whenCheck = occurredAtSchema(t).safeParse(date);
    if (!whenCheck.success) errs.when = whenCheck.error.issues[0]?.message ?? t.common.required;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      occurred_at: date!.toISOString(),
      timezone: localTimezone(),
      insulin_name: name.trim(),
      category,
      units: num,
      delivery_method: delivery,
      injection_site: site.trim() || null,
      purpose: purpose === 'none' ? null : purpose,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };
    await run(
      () =>
        existing
          ? supabase.from('insulin_entries').update(payload).eq('id', existing.id)
          : supabase.from('insulin_entries').insert(payload),
      onSaved
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <SafetyNote text={t.insulin.inputOnly} />
      <DateTimeField value={when} onChange={setWhen} error={errors.when} />
      <TextField
        label={t.insulin.name}
        value={name}
        onChange={setName}
        placeholder={t.insulin.namePlaceholder}
        error={errors.name}
      />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label={t.insulin.category}
          value={category}
          onChange={(v) => setCategory(v as InsulinEntry['category'])}
          options={optionsFrom(t.insulin.categories)}
        />
        <NumberField
          label={t.insulin.unitsTaken}
          value={units}
          onChange={setUnits}
          error={errors.units}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label={t.insulin.delivery}
          value={delivery}
          onChange={setDelivery}
          options={optionsFrom(t.insulin.deliveries)}
        />
        <SelectField
          label={t.insulin.purpose}
          value={purpose}
          onChange={setPurpose}
          options={optionsFrom(t.insulin.purposes)}
          optional
          noneLabel={'\u2014'}
        />
      </div>
      <TextField label={t.insulin.site} value={site} onChange={setSite} optional />
      <NotesField value={notes} onChange={setNotes} />
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}

export function ExerciseForm({ existing, onSaved, onCancel }: FormProps<ExerciseEntry>) {
  const { t, prefs } = useApp();
  const unit = prefs?.glucose_unit ?? 'mg/dL';
  const [when, setWhen] = useState(
    toDatetimeLocal(existing ? new Date(existing.occurred_at) : new Date())
  );
  const [type, setType] = useState(existing?.exercise_type ?? '');
  const [intensity, setIntensity] = useState(existing?.intensity ?? 'moderate');
  const [duration, setDuration] = useState(existing ? String(existing.duration_minutes) : '');
  const [before, setBefore] = useState(
    existing?.glucose_before_mgdl != null
      ? String(fromMgdl(existing.glucose_before_mgdl, unit))
      : ''
  );
  const [after, setAfter] = useState(
    existing?.glucose_after_mgdl != null ? String(fromMgdl(existing.glucose_after_mgdl, unit)) : ''
  );
  const [carbs, setCarbs] = useState(
    existing?.carbs_consumed_g != null ? String(existing.carbs_consumed_g) : ''
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { saving, submitError, run } = useSubmit();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const typeCheck = requiredText(t).safeParse(type);
    if (!typeCheck.success) errs.type = typeCheck.error.issues[0].message;
    const dur = parseDecimal(duration);
    const durCheck = numberInRange(t, 1, 1440).safeParse(dur);
    if (!durCheck.success) errs.duration = durCheck.error.issues[0].message;
    const date = parseWhen(when);
    const whenCheck = occurredAtSchema(t).safeParse(date);
    if (!whenCheck.success) errs.when = whenCheck.error.issues[0]?.message ?? t.common.required;

    const beforeNum = parseDecimal(before);
    const afterNum = parseDecimal(after);
    if (before.trim() !== '' && !glucoseValueSchema(t, unit).safeParse(beforeNum).success)
      errs.before = t.common.invalidNumber;
    if (after.trim() !== '' && !glucoseValueSchema(t, unit).safeParse(afterNum).success)
      errs.after = t.common.invalidNumber;
    const carbsNum = parseDecimal(carbs);
    if (carbs.trim() !== '' && !numberInRange(t, 0, 1000).safeParse(carbsNum).success)
      errs.carbs = t.common.invalidNumber;

    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      occurred_at: date!.toISOString(),
      timezone: localTimezone(),
      exercise_type: type.trim(),
      intensity,
      duration_minutes: dur,
      glucose_before_mgdl: before.trim() === '' ? null : toMgdl(beforeNum, unit),
      glucose_after_mgdl: after.trim() === '' ? null : toMgdl(afterNum, unit),
      carbs_consumed_g: carbs.trim() === '' ? null : carbsNum,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };
    await run(
      () =>
        existing
          ? supabase.from('exercise_entries').update(payload).eq('id', existing.id)
          : supabase.from('exercise_entries').insert(payload),
      onSaved
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <DateTimeField value={when} onChange={setWhen} error={errors.when} />
      <TextField
        label={t.exercise.type}
        value={type}
        onChange={setType}
        placeholder={t.exercise.typePlaceholder}
        error={errors.type}
      />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label={t.exercise.intensity}
          value={intensity}
          onChange={(v) => setIntensity(v as ExerciseEntry['intensity'])}
          options={optionsFrom(t.exercise.intensities)}
        />
        <NumberField
          label={t.exercise.duration}
          value={duration}
          onChange={setDuration}
          error={errors.duration}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          label={`${t.exercise.glucoseBefore} (${unit})`}
          value={before}
          onChange={setBefore}
          error={errors.before}
          optional
        />
        <NumberField
          label={`${t.exercise.glucoseAfter} (${unit})`}
          value={after}
          onChange={setAfter}
          error={errors.after}
          optional
        />
      </div>
      <NumberField
        label={t.exercise.carbsConsumed}
        value={carbs}
        onChange={setCarbs}
        error={errors.carbs}
        optional
      />
      <NotesField value={notes} onChange={setNotes} />
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}

export function KetoneForm({ existing, onSaved, onCancel }: FormProps<KetoneEntry>) {
  const { t } = useApp();
  const [when, setWhen] = useState(
    toDatetimeLocal(existing ? new Date(existing.occurred_at) : new Date())
  );
  const [type, setType] = useState<'blood' | 'urine'>(existing?.ketone_type ?? 'blood');
  const [bloodValue, setBloodValue] = useState(
    existing?.blood_value_mmol != null ? String(existing.blood_value_mmol) : ''
  );
  const [urineResult, setUrineResult] = useState(existing?.urine_result ?? 'negative');
  const [reason, setReason] = useState(existing?.reason ?? 'none');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { saving, submitError, run } = useSubmit();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const date = parseWhen(when);
    const whenCheck = occurredAtSchema(t).safeParse(date);
    if (!whenCheck.success) errs.when = whenCheck.error.issues[0]?.message ?? t.common.required;
    const bloodNum = parseDecimal(bloodValue);
    if (type === 'blood' && !numberInRange(t, 0, 15).safeParse(bloodNum).success)
      errs.blood = t.common.invalidNumber;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      occurred_at: date!.toISOString(),
      timezone: localTimezone(),
      ketone_type: type,
      blood_value_mmol: type === 'blood' ? bloodNum : null,
      urine_result: type === 'urine' ? urineResult : null,
      reason: reason === 'none' ? null : reason,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };
    await run(
      () =>
        existing
          ? supabase.from('ketone_entries').update(payload).eq('id', existing.id)
          : supabase.from('ketone_entries').insert(payload),
      onSaved
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <SafetyNote text={t.ketones.safety} warning />
      <DateTimeField value={when} onChange={setWhen} error={errors.when} />
      <SelectField
        label={t.ketones.type}
        value={type}
        onChange={(v) => setType(v as 'blood' | 'urine')}
        options={optionsFrom(t.ketones.types)}
      />
      {type === 'blood' ? (
        <NumberField
          label={t.ketones.bloodValue}
          value={bloodValue}
          onChange={setBloodValue}
          error={errors.blood}
        />
      ) : (
        <SelectField
          label={t.ketones.urineResult}
          value={urineResult}
          onChange={setUrineResult}
          options={optionsFrom(t.ketones.urineResults)}
        />
      )}
      <SelectField
        label={t.ketones.reason}
        value={reason}
        onChange={setReason}
        options={optionsFrom(t.ketones.reasons)}
        optional
        noneLabel={'\u2014'}
      />
      <NotesField value={notes} onChange={setNotes} />
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}

export function HealthEventForm({ existing, onSaved, onCancel }: FormProps<HealthEvent>) {
  const { t, prefs } = useApp();
  const unit = prefs?.glucose_unit ?? 'mg/dL';
  const [when, setWhen] = useState(
    toDatetimeLocal(existing ? new Date(existing.occurred_at) : new Date())
  );
  const [type, setType] = useState(existing?.event_type ?? 'hypo_symptoms');
  const [glucoseVal, setGlucoseVal] = useState(
    existing?.glucose_value_mgdl != null
      ? String(fromMgdl(existing.glucose_value_mgdl, unit))
      : ''
  );
  const [symptoms, setSymptoms] = useState(existing?.symptoms ?? '');
  const [carbsTaken, setCarbsTaken] = useState(
    existing?.carbs_taken_g != null ? String(existing.carbs_taken_g) : ''
  );
  const [followup, setFollowup] = useState(
    existing?.followup_glucose_mgdl != null
      ? String(fromMgdl(existing.followup_glucose_mgdl, unit))
      : ''
  );
  const [assistance, setAssistance] = useState(existing?.assistance_required ?? false);
  const [glucagon, setGlucagon] = useState(existing?.glucagon_used ?? false);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { saving, submitError, run } = useSubmit();

  const isHypo = type === 'hypo_symptoms' || type === 'severe_hypo';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const date = parseWhen(when);
    const whenCheck = occurredAtSchema(t).safeParse(date);
    if (!whenCheck.success) errs.when = whenCheck.error.issues[0]?.message ?? t.common.required;
    const gNum = parseDecimal(glucoseVal);
    if (glucoseVal.trim() !== '' && !glucoseValueSchema(t, unit).safeParse(gNum).success)
      errs.glucose = t.common.invalidNumber;
    const fNum = parseDecimal(followup);
    if (followup.trim() !== '' && !glucoseValueSchema(t, unit).safeParse(fNum).success)
      errs.followup = t.common.invalidNumber;
    const cNum = parseDecimal(carbsTaken);
    if (carbsTaken.trim() !== '' && !numberInRange(t, 0, 1000).safeParse(cNum).success)
      errs.carbs = t.common.invalidNumber;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      occurred_at: date!.toISOString(),
      timezone: localTimezone(),
      event_type: type,
      glucose_value_mgdl: glucoseVal.trim() === '' ? null : toMgdl(gNum, unit),
      symptoms: symptoms.trim() || null,
      carbs_taken_g: carbsTaken.trim() === '' ? null : cNum,
      followup_glucose_mgdl: followup.trim() === '' ? null : toMgdl(fNum, unit),
      assistance_required: isHypo ? assistance : null,
      glucagon_used: isHypo ? glucagon : null,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };
    await run(
      () =>
        existing
          ? supabase.from('health_events').update(payload).eq('id', existing.id)
          : supabase.from('health_events').insert(payload),
      onSaved
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <SafetyNote text={`${t.events.contextOnly} ${t.emergency}`} />
      <DateTimeField value={when} onChange={setWhen} error={errors.when} />
      <SelectField
        label={t.events.type}
        value={type}
        onChange={setType}
        options={optionsFrom(t.events.types)}
      />
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          label={`${t.events.glucoseIfKnown} (${unit})`}
          value={glucoseVal}
          onChange={setGlucoseVal}
          error={errors.glucose}
          optional
        />
        <NumberField
          label={`${t.events.followupGlucose} (${unit})`}
          value={followup}
          onChange={setFollowup}
          error={errors.followup}
          optional
        />
      </div>
      <TextField label={t.events.symptoms} value={symptoms} onChange={setSymptoms} optional />
      <NumberField
        label={t.events.carbsTaken}
        value={carbsTaken}
        onChange={setCarbsTaken}
        error={errors.carbs}
        optional
      />
      {isHypo && (
        <div className="space-y-3 rounded-lg border p-3">
          <div className="flex items-center gap-2">
            <Checkbox
              id="ev-assist"
              checked={assistance}
              onCheckedChange={(v) => setAssistance(v === true)}
            />
            <Label htmlFor="ev-assist">{t.events.assistance}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="ev-glucagon"
              checked={glucagon}
              onCheckedChange={(v) => setGlucagon(v === true)}
            />
            <Label htmlFor="ev-glucagon">{t.events.glucagon}</Label>
          </div>
        </div>
      )}
      <NotesField value={notes} onChange={setNotes} />
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}

export function NoteForm({ existing, onSaved, onCancel }: FormProps<NoteEntry>) {
  const { t } = useApp();
  const [when, setWhen] = useState(
    toDatetimeLocal(existing ? new Date(existing.occurred_at) : new Date())
  );
  const [body, setBody] = useState(existing?.body ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { saving, submitError, run } = useSubmit();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!body.trim()) errs.body = t.common.required;
    const date = parseWhen(when);
    const whenCheck = occurredAtSchema(t).safeParse(date);
    if (!whenCheck.success) errs.when = whenCheck.error.issues[0]?.message ?? t.common.required;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      occurred_at: date!.toISOString(),
      timezone: localTimezone(),
      body: body.trim(),
      updated_at: new Date().toISOString(),
    };
    await run(
      () =>
        existing
          ? supabase.from('notes').update(payload).eq('id', existing.id)
          : supabase.from('notes').insert(payload),
      onSaved
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <DateTimeField value={when} onChange={setWhen} error={errors.when} />
      <div className="space-y-1.5">
        <Label htmlFor="note-body">{t.note.body}</Label>
        <Textarea
          id="note-body"
          value={body}
          rows={4}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={!!errors.body}
        />
        {errors.body && (
          <p role="alert" className="text-xs text-destructive">
            {errors.body}
          </p>
        )}
      </div>
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
