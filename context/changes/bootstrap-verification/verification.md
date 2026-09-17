---
bootstrapped_at: 2026-09-16T16:54:10Z
starter_id: expo
starter_name: "Expo (React Native)"
project_name: runing-adjuster
language_family: js
package_manager: npm
cwd_strategy: subdir-then-move
bootstrapper_confidence: verified
phase_3_status: ok
audit_command: "npm audit --json"
---

## Hand-off

```yaml
starter_id: expo
package_manager: npm
project_name: runing-adjuster
hints:
  language_family: js
  team_size: solo
  deployment_target: expo-go
  ci_provider: github-actions
  ci_default_flow: auto-deploy-on-merge
  bootstrapper_confidence: verified
  path_taken: standard
  quality_override: false
  self_check_answers: null
  has_auth: true
  has_payments: false
  has_realtime: false
  has_ai: false
  has_background_jobs: false
```

### Why this stack

Runing Adjuster is a solo, after-hours mobile MVP with a 1-week timeline and a login requirement (FR-005), targeting medium scale. Expo is the recommended default for `(mobile, js)`: it clears all four agent-friendly gates (typed, convention-based, popular in training data, well-documented), ships a verified bootstrapper path, and delivers cross-platform iOS+Android from a single JS/TypeScript codebase without early native ejection. Deployment is set to Expo Go for fast iteration during development, with GitHub Actions driving auto-deploy on merge to main.

## Pre-scaffold verification

| Signal             | Value                                       | Severity | Notes                                             |
| ------------------- | -------------------------------------------- | -------- | -------------------------------------------------- |
| npm package         | create-expo-app v4.0.0 published 2026-09-10  | fresh    | resolved from `cmd_template` (`npx create-expo-app`) |
| GitHub repo         | not run                                      | n/a      | `docs_url` is `https://docs.expo.dev`, not a GitHub repo |

Recency: create-expo-app v4.0.0 published 2026-09-10 (fresh). Proceeding.

## Scaffold log

**Resolved invocation**: `npx create-expo-app .bootstrap-scaffold --yes --template default`
**Strategy**: subdir-then-move
**Exit code**: 0
**Files moved**: 16 top-level entries (`.claude/`, `.git/`, `.vscode/`, `.gitignore`, `AGENTS.md`, `app.json`, `assets/`, `CLAUDE.md`, `LICENSE`, `node_modules/`, `package-lock.json`, `package.json`, `README.md`, `scripts/`, `src/`, `tsconfig.json`)
**Conflicts (.scaffold siblings)**: none — cwd had no pre-existing scaffold-shaped files
**.gitignore handling**: moved silently (absent in cwd)
**.bootstrap-scaffold cleanup**: deleted

## Post-scaffold audit

**Tool**: npm audit --json
**Summary**: 0 CRITICAL, 0 HIGH, 14 MODERATE, 0 LOW
**Direct vs transitive**: 3 direct (`expo`, `expo-router`, `expo-splash-screen`) / 11 transitive of total 14 MODERATE

#### CRITICAL findings

None.

#### HIGH findings

None.

#### MODERATE findings

- `expo` (direct) — via `@expo/cli`, `@expo/config`, `@expo/config-plugins`, `@expo/local-build-cache-provider`, `@expo/metro-config`. Fix available: `expo@46.0.21` (semver-major).
- `expo-router` (direct) — via `query-string` → `decode-uri-component` (GHSA-vcc3-ghjq-m6fr, DoS via exponential decoding). Fix available: `expo-router@5.1.11` (semver-major).
- `expo-splash-screen` (direct) — via `@expo/config-plugins`. Fix available: `expo-splash-screen@55.0.25` (semver-major).
- `@expo/cli`, `@expo/config`, `@expo/config-plugins`, `@expo/inline-modules`, `@expo/local-build-cache-provider`, `@expo/metro-config`, `@expo/prebuild-config` (transitive) — chained via `@expo/config-plugins` → `xcode` → `uuid` (GHSA-w5hq-g745-h8pq, CVSS 7.5, missing buffer bounds check in uuid v3/v5/v6). Fix available: `expo@46.0.21` (semver-major).
- `decode-uri-component`, `query-string`, `uuid`, `xcode` (transitive) — same advisory chains as above.

#### LOW / INFO findings

None.

## Hints recorded but not acted on

| Hint                     | Value          |
| ------------------------ | -------------- |
| bootstrapper_confidence  | verified       |
| quality_override         | false          |
| path_taken               | standard       |
| self_check_answers       | null           |
| team_size                | solo           |
| deployment_target        | expo-go        |
| ci_provider              | github-actions |
| ci_default_flow          | auto-deploy-on-merge |
| has_auth                 | true           |
| has_payments             | false          |
| has_realtime             | false          |
| has_ai                   | false          |
| has_background_jobs      | false          |

## Next steps

Next: a future skill will set up agent context (CLAUDE.md, AGENTS.md). For now, your project is scaffolded and verified — happy hacking.

Useful manual steps in the meantime:
- `git init` (if you have not already) to start your own repo history — the scaffold's `.git/` moved up as-is since this starter is not the `git-clone` strategy.
- Review any `.scaffold` siblings the conflict policy created and decide which version of each file to keep (none were created this run).
- Address audit findings per your project's risk tolerance — all 14 are MODERATE severity and require a semver-major upgrade to `expo`/`expo-router`/`expo-splash-screen` to fully resolve.
