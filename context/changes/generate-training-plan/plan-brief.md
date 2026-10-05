# Generate Training Plan — Plan Brief

> Full plan: `context/changes/generate-training-plan/plan.md`

## What & Why

Let a user with a complete profile generate a weekly-progression training plan toward their race goal, see an immediate summary, and view the full schedule as a week-grouped calendar (FR-002, FR-006, US-01). This is the product's north-star flow and resolves the roadmap's previously-blocking open question: the exact per-level weekly mileage-increase percentage.

## Starting Point

`profiles` already has all four inputs this plan needs (mileage, level, goal, race date), via `S-02`'s `use-profile` hook. No training-plan/session schema, algorithm, or UI exists yet — this change builds all of it from scratch, following the manual-SQL-migration convention already established for `profiles`.

## Desired End State

A user taps "Generate my training plan" on the Home tab and immediately sees a summary (duration, starting/peak weekly distance, race date, goal-reached status). The Calendar tab shows every week with its dated sessions. Regenerating (e.g. after a profile edit) replaces the plan outright. A plan is always produced, even for a very tight race-date horizon or a goal already met.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) | Source |
| --- | --- | --- | --- |
| Weekly increase % | 5% (beginner) / 10% (intermediate) / 15% (advanced) | Matches common running-coach heuristics, scaled by injury-risk tolerance | Plan |
| Sessions/week | 3 / 4 / 5 by level | Mirrors real training-volume differences across experience levels | Plan |
| Race-too-close shortfall | Best-effort, cap the safe % — plan may fall short of goal distance | Never skips generating a plan without ever prescribing an unsafe jump | Plan |
| Zero/already-met mileage | Week 1 = literal entered value; flat/maintain if already ≥ goal | Profile validation already guarantees non-negative input, no special-casing needed | Plan |
| Data shape | Relational `training_plans` + `training_sessions` tables | Next roadmap slice (S-04, session logging) needs to address one session by id | Plan |
| Regenerate behavior | Replaces the existing plan outright | Simple mental model; rescheduling (FR-003) is already out of scope for MVP | Plan |
| Summary content | Weeks, starting/peak weekly km, race date, week-1 preview | Satisfies US-01's "summary visible immediately" acceptance criterion | Plan |
| Calendar UI | Custom week-grouped list, no new dependency | Fits the 1-week/after-hours timeline and Expo Go deploy target | Plan |
| Day-of-week scheduling | Fixed weekday pattern per level (no new input) | Satisfies the "trainings show their day" acceptance criterion without scope growth | Plan |
| Algorithm testing | Add Vitest, scoped only to the progression function | Highest-risk pure logic in this slice; AGENTS.md requires asking before assuming a runner | Plan |
| Priority if time runs short | Core generate + summary + list are must-have; visual polish is cuttable | Keeps the full guardrail-critical US-01 flow intact under the tight timeline | Plan |

## Scope

**In scope:**
- `training_plans` + `training_sessions` Supabase schema with RLS
- Pure progression algorithm with Vitest coverage
- `use-training-plan` data layer hook (generate/regenerate/fetch)
- Home screen summary + Generate/Regenerate action
- New Calendar tab (week-grouped session list)

**Out of scope:**
- Taper/periodization, user-chosen training days/frequency
- Missed-session rescheduling (FR-003) and session logging (FR-004) — both S-04
- Plan history/versioning, calendar-grid library, social/comparison features
- Project-wide test runner rollout

## Architecture / Approach

Profile data → pure `generateTrainingPlan()` function (weekly distances + dated sessions) → `use-training-plan` hook persists the result as one `training_plans` row + many `training_sessions` rows → Home (summary) and Calendar (full list) both read from the same hook.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Training plan data model | `training_plans`/`training_sessions` tables + RLS | Repeating the insert/delete-policy gap from `profile-data-entry` |
| 2. Progression algorithm | Pure function + Vitest tests | Zero-mileage geometric-growth stall; race-too-close shortfall math |
| 3. Training plan data layer | `use-training-plan` hook | Regenerate must fully replace, not merge, old data |
| 4. Summary screen and calendar | Home summary + Calendar tab + nav wiring | Guardrail must hold even for incomplete-profile / shortfall cases |

**Prerequisites:** S-02 (`profile-data-entry`) profile fields must be live in Supabase (Phase 1 of that change is done; full manual verification pending but data layer is already implemented).
**Estimated effort:** ~2-4 sessions across 4 phases.

## Open Risks & Assumptions

- The 5%/10%/15% progression percentages are a reasonable default grounded in common running-coach heuristics, not a validated coaching source — may need tuning after real user feedback.
- Fixed weekday patterns (e.g. beginner: Tue/Thu/Sat) are the same for every user in this slice; no per-user day preference yet.

## Success Criteria (Summary)

- A user with a complete profile can always generate a plan — never a blank/failed state, even at the edges (0 km, goal already met, tight race date)
- The summary and calendar always show consistent data for the same generated plan
- Regenerating cleanly replaces the previous plan everywhere it's displayed
