---
change_id: testing-critical-path-coverage
title: Critical-path test coverage - plan generator matrix (RLS deferred)
status: implemented
created: 2026-10-06
updated: 2026-10-28
archived_at: null
---

## Notes

Open a change folder for rollout Phase 1 of context/foundation/test-plan.md: "Critical-path coverage".
Risks covered: #1 (cross-account profile data leak via unversioned RLS), #2 (plan generation produces wrong/impossible weekly progression).
Test types planned: integration (local Supabase/RLS stack) + unit (generator matrix).
Risk response intent:

- #1: prove User A can never read/write User B's profile row via the client, even with a known/guessed ID; must challenge "RLS is configured so it's safe" (unversioned, no regression guard); cheapest layer is an integration test against a real Supabase/Postgres stack, not a mocked client.
- #2: prove that for a matrix of (experience level x mileage x goal x race-date distance), output is monotonic, week count correct, goal-reached flag matches reality, no negative/zero distances; must challenge "7 existing tests already cover this"; cheapest layer is unit tests (pure function, existing harness).

**Decision (2026-10-06):** no Docker / no local Supabase CLI stack available in this environment. Risk #1's integration test would have run against a dedicated Supabase **test/staging cloud project**, using disposable test accounts created/torn down per run.

**Decision (2026-10-06, scope cut):** risk #1 (RLS cross-account isolation test) is explicitly deferred out of this phase — not forgotten, user-confirmed trade-off given setup cost. This phase now covers **risk #2 only** (plan-generator matrix, unit tests). The top risk in `context/foundation/test-plan.md`'s risk map (#1, High impact) ships this rollout phase with **no automated regression guard** — `profiles` RLS isolation remains manually-verified-only (and that manual check has historically gone unchecked, per `research.md`). This should be re-opened as its own phase/change later, and `context/foundation/test-plan.md` §3 should be refreshed (`/10x-test-plan --refresh`) to reflect the split instead of silently going stale.
