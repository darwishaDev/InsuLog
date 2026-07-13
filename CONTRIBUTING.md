# Contributing to InsuLog

InsuLog is a privacy-first, open-source diabetes logbook built for record-keeping only. We welcome contributions that improve logging, reporting, and data management — while maintaining strict safety boundaries.

## Developer Setup

### Prerequisites

- Node.js 20 or later
- npm

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/InsuLog/insulog.git
   cd insulog
   ```

2. Install dependencies:
   ```bash
   npm ci
   ```

3. Set up environment variables (see below).

4. Start the development server:
   ```bash
   npm run dev
   ```

### Environment Configuration

**Local-only mode (default):** No environment variables needed.

```bash
# Local mode uses IndexedDB in the browser
NEXT_PUBLIC_DATA_MODE=local
```

**Cloud sync mode:** Requires Supabase credentials.

Copy `.env.example` to `.env` and add your Supabase credentials:

```bash
NEXT_PUBLIC_DATA_MODE=cloud
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

> Never commit real `.env` files, service-role keys, or health data.

## Development Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Start development server on `http://localhost:3000` |
| `npm run build` | Build for production |
| `npm start` | Run production server (requires `npm run build`) |
| `npm run typecheck` | Check TypeScript types without emitting |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests (Vitest) once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Generate coverage report |

## Code Style

### TypeScript

- **Strict mode required:** `tsconfig.json` enforces `strict: true`
- Use explicit types, avoid `any`
- Export types from modules when used externally
- Use discriminated unions and exhaustive pattern matching

### Translations

- **Never hard-code user-facing strings.** All UI text goes in translation dictionaries.
- English and Arabic translations are in `lib/i18n/`
- Add keys to the appropriate locale file and import the dictionary in your component.

### Testing

- Write unit tests for domain logic (`lib/domain/`) and utilities.
- Use fictional test data (never real glucose, insulin, or patient records).
- Tests are run with Vitest and should be co-located with source files as `*.test.ts` or `*.test.tsx`.
- Aim for high coverage of business logic.

### Safety Rules

**Dose Calculation Strictly Prohibited:**

InsuLog is record-keeping only. PRs that add any of the following will be rejected:
- Bolus calculators
- Correction calculators
- Insulin-on-board calculations
- Dose titration or recommendations
- Any feature that suggests, calculates, or recommends an insulin dose

See [SAFETY.md](./SAFETY.md) for the complete safety model.

**Language Guidelines:**

- Use descriptive language: "The records show…", "You logged…"
- Never use prescriptive language: "You should take…", "Increase insulin…"
- Do not describe correlation as causation.
- Glucose display ranges are display preferences, not medical targets.
- All insulin summaries must be labelled: "Historical summary only. This is not an insulin recommendation."

## Submitting Changes

### Before You Start

1. Check [SAFETY.md](./SAFETY.md) — if your feature involves dose recommendation or calculation, it is out of scope.
2. Check open issues and PRs to avoid duplicate work.
3. Open an issue to discuss larger features before investing time.

### Creating a Pull Request

1. Create a feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes and commit with clear, descriptive messages.

3. Run the full test suite:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```

4. Push and create a PR using the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).

### PR Checklist

When submitting, ensure:

- [ ] TypeScript passes without errors (`npm run typecheck`)
- [ ] Linter passes (`npm run lint`)
- [ ] All tests pass (`npm run test`)
- [ ] Build succeeds (`npm run build`)
- [ ] If UI changes, screenshots use only fictional data (no real health information)
- [ ] Translation dictionaries updated for all new user-facing strings
- [ ] No dose calculation, recommendation, or titration logic added
- [ ] Privacy and security impacts documented in the PR
- [ ] Testing completed with fictional test data (never real glucose/insulin records)

## Testing with Fictional Data

Always use clearly fictional test data:

- Patient names: "Test Patient", "Demo User", "Fictional Person"
- Glucose: Use obvious test values like `100`, `200`, `999`, not realistic patient data
- Insulin doses: Use `10`, `20`, `50`, not patient-specific values
- Dates: Use fixed dates in test data, not current date/time

**Never include real patient health information in tests, issues, or pull requests.**

## Architecture Notes

- **Repository pattern:** `lib/repository/` abstracts local IndexedDB and Supabase sync
- **Domain logic:** `lib/domain/` contains pure, framework-free calculation utilities
- **Validation:** Zod schemas in `lib/validation/` validate at component/API boundaries
- **i18n:** All user-facing strings must go through translation dictionaries

See [ARCHITECTURE.md](./ARCHITECTURE.md) for more details.

## Questions?

- GitHub Discussions for general questions
- GitHub Issues for bug reports and feature requests
- See [SUPPORT.md](./SUPPORT.md) for more guidance

## Code of Conduct

This project follows the [Contributor Covenant](./CODE_OF_CONDUCT.md). Please be respectful and constructive.

## License

By contributing, you agree that your contributions will be licensed under the Apache License 2.0.

---

Thank you for contributing to InsuLog!
