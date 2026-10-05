# Log Training Session Implementation Plan

## Overview

Let a user confirm a scheduled training session with optional data (pace/tempo, notes) directly from the Calendar tab (FR-004, roadmap slice S-04). This is purely a logging/confirmation action — it does not reschedule the plan or mark sessions as missed (FR-003), which is explicitly parked, nice-to-have scope outside this slice.

## Current State Analysis

- `training_sessions` (created by `generate-training-plan`'s migration, already applied to Supabase) has `id`, `plan_id`, `user_id`, `week_number`, `session_date`, `distance_km` — RLS already enables `select`/`insert`/`update`/`delete` restricted to `auth.uid() = user_id`, so this slice needs no new RLS policies, only new nullable columns.
- `src/app/(app)/calendar.tsx`'s `SessionRow` is a plain, non-interactive row ([src/app/(app)/calendar.tsx](<../../../src/app/(app)/calendar.tsx>)) — it needs to become tappable/expandable to host the confirm action.
- `src/hooks/use-training-plan.ts` already fetches and holds `sessions` in local state ([src/hooks/use-training-plan.ts](../../../src/hooks/use-training-plan.ts)) — the natural place to add a `confirmSession` action that updates both Supabase and local state, without a second fetch/hook.
- The only existing expand-in-place UI pattern in this codebase is `src/components/ui/collapsible.tsx` (local `useState` + conditional render, no modal/bottom-sheet library) — this slice follows that same shape rather than introducing a new UI primitive or dependency.
- PRD's own socratic note on FR-004 already settles that optional fields can be left empty when confirming — "pola są opcjonalne, można zatwierdzić bez ich wypełniania."

### Key Discoveries:

- FR-003 (mark a session as not-done, optionally with a reason, to reschedule the remaining plan) is a **different, nice-to-have** requirement, explicitly listed under `## Parked` in `context/foundation/roadmap.md` and not part of S-04's PRD refs (`FR-004` only). This slice's "confirm" action never marks a session as missed or triggers any reschedule.
- `generate-training-plan`'s "regenerate replaces" decision (full plan replacement, no history) sets the precedent this slice follows for session logs too: re-confirming overwrites, no edit history table.

## Desired End State

From the Calendar tab, a user taps any session to expand it in place, optionally types a pace/tempo string and/or notes, and taps Confirm. The session now shows a "Confirmed" indicator in its collapsed row. Tapping an already-confirmed session re-opens it pre-filled with its stored tempo/notes; saving again overwrites the previous values. Confirming a session never alters the plan's schedule, distances, or any other session.

Verification: `npm run typecheck` and `npm run lint` pass; the migration is applied to the live Supabase project (human-run); manual walkthrough in Expo Go and web confirms confirm/re-confirm/empty-fields behavior (see per-phase Success Criteria).

## What We're NOT Doing

- No "mark as not done" / missed-session flow or any plan rescheduling (FR-003) — parked, nice-to-have, separate from this slice's FR-004 scope.
- No `actual_distance_km` tracking separate from the session's planned `distance_km`.
- No edit history or audit trail of previous tempo/notes values — re-confirming overwrites (confirmed decision).
- No date-based restriction on which sessions can be confirmed — any session, any time (confirmed decision).
- No new UI dependency (modal/bottom-sheet library) — pure extension of the existing expand-in-place pattern.
- No new automated tests — this slice has no non-trivial logic to protect (free-text fields + a single Supabase update); `npm run typecheck`/`npm run lint` are the only automated gates, consistent with not expanding the single-purpose Vitest setup introduced for the progression algorithm.

## Implementation Approach

Three phases in dependency order: (1) add the three nullable log columns to `training_sessions` via a hand-authored migration (same Dashboard-paste convention as prior changes, no new RLS needed); (2) extend `use-training-plan`'s existing hook with a `confirmSession` action; (3) make Calendar's session rows expandable with the confirm form and a confirmed-state indicator.

## Phase 1: Session log columns

### Overview

Add the three nullable columns `training_sessions` needs to record a confirmed session's optional data, reusing the table's existing RLS policies.

### Changes Required:

#### 1. Session log fields migration

**File**: `supabase/migrations/20261005100000_add_session_log_fields.sql`

**Intent**: Persist a session's confirmation state and its optional tempo/notes, without touching RLS (the existing `update`/`select` policies on `training_sessions` already restrict access to `auth.uid() = user_id`).

**Contract**: `alter table training_sessions add column completed_at timestamptz` (null = not yet confirmed; set to the confirmation time), `add column tempo text` (free-text pace string, e.g. `"5:30"`, no format validation), `add column notes text`. All three nullable, no defaults, no new constraints, no RLS changes.

### Success Criteria:

#### Automated Verification:

- `supabase/migrations/20261005100000_add_session_log_fields.sql` exists in the repo
- `npm run typecheck` passes
- `npm run lint` passes

#### Manual Verification:

- You paste the migration SQL into the Supabase Dashboard SQL Editor and run it
- Dashboard (Table Editor) confirms `training_sessions` now has the 3 new nullable columns

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Confirm-session data layer

### Overview

Extend the existing `use-training-plan` hook with a `confirmSession` action, so Calendar doesn't need a second hook or a duplicate fetch of session state.

### Changes Required:

#### 1. `confirmSession` action on `useTrainingPlan`

**File**: `src/hooks/use-training-plan.ts`

**Intent**: Let the Calendar UI confirm a session (with optional tempo/notes) and see the updated state immediately, without refetching the whole plan.

**Contract**: `useTrainingPlan()`'s return type gains `confirmSession: (sessionId: string, input: { tempo: string | null; notes: string | null }) => Promise<{ error: string | null }>`. Implementation updates the matching `training_sessions` row (`completed_at` set to the current timestamp, plus `tempo`/`notes` as given — empty strings normalized to `null`), scoped by both `id` and the signed-in `user_id` (defense in depth alongside RLS), then replaces that session in local `sessions` state with the updated row. Calling it again on an already-confirmed session overwrites `completed_at`/`tempo`/`notes` with the new values (confirmed "re-confirming overwrites" decision) — there is no separate update-vs-create branch.

#### 2. `TrainingSessionRow` type update

**File**: `src/types/training-plan.ts`

**Intent**: Reflect the three new columns so Calendar/Home can read confirmation state without `any`/casting.

**Contract**: `TrainingSessionRow` gains `completed_at: string | null`, `tempo: string | null`, `notes: string | null`.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes
- `useTrainingPlan()` exports `confirmSession` with the documented signature; `TrainingSessionRow` includes the three new fields

---

## Phase 3: Confirm interaction in Calendar

### Overview

Make each session row in the Calendar tab tappable: expands in place to show optional tempo/notes inputs and a Confirm button, and shows a "Confirmed" indicator once logged.

### Changes Required:

#### 1. Expandable, confirmable session rows

**File**: `src/app/(app)/calendar.tsx`

**Intent**: Satisfy FR-004 — let the user log a session's optional data and confirm it, without leaving the Calendar screen or adding a new route/modal.

**Contract**: `CalendarScreen` holds a single `expandedSessionId: string | null` state (only one session expanded at a time, mirroring `Collapsible`'s single-item toggle pattern — tapping an already-expanded row collapses it, tapping another row switches which one is expanded). `SessionRow` becomes a `Pressable` that toggles expansion on tap; its collapsed view adds a small "Confirmed" text/badge when `session.completed_at` is non-null. When expanded, it renders two `TextInput`s (tempo, notes — pre-filled from the session's current `tempo`/`notes` if already confirmed) and a Confirm button calling `confirmSession(session.id, { tempo, notes })`; both inputs can be left empty (confirmed decision — optional fields, confirm works with none filled in). Follows the existing `ThemedView`/`ThemedText`/`Spacing` styling conventions already used in this file.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes
- `src/app/(app)/calendar.tsx` renders session rows as `Pressable` with expand/collapse state and a Confirm action wired to `confirmSession`

#### Manual Verification:

- On iOS/Android (Expo Go) and web: tapping a session row expands it, showing tempo/notes inputs and a Confirm button
- Confirming with both fields empty succeeds and the row shows "Confirmed"
- Confirming with tempo/notes filled in persists them; reopening the row shows the same pre-filled values
- Re-confirming a session with different values overwrites the previous tempo/notes (no duplicate entries, no history)
- Confirming a session from a past week and a session from a future week both succeed (no date restriction)

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful.

---

## Testing Strategy

### Unit Tests:

- None added — this slice has no non-trivial pure logic (no new algorithm), only a Supabase update and free-text UI fields. `npm run typecheck`/`npm run lint` are this slice's only automated gates.

### Manual Testing Steps:

1. Open the Calendar tab with an existing generated plan; tap any session row and confirm it with both fields empty.
2. Tap another session, fill in tempo (e.g. `5:30`) and a short note, confirm it.
3. Re-open the first (empty) confirmation and the second (filled) confirmation — confirm each still shows "Confirmed" and the second shows its saved tempo/notes.
4. Re-confirm the second session with a different tempo value; confirm it overwrites (not duplicates) the stored value.
5. Confirm a session from a week before the current date and one from a future week — both should succeed with no restriction.

## Migration Notes

New nullable columns only — no existing data to backfill, no RLS changes. Applied the same way as prior migrations in this repo: paste into the Supabase Dashboard SQL Editor, no CLI.

## References

- PRD: [context/foundation/prd.md](../../foundation/prd.md) (FR-004)
- Roadmap: [context/foundation/roadmap.md](../../foundation/roadmap.md) (S-04; FR-003 "Parked" scope boundary)
- Session schema this plan extends: [supabase/migrations/20261005090000_add_training_plan_schema.sql](../../../supabase/migrations/20261005090000_add_training_plan_schema.sql)
- Hook this plan extends: [src/hooks/use-training-plan.ts](../../../src/hooks/use-training-plan.ts)
- Types this plan extends: [src/types/training-plan.ts](../../../src/types/training-plan.ts)
- Screen this plan modifies: [src/app/(app)/calendar.tsx](<../../../src/app/(app)/calendar.tsx>)
- Expand-in-place pattern to follow: [src/components/ui/collapsible.tsx](../../../src/components/ui/collapsible.tsx)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Session log columns

#### Automated

- [x] 1.1 `supabase/migrations/20261005100000_add_session_log_fields.sql` exists in the repo — 38ce37f
- [x] 1.2 `npm run typecheck` passes — 38ce37f
- [x] 1.3 `npm run lint` passes — 38ce37f

#### Manual

- [x] 1.4 Migration SQL run directly in the Supabase Dashboard SQL Editor
- [x] 1.5 Dashboard confirms the 3 new nullable columns on `training_sessions`

### Phase 2: Confirm-session data layer

#### Automated

- [x] 2.1 `npm run typecheck` passes — c479172
- [x] 2.2 `npm run lint` passes — c479172
- [x] 2.3 `useTrainingPlan()` exports `confirmSession`; `TrainingSessionRow` includes the three new fields — c479172

### Phase 3: Confirm interaction in Calendar

#### Automated

- [x] 3.1 `npm run typecheck` passes — bd64bc8
- [x] 3.2 `npm run lint` passes — bd64bc8
- [x] 3.3 `src/app/(app)/calendar.tsx` renders expandable session rows wired to `confirmSession` — bd64bc8

#### Manual

- [x] 3.4 Tapping a session expands it with tempo/notes inputs and a Confirm button
- [x] 3.5 Confirming with empty fields succeeds and shows "Confirmed"
- [x] 3.6 Confirming with filled fields persists and pre-fills on reopen
- [x] 3.7 Re-confirming overwrites previous values (no duplicates/history)
- [x] 3.8 Past-week and future-week sessions can both be confirmed
