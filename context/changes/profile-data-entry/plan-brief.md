# Profile Data Entry — Plan Brief

> Full plan: `context/changes/profile-data-entry/plan.md`

## What & Why

Add a screen where a logged-in user enters and later edits their running profile — current weekly mileage, experience level, race goal/distance, and race date. This is FR-001 / roadmap slice S-02, the second real feature after auth, and it produces the inputs the next slice (S-03, plan generation) will consume.

## Starting Point

`profiles` exists in Supabase today only as a manually-created table with `id` (FK to `auth.users`) and RLS restricting `select`/`update` to the owning user — no other columns, no migration files in the repo. No profile screen exists; `index.tsx`/`explore.tsx` are still unmodified Expo starter boilerplate. F-01 (the roadmap prerequisite for schema-as-code) is not yet implemented.

## Desired End State

A logged-in user opens a "Profile" tab, sees their existing data pre-filled (or a blank form on first visit), fills in mileage/level/goal/race date with inline validation, and saves. The schema change is captured as versioned SQL migrations in the repo instead of another untracked manual edit.

## Key Decisions Made

| Decision                | Choice                                                                   | Why (1 sentence)                                                                                         | Source |
| ----------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------ |
| F-01 gap handling       | Author migrations in-repo; human applies via Supabase CLI                | Resolves the schema-as-code prerequisite without putting DB credentials in agent hands                   | Plan   |
| Experience level values | 3-tier: Beginner / Intermediate / Advanced                               | Matches typical running-app taxonomy, enough granularity for S-03's per-level progression rule           | Plan   |
| Goal distance shape     | Preset picker (5K/10K/Half/Marathon) + Custom km input                   | Covers common cases with structured data, keeps an escape hatch for unusual goals                        | Plan   |
| Race date validation    | Must be ≥7 days in the future                                            | A shorter horizon leaves no room for a real progression plan in S-03                                     | Plan   |
| Mileage validation      | Non-negative, ≤300 km/week                                               | Catches fat-finger input while still allowing complete beginners (0 km)                                  | Plan   |
| Edit flow               | Single form, pre-filled if a profile exists, saved via upsert            | Matches "wprowadzić i edytować" (enter AND edit) from the roadmap outcome text                           | Plan   |
| Navigation              | New "Profile" tab (SF Symbol / Material Symbol icon, no new image asset) | Consistent, discoverable entry point matching the existing tab pattern                                   | Plan   |
| Validation UX           | Inline per-field errors, Save disabled until all valid                   | Satisfies FR-001's format-validation guardrail with fast feedback                                        | Plan   |
| DB columns              | Nullable + CHECK constraints (not `NOT NULL`)                            | Lets a profile row exist partially-filled between signup and first save; app layer enforces completeness | Plan   |

## Scope

**In scope:** profiles schema migration (4 new fields + insert policy), typed data layer (`use-profile` hook), the profile form screen, tab navigation wiring.

**Out of scope:** training plan generation/calendar (S-03), logging training sessions (S-04), a separate read-only profile view, full F-01 tooling rollout (CI push, staging), social/comparison features, custom icon asset design.

## Architecture / Approach

Three independently-verifiable phases: (1) SQL migrations authored by the agent, applied by the human via `supabase db pull`/`db push` (keeps credentials out of agent hands); (2) a typed `ProfileRow` shape + `use-profile` hook mirroring `use-auth.tsx`, sitting on top of the existing `src/lib/supabase.ts` client; (3) the form screen itself (`@expo/ui` `Picker` for level/goal, a native/web-split `RaceDateField` for the date, inline validation) plus tab wiring in `app-tabs.tsx`/`app-tabs.web.tsx`.

## Phases at a Glance

| Phase                      | What it delivers                                                       | Key risk                                                                                           |
| -------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1. Supabase schema as code | Migration files + applied schema change (4 new columns, insert policy) | Missing RLS insert policy silently blocks every save (`42501`) if not caught during Phase 1 review |
| 2. Profile data layer      | `ProfileRow` types + `use-profile` hook (get/upsert)                   | None significant — thin wrapper over Supabase client                                               |
| 3. Profile screen UI       | Form screen + Profile tab in both native and web layouts               | Web has no drop-in date picker — needs a genuine platform-split component, not a shared one        |

**Prerequisites:** a Supabase project reference and CLI access for the human to run `supabase login`/`link`/`db pull`/`db push` in Phase 1.
**Estimated effort:** ~1 solo session across 3 phases, in line with the project's 1-week/after-hours MVP timeline.

## Open Risks & Assumptions

- The exact current schema of `profiles` beyond `id` is assumed to be nothing more per `deploy-plan.md`; Phase 1's `supabase db pull` step is the actual source of truth and may surface something undocumented (e.g. an existing insert policy), which the new-fields migration must account for.
- The 300 km/week mileage ceiling and the 7-day race-date lead time are reasonable guardrail defaults, not values specified in the PRD — may need tuning once real usage patterns are observed.

## Success Criteria (Summary)

- A user can enter all 4 profile fields, save, and see them pre-filled on return — with invalid values (mileage out of range, race date too soon) blocked by inline validation before they ever reach the database.
- The `profiles` schema change is fully captured in versioned migration files in the repo, not just a manual Supabase Studio edit.
- RLS continues to isolate each user's profile data from other users.
