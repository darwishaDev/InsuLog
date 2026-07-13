# Pull Request

## Summary

<!-- What does this PR change, and why? Link related issues with "Fixes #123". -->

## Type of change

- [ ] Bug fix
- [ ] New feature
- [ ] Refactor / internal improvement
- [ ] Documentation
- [ ] Dependency update

## Checklist

- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm run test` passes (new logic has unit tests)
- [ ] `npm run build` succeeds
- [ ] New user-facing strings added to **both** `lib/i18n/en.ts` and `lib/i18n/ar.ts`
- [ ] Data-layer changes work in **both** storage modes (IndexedDB and Supabase) via the repository interface
- [ ] UI changes verified in RTL (Arabic) as well as LTR
- [ ] Screenshots (if any) contain only fictional data

## Safety declaration

- [ ] This change does **not** add any dose recommendation, calculation,
      titration, insulin-on-board, or treatment-suggestion logic, in any
      language. (See SAFETY.md — this is a hard requirement.)

## Privacy and security impact

<!-- Does this change touch stored health data, RLS policies, auth, export,
     or anything leaving the device? If yes, explain. If no, write "None". -->
