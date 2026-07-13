# Architecture

InsuLog is a local-first Next.js application for logging insulin, glucose,
meals, exercise, ketones, and health events. This document describes how it
is put together.

## High-level shape

```
app/                    Next.js App Router pages (day view, reports, settings…)
components/             UI components (forms, timeline, charts, settings)
lib/
  i18n/                 English + Arabic dictionaries (full RTL support)
  repository/           Storage abstraction
    types.ts            HealthRecordRepository interface + backup types
    local.ts            IndexedDB implementation (Dexie)
    cloud.ts            Supabase implementation
    index.ts            Mode selection + repository factory
  data.ts               Thin facade over the active repository
  app-context.tsx       React context: language, units, data mode, prefs
  validation.ts         Zod schemas for all entry forms
  units.ts, decimal.ts, totals.ts, export.ts   Pure domain logic
tests/                  Vitest unit tests for the domain layer
```

## Storage modes

The core design decision is the **repository pattern**: every screen talks to
a `HealthRecordRepository` interface, never to a database directly.

```
UI components ──► lib/data.ts ──► getRepository() ──► IndexedDbHealthRecordRepository (Dexie)
                                                  └─► SupabaseHealthRecordRepository
```

- **Local-only (default).** Records live in the browser's IndexedDB via
  Dexie. No network, no account. `NEXT_PUBLIC_DATA_MODE=local`.
- **Cloud sync (opt-in).** Records live in Supabase PostgreSQL. Requires an
  authenticated session; every table is owner-scoped with Row-Level Security
  (`auth.uid() = user_id`, `TO authenticated`). The Supabase client is a lazy
  singleton (`lib/supabase.ts`) that throws a typed `CloudConfigError` if the
  environment is not configured, so local-only deployments need no Supabase
  credentials at all.

The active mode is persisted in `localStorage` (`insulog.data-mode`). If
cloud mode is selected but there is no authenticated session, the app falls
back to local mode rather than failing.

Both implementations share identical semantics: soft delete via
`deleted_at`, half-open day ranges on `occurred_at`, and the same JSON backup
format (validated by `isBackupData` on import), which is what makes moving
between modes possible.

## Data model

Ten tables: `user_preferences`, `insulin_entries`, `glucose_entries`,
`meals`, `meal_items`, `saved_foods`, `exercise_entries`, `ketone_entries`,
`health_events`, plus soft-deleted rows retained for restore.

Key conventions:

- **Canonical glucose unit is mg/dL** (`glucose_value_mgdl`); the entered
  value and unit are stored alongside for faithful display
  (1 mmol/L = 18.0182 mg/dL).
- **Timestamps** are ISO strings in `occurred_at` with the device's IANA
  timezone recorded per row.
- **Soft delete**: `deleted_at` is set instead of deleting; "Recently
  deleted" allows restore.
- **Integrity in the database** (cloud mode): CHECK constraints on all
  physiological values (insulin 0–200 units, glucose 0–1000 mg/dL, exercise
  0–1440 min, ketones, enums for categories), `updated_at` triggers, and
  composite `(user_id, occurred_at)` indexes.
- `meal_items` have no `user_id`; ownership flows through the parent meal via
  an `EXISTS` policy check.

## Domain logic

Pure, framework-free modules under `lib/`, all unit-tested:

- `units.ts` — mg/dL ⇄ mmol/L conversion and formatting
- `decimal.ts` — integer-scaled decimal arithmetic so nutrition totals never
  accumulate float error
- `totals.ts` — meal and daily totals, basal/bolus classification
- `export.ts` — CSV (RFC-4180 escaping) and JSON export builders
- `validation.ts` — Zod schemas with locale-aware, deliberately neutral
  error messages

## Internationalisation

`lib/i18n/en.ts` and `lib/i18n/ar.ts` are mirrored dictionaries. Tests
enforce that every English key exists in Arabic, is non-empty, and is
actually translated. The layout flips to RTL when Arabic is active.

## Safety boundary

InsuLog is record-keeping only. There is no code path that computes,
suggests, or adjusts an insulin dose, and tests assert that no dictionary or
validation string contains dose-advice language. See [SAFETY.md](SAFETY.md).

## Testing and CI

- **Vitest** unit tests cover the domain layer, validation, backup
  validation, and i18n invariants (`tests/`).
- **GitHub Actions** runs typecheck, lint, tests, and build on every push
  and PR, plus an informational `npm audit` and gitleaks secret scanning.
- Playwright end-to-end tests are planned (see [ROADMAP.md](ROADMAP.md)).
