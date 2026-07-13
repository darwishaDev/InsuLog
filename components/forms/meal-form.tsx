'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useApp } from '@/lib/app-context';
import { supabase } from '@/lib/supabase';
import { localTimezone } from '@/lib/data';
import { toDatetimeLocal } from '@/lib/format';
import { parseDecimal, sumDecimal } from '@/lib/domain/decimal';
import { occurredAtSchema, requiredText } from '@/lib/validation';
import {
  DateTimeField,
  NumberField,
  NotesField,
  SelectField,
  TextField,
  optionsFrom,
} from './fields';
import type { Meal, SavedFood } from '@/lib/types';

interface ItemDraft {
  key: number;
  name: string;
  quantity: string;
  unit: string;
  carbs: string;
  protein: string;
  fat: string;
  fibre: string;
  sugar: string;
  calories: string;
  dataSource: string;
  saveAsFood: boolean;
}

let itemKey = 0;
function emptyItem(): ItemDraft {
  itemKey += 1;
  return {
    key: itemKey,
    name: '',
    quantity: '1',
    unit: 'serving',
    carbs: '',
    protein: '',
    fat: '',
    fibre: '',
    sugar: '',
    calories: '',
    dataSource: 'manual',
    saveAsFood: false,
  };
}

function num(v: string): number {
  return parseDecimal(v) ?? 0;
}

export function MealForm({
  existing,
  duplicate,
  onSaved,
  onCancel,
}: {
  existing?: Meal;
  duplicate?: boolean;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const { t } = useApp();
  const [when, setWhen] = useState(
    toDatetimeLocal(existing && !duplicate ? new Date(existing.occurred_at) : new Date())
  );
  const [category, setCategory] = useState(existing?.category ?? 'other');
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [items, setItems] = useState<ItemDraft[]>(() => {
    if (existing?.meal_items?.length) {
      return existing.meal_items.map((mi) => {
        itemKey += 1;
        return {
          key: itemKey,
          name: mi.name,
          quantity: String(mi.quantity),
          unit: mi.unit,
          carbs: String(mi.carbs_g),
          protein: String(mi.protein_g),
          fat: String(mi.fat_g),
          fibre: String(mi.fibre_g),
          sugar: String(mi.sugar_g),
          calories: String(mi.calories),
          dataSource: mi.data_source,
          saveAsFood: false,
        };
      });
    }
    return [emptyItem()];
  });
  const [savedFoods, setSavedFoods] = useState<SavedFood[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('saved_foods')
      .select('*')
      .is('deleted_at', null)
      .order('name')
      .then(({ data }) => setSavedFoods((data as SavedFood[]) ?? []));
  }, []);

  const totals = {
    carbs: sumDecimal(items.map((i) => num(i.carbs))),
    protein: sumDecimal(items.map((i) => num(i.protein))),
    fat: sumDecimal(items.map((i) => num(i.fat))),
    fibre: sumDecimal(items.map((i) => num(i.fibre))),
    calories: sumDecimal(items.map((i) => num(i.calories))),
  };

  function updateItem(key: number, patch: Partial<ItemDraft>) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }

  function addSavedFood(id: string) {
    const food = savedFoods.find((f) => f.id === id);
    if (!food) return;
    itemKey += 1;
    setItems((prev) => [
      ...prev.filter((i) => i.name.trim() !== ''),
      {
        key: itemKey,
        name: food.name,
        quantity: String(food.serving_quantity),
        unit: food.serving_unit,
        carbs: String(food.carbs_g),
        protein: String(food.protein_g),
        fat: String(food.fat_g),
        fibre: String(food.fibre_g),
        sugar: String(food.sugar_g),
        calories: String(food.calories),
        dataSource: 'saved',
        saveAsFood: false,
      },
    ]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = requiredText(t).safeParse(name);
    if (!nameCheck.success) errs.name = nameCheck.error.issues[0].message;
    const date = new Date(when);
    const whenCheck = occurredAtSchema(t).safeParse(
      Number.isNaN(date.getTime()) ? undefined : date
    );
    if (!whenCheck.success) errs.when = whenCheck.error.issues[0]?.message ?? t.common.required;

    const validItems = items.filter((i) => i.name.trim() !== '');
    if (validItems.length === 0) errs.items = t.meal.emptyMeal;
    for (const item of validItems) {
      for (const field of ['carbs', 'protein', 'fat', 'fibre', 'sugar', 'calories'] as const) {
        const v = parseDecimal(item[field]);
        if (item[field].trim() !== '' && (v == null || v < 0 || v > 5000)) {
          errs[`item-${item.key}`] = t.common.invalidNumber;
        }
      }
      const q = parseDecimal(item.quantity);
      if (q == null || q <= 0) errs[`item-${item.key}`] = t.common.invalidNumber;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    setSubmitError(null);
    try {
      let mealId: string;
      const mealPayload = {
        occurred_at: date.toISOString(),
        timezone: localTimezone(),
        category,
        name: name.trim(),
        description: description.trim() || null,
        notes: notes.trim() || null,
        updated_at: new Date().toISOString(),
      };
      if (existing && !duplicate) {
        const { error } = await supabase.from('meals').update(mealPayload).eq('id', existing.id);
        if (error) throw error;
        mealId = existing.id;
        const { error: delError } = await supabase
          .from('meal_items')
          .delete()
          .eq('meal_id', mealId);
        if (delError) throw delError;
      } else {
        const { data, error } = await supabase
          .from('meals')
          .insert(mealPayload)
          .select('id')
          .maybeSingle();
        if (error || !data) throw error ?? new Error('insert failed');
        mealId = data.id;
      }

      const { error: itemsError } = await supabase.from('meal_items').insert(
        validItems.map((i) => ({
          meal_id: mealId,
          name: i.name.trim(),
          quantity: num(i.quantity) || 1,
          unit: i.unit,
          carbs_g: num(i.carbs),
          protein_g: num(i.protein),
          fat_g: num(i.fat),
          fibre_g: num(i.fibre),
          sugar_g: num(i.sugar),
          calories: num(i.calories),
          data_source: i.dataSource,
        }))
      );
      if (itemsError) throw itemsError;

      const toSave = validItems.filter((i) => i.saveAsFood);
      if (toSave.length) {
        await supabase.from('saved_foods').insert(
          toSave.map((i) => ({
            name: i.name.trim(),
            serving_quantity: num(i.quantity) || 1,
            serving_unit: i.unit,
            carbs_g: num(i.carbs),
            protein_g: num(i.protein),
            fat_g: num(i.fat),
            fibre_g: num(i.fibre),
            sugar_g: num(i.sugar),
            calories: num(i.calories),
            data_source: 'manual',
          }))
        );
      }
      onSaved();
    } catch {
      setSubmitError(t.common.error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <DateTimeField value={when} onChange={setWhen} error={errors.when} />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label={t.meal.name}
          value={name}
          onChange={setName}
          placeholder={t.meal.namePlaceholder}
          error={errors.name}
        />
        <SelectField
          label={t.meal.category}
          value={category}
          onChange={setCategory}
          options={optionsFrom(t.meal.categories)}
        />
      </div>
      <TextField
        label={t.meal.description}
        value={description}
        onChange={setDescription}
        optional
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">{t.meal.items}</h3>
          {savedFoods.length > 0 && (
            <Select value="" onValueChange={addSavedFood}>
              <SelectTrigger className="w-auto gap-2 text-xs" aria-label={t.meal.useSaved}>
                <SelectValue placeholder={t.meal.useSaved} />
              </SelectTrigger>
              <SelectContent>
                {savedFoods.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        {errors.items && (
          <p role="alert" className="text-xs text-destructive">
            {errors.items}
          </p>
        )}

        {items.map((item, idx) => (
          <fieldset key={item.key} className="space-y-3 rounded-xl border p-3">
            <legend className="px-1 text-xs font-medium text-muted-foreground">
              {t.entry.meal} {idx + 1}
              {item.dataSource !== 'manual' && (
                <span className="ms-2 rounded bg-secondary px-1.5 py-0.5">
                  {t.meal.sources[item.dataSource as keyof typeof t.meal.sources] ??
                    item.dataSource}
                </span>
              )}
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={t.meal.itemName}
                value={item.name}
                onChange={(v) => updateItem(item.key, { name: v })}
              />
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label={t.meal.quantity}
                  value={item.quantity}
                  onChange={(v) => updateItem(item.key, { quantity: v })}
                />
                <TextField
                  label={t.meal.unit}
                  value={item.unit}
                  onChange={(v) => updateItem(item.key, { unit: v })}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              <NumberField
                label={t.meal.carbs}
                value={item.carbs}
                onChange={(v) => updateItem(item.key, { carbs: v })}
              />
              <NumberField
                label={t.meal.protein}
                value={item.protein}
                onChange={(v) => updateItem(item.key, { protein: v })}
              />
              <NumberField
                label={t.meal.fat}
                value={item.fat}
                onChange={(v) => updateItem(item.key, { fat: v })}
              />
              <NumberField
                label={t.meal.fibre}
                value={item.fibre}
                onChange={(v) => updateItem(item.key, { fibre: v })}
              />
              <NumberField
                label={t.meal.sugar}
                value={item.sugar}
                onChange={(v) => updateItem(item.key, { sugar: v })}
              />
              <NumberField
                label={t.meal.caloriesLabel}
                value={item.calories}
                onChange={(v) => updateItem(item.key, { calories: v })}
              />
            </div>
            {errors[`item-${item.key}`] && (
              <p role="alert" className="text-xs text-destructive">
                {errors[`item-${item.key}`]}
              </p>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`save-${item.key}`}
                  checked={item.saveAsFood}
                  onCheckedChange={(v) => updateItem(item.key, { saveAsFood: v === true })}
                />
                <Label htmlFor={`save-${item.key}`} className="text-xs">
                  {t.meal.saveFood}
                </Label>
              </div>
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t.common.remove}
                  onClick={() => setItems((prev) => prev.filter((i) => i.key !== item.key))}
                >
                  <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                </Button>
              )}
            </div>
          </fieldset>
        ))}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setItems((prev) => [...prev, emptyItem()])}
        >
          <Plus className="me-1 h-4 w-4" aria-hidden />
          {t.meal.addItem}
        </Button>
      </div>

      <div className="rounded-xl bg-secondary p-3">
        <h3 className="mb-2 text-xs font-medium text-muted-foreground">{t.meal.totals}</h3>
        <dl className="grid grid-cols-5 gap-2 text-center">
          {(
            [
              [t.today.carbs, totals.carbs],
              [t.today.protein, totals.protein],
              [t.today.fat, totals.fat],
              [t.today.fibre, totals.fibre],
              [t.today.calories, totals.calories],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <NotesField value={notes} onChange={setNotes} />
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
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
    </form>
  );
}
