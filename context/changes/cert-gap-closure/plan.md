# 10xBuilder Cert-Gap Closure Implementation Plan

## Overview

Complete the remaining app-level requirements for the 10xBuilder certification without adding cloud deployment work. The existing Expo app already provides Supabase-backed authentication, profile create/update, training-plan generation, calendar browsing, session confirmation, and a unit-test setup. This plan adds domain CRUD, especially editing planned session mileage and deleting sessions or the whole plan, adds unit coverage for logic and persistence hooks, and adds the test runner to GitHub Actions CI.

## Current State Analysis

- Login and logout are implemented through Supabase Auth in `src/hooks/use-auth.tsx` and `src/app/sign-in.tsx`.
- Profile create/update is implemented in `src/hooks/use-profile.ts` and `src/app/(app)/profile.tsx`.
- Plan generation and session confirmation are implemented in `src/hooks/use-training-plan.ts`.
- Calendar sessions are rendered and can be confirmed in `src/app/(app)/calendar.tsx`.
- Supabase-backed plan and session data live in `supabase/migrations/20261005090000_add_training_plan_schema.sql`.
- Vitest covers the pure training-plan generator.
- GitHub Actions currently runs lint and typecheck but not `npm test`.

## Desired End State

A signed-in user can:

1. Create/update profile data.
2. Generate and replace a training plan.
3. Edit a planned session's distance in the Calendar screen.
4. Confirm a training session.
5. Delete an individual training session.
6. Delete the complete training plan.

Pure training-plan logic and persistence-hook behavior have unit tests. GitHub Actions runs lint, typecheck, and the unit test suite on pushes and pull requests. Cloud deployment remains explicitly out of scope and is not represented as completed.

## What We're NOT Doing

- No EAS, Expo Store, or other cloud/mobile deployment.
- No RLS integration test stack or local Supabase/Postgres test environment.
- No cross-account RLS test work in this change.
- No e2e/browser test setup.
- No missed-session/rescheduling flow.
- No social/comparison features.
- No external activity-device integrations.

## Implementation Approach

Add domain mutations to the existing `useTrainingPlan` hook instead of introducing a backend or API layer. The existing Supabase client and per-user query filters remain the persistence boundary. Extend the Calendar UI for inline session mileage editing and delete actions. Add focused Vitest coverage for pure generator behavior and mocked Supabase persistence branches. Finally, update CI and test-plan documentation.

## Critical Implementation Details

- **Single-session and plan deletion must be owner-scoped.** Supabase deletes must include both row `id` and signed-in `user_id` for sessions, and `user_id` for plan deletion, in defense of RLS.
- **Deleting a plan is not partial state.** The UI must only remove local plan/session state after Supabase confirms success.
- **Editing distance must preserve the session contract.** Only planned `distance_km` changes; confirmation fields and schedule data remain untouched.
- **Repeated mutations must surface errors.** Loading and submit states must prevent duplicate delete/edit calls; backend errors must remain visible to the user.
- **No deployment false positives.** Documentation must state that cloud deployment is not implemented rather than describing Expo Go or Supabase as app-host deployment.

## Phase 1: CRUD and Calendar Editing

### Overview

Let the user edit a scheduled session's distance and delete individual sessions or the complete plan.

### Changes Required:

#### 1. Training-plan data actions

**File**: `src/hooks/use-training-plan.ts`

**Intent**: Add owner-scoped update and delete operations to the existing hook and keep local state consistent after backend success.

**Contract**: Extend `useTrainingPlan()` with actions for updating `distance_km`, deleting one `training_sessions` row, and deleting the current user's `training_plans` row. Each action returns `{ error: string | null }`, prevents mutation when no session exists, and does not clear unrelated state on failure.

#### 2. Calendar mileage editing

**File**: `src/app/(app)/calendar.tsx`

**Intent**: Make scheduled session distance editable directly in the existing expandable row.

**Contract**: Expanded sessions expose a numeric, validated `distance_km` field plus save and delete actions. Negative, blank, non-numeric, or non-finite values block saving and show inline feedback. Successful save replaces the affected session in local state. Delete requires a visible confirmation decision and removes the row only after a successful Supabase result.

#### 3. Complete-plan deletion

**File**: `src/app/(app)/index.tsx`

**Intent**: Give the user an explicit way to delete the whole plan from the Home screen.

**Contract**: When a plan exists, show a destructive action that requires confirmation. A successful delete removes the plan and all locally cached sessions and restores the existing empty-state/generation flow. Failure leaves plan state intact and surfaces the backend error.

### Success Criteria:

#### Automated Verification:

- Unit tests for edit/delete hook actions pass: `npm run test`
- Type checking passes: `npm run typecheck`
- Linting passes: `npm run lint`
- Source validation confirms the hook exports the documented edit/delete actions

#### Manual Verification:

- Editing a session to a valid distance persists after reopening the Calendar screen.
- Invalid session distances cannot be saved and show inline validation.
- Deleting one session removes it without deleting the rest of the plan.
- Deleting the complete plan restores the no-plan state and leaves no cached sessions.
- Rejected backend operations leave existing data visible and show an actionable error.

---

## Phase 2: Unit Test Coverage

### Overview

Protect the generator and persistence-hook behavior with Vitest unit tests, mocked only at the Supabase/network boundary.

### Changes Required:

#### 1. Generator boundary coverage

**File**: `src/lib/training-plan-generator.test.ts`

**Intent**: Preserve independently computed, representative and boundary behavior for the existing business logic.

**Contract**: Cover the current progression matrix and the one-week/invalid-horizon cases already identified by the test plan. Tests must assert independently meaningful invariants rather than copying function output.

#### 2. Persistence hook tests

**Files**: `src/hooks/use-training-plan.ts`, `src/hooks/use-profile.ts`, and a focused test file under `src/hooks/`

**Intent**: Verify success, backend-error, and repeated/racing mutation behavior without testing RLS or a real database.

**Contract**: Mock the Supabase client only at its network-facing module boundary. Confirm edit/delete/confirm operations surface backend errors, update local state only after successful persistence, and prevent partial or duplicate local state under repeated calls where the UI contract allows.

#### 3. Guardrail tests

**Files**: Relevant screen or conditional-rendering test harness

**Intent**: Protect the no-plan and incomplete-profile paths.

**Contract**: Verify that loading, absent plan, incomplete profile, and generation failure states provide a visible path forward rather than a blank screen.

### Success Criteria:

#### Automated Verification:

- Unit suite passes: `npm run test`
- Persistence-hook error scenarios are green
- Repeated edit/delete calls do not create duplicate local rows or clear valid existing state
- Type checking passes: `npm run typecheck`
- Linting passes: `npm run lint`

#### Manual Verification:

- A user can understand why a plan cannot be generated until profile completion.
- Failed backend mutations do not look successful in the UI.

---

## Phase 3: CI and Certification Documentation

### Overview

Make unit tests an enforced GitHub Actions gate and align project documentation with the actual implementation scope.

### Changes Required:

#### 1. CI test gate

**File**: `.github/workflows/ci.yml`

**Intent**: Prevent merge of changes that break unit-test behavior.

**Contract**: On push to `main` and pull requests, run dependency installation, lint, typecheck, and `npm run test`.

#### 2. Test-plan phase status

**File**: `context/foundation/test-plan.md`

**Intent**: Reflect the unit-hook and guardrail coverage that this change ships.

**Contract**: Update the rollout status and cookbook with the actual test locations and Vitest pattern. Do not claim RLS integration or e2e coverage.

#### 3. Deployment scope note

**Files**: `context/foundation/deploy-plan.md`, `context/foundation/roadmap.md`

**Intent**: Keep the repository honest about the explicit decision not to deploy to the cloud.

**Contract**: Record that cloud hosting/mobile-store deployment is intentionally not implemented. The plan does not mark the 10xBuilder deployment requirement as satisfied.

### Success Criteria:

#### Automated Verification:

- CI workflow contains and executes `npm run test`
- Unit tests are green in CI
- `npm run lint` passes
- `npm run typecheck` passes

#### Manual Verification:

- GitHub Actions shows lint, typecheck, and tests execute on a pull request.
- Repository documentation clearly distinguishes implemented Supabase backend from app/cloud deployment status.

---

## Testing Strategy

### Unit Tests:

- Training-plan progression matrix and boundary cases.
- Session edit/delete/confirm hook behavior.
- Profile save error handling where practical.
- Guardrail conditional states.

### Integration Tests:

- None planned; RLS and real-backend integration remain outside scope.

### Manual Testing Steps:

1. Generate a plan and open Calendar.
2. Edit a session distance and reload to verify persistence.
3. Delete a session and confirm it does not return or affect other sessions.
4. Delete the plan and verify the empty-state/regeneration flow.
5. Simulate a failed update/delete and confirm the visible error leaves data intact.

## Migration Notes

No new database migration is required for session mileage editing or deleting plan/session rows because `distance_km` and primary/foreign keys already exist.

## References

- PRD: `context/foundation/prd.md`
- Roadmap: `context/foundation/roadmap.md`
- Test plan: `context/foundation/test-plan.md`
- Existing training-plan migration: `supabase/migrations/20261005090000_add_training_plan_schema.sql`
- Data hook: `src/hooks/use-training-plan.ts`
- Home: `src/app/(app)/index.tsx`
- Calendar: `src/app/(app)/calendar.tsx`
- CI: `.github/workflows/ci.yml`
- Deployment scope: `context/foundation/deploy-plan.md`

## Progress

### Phase 1: CRUD and Calendar Editing

#### Automated

- [x] 1.1 Unit tests for edit/delete hook actions pass with `npm run test` — 6aaa7cb
- [x] 1.2 Type checking passes with `npm run typecheck` — 6aaa7cb
- [x] 1.3 Linting passes with `npm run lint` — 6aaa7cb
- [x] 1.4 Hook exports owner-scoped edit/delete actions — 6aaa7cb

#### Manual

- [ ] 1.5 Valid session-distance edits persist after reload
- [ ] 1.6 Invalid session distances are blocked and explained
- [ ] 1.7 Individual session deletion removes only that session
- [ ] 1.8 Complete-plan deletion restores the no-plan state
- [ ] 1.9 Failed mutations preserve state and show an error

### Phase 2: Unit Test Coverage

#### Automated

- [x] 2.1 Existing generator suite passes with `npm run test` — 5435716
- [x] 2.2 Persistence-hook success/error tests pass — 5435716
- [x] 2.3 Repeated edit/delete calls do not duplicate local state — 5435716
- [x] 2.4 Guardrail rendering tests pass — 5435716
- [x] 2.5 Type checking passes with `npm run typecheck` — 5435716
- [x] 2.6 Linting passes with `npm run lint` — 5435716

#### Manual

- [ ] 2.7 Incomplete-profile and no-plan states provide a clear path forward
- [ ] 2.8 Failed mutations do not appear successful

### Phase 3: CI and Certification Documentation

#### Automated

- [x] 3.1 CI runs `npm run test` — 36a3cea
- [x] 3.2 CI test step is green — 36a3cea
- [x] 3.3 CI lint and typecheck steps remain green — 36a3cea

#### Manual

- [ ] 3.4 GitHub Actions run shows lint, typecheck, and tests execute on a pull request
- [ ] 3.5 Test-plan status matches shipped coverage
- [ ] 3.6 Repository documentation explicitly notes that cloud deployment was not implemented
