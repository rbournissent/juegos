# Design System & Shared APIs Reference

Use these exact shared components, hooks, and conventions when adding a game to **Juegos en Familia**.

## Theme & Typography
- Default theme: **Dark** (`dark` class on `<html>`, persisted in `localStorage` under `juegos_theme_v1`).
- Users toggle Light/Dark mode via the `AppShell` header or drawer footer.
- Fonts:
  - `font-display` (`Outfit`) — headings, game titles, big score counters, hero banners.
  - `font-sans` (`Inter`) — body text, forms, buttons, tables.
  - `font-pictionary` (`Fredoka`) — playful print headings (Pictionary board/cards).
- Standard surface tokens:
  - Page background: `bg-slate-50 dark:bg-slate-950`
  - Primary card: `Card` component (`bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800`)
  - Text primary: `text-slate-900 dark:text-white`
  - Text muted: `text-slate-500 dark:text-slate-400`
  - Inputs: `bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`

## Shared Components (`src/components/ui/`)

| Component | Import | Key Props |
| :--- | :--- | :--- |
| `Button` | `../../components/ui/Button` | `variant?: 'primary' \| 'secondary' \| 'ghost' \| 'danger' \| 'success' \| 'amber'`, `size?: 'sm' \| 'md' \| 'lg'` |
| `Card` | `../../components/ui/Card` | `padded?: boolean` (default `true`), standard `HTMLAttributes<HTMLDivElement>` |
| `Modal` | `../../components/ui/Modal` | `open: boolean`, `onClose: () => void`, `title: ReactNode`, `subtitle?: string`, `maxWidthClass?: string`, `footer?: ReactNode` |
| `Badge` | `../../components/ui/Badge` | `color?: 'slate' \| 'indigo' \| 'blue' \| 'amber' \| 'rose' \| 'emerald' \| 'violet'` |
| `ToggleSwitch` | `../../components/ui/ToggleSwitch` | `checked: boolean`, `onChange: (checked: boolean) => void`, `label?: string`, `description?: string`, `accent?: 'indigo' \| 'emerald' \| 'amber'` |

## Context & Hooks

- **`useToast()`** (`../../context/ToastContext`):
  - `showToast(message: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'milestone' | 'celebration', durationMs?: number)`
  - `clearToasts()`
- **`useTheme()`** (`../../context/ThemeContext`):
  - `{ theme: 'dark' | 'light', setTheme, toggleTheme }`
- **`usePrintPageStyle(css: string)`** (`../../hooks/usePrintPageStyle`):
  - Injects a route-scoped `<style data-print-page="true">` (for `@page { size: A4 landscape|portrait; margin: ... }`) and cleans it up automatically on unmount.

## Persistence (`src/utils/storage.ts`)

Use the safe storage helpers for all games/tools that track scores, match state, drafts, or preferences:

- `readStorage<T = unknown>(key: string): T | null` — safely reads and parses JSON; returns `null` if missing, malformed, or blocked.
- `writeStorage<T>(key: string, value: T): void` — safely serializes and writes to `localStorage`.
- `removeStorage(key: string): void` — safely removes the key.
- `shouldNotifyRestore(key: string, hasSavedMatch: boolean): boolean` — returns `true` at most once per browser reload (so recovery toasts don't repeat on in-app route switches or React StrictMode double mounts).

**Naming convention:** Use a versioned key `<slug>_state_v1` (e.g., `qwirkle_scorekeeper_v1`, `bingo90_state_v1`, `flip7_scorekeeper_v1`).

```ts
import { readStorage, writeStorage } from '../../utils/storage';

const STORAGE_KEY = 'example_state_v1';

interface PersistedExampleState {
  score: number;
  players: string[];
}

function loadState(): PersistedExampleState | null {
  const raw = readStorage<Partial<PersistedExampleState>>(STORAGE_KEY);
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.score !== 'number' || !Number.isFinite(raw.score)) return null;
  if (!Array.isArray(raw.players)) return null;
  return {
    score: raw.score,
    players: raw.players.filter((p): p is string => typeof p === 'string'),
  };
}

// Inside component:
// const initial = useMemo(() => loadState(), []);
// useEffect(() => {
//   writeStorage<PersistedExampleState>(STORAGE_KEY, { score, players });
// }, [score, players]);
```

## `GameDefinition` (`src/games/types.ts`)

```ts
export interface GameDefinition {
  id: string;            // unique id, e.g. 'generala'
  slug: string;          // route path without leading slash, e.g. 'generala'
  title: string;         // full title shown on Home card & top bar
  shortTitle: string;    // concise title shown in hamburger drawer
  description: string;   // 1-2 sentence Spanish description for Home card
  category: 'mesa' | 'imprimible' | 'musica';
  tags: string[];        // 2-3 short tags for Home card
  icon: LucideIcon;      // lucide-react icon component
  accent: 'indigo' | 'blue' | 'amber' | 'rose' | 'emerald' | 'violet';
  supportsPrint?: boolean;
  component: ComponentType;
}
```

## Starter Template (`src/games/<slug>/<Name>Page.tsx`)

```tsx
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useToast } from '../../context/ToastContext';

export function ExampleGamePage() {
  const { showToast } = useToast();
  const [count, setCount] = useState(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <Card className="space-y-4">
        <h1 className="font-display text-2xl font-bold">Mi Nuevo Juego</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Contador actual: <strong className="font-mono">{count}</strong>
        </p>
        <div className="flex gap-2">
          <Button
            onClick={() => {
              setCount((c) => c + 1);
              showToast('Punto sumado', 'success');
            }}
          >
            Sumar +1
          </Button>
          <Button variant="secondary" onClick={() => setCount(0)}>
            Reiniciar
          </Button>
        </div>
      </Card>
    </div>
  );
}
```

## Spanish Copy Guidelines
- Keep button labels short and action-oriented (`Comenzar Partida`, `Imprimir A4`, `Deshacer`, `Reiniciar`).
- Use clear, friendly Spanish across headings, tooltips, empty states, modals, and toasts.
