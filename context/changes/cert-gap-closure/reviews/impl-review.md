<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: 10xBuilder Cert-Gap Closure

- **Plan**: context/changes/cert-gap-closure/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2, 3
- **Date**: 2026-12-01
- **Verdict**: NEEDS ATTENTION
- **Findings**: 0 critical / 4 warnings / 1 observation

## Verdicts

| Dimension | Verdict |
|-----------|---------|
| Plan Adherence | WARNING |
| Scope Discipline | PASS |
| Safety & Quality | WARNING |
| Architecture | PASS |
| Pattern Consistency | WARNING |
| Success Criteria | WARNING |

## Findings

### F1 — Regeneration deletes the old plan before replacement succeeds

- **Severity**: ⚠️ WARNING
- **Impact**: 🔎 MEDIUM — real tradeoff; pause to reason through it
- **Dimension**: Safety & Quality
- **Location**: src/hooks/use-training-plan.ts:285-307
- **Detail**: Plan regeneration deletes the existing plan and clears local state before both the replacement plan and its sessions are persisted. A later plan or session insert failure can leave the user without their previous plan or with only partial state.
- **Fix**:
  - Strength: Preserves the existing plan until a complete replacement is available and reduces data-loss risk.
  - Tradeoff: Requires a transactional Supabase RPC or a deliberate compensating rollback and more integration complexity.
  - Confidence: MEDIUM — the failure branches are clear, but a database transaction mechanism was not independently verified.
  - Blind spot: Live Supabase error behavior and deployed schema support for an RPC were not exercised.
- **Decision**: FIXED — atomic RPC replacement migration and hook integration

### F2 — Plan deletion is implemented but not covered by hook tests

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Plan Adherence
- **Location**: src/hooks/use-training-plan.test.ts:150-230
- **Detail**: The persistence test suite covers session edit/delete/confirm and profile save, but has no success or backend-error coverage for `deletePlan`, which is a planned Phase 1 action.
- **Fix**: Add `deletePlan` success and backend-error tests that assert local plan/session state is cleared only after success and preserved on failure.
- **Decision**: FIXED — success and backend-error deletePlan unit tests added

### F3 — Guardrail tests do not exercise screen-level state

- **Severity**: ⚠️ WARNING
- **Impact**: 🔎 MEDIUM — real tradeoff; pause to reason through it
- **Dimension**: Plan Adherence
- **Location**: src/components/empty-state.test.tsx:40-61
- **Detail**: The guardrail suite passes title and description strings directly to `EmptyState`; it does not verify Home or Calendar choose the loading, no-plan, incomplete-profile, or generation-failure states correctly.
- **Fix**:
  - Strength: Makes the no-plan and incomplete-profile guardrails observable at the same screen/condition boundary where regressions occur.
  - Tradeoff: Requires a React Native rendering harness or extracting a small pure state-selection helper.
  - Confidence: MEDIUM — both approaches are viable, but screen-level harness setup was not validated.
  - Blind spot: The project's existing test environment may not support every native component directly.
- **Decision**: FIXED — pure Home state helper and focused guardrail tests added

### F4 — Manual verification items remain unchecked

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Success Criteria
- **Location**: context/changes/cert-gap-closure/plan.md:250-284
- **Detail**: The plan leaves 10 manual items unchecked across Phases 1-3. Automated verification passes locally, but persistence UI behavior and the GitHub Actions pull-request run were not observed by the user.
- **Fix**: Perform the listed manual verification and flip the corresponding Progress rows only after evidence is confirmed.
- **Decision**: SKIPPED — manual testing requires the user to operate the app and GitHub Actions

### F5 — Test-plan quality-gate wording implies integration coverage

- **Severity**: 👁 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Pattern Consistency
- **Location**: context/foundation/test-plan.md:107-110
- **Detail**: The quality-gate table labels Vitest as `unit + integration` and says the gate catches RLS gaps, while the configuration and §4 explicitly provide unit-only coverage and no RLS stack.
- **Fix**: Change the gate label to `unit (Vitest)` and describe only logic/persistence-mock regressions; keep RLS gaps explicitly outside the gate.
- **Decision**: FIXED — test-plan quality-gate wording now limits unit coverage to logic and mocked persistence
