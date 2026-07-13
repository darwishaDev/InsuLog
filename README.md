# Open Diabetes Logbook

A calm, private, open-source logbook for people who take insulin. Record meals and nutrition, insulin you actually took, blood glucose, exercise, ketones, and health events — then review descriptive insights and share clean reports with your healthcare professional.

> **Disclaimer:** This application is intended for personal record-keeping and informational purposes only. It does not provide medical advice, diagnose medical conditions, or calculate insulin doses. Insulin decisions must be made using the user's prescribed diabetes management plan and guidance from a qualified healthcare professional.

## Features

- **Today dashboard** — daily carbohydrate, protein, fat, fibre, and calorie totals; insulin recorded (total, basal, bolus); glucose readings; exercise; quick add for every record type.
- **Meal logging** — meals with multiple food items, automatic nutrient totals, saved foods for reuse, and clear data-source labelling.
- **Insulin logging (input only)** — name, type, units, delivery method, injection site, purpose. The app never recommends, adjusts, or judges a dose.
- **Glucose logging** — stored canonically in mg/dL with the originally entered value and unit preserved; supports mg/dL and mmol/L; reading source and meal relation.
- **Exercise, ketone, health-event, and note logging** — including a structured hypoglycaemia event record.
- **History** — searchable, filterable timeline with edit, confirmed delete, and restore of recently deleted records.
- **Insights** — descriptive-only charts (daily carbs, basal vs bolus, glucose over time and by time of day, exercise) each with an accessible table alternative and a statement of how much data was used.
- **Reports** — daily totals, glucose summary, data-completeness statement, CSV and JSON export, and a clean printable report for clinic appointments.
- **English and Arabic** with full right-to-left layout.
- **Privacy-first** — no analytics, no trackers, no real name / date of birth / address collected.

## Safety limitations

This project deliberately does **not** include: a bolus or correction calculator, insulin recommendations, insulin-on-board, automated titration, diagnosis, or clinical decision support. Any historical insulin summary is labelled: *"Historical summary only. This is not an insulin recommendation."* See [SAFETY.md](./SAFETY.md).

## Tech stack

- Next.js (App Router) + TypeScript + React
- Tailwind CSS + shadcn/ui + Recharts
- Supabase (PostgreSQL with row-level security)
- Zod for boundary validation
- Domain logic isolated in `lib/domain` (unit conversion, decimal-safe totals) so native clients can reuse it

## Project structure

```
app/            Pages: Today, Add, History, Insights, Reports (+ print), Settings
components/     App shell, onboarding, timeline, entry forms, shadcn/ui
lib/
  config.ts     Central app name + disclaimer (replaceable)
  domain/       Unit conversion, decimal-safe sums, daily-total calculations
  i18n/         English and Arabic dictionaries
  data.ts       Supabase data access, soft delete/restore
  export.ts     CSV / JSON export builders
  validation.ts Zod schemas with neutral, non-clinical messages
```

## Key calculations

| Calculation | Inputs | Rounding | Missing data |
| --- | --- | --- | --- |
| Glucose conversion | 1 mmol/L = 18.0182 mg/dL | mg/dL: 0 dp, mmol/L: 1 dp | returns null |
| Meal / daily nutrient totals | non-deleted meal items | 2 dp, integer-scaled sums | skipped, not zero-filled |
| Insulin totals | non-deleted insulin entries | 2 dp | skipped |
| Basal vs bolus | purpose first, then category (long/intermediate = basal) | — | — |
| Daily boundary | local device day (00:00–24:00) | — | timezone stored per record |

All totals are deterministic and use integer-scaled decimal arithmetic (no floating-point drift).

## Contributing

Use **fictional test data only**. Never include any real person's glucose, insulin, or medical information in issues, pull requests, or the repository. Report vulnerabilities privately rather than in public issues.

## Roadmap (not in MVP)

Accounts with encrypted sync, offline PWA queue, barcode and nutrition-label scanning, CGM/pump imports, Apple Health / Health Connect, recipes, reminders via push, FHIR export (Observation, MedicationAdministration, NutritionIntake), caregiver sharing, native mobile apps.

## Licence

Apache License 2.0.
