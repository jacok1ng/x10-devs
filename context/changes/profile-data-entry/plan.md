# Profile Data Entry Implementation Plan

## Overview

Give a logged-in user a screen to enter and later edit their running profile — current weekly mileage, experience level, race goal/distance, and race date (FR-001, roadmap slice S-02) — so that a future slice (S-03) has the inputs it needs to generate a training plan.

## Current State Analysis

- The `profiles` table exists in Supabase, created manually in the SQL editor: only `id` (FK to `auth.users.id`) plus RLS restricting `select`/`update` to `auth.uid() = id` ([deploy-plan.md](../../foundation/deploy-plan.md)). No other columns exist.
- F-01 (`supabase-schema-as-code`), the roadmap prerequisite that would normally introduce migration tooling, has not been implemented — there is no `supabase/` folder, no migration files, and no `supabase` CLI dependency in the repo.
- No profile screen or data-access code exists yet. [src/app/(app)/index.tsx](<../../../src/app/(app)/index.tsx>) and [explore.tsx](<../../../src/app/(app)/explore.tsx>) are still unmodified Expo starter boilerplate; this is the first real feature screen built on top of auth (S-01, done).
- Auth session/state pattern to mirror: [src/hooks/use-auth.tsx](../../../src/hooks/use-auth.tsx) (context + hook wrapping `src/lib/supabase.ts`).
- Form UI pattern to mirror: [src/app/sign-in.tsx](../../../src/app/sign-in.tsx) (`ThemedView type="backgroundElement"` card, `TextInput` + `useTheme()` colors, `Pressable` submit, `Spacing` tokens, single `error` state).
- Navigation pattern: [src/components/app-tabs.tsx](../../../src/components/app-tabs.tsx) (native, `expo-router/unstable-native-tabs`, image-based `NativeTabs.Trigger.Icon`) and its web counterpart [app-tabs.web.tsx](../../../src/components/app-tabs.web.tsx) (headless `Tabs`/`TabTrigger`, text-label buttons).
- `@expo/ui` (~57.0.18) is already a dependency. Its universal `Picker` works on iOS/Android/web; its `@expo/ui/community/datetime-picker` drop-in works on iOS/Android only, not web.

### Key Discoveries:

- `deploy-plan.md` line 26 confirms the _only_ documented column on `profiles` today is `id` — the baseline migration must be generated from the live schema (`supabase db pull`), not hand-authored from this note, in case anything undocumented exists.
- `expo-router/unstable-native-tabs`'s `NativeTabs.Trigger.Icon` supports `sf`/`md` (SF Symbols / Material Symbols) props as an alternative to `src={require(...)}` images — no new PNG asset is needed for a new tab (per `docs.expo.dev/router/advanced/native-tabs`).
- The universal `@expo/ui` `Picker` (`import { Picker } from '@expo/ui'`) renders on web too, unlike the community `DateTimePicker` drop-in, so the race-date field needs a native/web platform split (matching the existing `.tsx`/`.web.tsx` convention already used for `app-tabs` and `animated-icon`).

## Desired End State

A logged-in user opens a new "Profile" tab, sees a form pre-filled with their existing profile data (if any), can fill in/edit mileage, experience level, goal type + distance, and race date, gets inline validation feedback, and saves successfully via upsert. The `profiles` table schema change is captured in versioned migration files in the repo (even though F-01's full migration-tooling rollout is not otherwise in scope).

Verification: `npm run typecheck` and `npm run lint` pass; the migration files exist and were applied to the live Supabase project (human-run); manual walkthrough in Expo Go and web confirms save/reload/validation/RLS isolation (see per-phase Success Criteria).

## What We're NOT Doing

- Generating or displaying a training plan / calendar (S-03) — out of scope, blocked separately on the open roadmap question about progression percentages.
- Logging completed training sessions (S-04).
- A separate read-only "view profile" screen — the same form serves both create and edit (decided).
- Full F-01 migration-tooling rollout beyond what this change needs (e.g., CI integration for `supabase db push`, seed data, staging environments) — only the `profiles` baseline + this change's new columns are captured.
- Social/comparison features (PRD secondary success criterion, no FR attached).
- Any custom icon asset design — the new tab uses an SF Symbol / Material Symbol, not a bundled image.

## Implementation Approach

Three phases, each independently verifiable: (1) capture the schema change as a versioned SQL migration file — authored by the agent, applied by the human directly in the Supabase Dashboard's SQL Editor (no CLI; DB credentials stay out of agent hands); (2) a typed data-access hook mirroring `use-auth.tsx`; (3) the form screen itself plus tab-navigation wiring.

## Critical Implementation Details

- **RLS insert policy gap**: the documented baseline only mentions `select`/`update` policies on `profiles`. The new-fields migration wraps its `create policy ... for insert` in a `do $$ ... end $$` block that checks `pg_policies` first, so it only adds the policy if one doesn't already exist — without it, the upsert in Phase 2/3 would fail with a `42501` permission-denied error the first time a user saves.
- **Nullable columns, not `NOT NULL`**: the new columns must be nullable with CHECK constraints that explicitly permit `NULL` (e.g. `check (current_mileage_km is null or (current_mileage_km >= 0 and current_mileage_km <= 300))`). This lets a `profiles` row exist in a partially-filled state between signup and first save, while the app layer (Phase 3's submit-disabled validation) is what actually requires all fields before persisting a _complete_ profile.
- **Web has no drop-in date picker**: `@expo/ui/community/datetime-picker` is iOS/Android only. The race-date field needs a `race-date-field.tsx` (native) / `race-date-field.web.tsx` (web, plain `<input type="date">`) platform split, following the existing `app-tabs.tsx`/`.web.tsx` convention — not a single shared component.

## Phase 1: Supabase schema as code (profiles fields)

### Overview

Stand up minimal `supabase/` migration tooling and capture the schema change needed for FR-001's four profile fields, without taking on all of F-01's broader scope.

### Changes Required:

#### 1. Migration tooling bootstrap

**File**: `supabase/config.toml` (and the `supabase/` folder structure it implies)

**Intent**: Initialize the Supabase CLI project locally so schema changes can be expressed as versioned migration files instead of manual SQL-editor edits.

**Contract**: Created via `supabase init` (or `npx supabase init` if not installed as a devDependency). No hand-written content — accept the CLI's generated defaults.

#### 2. New profile-fields migration

**File**: `supabase/migrations/<timestamp>_add_profile_fields.sql`

**Intent**: Add the four FR-001 fields as nullable columns with validating CHECK constraints, and add the missing RLS `insert` policy if one doesn't already exist.

**Contract**: `ALTER TABLE profiles ADD COLUMN` for:

- `experience_level text` — `check (experience_level is null or experience_level in ('beginner', 'intermediate', 'advanced'))`
- `current_mileage_km numeric` — `check (current_mileage_km is null or (current_mileage_km >= 0 and current_mileage_km <= 300))`
- `goal_type text` — `check (goal_type is null or goal_type in ('5k', '10k', 'half_marathon', 'marathon', 'custom'))`
- `goal_distance_km numeric` — `check (goal_distance_km is null or goal_distance_km > 0)`
- `race_date date` — `check (race_date is null or race_date >= current_date + interval '7 days')`

All columns nullable, no default. The `create policy "profiles_insert_own" ...` statement is wrapped in a `do $$ ... end $$` block that checks `pg_policies` first, so it's a no-op if an insert policy already exists — no manual inspection needed before applying.

> **ADAPT (mid-implementation, Phase 1):** the plan originally called for `supabase link` + `supabase db pull` to generate a separate baseline migration and `supabase db push` to apply this one via CLI. The user does not want to use the Supabase CLI at all. Adapted to: no baseline migration file (dropped from scope — the CLI was the only mechanism that would have produced it); this migration's SQL was applied directly by the human pasting it into the Supabase Dashboard's SQL Editor, exactly like the original `profiles` table was created. The migration file above remains in the repo as a record of the change, but it was not applied _through_ the CLI — the dashboard run is the source of truth for what's actually live.

### Success Criteria:

#### Automated Verification:

- [ ] `supabase/config.toml` and `supabase/migrations/*_add_profile_fields.sql` exist in the repo
- [ ] `npm run typecheck` passes (unaffected by this phase, guards against accidental breakage)
- [ ] `npm run lint` passes

#### Manual Verification:

- [ ] You paste the new-fields migration SQL into the Supabase Dashboard's SQL Editor and run it (no CLI)
- [ ] Supabase Dashboard (Table Editor) confirms `profiles` now has the 5 new nullable columns; Authentication → Policies confirms an `insert` RLS policy restricted to `auth.uid() = id` exists (pre-existing or newly added)

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Profile data layer

### Overview

Add a typed row shape and a `use-profile` hook that fetches and upserts the current user's profile, mirroring the existing `use-auth.tsx` pattern.

### Changes Required:

#### 1. Profile types

**File**: `src/types/profile.ts`

**Intent**: Give the rest of the app a single typed source of truth for the `profiles` row shape and its enum-like fields, matching the nullable columns from Phase 1.

**Contract**: Exports `ExperienceLevel = 'beginner' | 'intermediate' | 'advanced'`, `GoalType = '5k' | '10k' | 'half_marathon' | 'marathon' | 'custom'`, a `ProfileRow` type with all five fields nullable, and a `GOAL_TYPE_PRESET_KM: Record<Exclude<GoalType, 'custom'>, number>` constant (`{ '5k': 5, '10k': 10, half_marathon: 21.1, marathon: 42.195 }`) used to derive `goal_distance_km` for preset goal types.

#### 2. `use-profile` hook

**File**: `src/hooks/use-profile.ts`

**Intent**: Fetch the signed-in user's profile row on mount and expose an upsert function, so the Phase 3 screen doesn't talk to Supabase directly. Mirrors `use-auth.tsx`'s shape (state + async functions) but does not need a context provider — only the profile screen consumes it today.

**Contract**: `useProfile()` returns `{ profile: ProfileRow | null, isLoading: boolean, error: string | null, saveProfile: (input: Omit<ProfileRow, 'id'>) => Promise<{ error: string | null }> }`. Reads `session` from `useAuth()` for the user id. `saveProfile` calls `supabase.from('profiles').upsert({ id: session.user.id, ...input })`.

### Success Criteria:

#### Automated Verification:

- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `src/types/profile.ts` and `src/hooks/use-profile.ts` exist and export the shapes described above

---

## Phase 3: Profile screen UI and navigation

### Overview

Build the form screen itself — mileage input, level/goal pickers, platform-split race-date field, inline validation, pre-fill from `useProfile()` — and wire a new "Profile" tab into both native and web tab layouts.

### Changes Required:

#### 1. Race date field (platform split)

**Files**: `src/components/race-date-field.tsx` (native), `src/components/race-date-field.web.tsx` (web)

**Intent**: Encapsulate the native-vs-web race-date input behind one component so `profile.tsx` doesn't need inline `Platform` branching.

**Contract**: Both variants share the props `{ value: Date | null, onValueChange: (date: Date) => void }`. Native uses `@expo/ui/community/datetime-picker` with `mode="date"` and `minimumDate` set to 7 days from today. Web renders a plain `<input type="date">` with an equivalent `min` attribute, wrapped so it fits the existing themed form styling.

#### 2. Profile screen

**File**: `src/app/(app)/profile.tsx`

**Intent**: The FR-001 data-entry/edit screen — loads the existing profile via `useProfile()`, pre-fills all fields, validates inline per field, and disables Save until every field is valid (decided validation strategy).

**Contract**: Fields: `current_mileage_km` (`TextInput`, numeric keyboard, 0–300 inline validation), `experience_level` (`@expo/ui` `Picker`, 3 items: Beginner/Intermediate/Advanced), `goal_type` (`@expo/ui` `Picker`, 5 items: 5K/10K/Half Marathon/Marathon/Custom) with a conditional custom-km `TextInput` shown only when `goal_type === 'custom'`, `race_date` (`RaceDateField` from above, inline validation for "must be ≥7 days out"). Save button calls `saveProfile`; follows `sign-in.tsx`'s `ThemedView type="backgroundElement"` card styling and `Spacing` tokens.

#### 3. Tab navigation wiring

**Files**: `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`

**Intent**: Make the new screen reachable via a "Profile" tab, consistent with the existing Home/Explore tabs.

**Contract**: `app-tabs.tsx` adds a `<NativeTabs.Trigger name="profile">` with `<NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>` and `<NativeTabs.Trigger.Icon sf="person.circle" md="person" />` (no new image asset). `app-tabs.web.tsx` adds a matching `<TabTrigger name="profile" href="/profile" asChild><TabButton>Profile</TabButton></TabTrigger>`.

### Success Criteria:

#### Automated Verification:

- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `src/app/(app)/profile.tsx` exists; both `app-tabs.tsx` and `app-tabs.web.tsx` include a "Profile" tab trigger

#### Manual Verification:

- [ ] On iOS/Android (Expo Go) and web: the Profile tab opens the form and all 4 fields render with their correct picker/input types
- [ ] Filling all fields with valid values enables Save; saving and reopening the screen shows the same pre-filled values (upsert + reload works)
- [ ] Entering an out-of-range mileage (e.g. 301 or −1) or a race date less than 7 days out shows an inline error and keeps Save disabled
- [ ] A second test account cannot see or overwrite the first account's profile values (RLS still isolates rows)

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful.

---

## Testing Strategy

### Unit Tests:

- No test runner is configured in this repo yet (per `AGENTS.md`); verification relies on `npm run typecheck` / `npm run lint` plus manual testing.

### Manual Testing Steps:

1. Sign in with a test account that has no existing profile row beyond `id`; open the Profile tab and confirm the form starts empty with Save disabled.
2. Fill in all 4 fields with valid values, save, navigate away and back — confirm the same values are pre-filled.
3. Try an out-of-range mileage and a too-soon race date — confirm inline errors and a disabled Save button.
4. Sign in with a second test account and confirm it sees its own (empty) profile, not the first account's data.

## Migration Notes

The new-fields migration was applied by pasting its SQL directly into the Supabase Dashboard's SQL Editor (see ADAPT note in Phase 1) rather than via CLI. No existing data needs backfilling since all new columns are nullable.

## References

- PRD: [context/foundation/prd.md](../../foundation/prd.md) (FR-001)
- Roadmap: [context/foundation/roadmap.md](../../foundation/roadmap.md) (S-02, F-01, S-01)
- Existing schema baseline: [context/foundation/deploy-plan.md](../../foundation/deploy-plan.md)
- Auth pattern to mirror: [src/hooks/use-auth.tsx](../../../src/hooks/use-auth.tsx)
- Form UI pattern to mirror: [src/app/sign-in.tsx](../../../src/app/sign-in.tsx)
- Navigation: [src/components/app-tabs.tsx](../../../src/components/app-tabs.tsx), [src/components/app-tabs.web.tsx](../../../src/components/app-tabs.web.tsx)
- Expo UI Picker (universal, web-compatible): https://docs.expo.dev/versions/v57.0.0/sdk/ui/universal/picker.md
- Expo UI DateTimePicker (drop-in, iOS/Android only): https://docs.expo.dev/versions/v57.0.0/sdk/ui/drop-in-replacements/datetimepicker.md
- Expo Router Native Tabs icon reference: https://docs.expo.dev/router/advanced/native-tabs.md

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Supabase schema as code (profiles fields)

#### Automated

- [x] 1.1 `supabase/config.toml` and `supabase/migrations/*_add_profile_fields.sql` exist in the repo — c504055
- [x] 1.2 `npm run typecheck` passes — c504055
- [x] 1.3 `npm run lint` passes — c504055

#### Manual

- [x] 1.4 New-fields migration SQL run directly in the Supabase Dashboard SQL Editor (no CLI) — c504055
- [x] 1.5 Dashboard confirms the 5 new nullable columns and an insert RLS policy on `profiles` — c504055

### Phase 2: Profile data layer

#### Automated

- [x] 2.1 `npm run typecheck` passes — 12f1c93
- [x] 2.2 `npm run lint` passes — 12f1c93
- [x] 2.3 `src/types/profile.ts` and `src/hooks/use-profile.ts` exist and export the documented shapes — 12f1c93

### Phase 3: Profile screen UI and navigation

#### Automated

- [x] 3.1 `npm run typecheck` passes
- [x] 3.2 `npm run lint` passes
- [x] 3.3 `src/app/(app)/profile.tsx` exists; both tab-layout files include a "Profile" tab trigger

#### Manual

- [ ] 3.4 Profile tab opens the form with correct field types on iOS/Android and web
- [ ] 3.5 Save/reload round-trip preserves entered values
- [ ] 3.6 Out-of-range mileage / too-soon race date show inline errors and block Save
- [ ] 3.7 RLS still isolates a second test account's profile
