# AGENTS.md — Juegos en Familia

This repository is a unified Spanish-language suite of family games, scorekeepers, printable generators, and interactive utilities.

## Stack
- **Vite + React 18 + TypeScript (strict)**
- **Tailwind CSS v4** (`@tailwindcss/vite`, class-based dark mode via `@custom-variant dark`)
- **React Router v7** (client-side routing with Netlify SPA fallback in `netlify.toml`)
- **lucide-react** for all UI icons

## Directory Map
- `src/components/layout/AppShell.tsx` — Sticky header, slide-over hamburger drawer (`☰`), theme toggle, and route title management
- `src/components/ui/` — Shared UI primitives (`Button`, `Card`, `Modal`, `Badge`, `ToggleSwitch`)
- `src/context/` — `ThemeContext` (Dark default, Light toggle, persisted in `localStorage`) and `ToastContext`
- `src/hooks/usePrintPageStyle.ts` — Route-scoped `@page` CSS injector for printable A4 tools
- `src/utils/storage.ts` — Safe `localStorage` helpers (`readStorage`, `writeStorage`, `removeStorage`)
- `src/games/types.ts` — `GameDefinition`, category labels, and accent maps
- `src/games/registry.ts` — **Single source of truth** for routes, hamburger drawer entries, and Home page cards
- `src/games/<slug>/` — Self-contained folder per game/app
- `src/pages/HomePage.tsx` — Filterable hub built from `GAMES`

## Core Rules
1. **Register every game in `src/games/registry.ts`** — do not hardcode routes, drawer links, or Home cards elsewhere.
2. **Support both Dark (default) and Light themes** using Tailwind `dark:` variants and the shared UI primitives. Never use `window.alert` or `window.confirm`; use `useToast()` and `<Modal />`.
3. **No external CDN runtime scripts** (no `cdn.tailwindcss.com`, no Babel standalone, no unpkg scripts). Install packages via `npm install`.
4. **Printable pages stay crisp white**: mark all non-printable UI chrome with `no-print print:hidden`, use `usePrintPageStyle(...)` for `@page` orientation/margins, and keep printable sheets explicitly `bg-white text-slate-900` (even in dark mode).
5. **Clean up side effects on unmount**: clear all `setInterval`/`setTimeout` timers, cancel `window.speechSynthesis`, and release Screen WakeLock handles in `useEffect` cleanup.
6. **Persist progress in `localStorage`**: every game/tool with scores, match progress, drafts, or user settings must save/restore state via `src/utils/storage.ts` using a versioned key (`<slug>_state_v1`) and defensive validation on load so refreshes never lose progress.
7. **Keep UI copy in Spanish** matching the rest of the suite.

## Adding a New Game or Tool
When asked to create, port, or add a new game or web app to this project, **always follow the `add-game` workspace skill** at [`.agents/skills/add-game/SKILL.md`](./.agents/skills/add-game/SKILL.md).
