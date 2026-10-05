# Log Training Session — Plan Brief

> Full plan: `context/changes/log-training-session/plan.md`

## What & Why

Let a user confirm a scheduled training session from the Calendar tab, optionally recording pace/tempo and notes (FR-004, roadmap slice S-04). This is purely a logging/confirmation action — it never reschedules the plan or marks a session as missed (that's FR-003, explicitly parked, out of scope here).

## Starting Point

`training_sessions` (from `generate-training-plan`) already exists with RLS fully wired (`select`/`insert`/`update`/`delete` restricted to `auth.uid() = user_id`). `use-training-plan` already fetches and holds sessions in state. Calendar's session rows are currently plain, non-interactive text — this change makes them tappable.

## Desired End State

From Calendar, tapping any session expands it in place to show tempo/notes inputs and a Confirm button. Confirmed sessions show a "Confirmed" indicator. Re-tapping a confirmed session reopens it pre-filled; confirming again overwrites the stored values.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) | Source |
| --- | --- | --- | --- |
| Optional fields | Tempo (pace) + notes | Matches PRD's explicit example ("np. tempo") plus a flexible catch-all, no scope growth | Plan |
| Tempo format | Free-text string (e.g. "5:30") | Matches how runners actually write pace; zero parsing complexity | Plan |
| Actual distance | Not tracked separately from planned | No FR asks for plan-vs-actual distance tracking | Plan |
| Editability | Re-confirming overwrites | Simple mental model, consistent with generate-training-plan's "regenerate replaces" | Plan |
| Logging window | Any session, any time | Real life doesn't always match the plan's calendar; no FR requires a restriction | Plan |
| UI pattern | Inline expand on Calendar | No new route/modal dependency — fits the existing `Collapsible` expand-in-place pattern | Plan |
| Priority if time runs short | Confirm action must-have; tempo/notes inputs cuttable | A bare "mark done" still satisfies FR-004's core ask | Plan |
| Data model | New columns on `training_sessions`, no new table | One-to-one relationship, no history/versioning requested | Plan |
| Testing | No new automated tests | No non-trivial logic to protect — free-text fields + a single Supabase update | Plan |

## Scope

**In scope:**
- `training_sessions` schema: `completed_at`, `tempo`, `notes` columns
- `confirmSession` action on the existing `use-training-plan` hook
- Expandable, confirmable session rows in the Calendar tab

**Out of scope:**
- Marking a session as missed / rescheduling the plan (FR-003)
- Tracking actual distance separate from planned distance
- Edit history/audit trail of previous log values
- Any date-based restriction on which sessions can be confirmed
- New UI dependencies (modal/bottom-sheet libraries)

## Architecture / Approach

Three small, dependency-ordered phases: schema (reusing existing RLS) → hook extension (one new action, one type update) → UI (session rows become expandable, wired to the new action). No new algorithm, no new data-fetching path.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Session log columns | `completed_at`/`tempo`/`notes` on `training_sessions` | None — reuses existing RLS, pure additive schema |
| 2. Confirm-session data layer | `confirmSession` on `use-training-plan` | Must overwrite (not duplicate) on re-confirm |
| 3. Confirm interaction in Calendar | Expandable rows + Confirm button + indicator | Keeping the empty-fields-allowed path working end to end |

**Prerequisites:** `generate-training-plan`'s `training_sessions` table must exist in Supabase (Phase 1 of that change is committed and applied; full slice is mid-implementation but the schema/data layer this plan depends on are already live).
**Estimated effort:** ~1-2 sessions across 3 phases.

## Open Risks & Assumptions

- Free-text tempo means no validation/aggregation is possible later without a follow-up migration to a structured format — accepted tradeoff for simplicity.
- "Any session, any time" means a user could confirm a session dated far in the future; no FR requires preventing this.

## Success Criteria (Summary)

- A user can confirm any session with or without optional data, and see that confirmation reflected immediately
- Re-confirming a session cleanly overwrites its previous tempo/notes, never duplicates
- Confirming a session never changes the plan's schedule or any other session
