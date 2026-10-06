---
date: 2026-10-06T00:00:00Z
researcher: GitHub Copilot
git_commit: d815fcfcd2874163f8f3bbc9c69f4aa61996873d
branch: main
repository: jacok1ng/x10-devs
topic: "Critical-path test coverage — RLS isolation (#1) and plan-generator matrix (#2)"
tags: [research, testing, rls, supabase, training-plan-generator]
status: partial
last_updated: 2026-10-06
last_updated_by: GitHub Copilot
---

# Research: Critical-path test coverage — RLS isolation (#1) and plan-generator matrix (#2)

**Date**: 2026-10-06
**Researcher**: GitHub Copilot
**Git Commit**: d815fcfcd2874163f8f3bbc9c69f4aa61996873d
**Branch**: main
**Repository**: jacok1ng/x10-devs

## Research Question

For Phase 1 of `context/foundation/test-plan.md` ("Critical-path coverage"), ground two risk responses before planning:

- **Risk #1**: what is the actual, current RLS state on `profiles`, and what is available to stand up a real-signal integration test against it (not a mocked client)?
- **Risk #2**: what are the exact progression constants and matrix dimensions for `generateTrainingPlan`, and what do the 7 existing unit tests already cover vs. leave untested?

## Summary

**Risk #1 — confirmed, with one blocking environment gap.** The `profiles` table's base creation plus its `select`/`update` RLS policies were a manual, unversioned step in the Supabase Dashboard SQL editor — only an `insert` policy was ever captured in a migration ([20260928120500_add_profile_fields.sql](../../../supabase/migrations/20260928120500_add_profile_fields.sql)). No automated check has ever run against this: both the original auth rollout and the later profile-fields rollout left their "two accounts can't see each other's profile" manual-verification checkbox **unchecked** ([deploy-plan.md](../../foundation/deploy-plan.md), [profile-data-entry/plan.md](../profile-data-entry/plan.md)). This confirms the risk's framing exactly.

**Blocking gap (new, from user correction):** the test-plan's stated "cheapest layer" for risk #1 — an integration test against **a local Supabase/Postgres stack** — is not available in this environment. The user confirmed there is no Docker and no local Supabase CLI stack; the project runs against Supabase's **hosted/cloud** project directly (the `.env`-configured URL/anon key in [src/lib/supabase.ts](../../../src/lib/supabase.ts), no CLI-managed local DB is referenced anywhere in migration history). `/10x-plan` must resolve how risk #1 is tested given this constraint (candidates: a dedicated Supabase test/staging project with disposable test accounts, hitting the real hosted Postgres+PostgREST — still a real-signal integration test, just not local-Docker-based). This is an open, unresolved product/infra decision, not a research finding.

**Risk #2 — confirmed, with one unverified assumption.** `generateTrainingPlan` ([training-plan-generator.ts](../../../src/lib/training-plan-generator.ts)) is a pure function driven by three per-level constant tables in [training-plan.ts](../../../src/types/training-plan.ts). The existing test file has exactly **7** test cases (1 + 2 parametrized + 4), confirming the test-plan's "generator has some coverage" framing. Several matrix edges are not exercised by name: a race date at the database's literal minimum boundary (`race_date >= current_date + interval '7 days'`, in [20260928120500_add_profile_fields.sql](../../../supabase/migrations/20260928120500_add_profile_fields.sql)) is not present in the test file as a 1-week, 7-days-exactly-away case (the closest existing case is a 14-day/2-week horizon). This is an inspected-absence finding (grep over the test file for `weeks).toBe(1)`/boundary day counts returned no matches), not a claim that the boundary is broken — the generator's own `Math.max(1, Math.floor(...))` guard means a 1-week plan is reachable by construction, but no test currently pins that shape or its session count.

## Detailed Findings

### Risk #1 — `profiles` RLS state

- `profiles` table **creation** (the `id` column, the FK to `auth.users`, and the original `select`/`update` RLS policies restricting rows to `auth.uid() = id`) does not exist anywhere in `supabase/migrations/`. It was created manually in the Supabase Dashboard SQL editor, per the explicit baseline note in [profile-data-entry/plan.md:9](../profile-data-entry/plan.md) and [deploy-plan.md](../../foundation/deploy-plan.md) ("`profiles` table keyed by `auth.users.id`, RLS restricting `select`/`update` to `auth.uid() = id`").
- The only RLS-related statement that **is** in a migration is a conditionally-created `insert` policy ([20260928120500_add_profile_fields.sql:14-22](../../../supabase/migrations/20260928120500_add_profile_fields.sql)), guarded by a `pg_policies` existence check so re-running is a no-op. `select`/`update` policies are never referenced in any migration file — confirmed by a grep over all three files in `supabase/migrations/` for "profiles" (4 matches, all in this one file, none touching `select`/`update`).
- Manual verification of cross-account isolation was **never completed**: both [deploy-plan.md](../../foundation/deploy-plan.md) ("Two test users confirm RLS blocks cross-user `profiles` reads") and [profile-data-entry/plan.md:251](../profile-data-entry/plan.md) ("3.7 RLS still isolates a second test account's profile") list this as an unchecked `- [ ]` item, with no later change updating it to `[x]`.
- `src/lib/supabase.ts` uses the standard `@supabase/supabase-js` client (`^2.117.1` per [package.json](../../../package.json)) with the public anon key from `.env` (`EXPO_PUBLIC_SUPABASE_URL`/`EXPO_PUBLIC_SUPABASE_ANON_KEY`) — no service-role key is present in the repo, so any integration test exercising the real client must authenticate as real (test) user accounts, the same way the app does, to get a meaningful RLS signal.
- **No local Supabase CLI / Docker stack is set up or usable in this environment** (confirmed directly by the user). `supabase/config.toml` exists and declares a `project_id` and local ports, but no `supabase` CLI package is listed in `package.json` devDependencies, and no workflow in the repo's history (migrations were applied by "pasting into the Supabase Dashboard SQL Editor," per [profile-data-entry/plan.md](../profile-data-entry/plan.md) and [generate-training-plan/plan.md:11](../generate-training-plan/plan.md)) ever used a local CLI-managed stack. The project's actual backend for both dev and (implicitly) any test run is Supabase's hosted project.

### Risk #2 — `generateTrainingPlan` matrix and existing coverage

- Per-level constants, all in [training-plan.ts:3-19](../../../src/types/training-plan.ts):
  - `WEEKLY_INCREASE_PCT`: beginner `0.05`, intermediate `0.1`, advanced `0.15`.
  - `SESSIONS_PER_WEEK`: beginner `3`, intermediate `4`, advanced `5`.
  - `WEEKDAY_PATTERN` (0=Monday..6=Sunday): beginner `[1,3,5]`, intermediate `[0,2,4,6]`, advanced `[0,1,3,4,6]`.
- Generator logic ([training-plan-generator.ts:33-79](../../../src/lib/training-plan-generator.ts)): `weeks = Math.max(1, Math.floor((raceDay - startDay) / 7))`; each week's target distance grows by `max(previousWeek * WEEKLY_INCREASE_PCT[level], 1.0)` (a 1 km/week floor), capped at `goalDistanceKm`, unless `currentMileageKm >= goalDistanceKm` ("maintaining" branch, which holds every week flat at `currentMileageKm` regardless of the increase-pct constant); `reachedGoal` is `isMaintaining || peakWeeklyKm >= goalDistanceKm`.
- The DB-level boundary for `race_date` is `race_date >= current_date + interval '7 days'` ([20260928120500_add_profile_fields.sql:11](../../../supabase/migrations/20260928120500_add_profile_fields.sql)) — this constrains the _profile's stored race date_ relative to _today_, not the generator's `startDate` parameter directly; the generator itself has no validation of this constraint and will happily compute a 0- or negative-day gap if called with `startDate` after `raceDate` (`Math.max(1, Math.floor(negative/7))` → still clamps to `1`, but `weeks` would be computed from a negative numerator — not exercised in the current test file).
- The test file ([training-plan-generator.test.ts](../../../src/lib/training-plan-generator.test.ts)) contains exactly **7** test cases: 1 beginner-specific test, 2 parametrized cases (`it.each` for intermediate/advanced), and 4 further individual tests — "reports a shortfall," "keeps every week flat when mileage already meets goal," "continues growing from zero using the 1 km floor," and "places sessions on the configured weekdays." This matches the test-plan's "generator has some coverage, edge matrix unconfirmed" framing exactly.
- Covered matrix points (inspected, not inferred): all three experience levels at a representative mileage/goal pair reaching the goal; a shortfall case (beginner, goal unreachable in the horizon); the "already at/above goal" flat-maintenance case (intermediate); the zero-starting-mileage 1 km-floor case (beginner); weekday/session-count placement (intermediate). No test parametrizes **mileage** or **race-date distance** independently of the fixed per-level pairs in `planForLevel()` — i.e., the "matrix of (experience level × mileage × goal × race-date distance)" named in the test-plan is only partially crossed today; mileage and goal values are fixed per level in the shared helper, not varied.
- **Not found** in the test file (grep for `weeks).toBe(1)` / boundary-day patterns returned no matches): a case pinning the minimum 1-week plan (race date exactly 7 days out, matching the DB's own minimum), and a case with a negative/zero `raceDay - startDay` gap. This is an absence in the one file inspected (`src/lib/training-plan-generator.test.ts`), not a claim that other coverage exists elsewhere — no other test file references `generateTrainingPlan` (confirmed: `vitest.config.ts`'s `include` lists only this one file, and no other `*.test.ts` exists in the repo per the workspace file listing).

## Code References

- `supabase/migrations/20260928120500_add_profile_fields.sql:1-22` - profile field columns + the one versioned RLS policy on `profiles` (`insert` only)
- `supabase/migrations/20261005090000_add_training_plan_schema.sql:1-78` - `training_plans`/`training_sessions` tables, fully versioned RLS (select/insert/update/delete) — contrast case showing what "done right" looks like for a newer table
- `src/lib/training-plan-generator.ts:33-79` - `generateTrainingPlan` full implementation
- `src/types/training-plan.ts:3-19` - per-level progression constants
- `src/lib/training-plan-generator.test.ts:1-131` - existing 7-test suite
- `vitest.config.ts:9-11` - test include scope (one file only)
- `src/lib/supabase.ts:1-40` - Supabase client construction (anon key, no service role)
- `context/foundation/deploy-plan.md` - original `profiles` RLS baseline + unchecked cross-user RLS verification item
- `context/changes/profile-data-entry/plan.md:9,178,251` - RLS baseline restated + two unchecked manual RLS-isolation verification items

## Architecture Insights

- This repo's established migration convention is "hand-authored SQL file in `supabase/migrations/`, applied by pasting into the Supabase Dashboard SQL Editor — no CLI" (explicitly stated in [generate-training-plan/plan.md:11](../generate-training-plan/plan.md)). There is no evidence anywhere in `context/changes/**` or `context/archive/**` of a CLI-driven `supabase db push`/`supabase start` workflow ever being used.
- The newer `training_plans`/`training_sessions` tables show the team _can_ version RLS correctly end-to-end (all 4 policies per table, migration-defined) — `profiles` is specifically the one table that predates this convention and was never retrofitted with a migration for its base RLS.
- Every instance of "RLS isolation" verification across prior changes is a manual checklist item, and every one of them is unchecked in the repo today — there is no existing automated regression guard for cross-account isolation anywhere in the codebase.

## Historical Context (from prior changes)

- `context/changes/profile-data-entry/plan.md` - established the `profiles` RLS baseline description and is the origin of the still-unchecked cross-user manual verification item; also documents a real past incident (the `insert` policy was missing on first ship of the profile-fields migration, causing a live `42501` failure) — supporting evidence that RLS gaps in this repo are not hypothetical.
- `context/changes/generate-training-plan/plan.md:46` - explicitly calls out "repeating the insert/delete-policy gap from `profile-data-entry`" as a named risk the team was already wary of for the newer tables, and fully wired all 4 policies there as a result.
- `context/changes/log-training-session/plan.md` - reused `training_sessions`' existing RLS without changes (additive nullable columns only), not relevant to either risk #1 or #2.
- `context/foundation/deploy-plan.md` - the original source of the `profiles` RLS baseline claim; its own Phase D verification checklist has the matching cross-user check unchecked.

## Related Research

- None — this is the first `/10x-research` artifact for this change; no other `research.md` exists under `context/changes/**` or `context/archive/**` referencing RLS or the plan generator.

## Open Questions

- **Blocking for `/10x-plan`:** how should risk #1's integration test actually reach a real Postgres+PostgREST+RLS enforcement layer, given no Docker/local Supabase CLI stack is available in this environment and the project runs against Supabase's hosted project? Options to evaluate in planning (not decided here): a dedicated hosted Supabase test/staging project with disposable test accounts created/torn down per test run; reusing the same hosted project with clearly-namespaced throwaway test accounts; or some other arrangement. Whichever is chosen must still give a real RLS-enforcement signal (not a mocked client) to satisfy the risk's "must challenge" framing.
- For risk #2, should the generator be range-checked for negative/zero `raceDay - startDay` gaps as part of this phase's test matrix, or is that explicitly out of scope because the UI's own 7-day-minimum constraint (enforced client-side, not verified here) makes it unreachable in practice? Not resolved by this research — the generator itself has no internal guard.
