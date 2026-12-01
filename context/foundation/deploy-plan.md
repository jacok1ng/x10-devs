## Plan: GitHub CI + Supabase Auth Integration (EAS dropped)

**Deployment status:** Supabase is the app's backend, not app hosting. Cloud
hosting and mobile-store deployment are intentionally not implemented; Expo
Go is a development/testing channel and does not satisfy the 10xBuilder
deployment requirement.

This app will not be submitted to the App Store or Play Store. All EAS build/update/submit
work is out of scope, permanently. It runs during and after the MVP purely via **Expo Go**
(`npm start` + scan QR) — zero build step. What remains: a basic GitHub Actions CI workflow
on the existing repo, and Supabase as the FR-005 auth backend. CI checks code quality and
tests; it does not deploy the app.

**Steps** (grouped into 4 checkbox-tracked phases)

**Phase A — Cleanup**

- [x] Remove `EXPO_TOKEN` from `.env` (was only needed for EAS)
- [x] Rewrite this file to drop the EAS scope

**Phase B — Repo integration (GitHub Actions CI)** (_parallel with Phase C_)

- [x] Add `"typecheck": "tsc --noEmit"` to `package.json` scripts
- [x] `.github/workflows/ci.yml` — lint + typecheck on push to `main` and on pull requests. No build/deploy job, no secrets required.

**Phase C — Supabase auth (FR-005)** (_parallel with Phase B_)

- [x] Install `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `expo-secure-store`, `aes-js`, `react-native-get-random-values`
- [x] `src/lib/supabase.ts` client with SecureStore-encrypted session storage (Supabase's official Expo/RN pattern)
- [x] `EXPO_PUBLIC_SUPABASE_URL`/`EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env` (existing Supabase project — user supplied real values, verified working)
- [x] Disable "Confirm email" in Supabase Auth settings (MVP speed — sign-up logs straight in, no deep link needed)
- [x] `profiles` table keyed by `auth.users.id`, RLS restricting `select`/`update` to `auth.uid() = id` (matches the "no cross-user visibility" NFR)
- [x] `(auth)` route group (sign-in/sign-up) + redirect guard in `src/app/_layout.tsx` + sign-out action

**Phase D — Verification**

- [x] `npm run lint` and `npm run typecheck` pass
- [x] Test PR confirms `ci.yml` runs green on GitHub
- [x] Expo Go: sign up → instant login (no confirmation email) → sign out → sign back in
- [ ] Two test users confirm RLS blocks cross-user `profiles` reads

**Relevant files**

- `.env` — `EXPO_TOKEN` removed, `EXPO_PUBLIC_SUPABASE_URL`/`_ANON_KEY` added
- `package.json` — `typecheck` script, Supabase deps
- `.github/workflows/ci.yml` (new) — lint + typecheck only
- `src/lib/supabase.ts` (new) — Supabase client
- `src/app/_layout.tsx` — auth-state redirect/guard
- `src/app/(auth)/*` (new) — sign-in/sign-up screen(s)
- Supabase dashboard — Auth settings, SQL editor (`profiles` table + RLS)

**Decisions**

- No EAS, ever: no `eas.json`, no native builds, no store submission — Expo Go is the only distribution channel for this project.
- Repo integration = lint/typecheck CI only, no deploy workflow.
- Email confirmation disabled for MVP speed.
- Auth: Supabase (Postgres + Auth co-location, official Expo quickstart).

**Explicitly out of scope**

- Any `eas.json`, `eas build`, `eas update`, `eas submit`, EAS credentials, OTA, `expo-updates`.
- Apple Developer / Google Play accounts and store submission.
- Full training-plan/calendar data schema (FR-002/FR-004/FR-006) — separate roadmap item.
- Social/comparison feature (Secondary success criterion) — separate roadmap item.
