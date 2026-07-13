'use client';

import { useState } from 'react';
import { BookHeart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useApp } from '@/lib/app-context';
import { APP_CONFIG } from '@/lib/config';
import type { GlucoseUnit } from '@/lib/domain/units';

export function Onboarding() {
  const { t, prefs, updatePrefs, disclaimer } = useApp();
  const [step, setStep] = useState(0);
  const [glucoseUnit, setGlucoseUnit] = useState<GlucoseUnit>(prefs?.glucose_unit ?? 'mg/dL');
  const [weightUnit, setWeightUnit] = useState(prefs?.weight_unit ?? 'g');
  const [diabetesType, setDiabetesType] = useState<string>('unset');
  const [delivery, setDelivery] = useState<string>('unset');
  const [reminders, setReminders] = useState(false);
  const [saving, setSaving] = useState(false);

  async function finish() {
    setSaving(true);
    await updatePrefs({
      glucose_unit: glucoseUnit,
      weight_unit: weightUnit,
      diabetes_type: diabetesType === 'unset' ? null : diabetesType,
      insulin_delivery: delivery === 'unset' ? null : delivery,
      reminders_enabled: reminders,
      onboarding_complete: true,
    });
    setSaving(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        {step === 0 && (
          <div className="space-y-5 text-center">
            <BookHeart className="mx-auto h-12 w-12 text-primary" aria-hidden />
            <h1 className="text-2xl font-semibold">{APP_CONFIG.name}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{t.onboarding.intro}</p>
            <div className="rounded-lg bg-secondary p-3 text-start text-xs leading-relaxed text-secondary-foreground">
              {disclaimer}
            </div>
            <Button className="w-full" onClick={() => setStep(1)}>
              {t.onboarding.getStarted}
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold">{t.onboarding.languageStep}</h2>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={prefs?.language === 'en' ? 'default' : 'outline'}
                onClick={() => updatePrefs({ language: 'en' })}
              >
                English
              </Button>
              <Button
                variant={prefs?.language === 'ar' ? 'default' : 'outline'}
                onClick={() => updatePrefs({ language: 'ar' })}
              >
                العربية
              </Button>
            </div>
            <div className="flex justify-between gap-2">
              <Button variant="ghost" onClick={() => setStep(0)}>
                {t.common.back}
              </Button>
              <Button onClick={() => setStep(2)}>{t.common.next}</Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold">{t.onboarding.unitsStep}</h2>
            <div className="space-y-2">
              <Label>{t.settings.glucoseUnit}</Label>
              <Select value={glucoseUnit} onValueChange={(v) => setGlucoseUnit(v as GlucoseUnit)}>
                <SelectTrigger aria-label={t.settings.glucoseUnit}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mg/dL">mg/dL</SelectItem>
                  <SelectItem value="mmol/L">mmol/L</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.settings.weightUnit}</Label>
              <Select value={weightUnit} onValueChange={setWeightUnit}>
                <SelectTrigger aria-label={t.settings.weightUnit}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="g">g</SelectItem>
                  <SelectItem value="kg">kg</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-between gap-2">
              <Button variant="ghost" onClick={() => setStep(1)}>
                {t.common.back}
              </Button>
              <Button onClick={() => setStep(3)}>{t.common.next}</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold">{t.onboarding.healthStep}</h2>
            <p className="text-sm text-muted-foreground">{t.onboarding.healthStepNote}</p>
            <div className="space-y-2">
              <Label>{t.settings.diabetesType}</Label>
              <Select value={diabetesType} onValueChange={setDiabetesType}>
                <SelectTrigger aria-label={t.settings.diabetesType}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unset">{t.settings.diabetesTypes.unset}</SelectItem>
                  <SelectItem value="type1">{t.settings.diabetesTypes.type1}</SelectItem>
                  <SelectItem value="type2">{t.settings.diabetesTypes.type2}</SelectItem>
                  <SelectItem value="other">{t.settings.diabetesTypes.other}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.settings.insulinDelivery}</Label>
              <Select value={delivery} onValueChange={setDelivery}>
                <SelectTrigger aria-label={t.settings.insulinDelivery}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unset">{t.settings.diabetesTypes.unset}</SelectItem>
                  <SelectItem value="pen">{t.insulin.deliveries.pen}</SelectItem>
                  <SelectItem value="syringe">{t.insulin.deliveries.syringe}</SelectItem>
                  <SelectItem value="pump">{t.insulin.deliveries.pump}</SelectItem>
                  <SelectItem value="other">{t.insulin.deliveries.other}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="onb-reminders">{t.onboarding.remindersQuestion}</Label>
              <Switch id="onb-reminders" checked={reminders} onCheckedChange={setReminders} />
            </div>
            <div className="flex justify-between gap-2">
              <Button variant="ghost" onClick={() => setStep(2)}>
                {t.common.back}
              </Button>
              <Button onClick={finish} disabled={saving}>
                {t.onboarding.finish}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
