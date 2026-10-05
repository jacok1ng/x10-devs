# Remove Explore Page — Plan Brief

> Full plan: `context/changes/remove-explore-page/plan.md`

## What & Why

Remove the Explore tab and screen — unmodified Expo starter boilerplate that isn't part of the product — from both the native and web navigators. Its only non-boilerplate function, the app's sole Sign out control, moves to Profile first so the app never loses the ability to sign out.

## Starting Point

Explore (`src/app/(app)/explore.tsx`) is wired into two tab-list implementations (`app-tabs.tsx` native, `app-tabs.web.tsx` web) and is the only screen that calls `useAuth().signOut`. `Collapsible` and `WebBadge` components, plus several starter images, are used exclusively by this screen.

## Desired End State

The bottom tab bar shows only Home, Profile, and Calendar on every platform. Profile has a working Sign out control. The Explore screen, its exclusive components (`Collapsible`, `WebBadge`), and their exclusive images are gone from the repo.

## Key Decisions Made

| Decision                          | Choice                                      | Why (1 sentence)                                                                 |
| ---------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------- |
| Where Sign out moves               | Profile page, below Save                     | Profile already has an account-settings form + action-button pattern to extend. |
| Orphaned boilerplate (Collapsible, WebBadge, images) | Delete now                    | Matches the intent of fully removing the page; avoids leaving dead code/assets. |
| Removal scope                      | Fully delete route + both tab triggers       | Matches "remove the Explore tab/page" literally; no reachable dead route left.   |

## Scope

**In scope:**
- Removing the `explore` trigger from `app-tabs.tsx` (native) and `app-tabs.web.tsx` (web)
- Deleting `src/app/(app)/explore.tsx`
- Adding a Sign out control to `src/app/(app)/profile.tsx`
- Deleting `Collapsible`, `WebBadge`, and their exclusive images

**Out of scope:**
- A new Settings/Account screen
- Changes to `useAuth`/`signOut`'s implementation
- Changes to Home or Calendar beyond their position in a now-3-item tab list
- Cleanup of starter assets unrelated to Explore (app icons, splash screen)

## Architecture / Approach

Ordered so sign-out capability is never dropped mid-change: add Sign out to Profile first, then remove the Explore tab/route, then delete the now-dead components and images.

## Phases at a Glance

| Phase                              | What it delivers                                      | Key risk                                             |
| ----------------------------------- | ------------------------------------------------------ | ------------------------------------------------------ |
| 1. Add Sign out to Profile page    | Working Sign out control on Profile                    | None — additive only                                 |
| 2. Remove Explore tab and route    | Explore gone from both navigators and routing          | Missing either navigator leaves Explore reachable on one platform |
| 3. Delete orphaned boilerplate     | `Collapsible`/`WebBadge`/exclusive images removed       | Deleting an asset still referenced elsewhere (checked: none) |

**Prerequisites:** None — no data model or backend involved.
**Estimated effort:** ~1 session across 3 phases.

## Open Risks & Assumptions

- Assumes no other in-flight branch/PR still references `Collapsible`/`WebBadge`/Explore — confirmed via a workspace-wide search at planning time, but that's a point-in-time check.
- `.expo/types/router.d.ts` (gitignored, generated) may stay stale re: the removed `/explore` href in this sandbox per existing repo notes — not a code defect, flagged in the full plan's Migration Notes.

## Success Criteria (Summary)

- Explore tab is gone from the bottom tab bar on native and web
- Sign out works from the Profile screen
- No leftover imports of `Collapsible`/`WebBadge`, and their exclusive images are deleted
