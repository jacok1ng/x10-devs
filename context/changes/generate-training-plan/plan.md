# Generate Training Plan Implementation Plan

## Overview

Give a logged-in user with a complete profile (FR-001 fields, S-02) a way to generate a weekly-progression training plan toward their race goal, see an immediate summary, and view the full schedule as a week-grouped calendar list (FR-002, FR-006, US-01, roadmap slice S-03 — the product's north-star flow). This also resolves the roadmap's blocking open question: the exact per-level weekly mileage-increase percentage.

## Current State Analysis

- `profiles` already has the four FR-001 inputs this plan consumes: `experience_level` (`beginner`/`intermediate`/`advanced`), `current_mileage_km`, `goal_type`/`goal_distance_km`, `race_date` ([src/types/profile.ts](../../../src/types/profile.ts), [src/hooks/use-profile.ts](../../../src/hooks/use-profile.ts)). `race_date` is already constrained to `>= current_date + 7 days` at the DB level, guaranteeing at least a 1-week planning horizon.
- No training-plan/session schema, data layer, or UI exists yet — this slice owns all of it.
- The `profile-data-entry` migration convention (hand-authored SQL file in `supabase/migrations/`, applied by pasting into the Supabase Dashboard SQL Editor — no CLI) is the established pattern to follow ([supabase/migrations/20260928120500_add_profile_fields.sql](../../../supabase/migrations/20260928120500_add_profile_fields.sql)).
- That same migration's first attempt shipped without an `insert` RLS policy, which broke the first save until patched — see "Critical Implementation Details" below for the equivalent risk on these new tables.
- `src/app/(app)/index.tsx` (Home tab) is still unmodified Expo starter boilerplate — the natural home for the plan summary + "Generate" CTA (US-01: summary visible immediately, no extra navigation).
- `src/app/(app)/explore.tsx` is also mostly starter boilerplate (sign-out action lives there); untouched by this plan.
- No calendar UI library exists in `package.json`, and no test runner is configured anywhere in the repo (`AGENTS.md`: "ask before assuming Jest/Vitest defaults are present").
- Tab navigation pattern: [src/components/app-tabs.tsx](../../../src/components/app-tabs.tsx) (native, `NativeTabs.Trigger`) / [app-tabs.web.tsx](../../../src/components/app-tabs.web.tsx) (web, `TabTrigger`/`TabButton`) — both already extended once for the "Profile" tab, same mechanism applies here.

### Key Discoveries:

- PRD `## Business Logic` states the weekly increase is "procent zależny od poziomu doświadczenia... dążąc do celu [goal_distance_km] na dzień zawodów [race_date]" — so the progression's asymptote is literally `goal_distance_km`, not a separately-derived "peak mileage" figure. This directly resolves what "the goal" means for the algorithm without introducing a new undefined term.
- `useProfile()` / `useAuth()` establish the hook shape to mirror: state + plain async functions, no context provider needed unless multiple unrelated screens consume it (they do here: Home + Calendar both need plan state, so — unlike `use-profile.ts` — this hook's result should be safely callable from both without duplicate fetches; see Phase 3).

## Desired End State

A user with a complete profile taps "Generate my training plan" on the Home tab and immediately sees a summary (duration in weeks, starting vs. peak weekly distance, race date, whether the goal distance is fully reached) plus a preview of week 1. The Calendar tab shows every week as a group, each with its sessions (date, weekday, distance). Regenerating (e.g. after editing the profile) replaces the plan outright. The plan is never withheld — even a very tight race-date horizon or an already-met goal produces a valid, safe plan.

Verification: `npm run typecheck`, `npm run lint`, and `npm run test` (new) pass; the migration is applied to the live Supabase project (human-run); manual walkthrough in Expo Go and web confirms generate → summary → calendar → regenerate (see per-phase Success Criteria).

## What We're NOT Doing

- No taper/periodization beyond the flat weekly-% increase and fixed weekday pattern — no reduced "race week," no rest-day theory.
- No user-chosen training days or frequency — fixed by experience level (3/4/5 sessions/week), per the confirmed decision.
- No rescheduling of missed sessions (FR-003) or logging completed sessions/tempo (FR-004) — both are S-04, a separate roadmap slice.
- No plan history/versioning — regenerating deletes and replaces the existing plan (confirmed decision).
- No calendar-grid UI library — the "calendar" is a themed, week-grouped list, not a literal month grid (confirmed decision).
- No social/comparison features (PRD secondary success criterion, no FR attached, no roadmap slice yet).
- No project-wide test runner rollout — Vitest is scoped to the progression algorithm only, not component/UI tests.

## Implementation Approach

Four phases in dependency order: (1) the Supabase schema for plans/sessions, mirroring the established manual-migration convention; (2) the progression algorithm as a pure, dependency-free function — the highest-risk piece of this slice — covered by new Vitest unit tests before anything touches Supabase or UI; (3) a `use-training-plan` data layer hook that calls the algorithm and persists its output; (4) the Home summary screen, a new Calendar tab, and tab-navigation wiring.

## Critical Implementation Details

- **Zero/near-zero starting mileage would stall geometric growth.** A pure `currentMileageKm * (1 + pct)^week` formula never grows once `currentMileageKm` is `0` (0 × anything is still 0), even though the DB allows `current_mileage_km = 0`. Week 1 still displays the user's literal entered value (confirmed decision — no hidden starting floor), but each week-over-week **growth step** uses `max(previousWeek * pct, 1.0 km)` so a plan starting at 0 still progresses instead of staying flat forever. This is a growth-step floor, not a starting-value floor, so it doesn't reintroduce the "minimum starting floor" option the decision explicitly rejected.
- **RLS delete policies are required on both tables, not just the parent.** Regeneration deletes the old `training_plans` row (cascading to `training_sessions` via `on delete cascade`), but PostgREST issues that cascade under the authenticated user's role — Postgres still evaluates `training_sessions`' own `DELETE` policy for the cascaded rows. Skipping it reproduces the exact insert-policy gap that broke `profile-data-entry`'s first save.
- **Plan weeks start on the next Monday on/after generation**, not the literal generation date, so week boundaries are clean 7-day blocks. The final week is truncated to sessions whose date falls strictly before `race_date`, so no training is ever scheduled on or after race day itself.

## Phase 1: Training plan data model

### Overview

Add `training_plans` (one row per user, replaced on regenerate) and `training_sessions` (one row per scheduled run) with RLS, via a hand-authored migration applied through the Supabase Dashboard SQL Editor — same convention as `profile-data-entry`.

### Changes Required:

#### 1. Training plan schema migration

**File**: `supabase/migrations/20261005090000_add_training_plan_schema.sql`

**Intent**: Persist a generated plan's parameters and its individual sessions, scoped per user, so Phase 3 can read/write them and a future slice (S-04) can attach logged data to a specific session by id.

**Contract**:

- `training_plans`: `id uuid primary key default gen_random_uuid()`, `user_id uuid not null unique references auth.users(id) on delete cascade` (unique enforces "one plan per user," supporting replace-on-regenerate), `created_at timestamptz not null default now()`, `experience_level text not null check (... in ('beginner','intermediate','advanced'))`, `goal_type text not null check (... in ('5k','10k','half_marathon','marathon','custom'))`, `goal_distance_km numeric not null check (goal_distance_km > 0)`, `race_date date not null`, `weekly_increase_pct numeric not null check (weekly_increase_pct > 0)`, `sessions_per_week integer not null check (sessions_per_week > 0)`, `starting_weekly_km numeric not null check (starting_weekly_km >= 0)`, `peak_weekly_km numeric not null check (peak_weekly_km >= 0)`, `reached_goal boolean not null`.
- `training_sessions`: `id uuid primary key default gen_random_uuid()`, `plan_id uuid not null references training_plans(id) on delete cascade`, `user_id uuid not null references auth.users(id) on delete cascade` (denormalized owner column, mirrors `profiles`' single-column RLS pattern), `week_number integer not null check (week_number > 0)`, `session_date date not null`, `distance_km numeric not null check (distance_km >= 0)`.
- RLS enabled on both tables; `select`/`insert`/`update`/`delete` policies on each restricted to `auth.uid() = user_id`, each wrapped in the same `pg_policies`-existence guard used in the profile-fields migration so re-running is a no-op.

### Success Criteria:

#### Automated Verification:

- `supabase/migrations/20261005090000_add_training_plan_schema.sql` exists in the repo
- `npm run typecheck` passes (unaffected by this phase)
- `npm run lint` passes

#### Manual Verification:

- You paste the migration SQL into the Supabase Dashboard SQL Editor and run it
- Dashboard (Table Editor) confirms both tables exist with the documented columns; Authentication → Policies confirms `select`/`insert`/`update`/`delete` policies on both tables restricted to `auth.uid() = user_id`

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Progression algorithm

### Overview

A pure, Supabase-free function that turns profile inputs into a full set of weekly distances and dated sessions, plus the constants it depends on. Covered by new Vitest unit tests before any data-layer or UI work begins.

### Changes Required:

#### 1. Training plan types and level constants

**File**: `src/types/training-plan.ts`

**Intent**: Single typed source of truth for the plan/session shapes and the per-level constants the algorithm and UI both need.

**Contract**:

```ts
export const WEEKLY_INCREASE_PCT: Record<ExperienceLevel, number> = {
  beginner: 0.05,
  intermediate: 0.1,
  advanced: 0.15,
}

export const SESSIONS_PER_WEEK: Record<ExperienceLevel, number> = {
  beginner: 3,
  intermediate: 4,
  advanced: 5,
}

// 0 = Monday ... 6 = Sunday
export const WEEKDAY_PATTERN: Record<ExperienceLevel, number[]> = {
  beginner: [1, 3, 5],
  intermediate: [0, 2, 4, 6],
  advanced: [0, 1, 3, 4, 6],
}
```

Also exports `TrainingPlanRow` (mirrors the Phase 1 `training_plans` columns) and `TrainingSessionRow` (mirrors `training_sessions`).

#### 2. Progression algorithm

**File**: `src/lib/training-plan-generator.ts`

**Intent**: Compute the full plan — weekly distances, reached-goal flag, and dated sessions — from profile inputs and a plan start date. This is the slice's highest-risk, most load-bearing piece of logic, so its signature is a contract the data layer (Phase 3) depends on exactly as written.

**Contract**:

```ts
type GeneratePlanInput = {
  currentMileageKm: number
  experienceLevel: ExperienceLevel
  goalDistanceKm: number
  raceDate: string // ISO date
  startDate: string // ISO date; the Monday the plan begins
}

type GeneratedPlan = {
  weeks: number
  startingWeeklyKm: number
  peakWeeklyKm: number
  reachedGoal: boolean
  sessions: { weekNumber: number; date: string; distanceKm: number }[]
}

export function generateTrainingPlan(input: GeneratePlanInput): GeneratedPlan
```

Per-week distance: if `currentMileageKm >= goalDistanceKm`, every week stays flat at `currentMileageKm` (`reachedGoal = true` immediately — maintain, not increase). Otherwise each week's distance is `previousWeek + max(previousWeek * WEEKLY_INCREASE_PCT[level], 1.0)`, capped at `goalDistanceKm` (this cap is what makes a too-tight race-date horizon a "best-effort, capped" shortfall rather than an unsafe jump). `weeks` is the number of 7-day blocks from `startDate` to `raceDate` (minimum 1, guaranteed by the profile's `race_date >= +7 days` constraint). Each week's distance is split evenly across `SESSIONS_PER_WEEK[level]` sessions placed on `WEEKDAY_PATTERN[level]`, rounded to 1 decimal; any session date landing on or after `raceDate` is dropped from the final week.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes
- `vitest` is added as a devDependency with a `test` script (`vitest run`) and a root `vitest.config.ts` resolving the `@/*` alias
- `npm run test` passes, covering at minimum: a standard beginner/intermediate/advanced case each reaching goal in time; a too-tight race-date horizon (shortfall, `reachedGoal === false`, capped not exceeded); `currentMileageKm` already `>= goalDistanceKm` (flat maintenance plan); `currentMileageKm === 0` (confirms the growth-step floor produces increasing, non-zero weeks)

---

## Phase 3: Training plan data layer

### Overview

A `use-training-plan` hook that reads the current profile, calls the Phase 2 algorithm, and persists/fetches the result via Supabase — the single place Home and Calendar both read plan state from.

### Changes Required:

#### 1. `use-training-plan` hook

**File**: `src/hooks/use-training-plan.ts`

**Intent**: Fetch the signed-in user's current plan + sessions on mount, and expose a single `generatePlan` action that (re)computes and (re)persists the plan — covering both first-generation and regenerate-replaces in one code path, per the confirmed decision that regeneration always replaces.

**Contract**: `useTrainingPlan()` returns `{ plan: TrainingPlanRow | null, sessions: TrainingSessionRow[], isLoading: boolean, error: string | null, generatePlan: () => Promise<{ error: string | null }> }`. Reads `session` from `useAuth()` and the row from `useProfile()` for inputs; `generatePlan` returns an error (no Supabase call made) if any of the four FR-001 profile fields is missing — this is the slice's concrete instance of the "never produce no plan" guardrail not applying to an incomplete profile, since profile completion is S-02's own gate. Otherwise it calls `generateTrainingPlan(...)`, deletes the existing `training_plans` row for the user if present (cascades to old sessions), inserts the new `training_plans` row, bulk-inserts the returned sessions, and updates local state.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes
- `src/hooks/use-training-plan.ts` exists and exports the documented shape

---

## Phase 4: Summary screen and calendar

### Overview

Replace the Home tab's starter boilerplate with the plan summary + "Generate"/"Regenerate" action, add a new Calendar tab showing the week-grouped session list, and wire both tab-navigation files.

### Changes Required:

#### 1. Home screen as plan summary

**File**: `src/app/(app)/index.tsx`

**Intent**: Satisfy US-01's acceptance criterion that the summary is visible immediately with no extra navigation. Replaces the unmodified Expo starter content entirely, since this is the app's actual main screen once a plan exists.

**Contract**: Uses `useTrainingPlan()`. If `plan` is `null`: shows a "Generate my training plan" button (disabled with an inline hint if the profile is incomplete, per Phase 3's guardrail-exemption case). If `plan` exists: shows weeks count, starting vs. peak weekly km, race date, a "didn't fully reach your goal distance" note when `reached_goal` is `false`, a preview of week 1's sessions, and a "Regenerate" button. Follows `sign-in.tsx`'s `ThemedView type="backgroundElement"` card styling and `Spacing` tokens.

#### 2. Calendar screen

**File**: `src/app/(app)/calendar.tsx`

**Intent**: FR-006 — full session detail (date/day, distance) grouped by week, reachable from its own tab.

**Contract**: Uses `useTrainingPlan()`. Renders an empty-state message when `plan` is `null` (pointing back to Home to generate one — the guardrail never fires here since there's simply nothing to show yet, not a withheld plan). Otherwise groups `sessions` by `week_number`, each group showing its sessions ordered by date with weekday name and `distance_km`.

#### 3. Tab navigation wiring

**Files**: `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`

**Intent**: Make the Calendar screen reachable via its own tab, consistent with the existing Home/Explore/Profile tabs.

**Contract**: `app-tabs.tsx` adds a `<NativeTabs.Trigger name="calendar">` with `<NativeTabs.Trigger.Icon sf="calendar" md="event" />` (no new image asset, matching the Profile tab's SF/Material-symbol approach). `app-tabs.web.tsx` adds a matching `<TabTrigger name="calendar" href="/calendar" asChild><TabButton>Calendar</TabButton></TabTrigger>`.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes
- `src/app/(app)/calendar.tsx` exists; both tab-layout files include a "Calendar" tab trigger

#### Manual Verification:

- On iOS/Android (Expo Go) and web: with a complete profile and no existing plan, Home shows the Generate button; tapping it shows the summary immediately
- The Calendar tab shows every week with its sessions' correct dates/weekdays/distances, matching the generated plan
- Regenerating (after editing the profile) replaces the summary and calendar content with the new plan
- With an incomplete profile, the Generate button is disabled with an inline hint instead of silently failing

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful.

---

## Testing Strategy

### Unit Tests:

- `src/lib/training-plan-generator.test.ts` (Vitest) — the scenarios listed in Phase 2's Success Criteria are the required minimum; add further boundary cases (e.g. a race date exactly 7 days out) if discovered during implementation.

### Manual Testing Steps:

1. Sign in with a complete profile, no existing plan; confirm Home shows the Generate CTA, and generating shows the summary immediately with no extra navigation.
2. Open the Calendar tab; confirm every week and session (date, weekday, distance) matches the summary's stated duration and peak distance.
3. Edit the profile (e.g. change race date) and regenerate; confirm both Home and Calendar reflect the new plan, not a merge of old and new.
4. Set a race date near the 7-day minimum with a large goal distance; confirm the plan still generates (shortfall case) and the summary communicates the goal wasn't fully reached.
5. Set `current_mileage_km` to 0; confirm the plan still shows increasing (not flat-zero) weekly distances.

## Migration Notes

New tables only — no existing data to backfill. Applied the same way as `profile-data-entry`'s migration: paste into the Supabase Dashboard SQL Editor, no CLI.

## References

- PRD: [context/foundation/prd.md](../../foundation/prd.md) (FR-002, FR-006, US-01, `## Business Logic`)
- Roadmap: [context/foundation/roadmap.md](../../foundation/roadmap.md) (S-03, resolves Open Roadmap Question #1)
- Profile schema/hook this plan consumes: [src/types/profile.ts](../../../src/types/profile.ts), [src/hooks/use-profile.ts](../../../src/hooks/use-profile.ts)
- Migration convention to follow: [supabase/migrations/20260928120500_add_profile_fields.sql](../../../supabase/migrations/20260928120500_add_profile_fields.sql)
- Auth/session pattern: [src/hooks/use-auth.tsx](../../../src/hooks/use-auth.tsx)
- Form/card UI pattern: [src/app/sign-in.tsx](../../../src/app/sign-in.tsx)
- Tab navigation: [src/components/app-tabs.tsx](../../../src/components/app-tabs.tsx), [src/components/app-tabs.web.tsx](../../../src/components/app-tabs.web.tsx)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Training plan data model

#### Automated

- [x] 1.1 `supabase/migrations/20261005090000_add_training_plan_schema.sql` exists in the repo — 6db96f0
- [x] 1.2 `npm run typecheck` passes — 6db96f0
- [x] 1.3 `npm run lint` passes — 6db96f0

#### Manual

- [x] 1.4 Migration SQL run directly in the Supabase Dashboard SQL Editor — 6db96f0
- [x] 1.5 Dashboard confirms both tables and all RLS policies — 6db96f0

### Phase 2: Progression algorithm

#### Automated

- [x] 2.1 `npm run typecheck` passes — 4487cd6
- [x] 2.2 `npm run lint` passes — 4487cd6
- [x] 2.3 `vitest` devDependency, `test` script, and `vitest.config.ts` exist — 4487cd6
- [x] 2.4 `npm run test` passes with the documented minimum scenario coverage — 4487cd6

### Phase 3: Training plan data layer

#### Automated

- [x] 3.1 `npm run typecheck` passes — 7b3b7c2
- [x] 3.2 `npm run lint` passes — 7b3b7c2
- [x] 3.3 `src/hooks/use-training-plan.ts` exists and exports the documented shape — 7b3b7c2

### Phase 4: Summary screen and calendar

#### Automated

- [x] 4.1 `npm run typecheck` passes
- [x] 4.2 `npm run lint` passes
- [x] 4.3 `src/app/(app)/calendar.tsx` exists; both tab-layout files include a "Calendar" tab trigger

#### Manual

- [ ] 4.4 Generate CTA → immediate summary works on iOS/Android and web
- [ ] 4.5 Calendar tab shows all weeks/sessions matching the summary
- [ ] 4.6 Regenerate replaces both summary and calendar content
- [ ] 4.7 Tight race-date horizon still generates a plan (shortfall communicated)
- [ ] 4.8 Incomplete profile disables Generate with an inline hint
