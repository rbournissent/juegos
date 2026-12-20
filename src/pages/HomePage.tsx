import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Printer, Sparkles } from 'lucide-react';
import { GAMES } from '../games/registry';
import {
  ACCENT_GRADIENTS,
  CATEGORY_LABELS,
  type GameCategory,
} from '../games/types';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

type FilterValue = 'all' | GameCategory;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'mesa', label: CATEGORY_LABELS.mesa },
  { value: 'imprimible', label: CATEGORY_LABELS.imprimible },
  { value: 'musica', label: CATEGORY_LABELS.musica },
];

export function HomePage() {
  const [filter, setFilter] = useState<FilterValue>('all');

  const visibleGames =
    filter === 'all' ? GAMES : GAMES.filter((g) => g.category === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-indigo-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/50 p-6 sm:p-10 shadow-sm dark:shadow-2xl">
        <div className="max-w-2xl space-y-3">
          <Badge color="indigo">
            <Sparkles className="w-3 h-3" />
            Colección unificada
          </Badge>
          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
            Juegos en Familia
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Todos tus marcadores, generadores imprimibles y herramientas lúdicas en un solo lugar.
            Usa el menú <span className="font-semibold">☰</span> de arriba para saltar entre apps en
            cualquier momento.
          </p>
        </div>
      </section>

      {/* Category Filter */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => {
            const active = filter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-600/20'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {visibleGames.length}{' '}
          {visibleGames.length === 1 ? 'aplicación' : 'aplicaciones'}
        </span>
      </section>

      {/* Games Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleGames.map((game) => {
          const Icon = game.icon;
          return (
            <Link key={game.id} to={`/${game.slug}`} className="group block h-full">
              <Card className="h-full flex flex-col justify-between gap-5 transition-all duration-200 group-hover:border-indigo-400 dark:group-hover:border-indigo-500/60 group-hover:-translate-y-0.5 group-hover:shadow-md dark:group-hover:shadow-indigo-950/30">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white shadow-lg shrink-0 ${ACCENT_GRADIENTS[game.accent]}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Badge color={game.accent}>{CATEGORY_LABELS[game.category]}</Badge>
                      {game.supportsPrint && (
                        <Badge color="slate">
                          <Printer className="w-2.5 h-2.5" />
                          A4
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                      {game.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {game.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex flex-wrap gap-1.5">
                    {game.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Abrir
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
