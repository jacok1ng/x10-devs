# Repository Guidelines

Runing Adjuster is an Expo (React Native + Expo Router) mobile app, TypeScript throughout, npm as the package manager.

## Hard rules

- Expo's API surface changed after model training cutoffs. Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any Expo/React Native code — do not rely on memorized Expo APIs.

## Project Structure & Module Organization

- `src/app/` — Expo Router routes (file-based routing); `_layout.tsx` is the root layout.
- `src/components/` — shared UI, including `.web.tsx` platform overrides (e.g. `app-tabs.web.tsx`).
- `src/constants/`, `src/hooks/` — theme tokens and shared hooks.
- `assets/` — icons and images referenced by `app.json`.
- `context/foundation/` — product scope; see `@context/foundation/prd.md` and `@context/foundation/tech-stack.md`.

## Build, Test, and Development Commands

- `npm start` — launch the Expo dev server.
- `npm run ios` / `npm run android` / `npm run web` — launch on a specific platform.
- `npm run lint` — runs `expo lint`.
- `npm run reset-project` — moves starter code to `app-example/` and blanks `src/app` (one-time, destructive).

## Coding Style & Naming Conventions

- TypeScript strict mode is on (`tsconfig.json`); do not weaken it.
- Files use kebab-case (`animated-icon.tsx`, `use-color-scheme.ts`), matching existing files under `src/`.
- Platform-specific variants use the `.web.tsx` suffix (see `src/components/app-tabs.web.tsx`).
- Import via the `@/*` and `@/assets/*` path aliases, not relative `../../..` chains.

## Testing Guidelines

- No test runner is configured yet. If you add one, wire it into `package.json` scripts and update this section — do not assume Jest/Vitest defaults are present.

## Commit & Pull Request Guidelines

- No commit convention is established yet (history is a single "Initial commit") — ask before assuming Conventional Commits.
