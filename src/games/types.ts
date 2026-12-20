import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

export type GameCategory = 'mesa' | 'imprimible' | 'musica';

export type GameAccent = 'indigo' | 'blue' | 'amber' | 'rose' | 'emerald' | 'violet';

export interface GameDefinition {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: GameCategory;
  tags: string[];
  icon: LucideIcon;
  accent: GameAccent;
  supportsPrint?: boolean;
  component: ComponentType;
}

export const CATEGORY_LABELS: Record<GameCategory, string> = {
  mesa: 'Juegos de Mesa',
  imprimible: 'Imprimibles',
  musica: 'Música',
};

export const ACCENT_GRADIENTS: Record<GameAccent, string> = {
  indigo: 'from-indigo-500 to-violet-600 shadow-indigo-500/25',
  blue: 'from-blue-500 to-cyan-600 shadow-blue-500/25',
  amber: 'from-amber-400 to-orange-600 shadow-amber-500/25',
  rose: 'from-rose-500 to-orange-500 shadow-rose-500/25',
  emerald: 'from-emerald-500 to-teal-600 shadow-emerald-500/25',
  violet: 'from-violet-500 to-fuchsia-600 shadow-violet-500/25',
};

export const ACCENT_ACTIVE_NAV: Record<GameAccent, string> = {
  indigo:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  amber:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  emerald:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  violet:
    'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
};
