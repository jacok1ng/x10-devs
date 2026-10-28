# Critical-Path Test Coverage (Risk #2) Implementation Plan

## Overview

Close the two boundary-matrix gaps `research.md` found in `generateTrainingPlan()`'s
test coverage (risk #2 from `context/foundation/test-plan.md`): the DB's own
minimum race-horizon (7 days → a 1-week plan) and a negative/zero day-gap
(`startDate` after `raceDate`) are not currently pinned by any test. Risk #1
(RLS cross-account leak) stays deferred per the existing `change.md` decision —
out of scope here, no infra required for this change.

## Current State Analysis

- `generateTrainingPlan()` ([src/lib/training-plan-generator.ts:33-79](../../../src/lib/training-plan-generator.ts)) is a pure function: `weeks = Math.max(1, Math.floor((raceDay - startDay) / 7))`, then a week-over-week growth loop floored at 1 km/week, capped at `goalDistanceKm`, with a flat "maintaining" branch when `currentMileageKm >= goalDistanceKm`.
- The existing suite ([src/lib/training-plan-generator.test.ts](../../../src/lib/training-plan-generator.test.ts)) has 7 tests, all using horizons of 2+ weeks. None exercises the DB's literal minimum (`race_date >= current_date + 7 days`, [supabase/migrations/20260928120500_add_profile_fields.sql:11](../../../supabase/migrations/20260928120500_add_profile_fields.sql)) or a horizon of 0/negative days.
- `Math.max(1, Math.floor(negative / 7))` means a negative/zero gap still clamps `weeks` to `1` — the function never throws or returns an invalid week count, but this is currently **unverified by any test**, only inferred by reading the formula.
- Vitest is already wired (`vitest.config.ts`) and scoped to this one file — no new tooling needed.

## Desired End State

The test file asserts, with values derived from the PRD's progression rule and
the DB's own minimum-horizon constraint (not from re-running the function),
that:

1. A race date exactly 7 days out produces exactly a 1-week plan with the
   correct session count and no distance exceeding the single safe growth step.
2. A `startDate` on or after `raceDate` (a state the DB should prevent but the
   generator does not itself guard) still returns a well-formed plan — `weeks
   > = 1`, no negative/NaN distances — pinning current defensive behavior
   > instead of leaving it an unverified assumption.

Verification: `npm run test` (Vitest) passes, including the two new cases;
`npm run typecheck` and `npm run lint` stay clean.

## What We're NOT Doing

- No RLS/integration test for risk #1 — explicitly deferred (see `change.md`).
- No e2e, no local Supabase/Docker stack, no new test runner.
- No fix to `generateTrainingPlan()` itself — if the negative-gap test reveals
  behavior that looks wrong, the test documents current behavior and that is
  flagged, not silently patched (oracle problem: don't let a bug become the
  expected value).
- No full cross-product matrix of every (level × mileage × goal × horizon)
  combination — the existing 7 tests already cover representative points per
  level; this change adds only the two boundary cases research named as gaps.

## Implementation Approach

Two phases, both editing the single existing test file — no environment setup
phase needed since Vitest + the pure-function harness already exist.

## Phase 1: Minimum-horizon boundary test

### Overview

Pin the 1-week plan shape at the DB's exact minimum horizon, per experience level.

### Changes Required:

**File**: `src/lib/training-plan-generator.test.ts`

Add a parametrized test (`it.each` over the three experience levels) using
`raceDate = dateAfterDays(7)` (the DB's literal minimum):

- `plan.weeks` is `1`.
- `plan.sessions.length` equals `SESSIONS_PER_WEEK[level]` minus any session
  that would land on/after `raceDay` (mirror the existing "places sessions on
  configured weekdays" test's trimming logic, don't hardcode a count that
  could silently drift).
- `plan.peakWeeklyKm` does not exceed `startingWeeklyKm * (1 + WEEKLY_INCREASE_PCT[level])` (the single safe growth-step ceiling, same assertion shape as the existing "reports a shortfall" test).
- No session has `distanceKm <= 0`.

### Success Criteria:

- [ ] `npm run test` passes with the new `it.each` block green
- [ ] Test fails if `weeks` clamps incorrectly (verified by temporarily reading, not editing, the off-by-one boundary — confirm red/green manually during implementation)

## Phase 2: Negative/zero day-gap defensive test

### Overview

Pin the generator's behavior when `startDate` is on/after `raceDate` — a state
the DB constraint should prevent, but the pure function has no internal guard
for.

### Changes Required:

**File**: `src/lib/training-plan-generator.test.ts`

Add one test with `raceDate` equal to `START_DATE` (zero-day gap) and one with
`raceDate` one day **before** `START_DATE` (negative gap):

- `plan.weeks >= 1` (never `0` or negative).
- Every `session.distanceKm` is a finite number `> 0` (guards against `NaN`
  from a malformed week count reaching the distance math) — or `plan.sessions`
  is empty if no weekday falls before `raceDay`, whichever the generator
  actually does; assert whichever is true, don't assume.
- Document the assertion with a one-line comment noting this pins current
  defensive behavior for a state the DB should already reject — so a future
  reader doesn't mistake it for an intentionally-designed feature.

### Success Criteria:

- [ ] `npm run test` passes with both new cases green
- [ ] If either assertion reveals `NaN`/negative output, stop and flag it in
      this plan's Progress section as a found-but-not-fixed issue — do not
      silently adjust the assertion to match broken output (oracle problem)

## Phase 3: Close out the rollout-phase bookkeeping

### Overview

Reflect that Phase 1 of `context/foundation/test-plan.md` shipped (risk #2
only; risk #1 remains open for a future phase).

### Changes Required:

- `context/foundation/test-plan.md` §6.1: replace "TBD — see §3 Phase 1" with
  a one-line pointer to this test file and the boundary-case pattern.
- `context/foundation/test-plan.md` §3: update Phase 1's Status to reflect
  risk #2 shipped / risk #1 still deferred (don't mark the whole phase "done"
  since #1 isn't covered).

### Success Criteria:

- [ ] `test-plan.md` §6.1 and §3 reflect the real shipped state

## Progress

- **Phase 1 (minimum-horizon boundary test)** — done. Added an `it.each` over
  all three experience levels at the DB's literal 7-day minimum horizon in
  `src/lib/training-plan-generator.test.ts`. All three levels produce exactly
  a 1-week plan, session count equals `SESSIONS_PER_WEEK[level]` (no session
  is trimmed at this horizon — confirmed by reading the skip condition, not
  assumed), and no growth is applied (0 growth steps when `weeks === 1`).
- **Phase 2 (negative/zero day-gap test)** — done. Added an `it.each` for a
  zero-day and a negative one-day gap. Confirmed (not assumed): `weeks`
  clamps to `1`, `peakWeeklyKm` stays finite and non-negative
  (`currentMileageKm` itself, no growth loop runs), and `sessions` ends up
  empty (every weekday's session date lands on/after `raceDay`, so all are
  trimmed). No bug found — behavior is well-formed, just undocumented until
  now; nothing was patched in the implementation.
- **Phase 3 (bookkeeping)** — done. Updated `test-plan.md` §6.1 and §3's
  Phase 1 status row to reflect risk #2 shipped and risk #1 still deferred.
- Verification: `npm run test` — 12/12 passing (7 pre-existing + 5 new).
- Risk #1 (RLS cross-account leak) remains **not covered** by this change —
  tracked as a separate future phase per the existing deferral decision in
  `change.md`.
