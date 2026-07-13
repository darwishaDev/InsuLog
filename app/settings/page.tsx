'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useApp } from '@/lib/app-context';
import { SyncSettings } from '@/components/sync-settings';
import { APP_CONFIG } from '@/lib/config';
import { parseDecimal } from '@/lib/domain/decimal';
import type { GlucoseUnit } from '@/lib/domain/units';

export default function SettingsPage() {
  const { t, prefs, updatePrefs, disclaimer } = useApp();
  if (!prefs) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t.settings.title}</h1>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.settings.language}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-md grid-cols-2 gap-3">
            <Button
              variant={prefs.language === 'en' ? 'default' : 'outline'}
              onClick={() => updatePrefs({ language: 'en' })}
            >
              English
            </Button>
            <Button
              variant={prefs.language === 'ar' ? 'default' : 'outline'}
              onClick={() => updatePrefs({ language: 'ar' })}
            >
              العربية
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t.settings.glucoseUnit} / {t.settings.weightUnit}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid max-w-md gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t.settings.glucoseUnit}</Label>
            <Select
              value={prefs.glucose_unit}
              onValueChange={(v) => updatePrefs({ glucose_unit: v as GlucoseUnit })}
            >
              <SelectTrigger aria-label={t.settings.glucoseUnit}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mg/dL">mg/dL</SelectItem>
                <SelectItem value="mmol/L">mmol/L</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t.settings.weightUnit}</Label>
            <Select
              value={prefs.weight_unit}
              onValueChange={(v) => updatePrefs({ weight_unit: v })}
            >
              <SelectTrigger aria-label={t.settings.weightUnit}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="g">g</SelectItem>
                <SelectItem value="kg">kg</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.settings.displayRange}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">{t.settings.displayRangeNote}</p>
          <div className="grid max-w-md grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="range-low">{`${t.settings.low} (${prefs.glucose_unit})`}</Label>
              <Input
                id="range-low"
                type="number"
                inputMode="decimal"
                defaultValue={prefs.display_range_low ?? ''}
                onBlur={(e) =>
                  updatePrefs({ display_range_low: parseDecimal(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="range-high">{`${t.settings.high} (${prefs.glucose_unit})`}</Label>
              <Input
                id="range-high"
                type="number"
                inputMode="decimal"
                defaultValue={prefs.display_range_high ?? ''}
                onBlur={(e) =>
                  updatePrefs({ display_range_high: parseDecimal(e.target.value) })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.onboarding.healthStep}</CardTitle>
        </CardHeader>
        <CardContent className="grid max-w-md gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t.settings.diabetesType}</Label>
            <Select
              value={prefs.diabetes_type ?? 'unset'}
              onValueChange={(v) => updatePrefs({ diabetes_type: v === 'unset' ? null : v })}
            >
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
          <div className="space-y-1.5">
            <Label>{t.settings.insulinDelivery}</Label>
            <Select
              value={prefs.insulin_delivery ?? 'unset'}
              onValueChange={(v) => updatePrefs({ insulin_delivery: v === 'unset' ? null : v })}
            >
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.settings.reminders}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <Label htmlFor="set-reminders">{t.settings.reminders}</Label>
            <Switch
              id="set-reminders"
              checked={prefs.reminders_enabled}
              onCheckedChange={(v) => updatePrefs({ reminders_enabled: v })}
            />
          </div>
          <p className="text-xs text-muted-foreground">{t.settings.remindersNote}</p>
        </CardContent>
      </Card>

      <SyncSettings />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.settings.dataPrivacy}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{t.settings.dataPrivacyBody}</p>
          <Button variant="outline" onClick={() => updatePrefs({ onboarding_complete: false })}>
            {t.settings.redoOnboarding}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.settings.disclaimerTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm leading-relaxed text-muted-foreground">{disclaimer}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{t.emergency}</p>
          <p className="text-xs text-muted-foreground">
            {APP_CONFIG.name} v{APP_CONFIG.version}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
