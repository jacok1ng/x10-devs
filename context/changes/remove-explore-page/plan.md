# Remove Explore Page Implementation Plan

## Overview

Remove the Explore tab and its screen (unmodified Expo starter boilerplate) from both the native and web tab navigators, relocating the app's only `signOut` control to the Profile page first so sign-out capability is never lost mid-change, then deleting the now-dead boilerplate components and images that only Explore used.

## Current State Analysis

- Explore is wired into two separate tab-list implementations: `src/components/app-tabs.tsx` (native, via `NativeTabs.Trigger name="explore"`) and `src/components/app-tabs.web.tsx` (web, via `TabTrigger name="explore" href="/explore"`) — both need the Explore entry removed to actually remove the tab on every platform.
- `src/app/(app)/explore.tsx` is unmodified Expo starter content: Expo/React Native docs links, `Collapsible` demo sections, and a `WebBadge`. It is the **only** place in the app that calls `useAuth().signOut` — there is currently no other sign-out control anywhere in the app.
- `src/app/(app)/profile.tsx` already establishes the button pattern this plan reuses for Sign out: a `Pressable` styled with `({ pressed }) => [styles.x, pressed && styles.pressed]`, rendering a `ThemedText type="linkPrimary"` label, sitting below the screen's form content.
- `Collapsible` (`src/components/ui/collapsible.tsx`) and `WebBadge` (`src/components/web-badge.tsx`) are imported nowhere else in `src/` — confirmed via workspace-wide search. Removing Explore makes both components, and the images they or Explore exclusively require (`assets/images/tutorial-web.png`, `assets/images/react-logo.png`/`@2x`/`@3x`, `assets/images/expo-badge.png`/`expo-badge-white.png`, `assets/images/tabIcons/explore.png`), unreferenced.
- `ExternalLink` (`src/components/external-link.tsx`) stays — it's also used by `app-tabs.web.tsx`'s "Docs" link, independent of Explore.

### Key Discoveries:

- `signOut` is called in exactly one place: [src/app/(app)/explore.tsx:69](<../../../src/app/(app)/explore.tsx#L69>) — confirmed via workspace-wide search for `signOut`.
- `Collapsible`/`WebBadge` have no other importers — confirmed via workspace-wide search; safe to delete alongside their exclusive images.
- `app.json` has no references to any of the images this plan deletes — confirmed via search.

## Desired End State

The bottom tab bar (native and web) shows only Home, Profile, and Calendar — no Explore entry. `src/app/(app)/explore.tsx` no longer exists. The Profile screen has a working "Sign out" control that signs the user out and returns them to the sign-in screen. `Collapsible`, `WebBadge`, and the images only Explore/WebBadge used are deleted from the repo.

Verification: `npm run typecheck` and `npm run lint` pass after each phase; manual walkthrough confirms Sign out works from Profile, the Explore tab is gone on both native and web, and no leftover imports of the deleted components remain.

### Key Discoveries:

- See "Current State Analysis" above.

## What We're NOT Doing

- No new Settings/Account screen — Sign out moves to the existing Profile page, not a new route.
- No change to `useAuth`/`signOut` implementation itself — only where it's called from.
- No change to the Home or Calendar tabs beyond their position in the (now 3-item) tab list.
- No cleanup of generic starter assets unrelated to Explore (e.g. app icons, splash screen) — only images exclusively used by Explore/`WebBadge`/`Collapsible`'s demo content.

## Implementation Approach

Three phases, ordered so the app is never left without a way to sign out: (1) add Sign out to Profile; (2) remove the Explore tab trigger from both navigators and delete the route; (3) delete the now-orphaned boilerplate components and their exclusive images.

## Phase 1: Add Sign out to Profile page

### Overview

Give the user a way to sign out from the Profile screen, using the screen's existing button pattern, before Explore (today's only sign-out entry point) is removed.

### Changes Required:

#### 1. Sign out control on Profile

**File**: `src/app/(app)/profile.tsx`

**Intent**: Let the user sign out from Profile instead of Explore. Reuses the screen's existing `useTheme`/`Pressable` button pattern (see the `Save` button) rather than introducing a new UI primitive.

**Contract**: Import `useAuth` and destructure `signOut`. Add a `Pressable` below the existing `Save` button, styled consistently with it (`pressed` opacity pattern), rendering `ThemedText type="linkPrimary"` with the label "Sign out", calling `signOut()` on press. No loading/disabled state needed — `signOut()` already resolves quickly and the auth-gated `Stack.Protected` guard in `src/app/_layout.tsx` unmounts this screen once the session clears.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes

#### Manual Verification:

- On the Profile screen, a "Sign out" control is visible below Save
- Tapping it signs the user out and returns them to the sign-in screen

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Remove Explore tab and route

### Overview

Remove the Explore entry from both the native and web tab navigators, and delete its screen file now that Sign out no longer depends on it.

### Changes Required:

#### 1. Native tab list

**File**: `src/components/app-tabs.tsx`

**Intent**: Drop Explore from the native bottom tab bar.

**Contract**: Remove the `<NativeTabs.Trigger name="explore">...</NativeTabs.Trigger>` block entirely. `index`, `profile`, and `calendar` triggers are unaffected.

#### 2. Web tab list

**File**: `src/components/app-tabs.web.tsx`

**Intent**: Drop Explore from the web bottom tab bar.

**Contract**: Remove the `<TabTrigger name="explore" href="/explore" asChild>...</TabTrigger>` block entirely. `home`, `profile`, and `calendar` triggers are unaffected.

#### 3. Explore route

**File**: `src/app/(app)/explore.tsx`

**Intent**: Delete the screen now that no tab routes to it.

**Contract**: Delete the file.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes
- `src/app/(app)/explore.tsx` no longer exists
- Neither `app-tabs.tsx` nor `app-tabs.web.tsx` contains the string `explore`

#### Manual Verification:

- On native (Expo Go) and web, the bottom tab bar shows only Home, Profile, and Calendar

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 3: Delete orphaned boilerplate

### Overview

Delete the components and images that were exclusively used by the now-removed Explore screen.

### Changes Required:

#### 1. Orphaned components

**Files**: `src/components/ui/collapsible.tsx`, `src/components/web-badge.tsx`

**Intent**: Remove dead code — neither component has any remaining importer after Phase 2.

**Contract**: Delete both files.

#### 2. Orphaned images

**Files**: `assets/images/tutorial-web.png`, `assets/images/react-logo.png`, `assets/images/react-logo@2x.png`, `assets/images/react-logo@3x.png`, `assets/images/expo-badge.png`, `assets/images/expo-badge-white.png`, `assets/images/tabIcons/explore.png`

**Intent**: Remove image assets that were exclusively required by Explore's demo content or by `WebBadge`.

**Contract**: Delete all seven files.

### Success Criteria:

#### Automated Verification:

- `npm run typecheck` passes
- `npm run lint` passes
- Workspace-wide search for `Collapsible` and `WebBadge` imports returns no results
- The listed image files no longer exist

### Testing Strategy

(see repo-wide Testing Strategy below)

---

## Testing Strategy

### Unit Tests:

- None added — this is a deletion/relocation change with no new logic to protect. `npm run typecheck`/`npm run lint` are this change's only automated gates, consistent with the repo's existing testing approach for non-algorithmic changes.

### Manual Testing Steps:

1. Open the app (Expo Go and web); confirm Sign out works from the Profile screen.
2. Confirm the bottom tab bar shows only Home, Profile, and Calendar on both platforms.
3. Confirm no console/bundler errors reference a missing `explore` route or deleted asset.

## Migration Notes

None — no data model or backend changes. `.expo/types/router.d.ts` (gitignored, generated) will drop the `/explore` href literal on its next regeneration; per existing repo notes this regeneration is known to be unreliable in this sandbox and is not a code defect.

## References

- Screens/components removed: [src/app/(app)/explore.tsx](<../../../src/app/(app)/explore.tsx>), [src/components/ui/collapsible.tsx](../../../src/components/ui/collapsible.tsx), [src/components/web-badge.tsx](../../../src/components/web-badge.tsx)
- Navigators modified: [src/components/app-tabs.tsx](../../../src/components/app-tabs.tsx), [src/components/app-tabs.web.tsx](../../../src/components/app-tabs.web.tsx)
- Screen modified: [src/app/(app)/profile.tsx](<../../../src/app/(app)/profile.tsx>)
- Auth hook: [src/hooks/use-auth.tsx](../../../src/hooks/use-auth.tsx)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Add Sign out to Profile page

#### Automated

- [x] 1.1 `npm run typecheck` passes — efc0a60
- [x] 1.2 `npm run lint` passes — efc0a60

#### Manual

- [x] 1.3 A "Sign out" control is visible below Save on the Profile screen — efc0a60
- [x] 1.4 Tapping it signs the user out and returns them to the sign-in screen — efc0a60

### Phase 2: Remove Explore tab and route

#### Automated

- [x] 2.1 `npm run typecheck` passes — eaa48ea
- [x] 2.2 `npm run lint` passes — eaa48ea
- [x] 2.3 `src/app/(app)/explore.tsx` no longer exists — eaa48ea
- [x] 2.4 Neither `app-tabs.tsx` nor `app-tabs.web.tsx` contains the string `explore` — eaa48ea

#### Manual

- [x] 2.5 On native (Expo Go) and web, the bottom tab bar shows only Home, Profile, and Calendar — eaa48ea

### Phase 3: Delete orphaned boilerplate

#### Automated

- [x] 3.1 `npm run typecheck` passes — 92d61ab
- [x] 3.2 `npm run lint` passes — 92d61ab
- [x] 3.3 Workspace-wide search for `Collapsible` and `WebBadge` imports returns no results — 92d61ab
- [x] 3.4 The listed image files no longer exist — 92d61ab
