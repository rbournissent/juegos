import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  Smartphone,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { ToggleSwitch } from '../../components/ui/ToggleSwitch';
import { useToast } from '../../context/ToastContext';
import { usePrintPageStyle } from '../../hooks/usePrintPageStyle';
import { shouldNotifyRestore } from '../../utils/storage';
import {
  SoundManager,
  createBingoCard,
  getBallColorClass,
  loadBingoState,
  saveBingoState,
  type BingoCard,
  type BingoWinner,
  type LineaWinner,
  type PendingAnnouncement,
} from './bingoEngine';

const DEFAULT_PLAYERS = ['Dante', 'Azul', 'Rodrigo'] as const;

function createDefaultCards(): BingoCard[] {
  return DEFAULT_PLAYERS.map((name, idx) => createBingoCard(idx + 1, name));
}

export function BingoPage() {
  const { showToast, clearToasts } = useToast();
  usePrintPageStyle('@page { size: A4 portrait; margin: 8mm; }');

  const initial = useMemo(() => loadBingoState(), []);

  // Gameplay state (always paused on reload for safety)
  const [drawnNumbers, setDrawnNumbers] = useState<number[]>(
    () => initial?.drawnNumbers ?? [],
  );
  const [currentBall, setCurrentBall] = useState<number | null>(
    () => initial?.currentBall ?? null,
  );
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState(initial?.autoSpeed ?? 3.5);
  const [soundEnabled, setSoundEnabled] = useState(initial?.soundEnabled ?? true);

  const [cards, setCards] = useState<BingoCard[]>(
    () => initial?.cards ?? createDefaultCards(),
  );
  const [newPlayerName, setNewPlayerName] = useState('');

  // Winners & grace countdown
  const [lineaWinner, setLineaWinner] = useState<LineaWinner | null>(
    () => initial?.lineaWinner ?? null,
  );
  const [lineaModalActive, setLineaModalActive] = useState(false);
  const [bingoWinner, setBingoWinner] = useState<BingoWinner | null>(
    () => initial?.bingoWinner ?? null,
  );
  const [pendingAnnouncement, setPendingAnnouncement] =
    useState<PendingAnnouncement | null>(() => initial?.pendingAnnouncement ?? null);

  // Settings
  const [notifyMilestones, setNotifyMilestones] = useState(
    initial?.notifyMilestones ?? false,
  );
  const [notifyLinea, setNotifyLinea] = useState(initial?.notifyLinea ?? true);
  const [notifyBingo, setNotifyBingo] = useState(initial?.notifyBingo ?? true);
  const [graceDelay, setGraceDelay] = useState(initial?.graceDelay ?? 6);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // WakeLock state
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockSupported, setWakeLockSupported] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  // Print modal
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printMode, setPrintMode] = useState<'active' | 'fresh'>(
    initial?.printMode ?? 'active',
  );
  const [freshQuantity, setFreshQuantity] = useState(initial?.freshQuantity ?? 6);
  const [cardsPerPage, setCardsPerPage] = useState<2 | 4 | 6>(
    initial?.cardsPerPage ?? 4,
  );
  const [printTitle, setPrintTitle] = useState(
    initial?.printTitle ?? 'GRAN BINGO FAMILIAR 90',
  );

  // Tracking refs
  const alertedMilestonesRef = useRef<Set<string>>(
    new Set(initial?.alertedMilestones ?? []),
  );
  const lineaAnnouncedRef = useRef(
    Boolean(initial?.lineaAnnounced || initial?.lineaWinner),
  );
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const graceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextCardIdRef = useRef(initial?.nextCardId ?? 4);
  const speechTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const drawnSet = useMemo(() => new Set(drawnNumbers), [drawnNumbers]);

  // Notify once per browser reload if an in-progress match was recovered
  useEffect(() => {
    const hasMatch = Boolean(initial && initial.drawnNumbers.length > 0);
    if (shouldNotifyRestore('bingo', hasMatch) && initial) {
      showToast(
        `Partida de Bingo recuperada (${initial.drawnNumbers.length}/90 bolillas).`,
        'info',
      );
    }
  }, [initial, showToast]);

  // Persist Bingo state in localStorage
  useEffect(() => {
    saveBingoState({
      drawnNumbers,
      currentBall,
      cards,
      nextCardId: nextCardIdRef.current,
      lineaWinner,
      lineaAnnounced: lineaAnnouncedRef.current,
      bingoWinner,
      pendingAnnouncement,
      alertedMilestones: Array.from(alertedMilestonesRef.current),
      autoSpeed,
      soundEnabled,
      notifyMilestones,
      notifyLinea,
      notifyBingo,
      graceDelay,
      printMode,
      freshQuantity,
      cardsPerPage,
      printTitle,
    });
  }, [
    drawnNumbers,
    currentBall,
    cards,
    lineaWinner,
    bingoWinner,
    pendingAnnouncement,
    autoSpeed,
    soundEnabled,
    notifyMilestones,
    notifyLinea,
    notifyBingo,
    graceDelay,
    printMode,
    freshQuantity,
    cardsPerPage,
    printTitle,
  ]);

  // WakeLock helpers
  useEffect(() => {
    setWakeLockSupported(typeof navigator !== 'undefined' && 'wakeLock' in navigator);
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!('wakeLock' in navigator)) return;
    try {
      if (!wakeLockRef.current) {
        const lock = await navigator.wakeLock.request('screen');
        wakeLockRef.current = lock;
        setWakeLockActive(true);
        lock.addEventListener('release', () => {
          wakeLockRef.current = null;
          setWakeLockActive(false);
        });
      }
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
    }
  }, []);

  // Keep screen awake during autoplay
  useEffect(() => {
    if (isAutoPlaying) {
      void requestWakeLock();
    } else if (!pendingAnnouncement && !lineaModalActive) {
      releaseWakeLock();
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && isAutoPlaying) {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [
    isAutoPlaying,
    pendingAnnouncement,
    lineaModalActive,
    requestWakeLock,
    releaseWakeLock,
  ]);

  // Proper unmount cleanup
  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current);
      if (graceTimerRef.current) clearInterval(graceTimerRef.current);
      if (speechTimeoutRef.current) clearTimeout(speechTimeoutRef.current);
      SoundManager.cancelSpeech();
      releaseWakeLock();
    };
  }, [releaseWakeLock]);

  const fireConfetti = useCallback((big: boolean) => {
    try {
      confetti(
        big
          ? { particleCount: 160, spread: 85, origin: { y: 0.5 } }
          : { particleCount: 70, spread: 60, origin: { y: 0.6 } },
      );
    } catch {
      // ignore confetti errors
    }
  }, []);

  const revealAnnouncement = useCallback(
    (announcement: PendingAnnouncement) => {
      if (announcement.type === 'linea') {
        setLineaWinner(announcement.winnerData);
        setLineaModalActive(true);
        if (notifyLinea) {
          showToast(
            `¡LÍNEA CONFIRMADA! por ${announcement.winnerData.playerName} (Fila ${announcement.winnerData.row})`,
            'success',
            5500,
          );
          if (soundEnabled) {
            SoundManager.speak(`¡Línea para ${announcement.winnerData.playerName}!`);
          }
        }
        fireConfetti(false);
      } else {
        setBingoWinner(announcement.winnerData);
        if (notifyBingo) {
          showToast(
            `¡BINGO CONFIRMADO! ¡${announcement.winnerData.playerName} HA GANADO!`,
            'celebration',
            6000,
          );
          if (soundEnabled) {
            SoundManager.speak(
              `¡Bingo! ¡Ganador indiscutible: ${announcement.winnerData.playerName}!`,
            );
          }
        }
        fireConfetti(true);
      }
    },
    [notifyLinea, notifyBingo, soundEnabled, showToast, fireConfetti],
  );

  // Grace countdown ticking
  useEffect(() => {
    if (!pendingAnnouncement) {
      if (graceTimerRef.current) clearInterval(graceTimerRef.current);
      return;
    }

    graceTimerRef.current = setInterval(() => {
      setPendingAnnouncement((prev) => {
        if (!prev) return null;
        if (prev.remainingSec <= 1) {
          if (graceTimerRef.current) clearInterval(graceTimerRef.current);
          revealAnnouncement(prev);
          return null;
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);

    return () => {
      if (graceTimerRef.current) clearInterval(graceTimerRef.current);
    };
  }, [pendingAnnouncement, revealAnnouncement]);

  const drawBall = useCallback(() => {
    if (bingoWinner || pendingAnnouncement || lineaModalActive) return;

    const currentSet = new Set(drawnNumbers);
    const available: number[] = [];
    for (let i = 1; i <= 90; i++) {
      if (!currentSet.has(i)) available.push(i);
    }

    if (available.length === 0) {
      setIsAutoPlaying(false);
      showToast('¡Se han extraído todas las 90 bolillas!', 'info');
      return;
    }

    const picked = available[Math.floor(Math.random() * available.length)];
    const newDrawnList = [...drawnNumbers, picked];
    const newSet = new Set(newDrawnList);

    setDrawnNumbers(newDrawnList);
    setCurrentBall(picked);

    if (soundEnabled) {
      SoundManager.beep();
      SoundManager.speak(`Número ${picked}`);
    }

    let candidateBingo: BingoWinner | null = null;
    let candidateLinea: LineaWinner | null = null;

    cards.forEach((card) => {
      const remaining = card.allNumbers.filter((n) => !newSet.has(n));
      const count = remaining.length;

      if (notifyMilestones && (count === 3 || count === 2 || count === 1)) {
        const alertKey = `${card.id}-rem-${count}`;
        if (!alertedMilestonesRef.current.has(alertKey)) {
          alertedMilestonesRef.current.add(alertKey);
          if (count === 3) {
            showToast(`¡A ${card.playerName} le faltan solo 3 números!`, 'milestone', 5000);
          } else if (count === 2) {
            showToast(`¡A ${card.playerName} le faltan 2 números!`, 'milestone', 5000);
          } else {
            showToast(
              `¡¡A ${card.playerName} le falta 1 número!! ¡A PUNTO DE BINGO!`,
              'warning',
              5500,
            );
            if (soundEnabled) {
              if (speechTimeoutRef.current) clearTimeout(speechTimeoutRef.current);
              speechTimeoutRef.current = setTimeout(() => {
                SoundManager.speak(
                  `¡Atención! A ${card.playerName} le falta un solo número.`,
                );
              }, 1200);
            }
          }
        }
      }

      if (!lineaAnnouncedRef.current && !candidateLinea) {
        for (let r = 0; r < 3; r++) {
          const rowNums = card.grid[r].filter((n): n is number => n !== null);
          if (rowNums.every((n) => newSet.has(n))) {
            candidateLinea = {
              playerName: card.playerName,
              cardCode: card.code,
              cardId: card.id,
              row: r + 1,
              winningBall: picked,
            };
            break;
          }
        }
      }

      if (count === 0 && !candidateBingo) {
        candidateBingo = {
          playerName: card.playerName,
          cardCode: card.code,
          cardId: card.id,
          winningBall: picked,
          totalBalls: newDrawnList.length,
        };
      }
    });

    if (candidateBingo) {
      setIsAutoPlaying(false);
      if (graceDelay > 0) {
        setPendingAnnouncement({
          type: 'bingo',
          winnerData: candidateBingo,
          remainingSec: graceDelay,
        });
      } else {
        revealAnnouncement({
          type: 'bingo',
          winnerData: candidateBingo,
          remainingSec: 0,
        });
      }
    } else if (candidateLinea && !lineaWinner) {
      lineaAnnouncedRef.current = true;
      setIsAutoPlaying(false);
      if (graceDelay > 0) {
        setPendingAnnouncement({
          type: 'linea',
          winnerData: candidateLinea,
          remainingSec: graceDelay,
        });
      } else {
        revealAnnouncement({
          type: 'linea',
          winnerData: candidateLinea,
          remainingSec: 0,
        });
      }
    }
  }, [
    drawnNumbers,
    cards,
    bingoWinner,
    lineaWinner,
    pendingAnnouncement,
    lineaModalActive,
    soundEnabled,
    notifyMilestones,
    graceDelay,
    showToast,
    revealAnnouncement,
  ]);

  // AutoPlay interval
  useEffect(() => {
    if (isAutoPlaying && !bingoWinner && !pendingAnnouncement && !lineaModalActive) {
      autoTimerRef.current = setInterval(drawBall, autoSpeed * 1000);
    } else if (autoTimerRef.current) {
      clearInterval(autoTimerRef.current);
    }
    return () => {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    };
  }, [isAutoPlaying, autoSpeed, bingoWinner, pendingAnnouncement, lineaModalActive, drawBall]);

  const handleResetGame = () => {
    setIsAutoPlaying(false);
    setDrawnNumbers([]);
    setCurrentBall(null);
    setLineaWinner(null);
    setLineaModalActive(false);
    setBingoWinner(null);
    setPendingAnnouncement(null);
    alertedMilestonesRef.current.clear();
    lineaAnnouncedRef.current = false;
    SoundManager.cancelSpeech();
    clearToasts();
    releaseWakeLock();
    showToast('Bombo reiniciado. ¡Lista nueva partida!', 'info');
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;
    const id = nextCardIdRef.current++;
    setCards((prev) => [...prev, createBingoCard(id, trimmed)]);
    setNewPlayerName('');
    showToast(`Cartón añadido para ${trimmed}`, 'success');
  };

  const handleRemoveCard = (id: number) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleRegenerateCards = () => {
    handleResetGame();
    nextCardIdRef.current = 4;
    setCards(createDefaultCards());
    showToast('Cartones restablecidos para Dante, Azul y Rodrigo', 'info');
  };

  const handleContinueAfterLinea = (resumeAuto: boolean) => {
    setLineaModalActive(false);
    showToast('Continuando el juego hacia el BINGO', 'info');
    if (resumeAuto) setIsAutoPlaying(true);
  };

  const handleClaimEarly = () => {
    if (!pendingAnnouncement) return;
    const toReveal = pendingAnnouncement;
    setPendingAnnouncement(null);
    revealAnnouncement(toReveal);
  };

  const printableCards = useMemo(() => {
    if (printMode === 'active') return cards;
    return Array.from({ length: freshQuantity }, (_, idx) =>
      createBingoCard(idx + 1, `Participante #${idx + 1}`),
    );
  }, [printMode, freshQuantity, cards]);

  const gameFrozen =
    bingoWinner !== null || pendingAnnouncement !== null || lineaModalActive;

  return (
    <div className="w-full print-reset">
      {/* Screen Interface */}
      <div className="no-print print:hidden max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Action Bar */}
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="amber">Clásico Oficial 90</Badge>
            <span
              title={
                wakeLockSupported
                  ? wakeLockActive
                    ? 'Pantalla despierta activada'
                    : 'Pantalla estándar'
                  : 'WakeLock no soportado en este navegador'
              }
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                wakeLockActive
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30'
                  : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  wakeLockActive ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'
                }`}
              />
              {wakeLockActive ? 'Pantalla siempre activa' : 'Auto-bloqueo'}
            </span>
            <div className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs flex items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400">Extraídas:</span>
              <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">
                {drawnNumbers.length}
              </span>
              <span className="text-slate-400">/90</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowSettingsModal(true)}
            >
              <Settings className="w-4 h-4 text-amber-500" />
              Reglas y Avisos
            </Button>

            <Button
              variant="success"
              size="sm"
              onClick={() => setShowPrintModal(true)}
            >
              <Printer className="w-4 h-4" />
              Imprimir Cartones
            </Button>

            <Button
              variant={soundEnabled ? 'amber' : 'secondary'}
              size="sm"
              onClick={() => setSoundEnabled((s) => !s)}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">
                {soundEnabled ? 'Voz Activada' : 'Mudo'}
              </span>
            </Button>

            <Button variant="secondary" size="sm" onClick={handleResetGame}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar Bombo
            </Button>
          </div>
        </Card>

        {/* Grace Period Banner */}
        {pendingAnnouncement && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-600 via-rose-600 to-indigo-600 p-4 shadow-xl border border-white/20 text-white flex flex-wrap items-center justify-between gap-3 animate-pulse">
            <div className="flex items-center gap-3">
              <span className="text-2xl">⏱️</span>
              <div>
                <p className="font-display font-extrabold text-sm sm:text-base">
                  ¿¡Alguien canta{' '}
                  {pendingAnnouncement.type === 'linea' ? 'LÍNEA' : 'BINGO'} en la sala!?
                </p>
                <p className="text-xs text-white/90">
                  Pausa de cortesía antes del anuncio automático. Revelación en:{' '}
                  <strong className="font-mono text-amber-200 text-sm">
                    {pendingAnnouncement.remainingSec}s
                  </strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClaimEarly}
              className="px-4 py-2 bg-white text-slate-950 font-black text-xs rounded-xl shadow-md hover:bg-amber-300 transition cursor-pointer"
            >
              ¡Cantar Ya Mismo!
            </button>
          </div>
        )}

        {/* Permanent Línea Banner */}
        {lineaWinner && !pendingAnnouncement && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Línea cantada en Fila {lineaWinner.row} por:{' '}
              <strong>{lineaWinner.playerName}</strong>
            </span>
            <span className="text-slate-500 dark:text-slate-400 text-[11px]">
              Continuando la partida para disputar el BINGO
            </span>
          </div>
        )}

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Bombo + Master Board */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="relative space-y-4">
              {(lineaModalActive || pendingAnnouncement) && (
                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-full text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  Juego Pausado
                </div>
              )}

              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Bombo Sorteador
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  Restantes: {90 - drawnNumbers.length}
                </span>
              </div>

              {/* Active Ball */}
              <div className="flex items-center justify-center py-5">
                {currentBall ? (
                  <div
                    key={currentBall}
                    className={`w-36 h-36 rounded-full ${getBallColorClass(currentBall)} flex flex-col items-center justify-center text-white border-4 border-white/80 animate-pop`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-85">
                      BOLA
                    </span>
                    <span className="text-6xl font-black font-display tracking-tight drop-shadow-md">
                      {currentBall}
                    </span>
                  </div>
                ) : (
                  <div className="w-36 h-36 rounded-full bg-slate-100 dark:bg-slate-800/60 border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-slate-400 text-center p-3">
                    <span className="text-3xl mb-1 opacity-50">🎱</span>
                    <span className="text-xs font-semibold">Listo para comenzar</span>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="amber"
                  size="lg"
                  onClick={drawBall}
                  disabled={isAutoPlaying || gameFrozen || drawnNumbers.length >= 90}
                >
                  <Zap className="w-4 h-4" />
                  Sacar Bolilla
                </Button>

                <Button
                  variant={isAutoPlaying ? 'danger' : 'primary'}
                  size="lg"
                  onClick={() => setIsAutoPlaying((p) => !p)}
                  disabled={gameFrozen || drawnNumbers.length >= 90}
                >
                  {isAutoPlaying ? (
                    <>
                      <PauseCircle className="w-4 h-4" />
                      Detener
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      Automático
                    </>
                  )}
                </Button>
              </div>

              {/* Auto speed */}
              <div className="bg-slate-100 dark:bg-slate-950 rounded-xl p-3 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  Velocidad automática:
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={1.5}
                    max={6}
                    step={0.5}
                    value={autoSpeed}
                    onChange={(e) => setAutoSpeed(parseFloat(e.target.value))}
                    className="w-24 accent-amber-500 cursor-pointer"
                  />
                  <span className="font-mono text-amber-600 dark:text-amber-300 font-bold w-10 text-right">
                    {autoSpeed}s
                  </span>
                </div>
              </div>

              {/* Recent 5 */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-2">
                  Últimas 5 bolillas extraídas:
                </span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {drawnNumbers.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">
                      Ninguna bolilla extraída aún
                    </span>
                  ) : (
                    drawnNumbers
                      .slice(-5)
                      .reverse()
                      .map((num, idx) => (
                        <div
                          key={`${num}-${idx}`}
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black shrink-0 border ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950 border-white shadow-md scale-105'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {num}
                        </div>
                      ))
                  )}
                </div>
              </div>
            </Card>

            {/* Master Board 1–90 */}
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tablero Maestro (1 al 90)
                </h3>
                <span className="text-[10px] text-slate-400 font-mono">10 x 9</span>
              </div>
              <div className="grid grid-cols-10 gap-1 bg-slate-100 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 font-semibold">
                {Array.from({ length: 90 }, (_, i) => i + 1).map((num) => {
                  const isMarked = drawnSet.has(num);
                  const isCurrent = currentBall === num;
                  return (
                    <div
                      key={num}
                      className={`h-7 flex items-center justify-center rounded transition-colors text-[11px] tabular-nums ${
                        isCurrent
                          ? 'bg-amber-400 text-slate-950 font-black shadow-md scale-105 z-10'
                          : isMarked
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-400/50 dark:border-amber-500/30'
                            : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border border-slate-200/70 dark:border-slate-800/60'
                      }`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right: Player Cards */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-bold uppercase tracking-wider">
                  Cartones en Mesa ({cards.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dante, Azul, Rodrigo y participantes
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleRegenerateCards}>
                Restablecer (3)
              </Button>
            </Card>

            <form onSubmit={handleAddPlayer} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Agregar otro jugador (ej: Martina)..."
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                className="flex-1 rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <Button type="submit" variant="amber" disabled={!newPlayerName.trim()}>
                <Plus className="w-4 h-4" />
                Añadir
              </Button>
            </form>

            <div className="space-y-4">
              {cards.map((card) => {
                const remainingCount = card.allNumbers.filter(
                  (n) => !drawnSet.has(n),
                ).length;
                const hitsCount = 15 - remainingCount;
                const isBingoWon = bingoWinner?.cardId === card.id;

                return (
                  <div
                    key={card.id}
                    className={`rounded-2xl border p-4 transition-all ${
                      isBingoWon
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 ring-2 ring-amber-400 shadow-xl'
                        : notifyMilestones && remainingCount === 1
                          ? 'bg-rose-50/50 dark:bg-slate-900 border-rose-500 shadow-lg'
                          : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-xs text-amber-600 dark:text-amber-400 shrink-0">
                          #{card.id}
                        </span>
                        <span className="font-bold text-sm truncate">
                          {card.playerName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                          (Serie #{card.code})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isBingoWon && <Badge color="amber">¡BINGO!</Badge>}
                        {notifyMilestones && !isBingoWon && remainingCount === 1 && (
                          <Badge color="rose" className="animate-pulse">
                            ¡A 1!
                          </Badge>
                        )}
                        {notifyMilestones && !isBingoWon && remainingCount === 2 && (
                          <Badge color="amber">Faltan 2</Badge>
                        )}
                        {notifyMilestones && !isBingoWon && remainingCount === 3 && (
                          <Badge color="blue">Faltan 3</Badge>
                        )}

                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono">
                          {hitsCount}/15
                        </span>

                        {cards.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCard(card.id)}
                            title="Eliminar este cartón"
                            className="p-1 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 3x9 Grid */}
                    <div className="bg-slate-100 dark:bg-slate-950 p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
                        {card.grid.map((row, rIdx) => (
                          <Fragment key={rIdx}>
                            {row.map((val, cIdx) => {
                              if (val === null) {
                                return (
                                  <div
                                    key={`${rIdx}-${cIdx}`}
                                    className="aspect-square rounded-lg bg-slate-200/50 dark:bg-slate-900/30 border border-slate-200/70 dark:border-slate-900/50 flex items-center justify-center"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-800" />
                                  </div>
                                );
                              }
                              const isHit = drawnSet.has(val);
                              const isLatest = currentBall === val;
                              return (
                                <div
                                  key={`${rIdx}-${cIdx}`}
                                  className={`aspect-square flex items-center justify-center rounded-lg font-bold text-xs sm:text-sm select-none tabular-nums transition-all ${
                                    isLatest
                                      ? 'bg-amber-400 text-slate-950 font-black scale-105 shadow-md ring-2 ring-white z-10'
                                      : isHit
                                        ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm'
                                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
                                  }`}
                                >
                                  {val}
                                </div>
                              );
                            })}
                          </Fragment>
                        ))}
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 bg-slate-200 dark:bg-slate-950 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            remainingCount === 0
                              ? 'bg-amber-400'
                              : remainingCount === 1
                                ? 'bg-rose-500'
                                : remainingCount <= 3
                                  ? 'bg-amber-500'
                                  : 'bg-indigo-500'
                          }`}
                          style={{ width: `${(hitsCount / 15) * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">
                        {remainingCount === 0
                          ? '¡Completo!'
                          : `Faltan: ${remainingCount}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Línea Verification Modal */}
      <Modal
        open={lineaModalActive && lineaWinner !== null}
        onClose={() => handleContinueAfterLinea(false)}
        title={
          <>
            <Sparkles className="w-5 h-5 text-emerald-500" />
            ¡¡LÍNEA CANTADA!!
          </>
        }
        subtitle="Juego pausado para verificar el cartón"
        maxWidthClass="max-w-md"
        footer={
          <div className="w-full flex flex-col sm:flex-row gap-2">
            <Button
              variant="success"
              className="flex-1"
              onClick={() => handleContinueAfterLinea(false)}
            >
              Continuar en Manual
            </Button>
            <Button
              className="flex-1"
              onClick={() => handleContinueAfterLinea(true)}
            >
              Reanudar Automático
            </Button>
          </div>
        }
      >
        {lineaWinner && (
          <div className="text-center space-y-3 py-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Línea completada por{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 text-base">
                {lineaWinner.playerName}
              </strong>{' '}
              en la fila {lineaWinner.row}.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              El juego se ha detenido para revisar el cartón y celebrar el premio. Nadie más
              podrá cantar línea.
            </p>
          </div>
        )}
      </Modal>

      {/* Bingo Victory Modal */}
      <Modal
        open={bingoWinner !== null}
        onClose={() => setBingoWinner(null)}
        title={
          <>
            <Trophy className="w-5 h-5 text-amber-500" />
            ¡¡BINGO CANTADO!!
          </>
        }
        subtitle="¡Fin de la partida!"
        maxWidthClass="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setBingoWinner(null)}>
              Cerrar
            </Button>
            <Button variant="amber" onClick={handleRegenerateCards}>
              Jugar Otra Vez
            </Button>
          </>
        }
      >
        {bingoWinner && (
          <div className="text-center space-y-4 py-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              El ganador del juego es{' '}
              <strong className="text-amber-600 dark:text-amber-300 text-base">
                {bingoWinner.playerName}
              </strong>
              .
            </p>
            <div className="bg-slate-100 dark:bg-slate-950 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex items-center justify-around">
              <div>
                <span className="text-[10px] font-bold text-slate-500 block uppercase">
                  Bolilla de Cierre
                </span>
                <span className="font-display text-2xl font-black text-amber-600 dark:text-amber-400">
                  #{bingoWinner.winningBall}
                </span>
              </div>
              <div className="w-px h-8 bg-slate-300 dark:bg-slate-800" />
              <div>
                <span className="text-[10px] font-bold text-slate-500 block uppercase">
                  Total Bolillas
                </span>
                <span className="font-display text-2xl font-black">
                  {bingoWinner.totalBalls}/90
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Settings Modal */}
      <Modal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        title="Opciones de Avisos y Demoras"
        maxWidthClass="max-w-md"
        footer={
          <Button variant="amber" size="sm" onClick={() => setShowSettingsModal(false)}>
            Aceptar y Guardar
          </Button>
        }
      >
        <div className="space-y-3">
          <div className="bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <ToggleSwitch
              checked={notifyMilestones}
              onChange={setNotifyMilestones}
              label="Avisar cuando faltan pocos números"
              description="Notificar cuando a alguien le quedan 3, 2 o 1 bola"
              accent="amber"
            />
          </div>

          <div className="bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <ToggleSwitch
              checked={notifyLinea}
              onChange={setNotifyLinea}
              label="Avisar y cantar Línea"
              description="Anuncio en pantalla y voz al completar fila"
              accent="emerald"
            />
          </div>

          <div className="bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <ToggleSwitch
              checked={notifyBingo}
              onChange={setNotifyBingo}
              label="Avisar y cantar Bingo"
              description="Anuncio al completar los 15 números"
              accent="amber"
            />
          </div>

          <div className="bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-xs">
                Demora para que cante el jugador:
              </span>
              <span className="text-amber-600 dark:text-amber-300 font-mono font-bold text-xs">
                {graceDelay}s
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tiempo de cortesía antes de que la app anuncie la Línea o el Bingo.
            </p>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={graceDelay}
              onChange={(e) => setGraceDelay(parseInt(e.target.value, 10))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0s (Inmediato)</span>
              <span>6s (Rec.)</span>
              <span>12s (Máx)</span>
            </div>
          </div>

          <div className="bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-[11px]">
            <Smartphone className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Pantalla encendida en móvil</span>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                {wakeLockSupported
                  ? 'La app mantiene la pantalla despierta automáticamente mientras el modo automático esté en marcha.'
                  : 'Tu navegador no soporta Wake Lock automático.'}
              </p>
            </div>
          </div>
        </div>
      </Modal>

      {/* Print Modal */}
      <Modal
        open={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        title="Impresión de Cartones A4"
        maxWidthClass="max-w-lg"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowPrintModal(false)}
            >
              Cancelar
            </Button>
            <Button variant="success" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              Imprimir ({printableCards.length})
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold block mb-1.5">
              Origen de los cartones:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPrintMode('active')}
                className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                  printMode === 'active'
                    ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Cartones actuales ({cards.length})
              </button>
              <button
                type="button"
                onClick={() => setPrintMode('fresh')}
                className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                  printMode === 'fresh'
                    ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Generar nuevos en blanco
              </button>
            </div>
          </div>

          {printMode === 'fresh' && (
            <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium">Cantidad de cartones:</span>
              <div className="flex gap-1">
                {[2, 4, 6, 12].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFreshQuantity(n)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      freshQuantity === n
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium block mb-1">Por página:</label>
              <select
                value={cardsPerPage}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setCardsPerPage(v === 2 ? 2 : v === 6 ? 6 : 4);
                }}
                className="w-full rounded-lg p-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value={2}>2 por página (Grandes)</option>
                <option value={4}>4 por página (Estándar)</option>
                <option value={6}>6 por página (Tira)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">
                Título del cartón:
              </label>
              <input
                type="text"
                value={printTitle}
                onChange={(e) => setPrintTitle(e.target.value)}
                className="w-full rounded-lg p-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Print-Only Area */}
      <div className="hidden print:block p-2 bg-white text-black font-sans">
        <div
          className={`grid gap-4 ${
            cardsPerPage === 2 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {printableCards.map((card, idx) => (
            <div
              key={`${card.id}-${card.code}-${idx}`}
              className="printable-ticket border-2 border-black rounded-lg p-3 flex flex-col justify-between mb-4 bg-white"
              style={{
                minHeight:
                  cardsPerPage === 2
                    ? '120mm'
                    : cardsPerPage === 6
                      ? '78mm'
                      : '92mm',
              }}
            >
              <div className="flex items-center justify-between border-b-2 border-black pb-1.5 mb-2">
                <div>
                  <h4 className="font-black text-sm tracking-wide uppercase font-display">
                    {printTitle}
                  </h4>
                  <span className="text-[10px] text-gray-700 font-mono">
                    Cartón #{card.id} • Serie: {card.code}
                  </span>
                </div>
                <div className="text-right text-[11px] font-semibold text-gray-900">
                  Jugador:{' '}
                  <span className="underline underline-offset-4">
                    {card.playerName}
                  </span>
                </div>
              </div>

              <table className="w-full border-collapse border-2 border-black my-auto">
                <tbody>
                  {card.grid.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className={`border-2 border-black text-center font-black ${
                            cardsPerPage === 2
                              ? 'h-14 text-2xl'
                              : cardsPerPage === 6
                                ? 'h-9 text-base'
                                : 'h-11 text-xl'
                          } ${val === null ? 'bg-gray-100' : 'bg-white text-black'}`}
                          style={{ width: '11.11%' }}
                        >
                          {val !== null ? val : ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pt-2 mt-2 border-t border-dashed border-gray-400 flex items-center justify-between text-[9px] text-gray-600 font-mono">
                <span>1 Línea (5 en fila) • BINGO (15 aciertos)</span>
                <span>✂ Cortar por la línea punteada</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
