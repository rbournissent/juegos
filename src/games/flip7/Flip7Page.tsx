import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  BookOpen,
  Calculator,
  ChevronRight,
  Eraser,
  Flame,
  Keyboard,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Undo2,
  Users,
  Zap,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { shouldNotifyRestore } from '../../utils/storage';
import {
  BONUS_MODIFIERS,
  DEFAULT_TARGET_SCORE,
  FLIP7_BONUS,
  FLIP7_REQUIRED_NUMBERS,
  NUMBER_CARDS,
  TARGET_PRESETS,
  calculateRoundResult,
  createEmptyRoundInput,
  getPlayerTotal,
  getStandings,
  loadFlip7State,
  saveFlip7State,
  type Flip7Player,
  type Flip7Round,
  type PlayerRoundInput,
} from './flip7Engine';

const MAX_PLAYERS = 10;
const MIN_PLAYERS = 2;

function createInitialPlayers(): Flip7Player[] {
  return [
    { id: 'p-1', name: 'Jugador 1' },
    { id: 'p-2', name: 'Jugador 2' },
    { id: 'p-3', name: 'Jugador 3' },
  ];
}

function buildEmptyInputs(players: Flip7Player[]): Record<string, PlayerRoundInput> {
  const map: Record<string, PlayerRoundInput> = {};
  for (const player of players) {
    map[player.id] = createEmptyRoundInput();
  }
  return map;
}

export function Flip7Page() {
  const { showToast } = useToast();

  const initial = useMemo(() => loadFlip7State(), []);
  const [phase, setPhase] = useState<'setup' | 'game'>(initial?.phase ?? 'setup');
  const [targetScore, setTargetScore] = useState<number>(
    initial?.targetScore ?? DEFAULT_TARGET_SCORE,
  );
  const [players, setPlayers] = useState<Flip7Player[]>(
    initial?.players ?? createInitialPlayers,
  );
  const [rounds, setRounds] = useState<Flip7Round[]>(initial?.rounds ?? []);

  const [roundInputs, setRoundInputs] = useState<Record<string, PlayerRoundInput>>(() => {
    const base = buildEmptyInputs(initial?.players ?? createInitialPlayers());
    if (initial?.roundInputs) {
      for (const [id, input] of Object.entries(initial.roundInputs)) {
        if (id in base) base[id] = input;
      }
    }
    return base;
  });
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(() => {
    const list = initial?.players ?? createInitialPlayers();
    if (
      initial?.selectedPlayerId &&
      list.some((p) => p.id === initial.selectedPlayerId)
    ) {
      return initial.selectedPlayerId;
    }
    return list[0]?.id ?? 'p-1';
  });

  // Modals
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showVictoryModal, setShowVictoryModal] = useState(false);

  // Notify once per browser reload if an in-progress match was recovered
  useEffect(() => {
    const hasMatch = Boolean(initial && initial.phase === 'game');
    if (shouldNotifyRestore('flip7', hasMatch) && initial) {
      const roundsCount = initial.rounds.length;
      showToast(
        roundsCount > 0
          ? `Partida de Flip 7 recuperada (Ronda ${roundsCount + 1}).`
          : 'Partida de Flip 7 recuperada.',
        'info',
      );
    }
  }, [initial, showToast]);

  // Persist game state (including in-progress round draft)
  useEffect(() => {
    saveFlip7State({
      phase,
      targetScore,
      players,
      rounds,
      roundInputs,
      selectedPlayerId,
    });
  }, [phase, targetScore, players, rounds, roundInputs, selectedPlayerId]);

  const standings = useMemo(
    () => getStandings(players, rounds, targetScore),
    [players, rounds, targetScore],
  );

  const standingsById = useMemo(() => {
    const map = new Map<string, (typeof standings)[number]>();
    for (const entry of standings) map.set(entry.player.id, entry);
    return map;
  }, [standings]);

  const leaders = useMemo(
    () => standings.filter((s) => s.rank === 1 && s.total > 0),
    [standings],
  );

  const currentRoundNumber = rounds.length + 1;
  const activePlayer =
    players.find((p) => p.id === selectedPlayerId) ?? players[0];
  const activeInput =
    roundInputs[activePlayer?.id ?? ''] ?? createEmptyRoundInput();
  const activePreview = activePlayer
    ? calculateRoundResult(activePlayer.id, activeInput)
    : null;

  const updatePlayerInput = (
    playerId: string,
    updater: (prev: PlayerRoundInput) => PlayerRoundInput,
  ) => {
    setRoundInputs((prev) => ({
      ...prev,
      [playerId]: updater(prev[playerId] ?? createEmptyRoundInput()),
    }));
  };

  // Setup actions
  const handleAddPlayer = () => {
    if (players.length >= MAX_PLAYERS) {
      showToast(`Máximo ${MAX_PLAYERS} jugadores.`, 'warning');
      return;
    }
    const id = `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setPlayers((prev) => [...prev, { id, name: `Jugador ${prev.length + 1}` }]);
  };

  const handleRemovePlayer = (id: string) => {
    if (players.length <= MIN_PLAYERS) return;
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const startGame = () => {
    const sanitizedTarget = Math.max(20, Math.round(targetScore) || DEFAULT_TARGET_SCORE);
    const sanitizedPlayers = players.map((p, idx) => ({
      ...p,
      name: p.name.trim() || `Jugador ${idx + 1}`,
    }));
    setTargetScore(sanitizedTarget);
    setPlayers(sanitizedPlayers);
    setRounds([]);
    setRoundInputs(buildEmptyInputs(sanitizedPlayers));
    setSelectedPlayerId(sanitizedPlayers[0].id);
    setShowVictoryModal(false);
    setPhase('game');
  };

  // Card / modifier toggles
  const toggleNumberCard = (num: number) => {
    if (!activePlayer) return;
    updatePlayerInput(activePlayer.id, (prev) => {
      const exists = prev.numbers.includes(num);
      if (exists) {
        return {
          ...prev,
          busted: false,
          numbers: prev.numbers.filter((n) => n !== num),
        };
      }
      if (prev.numbers.length >= FLIP7_REQUIRED_NUMBERS) {
        showToast('Ya tienes 7 cartas de número (¡Flip 7!).', 'info');
        return prev;
      }
      const nextNumbers = [...prev.numbers, num].sort((a, b) => a - b);
      if (nextNumbers.length === FLIP7_REQUIRED_NUMBERS) {
        showToast(`¡${activePlayer.name} consiguió FLIP 7! (+${FLIP7_BONUS} pts)`, 'celebration');
      }
      return {
        ...prev,
        busted: false,
        numbers: nextNumbers,
      };
    });
  };

  const toggleBonusModifier = (bonus: number) => {
    if (!activePlayer) return;
    updatePlayerInput(activePlayer.id, (prev) => {
      const exists = prev.bonuses.includes(bonus);
      return {
        ...prev,
        busted: false,
        bonuses: exists
          ? prev.bonuses.filter((b) => b !== bonus)
          : [...prev.bonuses, bonus].sort((a, b) => a - b),
      };
    });
  };

  const handleNextPlayer = () => {
    const idx = players.findIndex((p) => p.id === activePlayer?.id);
    if (idx === -1) return;
    const nextIdx = (idx + 1) % players.length;
    setSelectedPlayerId(players[nextIdx].id);
  };

  const handleCommitRound = () => {
    const results: Flip7Round['results'] = {};
    for (const player of players) {
      const input = roundInputs[player.id] ?? createEmptyRoundInput();
      results[player.id] = calculateRoundResult(player.id, input);
    }

    const nextRounds: Flip7Round[] = [
      ...rounds,
      { roundNumber: currentRoundNumber, results },
    ];
    setRounds(nextRounds);
    setRoundInputs(buildEmptyInputs(players));
    setSelectedPlayerId(players[0].id);

    const nextStandings = getStandings(players, nextRounds, targetScore);
    const hasWinner = nextStandings.some((s) => s.reachedTarget);

    if (hasWinner) {
      try {
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.5 } });
      } catch {
        // ignore confetti errors
      }
      setShowVictoryModal(true);
    } else {
      showToast(`Ronda ${currentRoundNumber} registrada.`, 'success');
    }
  };

  const handleUndoRound = () => {
    if (rounds.length === 0) return;
    const removed = rounds[rounds.length - 1];
    setRounds((prev) => prev.slice(0, -1));
    setShowVictoryModal(false);
    showToast(`Ronda ${removed.roundNumber} deshecha.`, 'info');
  };

  const handleRematch = () => {
    setRounds([]);
    setRoundInputs(buildEmptyInputs(players));
    setSelectedPlayerId(players[0].id);
    setShowVictoryModal(false);
    setShowResetModal(false);
    showToast('Marcadores reiniciados. ¡Nueva partida!', 'info');
  };

  const handleChangePlayers = () => {
    setRounds([]);
    setRoundInputs(buildEmptyInputs(players));
    setShowVictoryModal(false);
    setShowResetModal(false);
    setPhase('setup');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="text-center space-y-1.5">
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-wider bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400 bg-clip-text text-transparent">
          FLIP 7
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Marcador oficial · Meta a{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {targetScore} puntos
          </strong>
        </p>
      </div>

      {phase === 'setup' ? (
        <Card className="max-w-xl mx-auto space-y-6">
          {/* Target score */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              Meta de puntos
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {TARGET_PRESETS.map((preset) => {
                const active = targetScore === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTargetScore(preset)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
              <input
                type="number"
                min={20}
                value={targetScore}
                onChange={(e) => setTargetScore(Number(e.target.value))}
                aria-label="Meta personalizada"
                className="w-24 rounded-xl px-3 py-2 text-sm font-bold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Players */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Jugadores ({players.length}/{MAX_PLAYERS})
              </label>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleAddPlayer}
                disabled={players.length >= MAX_PLAYERS}
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar jugador
              </Button>
            </div>

            <div className="space-y-2">
              {players.map((player, idx) => (
                <div key={player.id} className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={player.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlayers((prev) =>
                        prev.map((p) => (p.id === player.id ? { ...p, name: val } : p)),
                      );
                    }}
                    placeholder={`Jugador ${idx + 1}`}
                    className="flex-1 rounded-xl px-3.5 py-2 text-sm font-medium bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePlayer(player.id)}
                    disabled={players.length <= MIN_PLAYERS}
                    aria-label={`Eliminar ${player.name}`}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button variant="success" size="lg" className="flex-1" onClick={startGame}>
              <Play className="w-4 h-4" />
              Comenzar Partida
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setShowRulesModal(true)}
            >
              <BookOpen className="w-4 h-4" />
              Reglas
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Top Utility Bar */}
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge color="emerald">Ronda {currentRoundNumber}</Badge>
              <Badge color="amber">Meta: {targetScore} pts</Badge>
              {leaders.length > 0 && (
                <Badge color="indigo">
                  <Trophy className="w-3 h-3" />
                  {leaders.map((l) => l.player.name).join(', ')} ({leaders[0].total})
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowRulesModal(true)}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Reglas
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleUndoRound}
                disabled={rounds.length === 0}
              >
                <Undo2 className="w-3.5 h-3.5" />
                Deshacer ronda
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowResetModal(true)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </Button>
            </div>
          </Card>

          {/* Scoreboard Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {players.map((player) => {
              const info = standingsById.get(player.id);
              const total = info?.total ?? 0;
              const isLeader = info?.rank === 1 && total > 0;
              const isSelected = player.id === activePlayer?.id;
              const progressPct = Math.min(100, Math.max(0, (total / targetScore) * 100));
              const remaining = Math.max(0, targetScore - total);

              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => setSelectedPlayerId(player.id)}
                  className={`relative text-left rounded-2xl p-4 border-2 transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 shadow-md shadow-emerald-500/10'
                      : isLeader
                        ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-400'
                        : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {isLeader && (
                    <span className="absolute -top-2.5 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black inline-flex items-center gap-0.5 shadow-sm">
                      <Trophy className="w-2.5 h-2.5" />
                      1°
                    </span>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold truncate text-slate-800 dark:text-slate-100">
                      {player.name}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      #{info?.rank ?? '-'}
                    </span>
                  </div>
                  <div className="font-display text-3xl sm:text-4xl font-black tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                    {total}
                  </div>
                  <div className="mt-2.5 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          info?.reachedTarget ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {info?.reachedTarget
                        ? '¡Meta alcanzada!'
                        : `Faltan ${remaining} pts`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Round Scoring Panel */}
          {activePlayer && activePreview && (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    Anotar Ronda {currentRoundNumber}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Selecciona cada jugador para cargar sus cartas o puntaje manual.
                  </p>
                </div>

                {/* Mode Switch */}
                <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() =>
                      updatePlayerInput(activePlayer.id, (prev) => ({
                        ...prev,
                        mode: 'cards',
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      activeInput.mode === 'cards'
                        ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    Cartas
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePlayerInput(activePlayer.id, (prev) => ({
                        ...prev,
                        mode: 'manual',
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      activeInput.mode === 'manual'
                        ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    Manual
                  </button>
                </div>
              </div>

              {/* Player Pills */}
              <div className="flex flex-wrap gap-2">
                {players.map((player) => {
                  const pInput = roundInputs[player.id] ?? createEmptyRoundInput();
                  const pResult = calculateRoundResult(player.id, pInput);
                  const isActive = player.id === activePlayer.id;

                  return (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => setSelectedPlayerId(player.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span>{player.name}</span>
                      <span
                        className={`font-mono text-xs px-1.5 py-0.5 rounded-md ${
                          isActive
                            ? 'bg-black/20 text-white'
                            : pResult.busted
                              ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                              : pResult.isFlip7
                                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {pResult.busted
                          ? '💥 0'
                          : pResult.isFlip7
                            ? `⚡ ${pResult.total}`
                            : `+${pResult.total}`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Player Scoring Area */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {activePlayer.name}
                    </span>
                    {activePreview.isFlip7 && (
                      <Badge color="amber" className="animate-pop">
                        <Zap className="w-3 h-3" />
                        ¡FLIP 7! +{FLIP7_BONUS}
                      </Badge>
                    )}
                    {activePreview.busted && (
                      <Badge color="rose">Se pasó · 0 pts</Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updatePlayerInput(activePlayer.id, (prev) => ({
                          ...prev,
                          busted: !prev.busted,
                        }))
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                        activeInput.busted
                          ? 'bg-rose-600 text-white border-rose-500'
                          : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/40 hover:bg-rose-100 dark:hover:bg-rose-950/50'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      ¡Se pasó! (0 pts)
                    </button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        updatePlayerInput(activePlayer.id, () =>
                          createEmptyRoundInput(),
                        )
                      }
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      Limpiar
                    </Button>
                  </div>
                </div>

                {activeInput.mode === 'cards' ? (
                  <div
                    className={`space-y-4 transition-opacity ${
                      activeInput.busted ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    {/* Number Cards 0-12 */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Cartas de número (0 al 12)
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            activeInput.numbers.length === FLIP7_REQUIRED_NUMBERS
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {activeInput.numbers.length}/{FLIP7_REQUIRED_NUMBERS} cartas
                        </span>
                      </div>

                      <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-13 gap-2">
                        {NUMBER_CARDS.map((num) => {
                          const selected = activeInput.numbers.includes(num);
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() => toggleNumberCard(num)}
                              className={`h-12 rounded-xl font-display font-black text-base border-2 transition active:scale-95 cursor-pointer ${
                                selected
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                                  : 'bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-emerald-400/60'
                              }`}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Modifiers */}
                    <div className="space-y-2">
                      <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Modificadores
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updatePlayerInput(activePlayer.id, (prev) => ({
                              ...prev,
                              busted: false,
                              hasX2: !prev.hasX2,
                            }))
                          }
                          title="Duplica únicamente la suma de las cartas de número"
                          className={`px-4 py-2 rounded-xl font-display font-black text-sm border-2 transition active:scale-95 cursor-pointer inline-flex items-center gap-1.5 ${
                            activeInput.hasX2
                              ? 'bg-violet-600 text-white border-violet-500 shadow-md shadow-violet-500/25'
                              : 'bg-slate-50 dark:bg-slate-950 text-violet-700 dark:text-violet-300 border-slate-200 dark:border-slate-800 hover:border-violet-400/60'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          ×2
                          <span className="font-sans text-[10px] font-semibold opacity-80 hidden sm:inline">
                            (solo números)
                          </span>
                        </button>

                        {BONUS_MODIFIERS.map((bonus) => {
                          const selected = activeInput.bonuses.includes(bonus);
                          return (
                            <button
                              key={bonus}
                              type="button"
                              onClick={() => toggleBonusModifier(bonus)}
                              className={`px-3.5 py-2 rounded-xl font-display font-bold text-sm border-2 transition active:scale-95 cursor-pointer ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md shadow-amber-500/20'
                                  : 'bg-slate-50 dark:bg-slate-950 text-amber-700 dark:text-amber-300 border-slate-200 dark:border-slate-800 hover:border-amber-400/60'
                              }`}
                            >
                              +{bonus}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex-1 min-w-[160px]">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        Puntos de la ronda
                      </label>
                      <input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={activeInput.manualScore}
                        onChange={(e) =>
                          updatePlayerInput(activePlayer.id, (prev) => ({
                            ...prev,
                            busted: false,
                            manualScore: e.target.value,
                          }))
                        }
                        placeholder="0"
                        className="w-full rounded-xl px-3.5 py-2.5 text-base font-bold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updatePlayerInput(activePlayer.id, (prev) => ({
                          ...prev,
                          busted: false,
                          manualFlip7: !prev.manualFlip7,
                        }))
                      }
                      className={`mt-5 px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition cursor-pointer inline-flex items-center gap-1.5 ${
                        activeInput.manualFlip7
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-50 dark:bg-slate-950 text-amber-700 dark:text-amber-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <Zap className="w-4 h-4" />
                      +{FLIP7_BONUS} Flip 7
                    </button>
                  </div>
                )}

                {/* Formula Preview Bar */}
                <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                    Cálculo:{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {activePreview.breakdown}
                    </strong>
                  </span>
                  <span className="font-display text-2xl font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{activePreview.total} pts
                  </span>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <Button variant="secondary" onClick={handleNextPlayer}>
                  Siguiente jugador
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button variant="success" size="lg" onClick={handleCommitRound}>
                  Cerrar Ronda {currentRoundNumber}
                </Button>
              </div>
            </Card>
          )}

          {/* Round History Table */}
          <Card className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Historial de rondas ({rounds.length})
            </h2>
            {rounds.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic py-4 text-center">
                Aún no hay rondas cerradas. Carga las cartas de cada jugador y pulsa
                &ldquo;Cerrar Ronda 1&rdquo;.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 text-left font-bold">Ronda</th>
                      {players.map((p) => (
                        <th key={p.id} className="py-2 px-3 text-right font-bold">
                          {p.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rounds.map((round) => (
                      <tr
                        key={round.roundNumber}
                        className="border-b border-slate-100 dark:border-slate-800/60 text-xs sm:text-sm"
                      >
                        <td className="py-2 pr-3 font-mono font-semibold text-slate-500">
                          #{round.roundNumber}
                        </td>
                        {players.map((p) => {
                          const res = round.results[p.id];
                          return (
                            <td
                              key={p.id}
                              title={res?.breakdown}
                              className="py-2 px-3 text-right font-mono tabular-nums"
                            >
                              {res?.busted ? (
                                <span className="text-rose-500 font-semibold">
                                  💥 0
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 justify-end">
                                  {res?.isFlip7 && (
                                    <span
                                      className="text-amber-500 text-[11px]"
                                      title="Flip 7 (+15)"
                                    >
                                      ⚡7
                                    </span>
                                  )}
                                  <span className="font-bold text-slate-800 dark:text-slate-100">
                                    +{res?.total ?? 0}
                                  </span>
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 dark:border-slate-700 font-display font-black text-sm sm:text-base">
                      <td className="pt-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        Total
                      </td>
                      {players.map((p) => (
                        <td
                          key={p.id}
                          className="pt-2.5 px-3 text-right tabular-nums text-emerald-600 dark:text-emerald-400"
                        >
                          {getPlayerTotal(p.id, rounds)}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Rules Modal */}
      <Modal
        open={showRulesModal}
        onClose={() => setShowRulesModal(false)}
        title={
          <>
            <BookOpen className="w-5 h-5 text-emerald-500" />
            Reglas de puntuación — Flip 7
          </>
        }
        maxWidthClass="max-w-md"
        footer={
          <Button size="sm" onClick={() => setShowRulesModal(false)}>
            Entendido
          </Button>
        }
      >
        <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <li>
            <strong>Cartas de número (0–12):</strong> Suman su valor nominal. El{' '}
            <code className="px-1 rounded bg-slate-100 dark:bg-slate-800">0</code> vale 0
            puntos pero cuenta para llegar a 7 cartas.
          </li>
          <li>
            <strong>¡Se pasó!:</strong> Si repites una carta de número ya bajada, pierdes
            la ronda y anotas <strong>0 puntos</strong>.
          </li>
          <li>
            <strong>Multiplicador ×2:</strong> Duplica <em>únicamente</em> la suma de tus
            cartas de número (no duplica los bonos <code className="px-1 rounded bg-slate-100 dark:bg-slate-800">+</code>{' '}
            ni el bono Flip 7).
          </li>
          <li>
            <strong>Bonos (+2, +4, +6, +8, +10):</strong> Se suman después de aplicar el{' '}
            <strong>×2</strong>.
          </li>
          <li>
            <strong>Flip 7 (+15):</strong> Si reúnes <strong>7 números distintos</strong>,
            la ronda termina de inmediato y ganas <strong>+15 puntos extra</strong>.
          </li>
          <li>
            <strong>Meta ({targetScore} pts):</strong> Al cerrar la ronda en la que alguien
            alcanza o supera la meta, gana quien tenga el puntaje más alto.
          </li>
        </ul>
      </Modal>

      {/* Reset Modal */}
      <Modal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        title="¿Reiniciar la partida?"
        subtitle="Elige si quieres mantener los jugadores o volver a la configuración."
        maxWidthClass="max-w-sm"
        footer={
          <div className="w-full flex flex-col sm:flex-row gap-2 justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowResetModal(false)}
            >
              Cancelar
            </Button>
            <Button variant="secondary" size="sm" onClick={handleChangePlayers}>
              Cambiar jugadores
            </Button>
            <Button variant="danger" size="sm" onClick={handleRematch}>
              Reiniciar puntos
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Se borrarán todas las rondas registradas ({rounds.length}).
        </p>
      </Modal>

      {/* Victory Modal */}
      <Modal
        open={showVictoryModal}
        onClose={() => setShowVictoryModal(false)}
        title={
          <>
            <Trophy className="w-5 h-5 text-amber-500" />
            {leaders.length > 1 ? '¡Empate en la cima!' : '¡Tenemos ganador!'}
          </>
        }
        subtitle={`Meta de ${targetScore} puntos alcanzada en la ronda ${rounds.length}`}
        maxWidthClass="max-w-md"
        footer={
          <div className="w-full flex flex-wrap gap-2 justify-end">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowVictoryModal(false)}
            >
              Seguir jugando
            </Button>
            <Button variant="secondary" size="sm" onClick={handleChangePlayers}>
              Nueva partida
            </Button>
            <Button variant="amber" size="sm" onClick={handleRematch}>
              Revancha
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {leaders.length > 0 && (
            <div className="text-center py-2">
              <div className="font-display text-2xl font-black text-amber-600 dark:text-amber-400">
                {leaders.map((l) => l.player.name).join(' & ')}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {leaders[0].total} puntos finales
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            {standings.map((entry) => (
              <div
                key={entry.player.id}
                className={`flex items-center justify-between px-3.5 py-2 rounded-xl border ${
                  entry.rank === 1
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500 w-5">
                    {entry.rank}°
                  </span>
                  <span className="font-semibold text-sm">{entry.player.name}</span>
                </div>
                <span className="font-display font-black text-base tabular-nums text-emerald-600 dark:text-emerald-400">
                  {entry.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
