# Roadmap

This roadmap describes intended direction, not commitments. Items may move
as the community's needs become clearer. One thing will never change:
**InsuLog will never recommend, calculate, or adjust insulin doses.**

## Near term

- **Dependency upgrade.** Move from Next.js 13.5 to the current stable
  release line, upgrade transitive dependencies, and clear the known
  `npm audit` findings so the CI audit job can become blocking.
- **Playwright end-to-end tests.** Cover the golden paths: log each entry
  type, edit, soft delete + restore, switch language/RTL, switch units,
  export, backup/restore, and storage-mode switching.
- **Accessibility hardening.** Systematic WCAG 2.2 AA pass: focus order,
  form labelling, chart alternatives, contrast in both themes, and full
  keyboard operation, verified in both English and Arabic.
- **Screenshots** in English and Arabic for the README.

## Medium term

- **PWA / offline install.** Installable app with offline support — a
  natural fit for the local-first architecture.
- **Local↔cloud migration.** One-click move of existing records when
  switching storage modes (today this is done via backup export/import).
- **Reminders.** Optional, on-device notifications for logging (never
  dosing) reminders.
- **More export formats.** PDF day/range reports suitable for sharing with a
  care team.
- **Additional languages.** The i18n layer is dictionary-based; community
  translations are welcome.

## Long term / exploring

- **End-to-end encryption for cloud sync**, so the server operator cannot
  read record contents.
- **Device data import** (CGM/meter CSV formats) — import of *readings
  you already have*, still no dose logic.
- **Multi-profile support** for caregivers logging on behalf of a child or
  dependent.

## Explicitly out of scope — forever

- Bolus/correction calculators or dose recommendations of any kind
- Insulin-on-board calculations
- Predictive glucose alerts or treatment suggestions
- Advertising, analytics, or sale of health data

If you want to influence priorities, open a feature request or join the
discussion on GitHub.
