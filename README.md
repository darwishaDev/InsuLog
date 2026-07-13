# InsuLog

**A calm, private, open-source logbook for people who take insulin.**

Record meals and nutrition, insulin you actually took, blood glucose,
exercise, ketones, and health events — then review descriptive insights and
share clean reports with your healthcare professional. Local-first: by
default, nothing leaves your device.

![CI](../../actions/workflows/ci.yml/badge.svg)
![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue)
![Languages: English %7C العربية](https://img.shields.io/badge/languages-English%20%7C%20%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-green)

> **Disclaimer:** InsuLog is intended for personal record-keeping and
> informational purposes only. It does not provide medical advice, diagnose
> medical conditions, or calculate insulin doses. Insulin decisions must be
> made using your prescribed diabetes management plan and guidance from a
> qualified healthcare professional.

## Why InsuLog

Most diabetes apps want your data in their cloud and many blur the line into
dosing advice. InsuLog takes the opposite position:

- **Local-first.** Records live in your browser (IndexedDB) by default. No
  account, no network calls, no analytics, no trackers.
- **Record-keeping only.** The app never recommends, calculates, or adjusts
  an insulin dose — and it never will. This boundary is enforced by tests
  and documented in [SAFETY.md](SAFETY.md).
- **Yours to keep.** One-click JSON backup and CSV/JSON export at any time.

## Features

- **Today dashboard** — daily carbohydrate, protein, fat, fibre, and calorie
  totals; insulin recorded (total, basal, bolus); glucose readings; exercise;
  quick add for every record type.
- **Meal logging** — meals with multiple food items, automatic nutrient
  totals, saved foods for reuse, and clear data-source labelling.
- **Insulin logging (input only)** — name, type, units, delivery method,
  injection site, purpose. The app never recommends, adjusts, or judges a dose.
- **Glucose logging** — stored canonically in mg/dL with the originally
  entered value and unit preserved; supports mg/dL and mmol/L; reading source
  and meal relation.
- **Exercise, ketone, health-event, and note logging** — including a
  structured hypoglycaemia event record.
- **History** — searchable, filterable timeline with edit, confirmed delete,
  and restore of recently deleted records.
- **Insights** — descriptive-only charts (daily carbs, basal vs bolus,
  glucose over time and by time of day, exercise), each with an accessible
  table alternative and a statement of how much data was used.
- **Reports** — daily totals, glucose summary, data-completeness statement,
  CSV and JSON export, and a clean printable report for clinic appointments.
- **Backup and restore** — validated JSON backups you control.
- **English and Arabic** with full right-to-left layout.

<!-- Screenshots (English and Arabic) coming soon — see ROADMAP.md -->

## Storage modes

| | Local-only (default) | Cloud sync (opt-in) |
|---|---|---|
| Where data lives | Your browser's IndexedDB | Supabase PostgreSQL |
| Account needed | No | Yes (email + password) |
| Network traffic | None | TLS to your Supabase project |
| Multi-device | No (use backup export/import) | Yes |
| Access control | Your device | Row-Level Security, owner-scoped per user |

Switch modes any time in **Settings → Storage**. If cloud mode is selected
without a signed-in session, the app safely falls back to local mode. See
[PRIVACY.md](PRIVACY.md) for the full picture.

## Safety limitations

This project deliberately does **not** include: a bolus or correction
calculator, insulin recommendations, insulin-on-board, automated titration,
diagnosis, or clinical decision support. Any historical insulin summary is
labelled: *"Historical summary only. This is not an insulin recommendation."*
Pull requests adding such features are declined regardless of quality. See
[SAFETY.md](SAFETY.md).

## Getting started

Requirements: Node.js 20+, npm.

```bash
git clone https://github.com/InsuLog/insulog.git
cd insulog
npm ci
cp .env.example .env.local   # local mode needs no edits
npm run dev
```

Open http://localhost:3000. That's it — local-only mode works with zero
configuration.

### Enabling cloud sync (optional)

1. Create a [Supabase](https://supabase.com) project.
2. Apply the migrations in `supabase/migrations/`.
3. Set in `.env.local`:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
4. In the app, go to **Settings → Storage**, choose cloud sync, and sign up.

All tables are protected by owner-scoped Row-Level Security — an
authenticated user can only ever read or write their own rows.

## Development

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm run test        # Vitest unit tests
npm run build       # Production build
```

CI runs the same checks plus a dependency audit and secret scanning on every
push and pull request.

## Tech stack

- Next.js (App Router) + TypeScript + React
- Tailwind CSS + shadcn/ui + Recharts
- Dexie (IndexedDB) for local-only mode
- Supabase (PostgreSQL + Auth, Row-Level Security) for optional cloud sync
- Zod for boundary validation
- Vitest for unit tests

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the repository pattern keeps
both storage modes behind one interface.

## Key calculations

| Calculation | Inputs | Rounding | Missing data |
| --- | --- | --- | --- |
| Glucose conversion | 1 mmol/L = 18.0182 mg/dL | mg/dL: 0 dp, mmol/L: 1 dp | returns null |
| Meal / daily nutrient totals | non-deleted meal items | 2 dp, integer-scaled sums | skipped, not zero-filled |
| Insulin totals | non-deleted insulin entries | 2 dp | skipped |
| Basal vs bolus | purpose first, then category (long/intermediate = basal) | — | — |
| Daily boundary | local device day (00:00–24:00) | — | timezone stored per record |

All totals are deterministic and use integer-scaled decimal arithmetic (no
floating-point drift).

## Project status

InsuLog is pre-1.0. Working today: all logging types, timeline, insights,
reports, export, backup/restore, both storage modes, English/Arabic RTL, and
a unit-tested domain layer. Planned next: dependency upgrades, Playwright
end-to-end tests, a WCAG 2.2 AA accessibility pass, and PWA/offline install —
see [ROADMAP.md](ROADMAP.md).

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Use
**fictional test data only**; never include any real person's glucose,
insulin, or medical information in issues, pull requests, or the repository.
Report vulnerabilities privately per [SECURITY.md](SECURITY.md).

## Documentation

| Document | Purpose |
| --- | --- |
| [SAFETY.md](SAFETY.md) | Clinical safety boundaries and language rules |
| [PRIVACY.md](PRIVACY.md) | Where your data lives in each mode |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Code structure and storage abstraction |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Developer setup and PR guidelines |
| [SECURITY.md](SECURITY.md) | Vulnerability reporting |
| [ROADMAP.md](ROADMAP.md) | Direction and out-of-scope list |
| [CHANGELOG.md](CHANGELOG.md) | Release history |

## Licence

[Apache License 2.0](LICENSE) © 2026 InsuLog contributors.
