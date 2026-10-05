# Redesign App — Plan Brief

> Full plan: `context/changes/redesign-app/plan.md`

## What & Why

The app currently looks unfinished — literal black/white surfaces, square inputs, and every screen hand-rolling its own button/input styling with no shared visual language ("Aktualnie aplikacja wygląda tragicznie, jest czarna, ma kwadratowe inputy, każdy jest inny"). This plan builds a small design system (tokens + Button/Card/TextField/EmptyState) and migrates every screen plus the tab bar onto it.

## Starting Point

`src/constants/theme.ts` already holds the project's token file (`Colors`, `Fonts`, `Spacing`) — it's extended in place, not replaced. `ThemedText`/`ThemedView` are the only existing shared primitives; `sign-in.tsx`, `(app)/index.tsx`, `calendar.tsx`, and `profile.tsx` each duplicate their own button/input `StyleSheet`s. Unused `.web.tsx` overrides and dead scaffold files (`hint-row.tsx`, `external-link.tsx`) exist and are called out for deletion in the change notes.

## Desired End State

Every screen draws from one token file and four shared components. Light and dark mode both use softened, layered surfaces — no more literal pure black or white — with one energetic accent color for primary actions and a secondary "progress" accent for completed/positive states. The tab bar shows a consistent icon on all three tabs. A user moving through sign-in → home → calendar → profile sees one coherent, modern app instead of four differently-styled screens.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) | Source |
| --- | --- | --- | --- |
| Aesthetic direction | Energetic sport | Vivid accent + confident type fits a running-motivation app without reading as a generic dark app | Plan |
| Palette | Soften both modes | Directly fixes the "czarna, tragiczna" complaint while keeping automatic OS theme switching | Plan |
| Typography | Refined system font | Native feel, zero font-loading risk, fastest to ship for a solo time-boxed project | Plan |
| Component scope | Core set (Button, Card, TextField, EmptyState) | Covers exactly what the 4 existing screens need, nothing speculative | Plan |
| Tab bar | Keep NativeTabs, restyle colors/icons | Most native-feeling, lowest risk, already wired up | Plan |
| Icons | SF Symbols / Material everywhere | Consistent, resolution-independent, zero new assets (already installed) | Plan |
| Motion | Subtle micro-interactions only | Feels alive without being gimmicky; "spend boldness in one place" | Plan |
| Empty/error states | Shared `EmptyState` component | Avoids the "Spinner Blink"/plain-text inconsistency across Home and Calendar | Plan |
| Accessibility | Standard pass | Contrast + Dynamic Type support, no extra VoiceOver hardening scope | Plan |
| Priority if time is short | Polish before breadth | Guarantees visual consistency (the actual complaint) over covering every screen shallowly | Plan |
| Verification | Manual screen-by-screen review | Matches the project's existing no-UI-test-runner reality | Plan |
| App icon/splash | Update splash background only | Cheap first-impression fix; icon artwork itself stays out of scope | Plan |

## Scope

**In scope:**
- New color ramp (softened light/dark + energetic accent + progress accent), typography scale, radius/shadow/motion tokens in `src/constants/theme.ts`
- Four new shared components: `Button`, `Card`, `TextField`, `EmptyState`
- `ThemedText`/`ThemedView` rewired onto the new tokens
- Tab bar restyle (colors + consistent SF Symbol/Material icons)
- Full rebuild of `sign-in.tsx`, `(app)/index.tsx`, `(app)/calendar.tsx`, `(app)/profile.tsx` onto the new components
- Deletion of unused `.web.tsx` overrides and dead scaffold files, plus the stale `AGENTS.md` reference to one of them
- Splash screen background color alignment in `app.json`

**Out of scope:**
- Any business logic / hook changes (`use-training-plan`, `use-profile`, `use-auth`, `training-plan-generator`)
- Rewrapping native `@expo/ui` Picker or `RaceDateField` controls
- A custom JS tab bar, visual regression tooling, app icon artwork redesign, or VoiceOver-specific hardening

## Architecture / Approach

Bottom-up: tokens → shared components → tab bar shell → one screen per remaining phase. Each phase is independently lint/typecheck-verified plus a manual light/dark review in Expo Go, since there's no visual regression suite to catch drift automatically.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Design tokens | Full color/type/radius/shadow/motion scale + splash alignment | Wrong palette choice would require redoing every later phase |
| 2. Core components | Button, Card, TextField, EmptyState + ThemedText/View rewire | Component API gaps surface only once screens consume them |
| 3. Navigation shell | Tab bar restyle + web/dead-file cleanup | iOS 26 Liquid Glass ignores tab bar `backgroundColor` — easy to "fix" the wrong prop |
| 4. Sign-in screen | Rebuilt onto Card/TextField/Button | First-impression screen — most visible if misaligned |
| 5. Home screen | Rebuilt plan summary/empty state | Loading/empty/plan states must each still render correctly |
| 6. Calendar screen | Rebuilt week/session list + confirm form | Expand/collapse interaction must survive the TextField swap |
| 7. Profile screen | Rebuilt form, native controls untouched | Must not disturb `@expo/ui` Picker/RaceDateField behavior |

**Prerequisites:** None — presentation-only change, no new dependencies required (all libraries used are already installed).
**Estimated effort:** ~7 phases, each a single focused session; solo developer, no hard deadline pressure beyond the existing Dec 6 2026 project deadline.

## Open Risks & Assumptions

- The chosen "Ember" accent (`#FF5C39`/`#FF7452`) and "Trail" progress color (`#0F8A72`/`#27A98B`) are concrete proposals made during planning, not separately swatch-reviewed by the user — flag for a quick visual gut-check at the end of Phase 1 before building Phase 2 on top of them.
- `NativeTabs.Trigger.Icon`'s `backgroundColor`/`indicatorColor` props are confirmed to have no effect on iOS 26+ (Liquid Glass) — Phase 3 relies on `ThemeProvider` theme + `tintColor`/`iconColor` instead; if the implementer's test device is iOS 18 or earlier, the visual confirmation will look different there than on iOS 26+.
- No automated visual regression tooling exists, so a regression in an untouched screen between phases would only be caught by the next phase's manual review covering that area incidentally.

## Success Criteria (Summary)

- Every screen (sign-in, home, calendar, profile) and the tab bar visually draws from the same token set — no more literal pure-black/white surfaces or ad hoc `Pressable`-as-button
- All existing functionality (auth, plan generation, session confirmation, profile save) works unchanged in the new UI, in both light and dark mode
- `npm run lint`, `npm run typecheck`, and `npm run test` all pass at the end of Phase 7
