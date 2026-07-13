# Privacy

InsuLog is built local-first because health data is among the most sensitive
data a person has. This document explains exactly where your records live in
each storage mode and what leaves your device.

## Local-only mode (default)

- All records are stored in your browser's **IndexedDB**, on your device.
- **No account is required and no health data is ever sent over the network.**
- The app makes no analytics, tracking, or telemetry calls.
- Your data is available only in the browser profile where you created it.

Implications you should know:

- Clearing your browser's site data **permanently deletes** your records.
  Export a backup from **Settings → Backup** before clearing data or
  switching devices.
- Anyone with access to your unlocked device and browser profile can open
  the app and see your records. Use your device's lock screen and browser
  profiles accordingly.
- Records do not sync between devices or browsers in this mode.

## Cloud sync mode (optional, off by default)

If you explicitly switch to cloud sync in Settings and sign in:

- Records are stored in a **Supabase** (PostgreSQL) database — either the
  instance run by whoever deployed the app, or your own if you self-host.
- Every row is owned by your account. **Row-Level Security** enforces that
  only your authenticated session can read or write your rows; there are no
  public or anonymous access policies.
- Authentication is email + password via Supabase Auth. Your password is
  never stored by InsuLog; Supabase stores a salted hash.
- Data is encrypted in transit (TLS). Encryption at rest depends on the
  hosting provider's configuration (Supabase encrypts at rest by default).

If you use someone else's deployment, the operator of that deployment is the
data controller for the hosted database. Self-hosting gives you full control.

## Backups and exports

- **Backup (JSON)** and **export (CSV/JSON)** files are generated in your
  browser and downloaded directly to your device. They are not uploaded
  anywhere.
- Exported files are **not encrypted**. Store and share them as carefully as
  you would any medical document.

## What InsuLog never does

- It never sells, shares, or transmits your health data to third parties.
- It never runs analytics or advertising code.
- It never uses your data to compute or suggest insulin doses — InsuLog is a
  record-keeping tool only.

## Your choices

- Stay in local-only mode for maximum privacy.
- Export and delete: you can export everything and clear your records at any
  time. In cloud mode, deleting your account removes your rows.

## Questions

Open a GitHub Discussion, or see [SECURITY.md](SECURITY.md) for reporting
privacy or security vulnerabilities privately.
