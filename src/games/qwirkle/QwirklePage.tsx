import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Sparkles, Trophy, Undo2, Users } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { readStorage, shouldNotifyRestore, writeStorage } from '../../utils/storage';

interface Player {
  name: string;
  score: number;
}

interface HistoryEntry {
  playerIdx: number;
  points: number;
}

interface PersistedQwirkleState {
  phase: 'setup' | 'game';
  playerCount: number;
  draftNames: string[];
  players: Player[];
  activePlayerIdx: number;
  history: HistoryEntry[];
  pointsInput: string;
}

const QWIRKLE_STORAGE_KEY = 'qwirkle_scorekeeper_v1';
const PLAYER_COUNTS = [1, 2, 3, 4] as const;
const DEFAULT_DRAFT_NAMES = ['Jugador 1', 'Jugador 2', 'Jugador 3', 'Jugador 4'];

function loadQwirkleState(): PersistedQwirkleState | null {
  const saved = readStorage<Partial<PersistedQwirkleState>>(QWIRKLE_STORAGE_KEY);
  if (!saved || typeof saved !== 'object') return null;

  const playerCount =
    typeof saved.playerCount === 'number' && Number.isInteger(saved.playerCount)
      ? Math.min(4, Math.max(1, saved.playerCount))
      : 2;

  const draftNames = Array.isArray(saved.draftNames)
    ? DEFAULT_DRAFT_NAMES.map((fallback, idx) =>
        typeof saved.draftNames?.[idx] === 'string' ? saved.draftNames[idx] : fallback,
      )
    : [...DEFAULT_DRAFT_NAMES];

  const players: Player[] = Array.isArray(saved.players)
    ? saved.players.filter(
        (p): p is Player =>
          Boolean(p) &&
          typeof p.name === 'string' &&
          typeof p.score === 'number' &&
          Number.isFinite(p.score),
      )
    : [];

  const phase: 'setup' | 'game' =
    saved.phase === 'game' && players.length > 0 ? 'game' : 'setup';

  const activePlayerIdx =
    players.length > 0 &&
    typeof saved.activePlayerIdx === 'number' &&
    Number.isInteger(saved.activePlayerIdx)
      ? Math.min(players.length - 1, Math.max(0, saved.activePlayerIdx))
      : 0;

  const history: HistoryEntry[] = Array.isArray(saved.history)
    ? saved.history.filter(
        (h): h is HistoryEntry =>
          Boolean(h) &&
          typeof h.playerIdx === 'number' &&
          Number.isInteger(h.playerIdx) &&
          h.playerIdx >= 0 &&
          h.playerIdx < players.length &&
          typeof h.points === 'number' &&
          Number.isFinite(h.points),
      )
    : [];

  return {
    phase,
    playerCount,
    draftNames,
    players,
    activePlayerIdx,
    history,
    pointsInput: typeof saved.pointsInput === 'string' ? saved.pointsInput : '',
  };
}

export function QwirklePage() {
  const { showToast } = useToast();
  const initial = useMemo(() => loadQwirkleState(), []);

  const [phase, setPhase] = useState<'setup' | 'game'>(initial?.phase ?? 'setup');
  const [playerCount, setPlayerCount] = useState<number>(initial?.playerCount ?? 2);
  const [draftNames, setDraftNames] = useState<string[]>(
    () => initial?.draftNames ?? [...DEFAULT_DRAFT_NAMES],
  );

  const [players, setPlayers] = useState<Player[]>(() => initial?.players ?? []);
  const [activePlayerIdx, setActivePlayerIdx] = useState(
    initial?.activePlayerIdx ?? 0,
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => initial?.history ?? []);
  const [pointsInput, setPointsInput] = useState(initial?.pointsInput ?? '');
  const [showResetModal, setShowResetModal] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Notify once per browser reload if an in-progress match was recovered
  useEffect(() => {
    const hasMatch = Boolean(initial && initial.phase === 'game');
    if (shouldNotifyRestore('qwirkle', hasMatch) && initial) {
      const count = initial.history.length;
      showToast(
        count > 0
          ? `Partida de Qwirkle recuperada (${count} ${count === 1 ? 'jugada' : 'jugadas'}).`
          : 'Partida de Qwirkle recuperada.',
        'info',
      );
    }
  }, [initial, showToast]);

  useEffect(() => {
    writeStorage<PersistedQwirkleState>(QWIRKLE_STORAGE_KEY, {
      phase,
      playerCount,
      draftNames,
      players,
      activePlayerIdx,
      history,
      pointsInput,
    });
  }, [phase, playerCount, draftNames, players, activePlayerIdx, history, pointsInput]);

  const maxScore = useMemo(
    () => (players.length > 0 ? Math.max(...players.map((p) => p.score)) : 0),
    [players],
  );

  const startGame = () => {
    const nextPlayers: Player[] = Array.from({ length: playerCount }, (_, idx) => ({
      name: draftNames[idx]?.trim() || `Jugador ${idx + 1}`,
      score: 0,
    }));
    setPlayers(nextPlayers);
    setActivePlayerIdx(0);
    setHistory([]);
    setPointsInput('');
    setPhase('game');
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const addQwirkleBonus = () => {
    const current = parseInt(pointsInput, 10);
    const base = Number.isNaN(current) ? 0 : current;
    setPointsInput(String(base + 6));
    inputRef.current?.focus();
  };

  const submitTurn = () => {
    const pts = parseInt(pointsInput, 10);
    if (Number.isNaN(pts) || pts < 0) {
      showToast('Por favor ingresa un puntaje válido (0 o más).', 'warning');
      inputRef.current?.focus();
      return;
    }

    const currentPlayer = players[activePlayerIdx];
    setHistory((prev) => [...prev, { playerIdx: activePlayerIdx, points: pts }]);
    setPlayers((prev) =>
      prev.map((p, idx) =>
        idx === activePlayerIdx ? { ...p, score: p.score + pts } : p,
      ),
    );
    setActivePlayerIdx((prev) => (prev + 1) % players.length);
    setPointsInput('');
    if (pts >= 12) {
      showToast(`¡Gran jugada de ${currentPlayer.name}: +${pts} pts!`, 'success');
    }
    inputRef.current?.focus();
  };

  const undoLastMove = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setPlayers((prev) =>
      prev.map((p, idx) =>
        idx === last.playerIdx ? { ...p, score: p.score - last.points } : p,
      ),
    );
    setActivePlayerIdx(last.playerIdx);
    showToast(
      `Deshecha jugada de ${players[last.playerIdx].name} (+${last.points} pts).`,
      'info',
    );
  };

  const confirmReset = () => {
    setShowResetModal(false);
    setPhase('setup');
    setPlayers([]);
    setActivePlayerIdx(0);
    setHistory([]);
    setPointsInput('');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Header Banner */}
      <div className="text-center space-y-1.5">
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-widest bg-gradient-to-r from-rose-500 via-amber-400 via-emerald-400 to-violet-500 bg-clip-text text-transparent">
          QWIRKLE
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Marcador de partida (1 a 4 jugadores)
        </p>
      </div>

      {phase === 'setup' ? (
        <Card className="space-y-6">
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Cantidad de jugadores
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PLAYER_COUNTS.map((count) => {
                const active = playerCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setPlayerCount(count)}
                    className={`py-2.5 rounded-xl font-bold text-sm border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-600/25'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Nombres
            </label>
            <div className="space-y-2.5">
              {Array.from({ length: playerCount }, (_, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={draftNames[idx] ?? ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDraftNames((prev) => {
                      const next = [...prev];
                      next[idx] = value;
                      return next;
                    });
                  }}
                  placeholder={`Jugador ${idx + 1}`}
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm font-medium bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              ))}
            </div>
          </div>

          <Button size="lg" className="w-full" onClick={startGame}>
            <Play className="w-4 h-4" />
            Comenzar Partida
          </Button>
        </Card>
      ) : (
        <Card className="space-y-6">
          {/* Scoreboard */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {players.map((player, idx) => {
              const isActive = idx === activePlayerIdx;
              const isLeader = maxScore > 0 && player.score === maxScore;
              return (
                <div
                  key={`${player.name}-${idx}`}
                  className={`relative rounded-xl p-4 text-center border-2 transition ${
                    isLeader
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-500 shadow-sm shadow-emerald-500/15'
                      : isActive
                        ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-400'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80'
                  }`}
                >
                  {isLeader && (
                    <span className="absolute -top-2.5 -right-2 px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-0.5 shadow-sm">
                      <Trophy className="w-2.5 h-2.5" />
                      1°
                    </span>
                  )}
                  <div className="text-sm font-semibold truncate text-slate-700 dark:text-slate-200">
                    {player.name}
                  </div>
                  <div className="font-display text-3xl sm:text-4xl font-black tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                    {player.score}
                  </div>
                  {isActive && (
                    <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      Turno actual
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Turn Input Controls */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-center font-display text-base font-bold text-amber-600 dark:text-amber-400">
              Turno de: {players[activePlayerIdx]?.name}
            </div>

            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="number"
                min={0}
                inputMode="numeric"
                value={pointsInput}
                onChange={(e) => setPointsInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submitTurn();
                }}
                placeholder="Puntos jugada"
                className="flex-1 min-w-0 rounded-xl px-3.5 py-2.5 text-base font-semibold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={addQwirkleBonus}
                title="Suma 6 puntos de bonificación por completar una línea"
                className="px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white whitespace-nowrap bg-gradient-to-r from-violet-600 to-rose-500 hover:opacity-90 active:scale-[0.98] transition cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                +6 Qwirkle!
              </button>
            </div>

            <div className="flex gap-2">
              <Button size="lg" className="flex-1" onClick={submitTurn}>
                Anotar Puntos
              </Button>
              <Button
                variant="danger"
                size="lg"
                onClick={undoLastMove}
                disabled={history.length === 0}
              >
                <Undo2 className="w-4 h-4" />
                Deshacer
              </Button>
            </div>
          </div>

          {/* History */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Historial de jugadas ({history.length})
            </h2>
            {history.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic py-3 text-center">
                Aún no hay jugadas registradas.
              </p>
            ) : (
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {[...history].reverse().map((entry, idx) => (
                  <div
                    key={`${history.length - idx}-${entry.playerIdx}-${entry.points}`}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/70 text-xs sm:text-sm"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {players[entry.playerIdx]?.name}
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      +{entry.points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reset Footer */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowResetModal(true)}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Terminar / Reiniciar
            </Button>
          </div>
        </Card>
      )}

      {/* Reset Confirmation Modal */}
      <Modal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        title="¿Terminar la partida?"
        subtitle="Se perderán los puntos y el historial acumulados."
        maxWidthClass="max-w-sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowResetModal(false)}>
              Cancelar
            </Button>
            <Button variant="danger" size="sm" onClick={confirmReset}>
              Sí, reiniciar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Volverás a la pantalla de configuración para iniciar una nueva partida de Qwirkle.
        </p>
      </Modal>
    </div>
  );
}
