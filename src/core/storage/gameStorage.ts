export type GameId =
  | 'rain'
  | 'whack-a-key'
  | 'letter-garden'
  | 'rhythm-keys'
  | 'bubbles'
  | 'cat-chase'
  | 'pattern-parrot'
  | 'word-bubbles'
  | 'space-typer';

export interface GameBestRecord {
  bestScore: number;
  bestWpm?: number;
  bestAccuracy?: number;
  levelPlayed?: number;
  updatedAt: number;
}

export type GameScoresMap = Partial<Record<GameId, GameBestRecord>>;

const GAME_SCORES_KEY = 'ketikpro-v2-game-scores';
const memoryGameStore: Record<string, string> = {};

function getItem(key: string): string | null {
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(key);
    } catch {
      return memoryGameStore[key] ?? null;
    }
  }
  return memoryGameStore[key] ?? null;
}

function setItem(key: string, value: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, value);
    } catch {
      memoryGameStore[key] = value;
    }
  } else {
    memoryGameStore[key] = value;
  }
}

function removeItem(key: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch {
      delete memoryGameStore[key];
    }
  } else {
    delete memoryGameStore[key];
  }
}

export function loadGameScores(): GameScoresMap {
  try {
    const raw = getItem(GAME_SCORES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as GameScoresMap;
    }
    return {};
  } catch {
    return {};
  }
}

export function getGameBestScore(gameId: GameId): number | null {
  const scores = loadGameScores();
  const record = scores[gameId];
  return typeof record?.bestScore === 'number' ? record.bestScore : null;
}

export function saveGameScore(
  gameId: GameId,
  score: number,
  meta?: { wpm?: number; accuracy?: number; level?: number }
): { isNewBest: boolean; bestScore: number } {
  const scores = loadGameScores();
  const prev = scores[gameId];
  const prevBest = prev?.bestScore ?? -1;
  const normalizedScore = Math.max(0, Math.round(score));
  const isNewBest = normalizedScore > prevBest;

  if (isNewBest) {
    scores[gameId] = {
      bestScore: normalizedScore,
      bestWpm: meta?.wpm ?? prev?.bestWpm,
      bestAccuracy: meta?.accuracy ?? prev?.bestAccuracy,
      levelPlayed: meta?.level ?? prev?.levelPlayed,
      updatedAt: Date.now(),
    };
    setItem(GAME_SCORES_KEY, JSON.stringify(scores));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event('ketikpro-game-scores-update'));
    }
  }

  return {
    isNewBest,
    bestScore: isNewBest ? normalizedScore : Math.max(0, prevBest),
  };
}

export function resetGameScores(): void {
  removeItem(GAME_SCORES_KEY);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event('ketikpro-game-scores-update'));
  }
}
