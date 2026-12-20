import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Gamepad2, Home, Menu, Moon, Printer, Sun, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { GAMES } from '../../games/registry';
import {
  ACCENT_ACTIVE_NAV,
  ACCENT_GRADIENTS,
  CATEGORY_LABELS,
} from '../../games/types';
import { Badge } from '../ui/Badge';

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const currentSlug = location.pathname.replace(/^\//, '').split('/')[0];
  const activeGame = GAMES.find((g) => g.slug === currentSlug) ?? null;

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.title = activeGame
      ? `${activeGame.title} · Juegos en Familia`
      : 'Juegos en Familia';
  }, [activeGame]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drawerOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 print:bg-white print:text-black">
      {/* Top Bar (Hidden on print) */}
      <header className="no-print print:hidden sticky top-0 z-40 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-lg">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Hamburger + Brand / Active Game */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menú de juegos"
              aria-expanded={drawerOpen}
              className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 transition cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              to={activeGame ? `/${activeGame.slug}` : '/'}
              className="flex items-center gap-2.5 min-w-0 group"
            >
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shadow-md shrink-0 ${
                  activeGame
                    ? ACCENT_GRADIENTS[activeGame.accent]
                    : 'from-indigo-500 via-violet-500 to-amber-500 shadow-indigo-500/25'
                }`}
              >
                {activeGame ? (
                  <activeGame.icon className="w-5 h-5" />
                ) : (
                  <Gamepad2 className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-base sm:text-lg leading-tight truncate text-slate-900 dark:text-white">
                    {activeGame ? activeGame.title : 'Juegos en Familia'}
                  </span>
                  {activeGame && (
                    <Badge color={activeGame.accent} className="hidden md:inline-flex">
                      {CATEGORY_LABELS[activeGame.category]}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                  {activeGame ? 'Juegos en Familia' : 'Colección de juegos y herramientas'}
                </p>
              </div>
            </Link>
          </div>

          {/* Right: Quick Home + Theme Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {activeGame && (
              <Link
                to="/"
                title="Volver al inicio"
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition"
              >
                <Home className="w-5 h-5" />
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              className="p-2 rounded-xl text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-over Hamburger Drawer (Hidden on print) */}
      {drawerOpen && (
        <div
          className="no-print print:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Drawer panel */}
          <aside className="relative z-10 w-80 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-amber-500 flex items-center justify-center text-white shadow-md">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-base leading-tight text-slate-900 dark:text-white">
                    Juegos en Familia
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {GAMES.length} apps disponibles
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar menú"
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl border text-sm font-semibold transition ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 border-slate-200 dark:bg-slate-800 dark:text-white dark:border-slate-700'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                  }`
                }
              >
                <span className="w-8 h-8 rounded-lg bg-slate-200/80 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <Home className="w-4 h-4" />
                </span>
                <span>Inicio</span>
              </NavLink>

              <div className="pt-4 pb-1.5 px-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  Juegos y Herramientas
                </span>
              </div>

              {GAMES.map((game) => {
                const Icon = game.icon;
                return (
                  <NavLink
                    key={game.id}
                    to={`/${game.slug}`}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl border transition ${
                        isActive
                          ? ACCENT_ACTIVE_NAV[game.accent]
                          : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shadow-sm shrink-0 ${ACCENT_GRADIENTS[game.accent]}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm truncate">{game.shortTitle}</span>
                        {game.supportsPrint && (
                          <Printer
                            className="w-3 h-3 opacity-60 shrink-0"
                            aria-label="Imprimible"
                          />
                        )}
                      </div>
                      <p className="text-[11px] opacity-70 truncate">
                        {CATEGORY_LABELS[game.category]}
                      </p>
                    </div>
                  </NavLink>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <span>Apariencia</span>
                <span className="inline-flex items-center gap-1.5">
                  {theme === 'dark' ? (
                    <>
                      <Moon className="w-3.5 h-3.5 text-indigo-400" />
                      Oscuro
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                      Claro
                    </>
                  )}
                </span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full print:p-0 print:m-0">
        <Outlet />
      </main>
    </div>
  );
}
