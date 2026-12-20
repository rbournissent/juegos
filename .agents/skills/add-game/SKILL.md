---
name: add-game
description: >-
  Step-by-step workflow for creating and integrating a new game or web tool
  into the Juegos en Familia app. Use this skill whenever the user asks to
  add, build, port, or scaffold a new game, scorekeeper, printable generator,
  or utility page in this repository.
---

# Add a Game or Tool to Juegos en Familia

Follow these steps to ensure every new game matches the shared design system, navigation drawer, theme toggle, print rules, and TypeScript standards.

## Steps

1. **Read the project conventions**:
   - Review [design-system.md](./references/design-system.md) for theme tokens, component APIs, copy guidelines, and a starter template.
   - Review `src/games/types.ts` and `src/games/registry.ts`.

2. **Create a self-contained folder under `src/games/<slug>/`**:
   - Use a lowercase URL-safe slug (e.g. `src/games/generala/`).
   - Separate pure game logic, generators, parsers, and data constants into plain `.ts` files (e.g. `engine.ts`, `data.ts`).
   - Place the main route component in `<Name>Page.tsx` (named export, e.g. `GeneralaPage`).

3. **Build the UI with shared primitives**:
   - Use `Card`, `Button`, `Modal`, `Badge`, and `ToggleSwitch` from `src/components/ui/`.
   - Use `useToast()` from `src/context/ToastContext` for feedback/validation (never `window.alert`).
   - Use `<Modal />` for confirmations (never `window.confirm`).
   - Ensure full readability in both **Dark mode (default)** and **Light mode**.
   - Use `lucide-react` icons and Spanish UI text.
   - **Do not** duplicate the top navbar or hamburger menu inside your page—`AppShell` renders it automatically using your `registry.ts` metadata.

4. **Handle printing properly (if applicable)**:
   - Set `supportsPrint: true` in `registry.ts`.
   - Call `usePrintPageStyle('@page { size: A4 portrait; margin: 10mm; }')` (or `landscape`).
   - Mark all controls/toolbars `no-print print:hidden`.
   - Keep printable sheets on an explicit white surface (`bg-white text-slate-900`) regardless of active theme.
   - Apply `print-reset` on outer wrappers that add screen padding or scrollbars.

5. **Clean up side effects on unmount**:
   - Clear every `setInterval` and `setTimeout` on unmount.
   - Cancel `window.speechSynthesis` if used.
   - Release WakeLock sentinels if used.
   - Avoid global singleton DOM IDs that could collide across routes.

6. **Persist progress in `localStorage`**:
   - Every new game or tool that tracks scores, match progress, drafts, word banks, or user settings **must** persist state so refreshing the page or switching routes never loses progress.
   - Use `readStorage`, `writeStorage`, and `removeStorage` from `src/utils/storage.ts` with a versioned key (`<slug>_state_v1`).
   - Validate and sanitize restored data defensively on load (never trust raw JSON; fall back cleanly on schema mismatch or missing fields).
   - Keep reloads safe: never auto-resume active timers, audio, or auto-play immediately on refresh—restore the match paused and show a brief toast if recovering an active match.
   - Ensure reset actions clear active match progress while keeping helpful preferences or draft player names where appropriate.

7. **Register the game in `src/games/registry.ts`**:
   - Import the icon from `lucide-react` and the page component.
   - Append a `GameDefinition` object to `GAMES`.
   - This automatically wires up:
     - the route `/<slug>`,
     - the hamburger drawer navigation entry,
     - the Home page card and category filter,
     - the top-bar active title, icon, badge, and `document.title`.

8. **Verify the build**:
   - Run `npm run typecheck` — must pass with 0 errors.
   - Run `npm run build` — must succeed cleanly.
   - Optionally preview with `npx vite preview` and check that `/<slug>` returns HTTP 200 and renders properly in both Dark and Light modes (and Print Preview if printable).
