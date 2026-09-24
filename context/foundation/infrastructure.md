---
project: Runing Adjuster
researched_at: 2026-09-18
recommended_platform: EAS (Expo Application Services)
runner_up: Bitrise
context_type: mvp
tech_stack:
  language: TypeScript
  framework: Expo Router (Expo SDK 57)
  runtime: React Native 0.86 / React 19.2 (iOS, Android, static web export)
---

## Recommendation

**Deploy on EAS (Expo Application Services) — `eas build`, `eas submit`, `eas update`.**

This project is a solo, 1-week Expo SDK 57 / RN 0.86 mobile MVP with no backend and a hard requirement for frequent OTA iteration. EAS is the only researched candidate that is first-party for this exact stack (`expo-updates` ships from the same vendor as the SDK), scored a clean pass on all five agent-friendly criteria including a GA MCP server, and matched the "minimize cost" and "frequent OTA updates" interview answers better than any generic mobile CI/CD platform.

## Platform Comparison

| Platform | CLI-first | Managed/Serverless | Agent-readable docs | Stable deploy API | MCP/Integration | Total |
|---|---|---|---|---|---|---|
| **EAS (Expo)** | Pass | Pass | Pass | Pass | Pass | 5 Pass |
| **Bitrise** | Pass | Pass | Pass | Partial | Pass | 4 Pass, 1 Partial |
| **Codemagic** | Partial | Pass | Partial | Pass | Partial | 2 Pass, 3 Partial |
| Fastlane + GitHub Actions | Pass | Fail | Pass | Partial | Fail | 2 Pass, 1 Partial, 2 Fail |

- **EAS**: `eas build`/`eas submit`/`eas update` are deterministic, versioned CLI commands; docs are published as markdown with a full `llms.txt` index at `docs.expo.dev/llms.txt`; a GA remote MCP server (`mcp.expo.dev`) exposes build/workflow/TestFlight/Play tools (its `search_documentation` tool is paid-plan-gated). Free tier: 15 Android + 15 iOS builds/month, 1 build concurrency, EAS Update to 1,000 MAU.
- **Bitrise**: mature generic mobile CI/CD with its own CLI (`bitrise` — trigger/abort/log/watch), full `llms.txt`/`llms-full.txt` docs, and a GA MCP server (`mcp.bitrise.io`). Detects Expo projects and wraps `eas build` rather than replacing it, but its OTA answer is a separate CodePush product, not `expo-updates` — a second update system disconnected from the SDK's native mechanism, hence the Partial on deploy-API stability for this use case.
- **Codemagic**: works via `expo prebuild` + native Gradle/Xcode builds rather than EAS, so it loses first-party Expo integration. Config is YAML-only with no standalone CLI (Partial), live docs are a rendered SPA though the GitHub source is markdown-fetchable (Partial), and there's no hosted MCP server — only a local `codemagic-init` skill injector (Partial).
- **Fastlane + GitHub Actions**: the "raw infra" option — requires `expo prebuild` plus fully self-maintained native tooling and macOS runner cost (~$0.62/10-min iOS build), so it fails the managed/serverless criterion. No OTA story (the classic pairing, App Center CodePush, was retired 2025-03-31) and no MCP integration.

### Shortlisted Platforms

#### 1. EAS (Recommended)

First-party for Expo SDK 57 / RN 0.86; `expo-updates` and `eas build` share the same versioning and manifest system, eliminating the OTA/native-binary drift risk that generic CI/CD platforms introduce. Clean 5/5 pass on the agent-friendly criteria, GA MCP server, and a free tier that comfortably covers solo MVP iteration.

#### 2. Bitrise

Strong generic CI/CD maturity, its own CLI and GA MCP server, generous free tier (300 build credits/month, 5 concurrency) — a credible fallback if EAS's build concurrency or queue priority becomes a bottleneck. Loses points because its OTA product (CodePush) is disconnected from `expo-updates`.

#### 3. Codemagic

Workable and reasonably priced (500 free Mac-minute minutes/month), but requires re-running `expo prebuild` every build with no native SDK-version pinning field, has no standalone CLI, and no hosted MCP server — the weakest agent-operability of the three.

## Anti-Bias Cross-Check: EAS

### Devil's Advocate — Weaknesses

1. Free tier is thin for iteration: 1 concurrent build, 45-minute timeout, low-priority queue — several native rebuilds in one day during a 1-week sprint will queue behind paid-tier builds.
2. EAS Update only covers JS/asset changes — any native module addition forces a full `eas build` + store resubmission, so OTA can't shortcut a native-dependent fix.
3. Vendor lock-in: build queue, update CDN, and credential vault all live under one vendor — an EAS outage stalls new builds and OTA rollout simultaneously.
4. React Compiler is still experimental in this SDK 57 config (`experiments.reactCompiler: true`) — a production EAS build could bake in compiler bugs invisible in `expo start` dev iteration.
5. `expo-updates` is not yet a dependency in `package.json` — EAS Update requires adding and wiring it before it's usable; the OTA story has a real (if small) setup cost.

### Pre-Mortem — How This Could Fail

Six months in, the team leaned entirely on EAS Update for "instant fixes," shipping JS-only patches weekly without validating them against a fresh native build. A dependency bump silently required a native module, but because OTA "just worked" for months nobody rebuilt via `eas build` to catch it — users on the last native binary received an update manifest referencing native code that didn't exist, crashing the app on next launch for the entire install base until a forced binary rollback could be review-approved, taking days. The free build tier's single concurrency meant the emergency native fix queued behind an unrelated build, adding hours to an already-public outage. Because credentials were fully EAS-managed with no local backup exported, the on-call dev spent an extra hour rediscovering `eas credentials` flows under pressure. Root cause: OTA convenience quietly became the only tested release path, and the team never rehearsed the "native rebuild required" failure mode until it happened live.

### Unknown Unknowns

- OTA updates only patch JS/assets bundled by Metro — any change to `app.json`/native plugin config (permissions, icons) is silently ignored by `eas update` and needs a new build; easy to miss until a store review flags a manifest mismatch.
- The MCP server's `search_documentation` tool is gated behind a paid plan — the free-tier agent workflow loses one of the capabilities that makes EAS score a full pass on the MCP criterion.
- Expo SDK 57 shipped a Hermes memory regression (fixed in `expo@57.0.9`) and a dev-only startup regression (fixed in `57.0.17`) — a caret dependency range can silently reintroduce already-fixed bugs; pin to `57.0.17`+.
- A staged rollout (`--rollout-percentage`) still serves the old bundle to everyone outside the rollout bucket — "reaching 100%" requires an explicit follow-up command, not just waiting.

## Operational Story

- **Preview deploys**: `eas build --profile preview` produces an installable dev/internal-distribution binary (ad-hoc iOS / internal APK) shared via a QR code or link — no branch-per-PR web preview exists since this is a native binary, not a web deploy.
- **Secrets**: environment variables and API keys live in EAS's per-project secret store (`eas env:create/list`, or the legacy `eas secret:create`), scoped to build profiles (`development`/`preview`/`production`); only project members with EAS access can read them. iOS/Android signing credentials live in `eas credentials`, either EAS-managed or user-supplied.
- **Rollback**: for OTA, `eas update:revert-update-rollout` or republishing a previous update group is a same-day revert; for native-code regressions there is no OTA rollback — it requires a new `eas build` + `eas submit` and store review, which can take days.
- **Approval**: an agent may run `eas build`, `eas update` (non-100% rollout), and `eas credentials:configure` unattended; store submission to production (`eas submit --profile production` reaching 100% of users) and rotating primary signing keys should stay human-approved gates.
- **Logs**: `eas build:list` / `eas build:view <id>` for build status and logs, `eas update:list` for update history — all scriptable and non-interactive; the `mcp.expo.dev` MCP server additionally exposes structured build/update/TestFlight/Play-status tools for agent queries (free tier, `search_documentation` excluded).

## Risk Register

| Risk | Source | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| Free-tier build concurrency (1 build) queues rebuilds during active iteration | Devil's advocate | M | M | Batch native rebuilds; upgrade to a paid EAS plan if daily rebuild cadence becomes a bottleneck |
| OTA update ships JS assuming a native dependency that isn't in the current store binary | Pre-mortem | M | H | Before any OTA push, confirm no new native module/permission was added since the last store build; add a native-module changelog check to the release checklist |
| Single-vendor outage stalls both builds and OTA rollout simultaneously | Devil's advocate | L | H | Keep a documented manual fallback (Xcode/Android Studio local build) for emergency releases if EAS is down |
| Experimental React Compiler (`experiments.reactCompiler`) introduces production-only bugs | Devil's advocate | L | M | Test release-profile builds (not just `expo start`) before each store submission; disable the flag if instability appears |
| `expo-updates` not yet installed/wired — OTA path unusable until added | Devil's advocate | H | L | Add `expo-updates` and configure the update channel as part of initial project setup, before relying on OTA for any fix |
| Store review delay blocks emergency native fixes (no OTA path for native changes) | Unknown unknowns | M | H | Keep signing credentials backed up locally (`eas credentials` export) so an emergency build isn't blocked on credential rediscovery |
| Caret dependency ranges silently reintroduce fixed Expo SDK 57 regressions (Hermes memory leak, startup bug) | Unknown unknowns | M | M | Pin `expo` to `57.0.17` or later explicitly in `package.json`; avoid bare caret ranges for the `expo` package itself |
| Staged rollout percentage doesn't reach the full install base without an explicit follow-up step | Unknown unknowns | L | L | Add "confirm 100% rollout" as an explicit checklist step after every OTA release, not an assumption |

## Getting Started

1. Install the EAS CLI and log in: `npm install -g eas-cli && eas login`.
2. Pin the Expo SDK to a patched version to avoid the known 57.0.x regressions: ensure `package.json` specifies `"expo": "~57.0.23"` or later (already satisfied by the current lockfile — verify on every dependency update).
3. Initialize EAS in the project: `eas build:configure` (creates `eas.json` with `development`/`preview`/`production` build profiles).
4. Add and configure OTA updates: `npx expo install expo-updates`, then `eas update:configure` to wire the update channel referenced by each build profile.
5. Run a first internal build to validate the pipeline end-to-end: `eas build --profile preview --platform all`, then `eas submit` once ready for store distribution.

## Out of Scope

The following were not evaluated in this research:
- Docker image configuration
- CI/CD pipeline setup beyond the mobile build/release platform choice itself
- Production-scale architecture (multi-region, HA, DR)
- Backend/auth service selection (FR-005 login requires a separate backend decision — this research covers app build/release distribution only)
