/**
 * Boundary validation for user-entered health values.
 * Messages are safe and neutral — they never contain treatment advice.
 */

import { z } from 'zod';
import type { Dictionary } from './i18n/en';
import type { GlucoseUnit } from './domain/units';

export function numberInRange(t: Dictionary, min: number, max: number) {
  return z
    .number({ invalid_type_error: t.common.invalidNumber })
    .min(min, t.common.mustBePositive)
    .max(max, t.common.tooLarge);
}

export function optionalNumberInRange(t: Dictionary, min: number, max: number) {
  return numberInRange(t, min, max).nullable();
}

export function glucoseValueSchema(t: Dictionary, unit: GlucoseUnit) {
  return unit === 'mg/dL'
    ? z
        .number({ invalid_type_error: t.common.invalidNumber })
        .min(10, t.common.invalidNumber)
        .max(1000, t.common.tooLarge)
    : z
        .number({ invalid_type_error: t.common.invalidNumber })
        .min(0.5, t.common.invalidNumber)
        .max(55, t.common.tooLarge);
}

export function insulinUnitsSchema(t: Dictionary) {
  return z
    .number({ invalid_type_error: t.common.invalidNumber })
    .gt(0, t.common.mustBePositive)
    .max(150, t.common.tooLarge);
}

export function occurredAtSchema(t: Dictionary) {
  return z.date().refine((d) => d.getTime() <= Date.now() + 5 * 60 * 1000, t.common.futureTime);
}

export function requiredText(t: Dictionary) {
  return z.string().trim().min(1, t.common.required).max(200);
}
