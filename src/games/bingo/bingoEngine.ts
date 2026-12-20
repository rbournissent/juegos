import { readStorage, writeStorage } from '../../utils/storage';

export interface BingoCard {
  id: number;
  playerName: string;
  grid: (number | null)[][];
  allNumbers: number[];
  code: number;
}

export interface LineaWinner {
  playerName: string;
  cardCode: number;
  cardId: number;
  row: number;
  winningBall: number;
}

export interface BingoWinner {
  playerName: string;
  cardCode: number;
  cardId: number;
  winningBall: number;
  totalBalls: number;
}

export type PendingAnnouncement =
  | { type: 'linea'; winnerData: LineaWinner; remainingSec: number }
  | { type: 'bingo'; winnerData: BingoWinner; remainingSec: number };

export const BINGO_STORAGE_KEY = 'bingo90_state_v1';

export interface PersistedBingoState {
  drawnNumbers: number[];
  currentBall: number | null;
  cards: BingoCard[];
  nextCardId: number;
  lineaWinner: LineaWinner | null;
  lineaAnnounced: boolean;
  bingoWinner: BingoWinner | null;
  pendingAnnouncement: PendingAnnouncement | null;
  alertedMilestones: string[];
  autoSpeed: number;
  soundEnabled: boolean;
  notifyMilestones: boolean;
  notifyLinea: boolean;
  notifyBingo: boolean;
  graceDelay: number;
  printMode: 'active' | 'fresh';
  freshQuantity: number;
  cardsPerPage: 2 | 4 | 6;
  printTitle: string;
}

function isValidBingoCard(value: unknown): value is BingoCard {
  if (!value || typeof value !== 'object') return false;
  const card = value as Partial<BingoCard>;
  if (
    typeof card.id !== 'number' ||
    !Number.isFinite(card.id) ||
    typeof card.playerName !== 'string' ||
    typeof card.code !== 'number' ||
    !Number.isFinite(card.code) ||
    !Array.isArray(card.allNumbers) ||
    !card.allNumbers.every((n) => typeof n === 'number' && n >= 1 && n <= 90) ||
    !Array.isArray(card.grid) ||
    card.grid.length !== 3 ||
    !card.grid.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 9 &&
        row.every((cell) => cell === null || (typeof cell === 'number' && cell >= 1 && cell <= 90)),
    )
  ) {
    return false;
  }
  return true;
}

export function loadBingoState(): PersistedBingoState | null {
  const saved = readStorage<Partial<PersistedBingoState>>(BINGO_STORAGE_KEY);
  if (!saved || typeof saved !== 'object') return null;

  if (!Array.isArray(saved.cards) || saved.cards.length === 0) return null;
  const cards = saved.cards.filter(isValidBingoCard);
  if (cards.length === 0) return null;

  const drawnSet = new Set<number>();
  if (Array.isArray(saved.drawnNumbers)) {
    for (const n of saved.drawnNumbers) {
      if (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 90) {
        drawnSet.add(n);
      }
    }
  }
  const drawnNumbers = Array.from(drawnSet);
  const currentBall =
    typeof saved.currentBall === 'number' && drawnSet.has(saved.currentBall)
      ? saved.currentBall
      : drawnNumbers.length > 0
        ? drawnNumbers[drawnNumbers.length - 1]
        : null;

  const maxCardId = cards.reduce((max, c) => Math.max(max, c.id), 0);
  const nextCardId = Math.max(
    typeof saved.nextCardId === 'number' && Number.isInteger(saved.nextCardId)
      ? saved.nextCardId
      : 1,
    maxCardId + 1,
  );

  const autoSpeed =
    typeof saved.autoSpeed === 'number' && Number.isFinite(saved.autoSpeed)
      ? Math.min(6, Math.max(1.5, saved.autoSpeed))
      : 3.5;

  const graceDelay =
    typeof saved.graceDelay === 'number' && Number.isFinite(saved.graceDelay)
      ? Math.min(12, Math.max(0, Math.round(saved.graceDelay)))
      : 6;

  const cardsPerPage: 2 | 4 | 6 =
    saved.cardsPerPage === 2 || saved.cardsPerPage === 6 ? saved.cardsPerPage : 4;

  const freshQuantity =
    saved.freshQuantity === 2 ||
    saved.freshQuantity === 4 ||
    saved.freshQuantity === 6 ||
    saved.freshQuantity === 12
      ? saved.freshQuantity
      : 6;

  const lineaWinner =
    saved.lineaWinner &&
    typeof saved.lineaWinner === 'object' &&
    typeof saved.lineaWinner.playerName === 'string' &&
    typeof saved.lineaWinner.row === 'number'
      ? saved.lineaWinner
      : null;

  const bingoWinner =
    saved.bingoWinner &&
    typeof saved.bingoWinner === 'object' &&
    typeof saved.bingoWinner.playerName === 'string' &&
    typeof saved.bingoWinner.totalBalls === 'number'
      ? saved.bingoWinner
      : null;

  const pendingAnnouncement =
    saved.pendingAnnouncement &&
    typeof saved.pendingAnnouncement === 'object' &&
    (saved.pendingAnnouncement.type === 'linea' ||
      saved.pendingAnnouncement.type === 'bingo') &&
    saved.pendingAnnouncement.winnerData &&
    typeof saved.pendingAnnouncement.remainingSec === 'number' &&
    saved.pendingAnnouncement.remainingSec > 0
      ? saved.pendingAnnouncement
      : null;

  return {
    drawnNumbers,
    currentBall,
    cards,
    nextCardId,
    lineaWinner,
    lineaAnnounced: Boolean(saved.lineaAnnounced || lineaWinner),
    bingoWinner,
    pendingAnnouncement,
    alertedMilestones: Array.isArray(saved.alertedMilestones)
      ? saved.alertedMilestones.filter((k): k is string => typeof k === 'string')
      : [],
    autoSpeed,
    soundEnabled: typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : true,
    notifyMilestones: Boolean(saved.notifyMilestones),
    notifyLinea: typeof saved.notifyLinea === 'boolean' ? saved.notifyLinea : true,
    notifyBingo: typeof saved.notifyBingo === 'boolean' ? saved.notifyBingo : true,
    graceDelay,
    printMode: saved.printMode === 'fresh' ? 'fresh' : 'active',
    freshQuantity,
    cardsPerPage,
    printTitle:
      typeof saved.printTitle === 'string' && saved.printTitle.trim().length > 0
        ? saved.printTitle
        : 'GRAN BINGO FAMILIAR 90',
  };
}

export function saveBingoState(state: PersistedBingoState): void {
  writeStorage(BINGO_STORAGE_KEY, state);
}

const COL_RANGES = [
  { min: 1, max: 9 },
  { min: 10, max: 19 },
  { min: 20, max: 29 },
  { min: 30, max: 39 },
  { min: 40, max: 49 },
  { min: 50, max: 59 },
  { min: 60, max: 69 },
  { min: 70, max: 79 },
  { min: 80, max: 90 },
] as const;

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createBingoCard(id: number, playerName?: string): BingoCard {
  for (let attempt = 0; attempt < 50; attempt++) {
    const colCounts = new Array<number>(9).fill(1);
    let extra = 6;
    while (extra > 0) {
      const c = Math.floor(Math.random() * 9);
      if (colCounts[c] < 3) {
        colCounts[c]++;
        extra--;
      }
    }

    const columnNumbers = COL_RANGES.map((rng, colIdx) => {
      const pool: number[] = [];
      for (let n = rng.min; n <= rng.max; n++) pool.push(n);
      const chosen = shuffleArray(pool).slice(0, colCounts[colIdx]);
      return chosen.sort((a, b) => a - b);
    });

    const grid: (number | null)[][] = [
      new Array<number | null>(9).fill(null),
      new Array<number | null>(9).fill(null),
      new Array<number | null>(9).fill(null),
    ];
    const rowCounts = [0, 0, 0];

    for (let c = 0; c < 9; c++) {
      if (colCounts[c] === 3) {
        grid[0][c] = columnNumbers[c][0];
        grid[1][c] = columnNumbers[c][1];
        grid[2][c] = columnNumbers[c][2];
        rowCounts[0]++;
        rowCounts[1]++;
        rowCounts[2]++;
      }
    }

    const remainingCols: { col: number; count: number; nums: number[] }[] = [];
    for (let c = 0; c < 9; c++) {
      if (colCounts[c] < 3) {
        remainingCols.push({ col: c, count: colCounts[c], nums: columnNumbers[c] });
      }
    }

    const backtrack = (idx: number): boolean => {
      if (idx === remainingCols.length) {
        return rowCounts[0] === 5 && rowCounts[1] === 5 && rowCounts[2] === 5;
      }

      const { col, count, nums } = remainingCols[idx];
      if (count === 2) {
        const pairs: [number, number][] = [
          [0, 1],
          [0, 2],
          [1, 2],
        ];
        for (const [rA, rB] of pairs) {
          if (rowCounts[rA] < 5 && rowCounts[rB] < 5) {
            grid[rA][col] = nums[0];
            grid[rB][col] = nums[1];
            rowCounts[rA]++;
            rowCounts[rB]++;

            if (backtrack(idx + 1)) return true;

            grid[rA][col] = null;
            grid[rB][col] = null;
            rowCounts[rA]--;
            rowCounts[rB]--;
          }
        }
      } else {
        for (let r = 0; r < 3; r++) {
          if (rowCounts[r] < 5) {
            grid[r][col] = nums[0];
            rowCounts[r]++;

            if (backtrack(idx + 1)) return true;

            grid[r][col] = null;
            rowCounts[r]--;
          }
        }
      }
      return false;
    };

    if (backtrack(0)) {
      const allNumbers: number[] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
          const val = grid[r][c];
          if (val !== null) allNumbers.push(val);
        }
      }
      return {
        id,
        playerName: playerName || `Jugador ${id}`,
        grid,
        allNumbers,
        code: Math.floor(100000 + Math.random() * 900000),
      };
    }
  }

  // Fallback valid card
  const baseGrid: (number | null)[][] = [
    [4, null, 21, 33, null, 50, null, 72, 85],
    [null, 12, null, 38, 42, null, 63, 76, null],
    [8, 19, 27, null, 49, 58, null, null, 90],
  ];
  const allNumbers: number[] = [];
  baseGrid.forEach((row) =>
    row.forEach((n) => {
      if (n !== null) allNumbers.push(n);
    }),
  );
  return {
    id,
    playerName: playerName || `Jugador ${id}`,
    grid: baseGrid,
    allNumbers,
    code: Math.floor(100000 + Math.random() * 900000),
  };
}

export function getBallColorClass(n: number | null): string {
  if (!n) return 'ball-radial';
  if (n <= 18) return 'ball-radial-red';
  if (n <= 36) return 'ball-radial-blue';
  if (n <= 54) return 'ball-radial-green';
  if (n <= 72) return 'ball-radial-purple';
  return 'ball-radial';
}

export const SoundManager = {
  speak(text: string): void {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.onerror = () => {};
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech errors
    }
  },
  cancelSpeech(): void {
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {
      // ignore speech errors
    }
  },
  beep(): void {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 587.33;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {
      // ignore audio errors
    }
  },
};
