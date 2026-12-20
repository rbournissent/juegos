export const NUMBER_CARDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export const BONUS_MODIFIERS = [2, 4, 6, 8, 10] as const;
export const FLIP7_REQUIRED_NUMBERS = 7;
export const FLIP7_BONUS = 15;
export const DEFAULT_TARGET_SCORE = 200;
export const TARGET_PRESETS = [150, 200, 300] as const;
export const FLIP7_STORAGE_KEY = 'flip7_scorekeeper_v1';

export interface Flip7Player {
  id: string;
  name: string;
}

export interface PlayerRoundInput {
  mode: 'cards' | 'manual';
  numbers: number[];
  hasX2: boolean;
  bonuses: number[];
  busted: boolean;
  manualScore: string;
  manualFlip7: boolean;
}

export interface PlayerRoundResult {
  playerId: string;
  total: number;
  busted: boolean;
  isFlip7: boolean;
  breakdown: string;
}

export interface Flip7Round {
  roundNumber: number;
  results: Record<string, PlayerRoundResult>;
}

export interface PersistedFlip7State {
  phase: 'setup' | 'game';
  targetScore: number;
  players: Flip7Player[];
  rounds: Flip7Round[];
}

export interface StandingEntry {
  player: Flip7Player;
  total: number;
  rank: number;
  reachedTarget: boolean;
}

export function createEmptyRoundInput(): PlayerRoundInput {
  return {
    mode: 'cards',
    numbers: [],
    hasX2: false,
    bonuses: [],
    busted: false,
    manualScore: '',
    manualFlip7: false,
  };
}

/**
 * Computes a player's round score following official Flip 7 order of operations:
 * - Busted (duplicate number card) => 0 points.
 * - x2 multiplier doubles ONLY the sum of number cards (never + bonuses or Flip 7 bonus).
 * - Additive bonuses (+2..+10) are added after multiplication.
 * - Reaching 7 unique number cards grants +15 Flip 7 bonus.
 */
export function calculateRoundResult(
  playerId: string,
  input: PlayerRoundInput,
): PlayerRoundResult {
  if (input.busted) {
    return {
      playerId,
      total: 0,
      busted: true,
      isFlip7: false,
      breakdown: 'Se pasó (0)',
    };
  }

  if (input.mode === 'manual') {
    const parsed = parseInt(input.manualScore, 10);
    const base = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
    const isFlip7 = input.manualFlip7;
    const flip7Points = isFlip7 ? FLIP7_BONUS : 0;
    const total = base + flip7Points;

    const breakdown = isFlip7
      ? `${base} + ${FLIP7_BONUS} (Flip 7) = ${total}`
      : `${base}`;

    return {
      playerId,
      total,
      busted: false,
      isFlip7,
      breakdown,
    };
  }

  const numbersSum = input.numbers.reduce((acc, n) => acc + n, 0);
  const multiplied = input.hasX2 ? numbersSum * 2 : numbersSum;
  const bonusesSum = input.bonuses.reduce((acc, b) => acc + b, 0);
  const isFlip7 = input.numbers.length >= FLIP7_REQUIRED_NUMBERS;
  const flip7Points = isFlip7 ? FLIP7_BONUS : 0;
  const total = multiplied + bonusesSum + flip7Points;

  const parts: string[] = [];
  if (input.hasX2) {
    parts.push(`(${numbersSum} × 2)`);
  } else if (input.numbers.length > 0 || bonusesSum > 0 || isFlip7) {
    parts.push(`${numbersSum}`);
  }
  if (bonusesSum > 0) {
    parts.push(`${bonusesSum}`);
  }
  if (isFlip7) {
    parts.push(`${FLIP7_BONUS} (Flip 7)`);
  }

  const breakdown = parts.length > 0 ? `${parts.join(' + ')} = ${total}` : '0';

  return {
    playerId,
    total,
    busted: false,
    isFlip7,
    breakdown,
  };
}

export function getPlayerTotal(playerId: string, rounds: Flip7Round[]): number {
  return rounds.reduce((sum, round) => sum + (round.results[playerId]?.total ?? 0), 0);
}

export function getStandings(
  players: Flip7Player[],
  rounds: Flip7Round[],
  targetScore: number,
): StandingEntry[] {
  const entries = players
    .map((player) => {
      const total = getPlayerTotal(player.id, rounds);
      return { player, total, reachedTarget: total >= targetScore };
    })
    .sort((a, b) => b.total - a.total);

  return entries.map((entry, idx) => {
    const prev = idx > 0 ? entries[idx - 1] : null;
    const rank = prev && prev.total === entry.total ? -1 : idx + 1;
    return { ...entry, rank };
  }).reduce<StandingEntry[]>((acc, item, idx) => {
    const resolvedRank = item.rank === -1 ? acc[idx - 1].rank : item.rank;
    acc.push({ ...item, rank: resolvedRank });
    return acc;
  }, []);
}

export function loadFlip7State(): PersistedFlip7State | null {
  try {
    const raw = localStorage.getItem(FLIP7_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedFlip7State>;
    if (
      (parsed.phase === 'setup' || parsed.phase === 'game') &&
      typeof parsed.targetScore === 'number' &&
      parsed.targetScore > 0 &&
      Array.isArray(parsed.players) &&
      parsed.players.length >= 2 &&
      Array.isArray(parsed.rounds)
    ) {
      return {
        phase: parsed.phase,
        targetScore: parsed.targetScore,
        players: parsed.players,
        rounds: parsed.rounds,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveFlip7State(state: PersistedFlip7State | null): void {
  try {
    if (!state) {
      localStorage.removeItem(FLIP7_STORAGE_KEY);
      return;
    }
    localStorage.setItem(FLIP7_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
