# Redesign App — Implementation Plan

## Overview

Runing Adjuster currently looks unfinished: pure-black/pure-white surfaces, square inputs, and every screen hand-rolling its own `Pressable`/`TextInput` styling with no shared visual language. This plan builds a small design system — tokens plus four shared components — grounded in an energetic-sport aesthetic, and migrates every screen (sign-in, home, calendar, profile) and the tab bar onto it. Web-only component overrides and dead scaffold files are deleted along the way, per the change's explicit "never use web" instruction.

## Current State Analysis

- `src/constants/theme.ts` already holds the project's token file (`Colors`, `Fonts`, `Spacing`, `BottomTabInset`, `MaxContentWidth`) — per the `expo-design-system` skill's "adopt before you build" rule, this file is extended in place, not replaced.
- `Colors.light.background`/`Colors.dark.background` are literal `#ffffff`/`#000000` — the direct cause of the "tragicznie, czarna" complaint. There is no typography ramp, radius scale, shadow scale, or motion scale.
- `ThemedText` ([themed-text.tsx](../../../src/components/themed-text.tsx)) and `ThemedView` ([themed-view.tsx](../../../src/components/themed-view.tsx)) are the only shared primitives; every screen otherwise defines its own `StyleSheet` for buttons, cards, and inputs.
- `src/app/sign-in.tsx`, `src/app/(app)/index.tsx`, `src/app/(app)/calendar.tsx`, `src/app/(app)/profile.tsx` each duplicate the same `Pressable`-as-button and raw-`TextInput` patterns.
- `src/components/app-tabs.tsx` drives the tab bar via `expo-router/unstable-native-tabs` (SDK 57 — correct import for this SDK). The `home` tab uses a raster PNG while `profile`/`calendar` use SF Symbols/Material icons — inconsistent.
- `.web.tsx` overrides (`app-tabs.web.tsx`, `animated-icon.web.tsx`, `race-date-field.web.tsx`) and dead scaffold leftovers (`hint-row.tsx`, `external-link.tsx`, `animated-icon.module.css`) are unused in the native app and are called out for removal in the change notes ("Pierdol komponenty dla webu bo nigdy z nich nie będziemy korzystać").
- `expo-glass-effect` and `expo-symbols` are installed SDK 57 dependencies, barely used today (symbols only inside the `.web.tsx` file being deleted).
- No visual regression tooling exists (`vitest` only covers [training-plan-generator.ts](../../../src/lib/training-plan-generator.ts)); verification is manual, in Expo Go.

### Key Discoveries:

- [theme.ts:9-24](../../../src/constants/theme.ts) — only 5 color roles exist today (`text`, `background`, `backgroundElement`, `backgroundSelected`, `textSecondary`), no accent color at all.
- [themed-text.tsx:8](../../../src/components/themed-text.tsx) — `ThemedText`'s `type` prop is the de facto typography API; every screen already imports it, so extending its `type` union is the natural integration point for the new type ramp.
- [app-tabs.web.tsx:9](../../../src/components/app-tabs.web.tsx), [hint-row.tsx](../../../src/components/hint-row.tsx), [external-link.tsx](../../../src/components/external-link.tsx) — confirmed dead/web-only via grep; nothing in the native app tree imports them.
- Expo Router's native tabs docs confirm the current `expo-router/unstable-native-tabs` import is correct for SDK 57 and that `backgroundColor`/`indicatorColor` on `NativeTabs` **have no effect on iOS 26+** (Liquid Glass derives tab bar background from content behind it) — color/theme consistency instead comes from `ThemeProvider`'s `DarkTheme`/`DefaultTheme` (already wired in [\_layout.tsx](../../../src/app/_layout.tsx)) plus `tintColor`/`iconColor`.

## Desired End State

Every screen in the app draws from one token file and four shared components. Light and dark mode both use softened, layered surfaces (no literal `#000000`/`#ffffff`), with one energetic accent color used consistently for primary actions and one secondary "progress" accent for completed/positive states. The tab bar uses a consistent SF Symbol/Material icon on all three tabs. Verification: run the app in Expo Go, cycle through sign-in → home → calendar → profile in both light and dark mode, and confirm every screen shares the same spacing rhythm, radius, type scale, and button/card style — no screen still uses the old flat-black/flat-white look or an ad hoc `Pressable` button.

### Key Discoveries:

- (see Current State Analysis above)

## What We're NOT Doing

- Not touching business logic/hooks (`use-training-plan.ts`, `use-profile.ts`, `use-auth.tsx`, `training-plan-generator.ts`) — this is a presentation-only redesign.
- Not rewrapping native controls that already carry their own design language: `@expo/ui`'s `Picker`/`Host` and `RaceDateField`'s native date picker stay as-is, only their surrounding layout/spacing is retouched.
- Not replacing `expo-router/unstable-native-tabs` with a custom JS tab bar (confirmed: keep native tabs, restyle only).
- Not building components beyond the confirmed core set (no `Badge`, `Divider`, `ListRow`, `Avatar`, `ProgressBar` — add only if a screen actually needs one).
- Not removing or changing `src/hooks/use-color-scheme.web.ts` — it's a platform hook, not a "component," and the change notes' "no web components" instruction targets UI overrides, not platform hooks needed for the web build to keep working.
- Not adding visual regression/snapshot tooling (e.g., Storybook, Playwright screenshots) — verification stays manual per the confirmed approach.
- Not redesigning the app icon artwork — only the splash screen background color is updated to match the new palette.
- Not adding VoiceOver-specific announcements or reduce-motion handling beyond the existing accessibility roles/labels and standard Dynamic Type support.

## Implementation Approach

Build bottom-up: tokens first (nothing else can be consistent without them), then the four shared components that every screen will consume, then the tab bar shell, then each screen in turn. This order means every later phase has real primitives to build on instead of guessing at an evolving API. Each phase is independently verifiable (lint + typecheck automated, one screen/area to manually eyeball in light and dark mode), which matches the project's actual verification method — there's no visual regression suite, so small, reviewable phases are the only safety net.

## Critical Implementation Details

- **iOS 26 tab bar color**: `NativeTabs`'s `backgroundColor`/`indicatorColor` props only take effect on iOS 18 and earlier — on iOS 26+ the system draws the tab bar with Liquid Glass and derives its background from the content behind it. Consistency instead comes from the `ThemeProvider` `DarkTheme`/`DefaultTheme` wrapper already in [\_layout.tsx](../../../src/app/_layout.tsx) (keep it in sync with the new tokens) plus the `tintColor`/`iconColor` props for the selected-icon/label color. Don't spend time tuning `backgroundColor` to "fix" tab bar color on a modern device — it won't.
- **Radius + `borderCurve`**: every non-capsule radius token must be paired with `borderCurve: "continuous"` on iOS to render as a true squircle instead of a circular-arc rounded corner — a one-line style addition, easy to forget per component.
- **Shadows via `boxShadow` string**: use the new RN `boxShadow` style string (e.g. `"0 1px 2px rgba(0,0,0,0.06)"`) for the `Card` component's elevation, not the legacy `shadowColor`/`shadowOffset`/`shadowOpacity`/`elevation` prop set — keeps one cross-platform syntax instead of two.
- **Dynamic Type headroom**: the existing summary/session rows (`styles.summaryRow`, `styles.sessionRow` in `index.tsx`/`calendar.tsx`) are tight `flexDirection: "row"` layouts with no wrap allowance. When migrating these onto the new type tokens, add `flexWrap`/`minHeight` headroom so a row doesn't clip at larger accessibility text sizes — don't cap `maxFontSizeMultiplier` instead.

## Phase 1: Design tokens

### Overview

Expand `src/constants/theme.ts` in place with a full color ramp, typography scale, radius scale, shadow scale, and motion durations. Align the splash screen background in `app.json` to the new palette.

### Changes Required:

#### 1. Color ramp

**File**: `src/constants/theme.ts`

**Intent**: Replace the 5-role flat palette with softened, layered light/dark surfaces plus an energetic accent pair, fixing the "pure black/white" complaint directly and giving every other token/component a real palette to draw from.

**Contract**: `Colors.light` / `Colors.dark` each gain: `background` (softened, not literal `#ffffff`/`#000000`), `surface` (card/element background, replaces `backgroundElement`), `surfaceSelected` (replaces `backgroundSelected`), `border`, `text` (softened, not literal pure black/white), `textSecondary`, `accent` ("Ember" — energetic orange-red, e.g. `#FF5C39` light / `#FF7452` dark), `onAccent` (`#FFFFFF`, text/icon color on an accent-filled surface), `progress` ("Trail" — a deep teal/green for completed/positive states, e.g. `#0F8A72` light / `#27A98B` dark). Keep `backgroundElement`/`backgroundSelected` as deprecated no-op aliases is explicitly **not** required — every consumer is updated in this same change (Phases 2–7), so rename directly; `ThemeColor` stays `keyof typeof Colors.light & keyof typeof Colors.dark`.

#### 2. Typography scale

**File**: `src/constants/theme.ts`

**Intent**: Replace the ad hoc `title`/`subtitle`/`small`/`smallBold` sizes (currently defined inline in `themed-text.tsx`) with a named, exported type ramp mirroring the native text-style scale, so every screen's headings/body/labels come from one place.

**Contract**: Export a `Type` (or similarly named) record with steps `largeTitle` (34/41, weight 700), `title` (28/34, weight 700), `headline` (17/22, weight 600), `body` (16/24, weight 400 — the current `default`), `label` (15/20, weight 600 — replaces `smallBold`), `subhead` (14/20, weight 500 — replaces `small`), `caption` (12/16, weight 500), `link` (15/20, weight 600, colored with `accent` — replaces `linkPrimary`'s hardcoded `#3c87f7`). Each step is a `TextStyle`-shaped object (`fontSize`, `lineHeight`, `fontWeight`); color is applied separately by `ThemedText` from the active theme, except `link` which carries the accent color as part of the step per the existing `linkPrimary` precedent.

#### 3. Radius, shadow, and motion tokens

**File**: `src/constants/theme.ts`

**Intent**: Give `Card`/`Button`/`TextField` a shared rounding and elevation language instead of each screen picking its own `borderRadius` number, and give future animations shared duration constants.

**Contract**: Export `Radius = { sm: 8, md: 12, lg: 20, full: 9999 }`, `Shadow = { card: "<boxShadow string>", raised: "<boxShadow string>" }` (see Critical Implementation Details), `Motion = { fast: 150, base: 250, slow: 400 }`.

#### 4. Splash screen alignment

**File**: `app.json`

**Intent**: Replace the current `expo-splash-screen` plugin's `backgroundColor` (`#208AEF`, unrelated blue) with the new palette's accent or background token so the first thing a user sees matches the redesigned app.

**Contract**: Update the `backgroundColor` field under the `expo-splash-screen` plugin config to the new light-mode `background` value (softened off-white) — app icon artwork itself is unchanged (confirmed out of scope).

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type checking passes: `npm run typecheck`

#### Manual Verification:

- Launching the app in Expo Go shows the new splash background color before the animated splash overlay takes over

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Core components

### Overview

Build the four confirmed shared primitives (`Button`, `Card`, `TextField`, `EmptyState`) and rewire `ThemedText`/`ThemedView` onto the Phase 1 tokens.

### Changes Required:

#### 1. `ThemedText` retyping

**File**: `src/components/themed-text.tsx`

**Intent**: Replace the inline `StyleSheet` definitions with lookups into the Phase 1 `Type` scale, and update the `type` prop union to the new step names (`largeTitle`, `title`, `headline`, `body`, `label`, `subhead`, `caption`, `link`), dropping `code` (unused anywhere in the app today — confirm via grep before removing).

**Contract**: `ThemedTextProps['type']` becomes the new union; default remains `'body'` (renamed from `'default'`). Every call site across Phases 4–7 is updated to the new names in the same change.

#### 2. `Button`

**File**: `src/components/button.tsx` (new)

**Intent**: One shared button replacing every screen's hand-rolled `Pressable` + `ThemedView`/`ThemedText` combo (sign-in submit, home generate/regenerate, calendar confirm, profile save/sign-out).

**Contract**: Props `variant: 'primary' | 'secondary' | 'ghost'` (default `'primary'`), `size: 'sm' | 'md'` (default `'md'`), `title: string`, `loading?: boolean`, `disabled?: boolean`, `style?: StyleProp<ViewStyle>` (merged last). States: default, pressed (opacity/scale feedback via `Pressable`'s function-style `style`), disabled (reduced opacity), loading (swap label for `ActivityIndicator`, keep `accessibilityLabel` so the control stays announced). Follows the `expo-design-system` skill's Button contract example directly — no need to deviate from its shape.

#### 3. `Card`

**File**: `src/components/card.tsx` (new)

**Intent**: Replace every screen's `ThemedView type="backgroundElement" style={{ borderRadius, padding, gap }}` block with one component carrying the token-driven radius/shadow/padding, accepting `children` (composition over configuration — no content props).

**Contract**: Props `elevated?: boolean` (toggles `Shadow.card` vs. no shadow — flat sits on `surface`, elevated adds `Shadow.raised`), `style?: StyleProp<ViewStyle>` merged last. Internally: `backgroundColor: theme.surface`, `borderRadius: Radius.md`, `borderCurve: "continuous"`, `padding: Spacing.four`, `gap: Spacing.three` as defaults, all overridable via `style`.

#### 4. `TextField`

**File**: `src/components/text-field.tsx` (new)

**Intent**: Replace every raw `TextInput` + separately-rendered label/error pattern (sign-in email/password, profile mileage/custom-km, calendar session tempo/notes) with one component that owns label, input, focus ring, and optional error/hint text.

**Contract**: Props mirror `TextInputProps` plus `label: string`, `error?: string`, `hint?: string`. Focus state (`onFocus`/`onBlur`) swaps the border color to `accent`; `error` present swaps it to a red/error role (reuse `Colors.light/dark` — **add an `error` color role in this phase** since none exists yet, e.g. `#D1433A` light / `#FF6B5E` dark, used only for this and inline error text). Multiline inputs (the calendar "Notes" field) stay supported via a passthrough `multiline` prop.

#### 5. `EmptyState`

**File**: `src/components/empty-state.tsx` (new)

**Intent**: Replace the ad hoc "No training plan yet" / "No sessions scheduled" text blocks on Home and Calendar with one consistent component (icon + title + description), per the confirmed decision to standardize empty/error states.

**Contract**: Props `icon` (an SF Symbol/Material name pair, rendered via `expo-symbols`' `SymbolView`), `title: string`, `description?: string`. No action-button slot in this phase — none of the current empty states need one (confirmed scope: Home/Calendar empty states are informational only).

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type checking passes: `npm run typecheck`

#### Manual Verification:

- Each new component (`Button` variants/sizes/states, `Card` flat/elevated, `TextField` default/focused/error, `EmptyState`), temporarily previewed in the app, renders with correct colors, radius, and spacing in both light and dark mode

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 3: Navigation shell

### Overview

Restyle the tab bar onto the new tokens with consistent icons, and delete every web-only override and dead scaffold file called out in the change notes.

### Changes Required:

#### 1. Tab bar restyle

**File**: `src/components/app-tabs.tsx`

**Intent**: Apply the new accent/surface tokens and give the `home` tab a proper SF Symbol/Material icon to match `profile`/`calendar`, instead of the current raster PNG.

**Contract**: `NativeTabs.Trigger.Icon` for `index` becomes `sf="house.fill" md="home"` (dropping the `require(".../home.png")` + `renderingMode="template"` usage). `NativeTabs`' `iconColor`/`tintColor` (not `backgroundColor`/`indicatorColor` — see Critical Implementation Details) drive the selected-tab color from the new `accent` token.

#### 2. Delete web overrides and dead scaffold files

**Files**: `src/components/app-tabs.web.tsx`, `src/components/animated-icon.web.tsx`, `src/components/animated-icon.module.css`, `src/components/race-date-field.web.tsx`, `src/components/hint-row.tsx`, `src/components/external-link.tsx`

**Intent**: Remove the unused `.web.tsx` platform overrides and dead create-expo-app scaffold leftovers per the change notes' explicit "no web components" instruction — confirmed via grep that nothing in the native app tree imports `HintRow`, `ExternalLink`, or the `.web.tsx` files.

**Contract**: Files deleted outright; no replacement needed since nothing references them.

#### 3. Documentation cleanup

**File**: `AGENTS.md`

**Intent**: The "Project Structure & Module Organization" section cites `app-tabs.web.tsx` as the example `.web.tsx` platform override — that file no longer exists after this phase.

**Contract**: Remove the now-stale `app-tabs.web.tsx` example reference from the `.web.tsx` bullet (keep the bullet itself — the `.web.tsx` convention still exists for `use-color-scheme.web.ts`).

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type checking passes: `npm run typecheck`
- No remaining references to deleted files/symbols: `grep -rn "app-tabs.web\|HintRow\|ExternalLink\|animated-icon.web\|race-date-field.web" src/ AGENTS.md` returns nothing

#### Manual Verification:

- Tab bar (Home/Profile/Calendar) renders with the new accent color and a consistent icon on all three tabs, in both light and dark mode, on iOS and Android (Expo Go)

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 4: Sign-in screen

### Overview

Rebuild `sign-in.tsx` with `Card`, `TextField`, and `Button`.

### Changes Required:

#### 1. Sign-in screen rebuild

**File**: `src/app/sign-in.tsx`

**Intent**: Replace the raw `TextInput` + `Pressable` form with `TextField` (email, password) and `Button` (submit), inside a `Card`. Keep the existing `signIn`/`signUp` mode-toggle behavior and error-display logic unchanged — only the presentation layer changes.

**Contract**: `ThemedText type="title"` → `type="largeTitle"` for the screen title; the error message renders via `TextField`'s own error slot where it's tied to a specific field, otherwise as a `ThemedText type="subhead"` row as today (there's no per-field error distinction in `use-auth`'s current error shape, so keep it as a form-level error line — confirmed not to require a backend/hook change).

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type checking passes: `npm run typecheck`

#### Manual Verification:

- Sign in and sign up flows still work end-to-end with the new UI (valid credentials succeed, invalid credentials show the error state) in both light and dark mode

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 5: Home screen

### Overview

Rebuild `(app)/index.tsx`'s plan summary, week-1 session list, and empty/loading states with the new components.

### Changes Required:

#### 1. Home screen rebuild

**File**: `src/app/(app)/index.tsx`

**Intent**: Replace the `ThemedView type="backgroundElement"` cards with `Card`, the generate/regenerate `Pressable` with `Button` (`loading` prop driven by the existing `isGenerating` state instead of manually swapping label text), and the "No training plan yet" block with `EmptyState`. Session rows adopt the new type tokens with the Dynamic-Type headroom called out in Critical Implementation Details.

**Contract**: No change to `useProfile`/`useTrainingPlan` call shape — this phase only touches JSX/`StyleSheet`. The plan-summary "goal not reached" note and the complete-your-profile prompt keep their current conditions, re-styled as `subhead` text.

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type checking passes: `npm run typecheck`

#### Manual Verification:

- With no plan: `EmptyState` renders correctly. After generating a plan: summary card and Week 1 session list render correctly with the new tokens, in both light and dark mode. Generate/Regenerate button shows its loading state correctly during generation

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 6: Calendar screen

### Overview

Rebuild `(app)/calendar.tsx`'s week/session list and the per-session expand/collapse confirm form with the new components.

### Changes Required:

#### 1. Calendar screen rebuild

**File**: `src/app/(app)/calendar.tsx`

**Intent**: Replace the per-week `ThemedView type="backgroundElement"` card with `Card`, the no-plan/no-sessions text blocks with `EmptyState`, the tempo/notes `TextInput`s with `TextField` (notes keeps `multiline`), and the "Confirm" `Pressable` with `Button` (`loading` driven by the existing `isSubmitting` state). A completed session's "Confirmed" label uses the new `progress` ("Trail") accent color to visually mark positive state, per the energetic-sport direction.

**Contract**: No change to `useTrainingPlan`'s `confirmSession` call shape. Expand/collapse interaction (`expandedSessionId` state) is unchanged — only the expanded form's fields move onto `TextField`.

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type checking passes: `npm run typecheck`

#### Manual Verification:

- Weeks/sessions list renders correctly with the new tokens; expanding a session shows the `TextField`-based form; confirming a session updates its "Confirmed" state with the progress accent color; empty/error states render via `EmptyState`; verified in both light and dark mode

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 7: Profile screen

### Overview

Rebuild `(app)/profile.tsx`'s form fields and actions with the new components, leaving the native `@expo/ui` `Picker`/`Host` and `RaceDateField` controls untouched apart from surrounding spacing.

### Changes Required:

#### 1. Profile screen rebuild

**File**: `src/app/(app)/profile.tsx`

**Intent**: Replace the mileage/custom-km `TextInput`s with `TextField` (validation error text moves into `TextField`'s `error` slot instead of a separate `ThemedText` line), wrap the form in `Card`, and replace the Save/Sign out `Pressable`s with `Button` (`variant="primary"` for Save, `variant="ghost"` for Sign out). The `Host`/`Picker` (experience level, goal) and `RaceDateField` stay exactly as-is — per the confirmed "don't rewrap native controls" rule — only their surrounding label spacing moves onto the token scale.

**Contract**: No change to `useProfile`'s `saveProfile` call shape or the existing client-side validation logic (`mileageValid`, `raceDateValid`, `customKmValid`) — only where those error strings render.

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type checking passes: `npm run typecheck`
- Full regression check: `npm run test`

#### Manual Verification:

- Profile form (mileage, experience level, goal, race date) saves correctly with the new UI; validation errors render via `TextField`'s error slot; native Picker/RaceDateField controls still work; Sign out works; verified in both light and dark mode

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful. This is the final phase — confirm the whole app (sign-in → home → calendar → profile) feels visually consistent before closing out the change.

---

## Testing Strategy

### Unit Tests:

- No new unit tests — this is a presentation-only change. The existing `training-plan-generator.test.ts` suite must continue passing unchanged (`npm run test` in Phase 7 is the regression gate).

### Integration Tests:

- None — no integration test runner exists for UI in this project.

### Manual Testing Steps:

1. Run the app via Expo Go (`npm start`) on both a light-mode and dark-mode device/simulator.
2. Walk through sign-in → home (generate a plan) → calendar (expand and confirm a session) → profile (edit and save) in each mode, per the phase-level manual criteria above.
3. Confirm every screen shares the same spacing rhythm, radius, type scale, and button/card styling — no screen still shows the old flat-black/flat-white look or an ad hoc `Pressable`-as-button.

## Performance Considerations

None beyond standard RN rendering — no new lists, animations, or heavy assets are introduced; `expo-glass-effect`/expressive animation were explicitly declined in favor of subtle micro-interactions already provided by `Pressable`'s pressed-state feedback.

## Migration Notes

Not applicable — no data model or schema changes. `ThemedText`'s `type` prop values are renamed (not aliased) since every call site is updated within this same change; a stray unmigrated usage would surface as a TypeScript error during `npm run typecheck` in the phase that touches it.

## References

- Change notes: [context/changes/redesign-app/change.md](./change.md)
- Product scope: [context/foundation/prd.md](../../foundation/prd.md)
- Stack: [context/foundation/tech-stack.md](../../foundation/tech-stack.md)
- Design guidance: `.agents/skills/frontend-design/SKILL.md`, `.agents/skills/expo-design-system/SKILL.md`, `.agents/skills/expo-native-ui/SKILL.md`, `.agents/skills/expo-animation/SKILL.md`
- Expo Router native tabs (iOS 26 Liquid Glass tab bar color behavior, `expo-router/unstable-native-tabs` for SDK 57): https://docs.expo.dev/router/advanced/native-tabs/
- `expo-glass-effect` / `expo-symbols` reference (SDK 57, confirmed installed but unused): https://docs.expo.dev/versions/v57.0.0/sdk/glass-effect/, https://docs.expo.dev/versions/v57.0.0/sdk/symbols/
- Current tokens: [src/constants/theme.ts](../../../src/constants/theme.ts)
- Current shared primitives: [src/components/themed-text.tsx](../../../src/components/themed-text.tsx), [src/components/themed-view.tsx](../../../src/components/themed-view.tsx)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Design tokens

#### Automated

- [x] 1.1 Lint passes: `npm run lint` — de4634f
- [x] 1.2 Type checking passes: `npm run typecheck` — de4634f

#### Manual

- [x] 1.3 Launching the app in Expo Go shows the new splash background color before the animated splash overlay takes over — de4634f

### Phase 2: Core components

#### Automated

- [x] 2.1 Lint passes: `npm run lint` — 1e17929
- [x] 2.2 Type checking passes: `npm run typecheck` — 1e17929

#### Manual

- [x] 2.3 Each new component (Button variants/sizes/states, Card flat/elevated, TextField default/focused/error, EmptyState), temporarily previewed in the app, renders with correct colors, radius, and spacing in both light and dark mode

### Phase 3: Navigation shell

#### Automated

- [x] 3.1 Lint passes: `npm run lint` — 02a0c88
- [x] 3.2 Type checking passes: `npm run typecheck` — 02a0c88
- [x] 3.3 No remaining references to deleted files/symbols: `grep -rn "app-tabs.web\|HintRow\|ExternalLink\|animated-icon.web\|race-date-field.web" src/ AGENTS.md` returns nothing — 02a0c88

#### Manual

- [x] 3.4 Tab bar (Home/Profile/Calendar) renders with the new accent color and a consistent icon on all three tabs, in both light and dark mode, on iOS and Android — 02a0c88

### Phase 4: Sign-in screen

#### Automated

- [x] 4.1 Lint passes: `npm run lint` — 500b927
- [x] 4.2 Type checking passes: `npm run typecheck` — 500b927

#### Manual

- [x] 4.3 Sign in and sign up flows still work end-to-end with the new UI in both light and dark mode — 500b927

### Phase 5: Home screen

#### Automated

- [x] 5.1 Lint passes: `npm run lint` — feca93a
- [x] 5.2 Type checking passes: `npm run typecheck` — feca93a

#### Manual

- [x] 5.3 Empty state, plan summary, and Week 1 session list render correctly with the new tokens; Generate/Regenerate button shows its loading state; verified in both light and dark mode — feca93a

### Phase 6: Calendar screen

#### Automated

- [x] 6.1 Lint passes: `npm run lint` — ec74f4b
- [x] 6.2 Type checking passes: `npm run typecheck` — ec74f4b

#### Manual

- [x] 6.3 Weeks/sessions list, expand/collapse form, confirm action, and empty/error states render correctly with the new tokens; verified in both light and dark mode — ec74f4b

### Phase 7: Profile screen

#### Automated

- [x] 7.1 Lint passes: `npm run lint` — ad3db04
- [x] 7.2 Type checking passes: `npm run typecheck` — ad3db04
- [x] 7.3 Full regression check: `npm run test` — ad3db04

#### Manual

- [x] 7.4 Profile form saves correctly with the new UI, validation errors render via TextField, native Picker/RaceDateField controls still work, Sign out works; verified in both light and dark mode; whole app feels visually consistent end-to-end — ad3db04
