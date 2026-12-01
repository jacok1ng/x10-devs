# Test Plan

> Phased test rollout for this project. Strategy is frozen at the top
> (§1–§5); cookbook patterns at the bottom (§6) fill in as phases ship.
> Read before writing any new test.
>
> Refresh: re-run `/10x-test-plan --refresh` when stale (see §8).
>
> Last updated: 2026-12-01

## 1. Strategy

Tests follow three non-negotiable principles for this project:

1. **Cost × signal.** The cheapest test that gives a real signal for the
   risk wins. Do not promote to e2e because e2e "feels safer." Do not put a
   vision model on top of a deterministic visual diff that already catches
   the regression.
2. **User concerns are first-class evidence.** Risks anchored in "the team
   is worried about X, and the failure would surface somewhere in <area>"
   carry the same weight as PRD lines or hot-spot data.
3. **Risks are scenarios, not code locations.** This plan documents _what
   could fail_ and _why we believe it's likely_ — drawn from documents,
   interview, and codebase _signal_ (churn, structure, test base). It does
   NOT claim to know which line owns the failure. That knowledge is
   produced by `/10x-research` during each rollout phase. If the plan and
   research disagree about where the failure lives, research is the
   ground truth.

Hot-spot scope used for likelihood weighting: `src/`, `supabase/migrations/`
(excludes `context/`, `assets/`, build output). Churn concentrates in
`src/components`/`src/app` — almost entirely the just-finished `redesign-app`
presentation-only change, not business logic.

## 2. Risk Map

The top failure scenarios this project must protect against, ordered by
risk = impact × likelihood. Risks are failure scenarios in user / business
terms, not test names. The Source column cites the _evidence that surfaced
this risk_ — never a specific file as "where the failure lives" (that is
research's job, see §1 principle #3).

| #   | Risk (failure scenario)                                                                                                                                                        | Impact | Likelihood | Source (evidence — not anchor)                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A user reads or edits another user's profile because the profile table's RLS (SELECT/UPDATE) was configured manually outside version control and never captured in a migration | High   | Medium     | interview Q1; PRD NFR (profile data privacy); roadmap F-01 risk note (unversioned schema/RLS changes)                                                                             |
| 2   | Plan generation produces an impossible or wrong weekly progression (negative/zero distance, wrong week count, goal-reached flag mismatch)                                      | High   | Medium     | interview Q3; PRD Business Logic section; roadmap S-03 risk note ("a bug here hits every user at once"); test-base profile (generator has some coverage, edge matrix unconfirmed) |
| 3   | The hooks that persist data (profile save / plan generation / session confirm) silently lose, corrupt, or double-write on a backend error or a repeated/racing call            | High   | Medium     | interview Q4 (named these explicitly as under-tested); test-base profile (zero coverage at this layer)                                                                            |
| 4   | A user reaches a dead end — no plan, no visible path to generate one — violating the product's explicit guardrail                                                              | High   | Low-Medium | PRD guardrail (explicit, non-negotiable); US-01 acceptance criteria                                                                                                               |
| 5   | Client-side profile validation boundaries diverge from the database's enforced constraints, producing a confusing silent save failure instead of a clear error                 | Medium | Medium     | PRD FR-001 socratic note (input format validation); tech-stack constraint (DB constraints exist independently of client code, divergence unverified)                              |

**Impact × Likelihood rubric.**

| Rating | Impact                                                          | Likelihood                                               |
| ------ | --------------------------------------------------------------- | -------------------------------------------------------- |
| High   | user loses access, data, or money; failure is publicly visible  | area changes weekly, or we have already been burned here |
| Medium | feature degrades, a workaround exists, only some users affected | touched occasionally, has been a source of bugs          |
| Low    | cosmetic, easily reverted, no data effect                       | stable code, rarely touched                              |

### Risk Response Guidance

| Risk | What would prove protection                                                                                                                                                                                         | Must challenge                                                                                                                                                | Context `/10x-research` must ground                                                                                                       | Likely cheapest layer                                                              | Anti-pattern to avoid                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| #1   | User A can never read or write User B's profile row via the client, even with a known/guessed ID                                                                                                                    | "RLS is configured so it's safe" — the policy is unversioned and has no regression guard                                                                      | The current live RLS policy definitions on the profile table; how to stand up a local Postgres+RLS instance for testing                   | Integration test against a real local Supabase/Postgres stack                      | Mocking the client and asserting the query shape — that proves nothing about actual enforcement                                  |
| #2   | For a representative matrix of (experience level × mileage × goal × race-date distance), output is monotonic, the week count is correct, the goal-reached flag matches reality, and no distance is negative or zero | "Existing tests already cover this" — check whether boundary cases (race date at the minimum, mileage already ≥ goal, a one-week plan) are actually exercised | The exact progression constants per experience level; what the existing test file already covers                                          | Unit tests (pure function, already has a harness)                                  | Oracle problem — expected value copied from running the function once instead of computed independently from the documented rule |
| #3   | Save/generate/confirm functions correctly surface backend errors to the caller and never leave partial or duplicate state under a repeated or racing call                                                           | "No error returned means it succeeded" — verify the error is actually checked, not assumed                                                                    | The exact backend call shape and error-handling branches in the persistence hooks                                                         | Integration test with a faked backend client (mock only the network edge)          | Testing only the success path; must include a simulated backend error and a repeated-call race                                   |
| #4   | Every reachable screen state (loading, error, incomplete profile, generation failure) shows a clear path forward, never a blank dead end                                                                            | "The empty state only shows when there's genuinely no plan" — it must also fire correctly on a generation _failure_, not just absence                         | All conditional branches controlling empty/loading/error/plan-rendered states; the failure return shape of the generate call              | Component/integration test over the screen's conditional rendering                 | Testing only the happy "plan renders" path — the guardrail is specifically about the failure paths                               |
| #5   | Whenever a database constraint would reject a value, the client either blocks it first or surfaces the rejection clearly — never a silent failure                                                                   | "Client validation already matches the database's boundaries" — must be verified, not assumed from shared authorship                                          | The exact client boundary logic vs. the exact database constraint boundary logic; what the save path does on a constraint-violation error | Unit tests (boundary table) + one integration test simulating a database rejection | Re-deriving the "correct" boundary from the same client code being tested (oracle problem)                                       |

## 3. Phased Rollout

Each row is a discrete rollout phase that will open its own change folder
via `/10x-new`. Status moves left-to-right through the values below; the
orchestrator updates Status as artifacts appear on disk.

| #   | Phase name                       | Goal (one line)                                                                      | Risks covered | Test types                                                 | Status                                                                                      | Change folder                                     |
| --- | -------------------------------- | ------------------------------------------------------------------------------------ | ------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1   | Critical-path coverage           | Defend the data-leak and plan-math risks at the cheapest real-signal layer           | #1, #2        | unit (generator matrix); RLS integration deferred           | Generator unit coverage shipped; cross-account RLS remains untested because no local Supabase/RLS stack is configured | `context/changes/testing-critical-path-coverage/` |
| 2   | Persistence & guardrail coverage | Defend the persistence hooks, guardrails, and validation boundaries                | #3, #4, #5    | unit (mocked persistence boundary) + component              | #3 and selected #4 cases shipped: `src/hooks/use-training-plan.test.ts`, `src/hooks/use-profile.test.ts`, `src/components/empty-state.test.tsx`; #5 validation-boundary coverage remains outstanding; no RLS or e2e coverage | `context/changes/cert-gap-closure/` |
| 3   | Quality-gates wiring             | Run the Vitest suite alongside lint and typecheck in GitHub Actions                  | cross-cutting | CI gates                                                   | Shipped: `.github/workflows/ci.yml` runs `npm run lint`, `npm run typecheck`, and `npm run test` on pushes to `main` and pull requests | `context/changes/cert-gap-closure/` |

No AI-native phase is included: no vision-heavy or ambiguous-output risk
surfaced this round. A post-edit hook is noted as a future _recommended_
gate in §5, but configuring it is out of this rollout's scope.

## 4. Stack

| Layer                     | Tool                                                         | Version   | Notes                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit tests                | Vitest                                                       | ^5.0.3    | configured in `vitest.config.mjs`; includes generator, hook, empty-state, and agent-hook tests                                                       |
| RLS / local backend stack | Supabase CLI local dev stack (Postgres + PostgREST + GoTrue) | n/a (CLI) | not configured; cross-account RLS risk (#1) remains untested — mocking the client gives zero signal on RLS enforcement                                |
| client mocking            | `vi.mock()` on the Supabase client                           | n/a       | hook tests mock the Supabase module boundary and assert persistence success/error behavior; they do not prove RLS enforcement                           |
| e2e                       | none planned this rollout                                    | n/a       | no browser/e2e coverage is configured or claimed; the current suite is unit-level                                                                    |
| (optional) AI-native      | none this rollout                                            | n/a       | no AI-native layer justified by cost × signal this round                                                                                              |

**Stack grounding tools (current session):**

- Docs: none available in current session — no Context7 or framework-docs MCP exposed; checked: 2026-10-06
- Search: none available in current session — no Exa.ai or web-search MCP exposed; checked: 2026-10-06
- Runtime/browser: Playwright browser MCP is available but low-relevance — this app ships Expo Go/native only, no web build; checked: 2026-10-06
- Provider/platform: none found — no Supabase/GitHub provider MCP exposed this session; checked: 2026-10-06

## 5. Quality Gates

| Gate                                     | Where                                   | Required?                    | Catches                                                                                           |
| ---------------------------------------- | --------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------- |
| lint + typecheck                         | local + CI (`.github/workflows/ci.yml`) | required (already wired)     | syntactic / type drift                                                                            |
| unit (Vitest)                             | local + CI                              | required after §3 Phase 1    | logic regressions, mocked persistence boundaries, guardrail branches, plan-math errors                 |
| hook-layer tests (persistence/guardrail) | local + CI                              | required after §3 Phase 2    | silent data loss, no-plan dead ends, validation drift                                             |
| post-edit hook (local, agent loop)       | local only                              | recommended after §3 Phase 2 | regressions at edit time — configuring this is out of this rollout's scope (a later lesson/skill) |
| e2e on critical flows                    | —                                       | not planned this rollout     | see §4 — integration layer already covers this cheaply                                            |

## 6. Cookbook Patterns

How to add new tests in this project. Each sub-section is filled in once
the relevant rollout phase ships; before that, the sub-section reads
"TBD — see §3 Phase <N>."

### 6.1 Adding a unit test (pure logic)

- Vitest tests are included explicitly in `vitest.config.mjs`. The generator
  pattern in `src/lib/training-plan-generator.test.ts` uses `describe`,
  `it`/`it.each`, and `expect`; derive expected values from documented per-level
  constants (`WEEKLY_INCREASE_PCT`, `SESSIONS_PER_WEEK`, `WEEKDAY_PATTERN` in
  `src/types/training-plan.ts`) or external constraints, never by re-running
  the function under test. Keep boundary cases in focused `it.each` tables.
- The suite also includes `scripts/__tests__/agent-hooks.test.ts`; it verifies
  the agent-hook scripts with isolated fixtures and stubs their tool binaries.

### 6.2 Adding an RLS / local-backend integration test

- Not implemented: no local Supabase/Postgres stack or RLS integration tests
  are configured. Do not describe mocked-client tests as RLS coverage.

### 6.3 Adding a persistence-hook test (mocked backend client)

- Follow `src/hooks/use-training-plan.test.ts` and
  `src/hooks/use-profile.test.ts`: use Vitest `vi.mock()` at the Supabase
  module boundary, queue backend responses, and verify local state changes
  only after success while errors preserve existing state. The training-plan
  tests also cover rejected overlapping mutations. These are unit tests, not
  database/RLS integration tests.

### 6.4 Adding a guardrail / empty-state component test

- `src/components/empty-state.test.tsx` checks visible next-step copy for the
  no-plan and incomplete-profile cases using Vitest and mocked native UI
  modules. It does not cover every screen loading or generation-failure state.

### 6.5 Per-rollout-phase notes

- `cert-gap-closure` shipped the hook tests, these two empty-state cases, and
  the CI test gate. No RLS integration or e2e coverage shipped.

## 7. What We Deliberately Don't Test

Exclusions agreed during the rollout (Phase 2 interview, Q5). Future
contributors should respect these unless the underlying assumption changes.

- **`@expo/ui` Picker / RaceDateField native controls** — vendor-owned, not
  product logic. Re-evaluate if they get wrapped with custom logic beyond
  styling. (Source: Phase 2 interview Q5.)

## 8. Freshness Ledger

- Strategy (§1–§5) last reviewed: 2026-12-01
- Stack versions last verified: 2026-10-06
- AI-native tool references last verified: 2026-10-06

Refresh (`/10x-test-plan --refresh`) when:

- a new top-3 risk surfaces from the roadmap or archive,
- a recommended tool's `checked:` date is older than three months,
- the project's tech stack changes (new framework, new test runner),
- §7 negative-space no longer matches what the team believes.
