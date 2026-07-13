# Changelog

All notable changes to InsuLog are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Local-only storage mode (default): all records stay on-device in IndexedDB;
  no account and no network required.
- Optional cloud sync mode backed by Supabase with email/password sign-in.
- Storage-mode switcher and backup export/restore in Settings.
- JSON backup format with validation on import.
- Unit test suite (Vitest): units conversion, decimal-safe totals, CSV/JSON
  export, validation schemas, day boundaries, backup validation, and i18n
  coverage/safety checks.
- Continuous integration: typecheck, lint, test, build, dependency audit, and
  secret scanning on every push and pull request.
- Dependabot for weekly npm and GitHub Actions updates.
- Community documentation: contributing guide, code of conduct, security
  policy, support guide, privacy notes, architecture overview, and roadmap.
- Database CHECK constraints for all physiological values, `updated_at`
  triggers, and composite `(user_id, occurred_at)` indexes.

### Changed

- Project renamed to **InsuLog**.
- Data access refactored behind a `HealthRecordRepository` interface with
  IndexedDB (Dexie) and Supabase implementations.
- Licence set to Apache 2.0.

### Security

- **Breaking (cloud mode):** removed all public `USING (true)` anonymous
  database policies. Every table is now owner-scoped with Row-Level Security
  (`auth.uid() = user_id`) and requires an authenticated session. Anonymous
  clients can no longer read or write any health data.
- Added `user_id` ownership columns (defaulting to `auth.uid()`) to all
  health-record tables.

## [0.1.0] — 2026-07-06

### Added

- Initial MVP: glucose, insulin, meal, exercise, ketone, and health-event
  logging with day timeline, reports and charts, saved foods, recently
  deleted (soft delete with restore), CSV/JSON export, English/Arabic with
  full RTL support, and mg/dL / mmol/L unit preference.
