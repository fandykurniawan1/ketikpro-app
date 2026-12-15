import { BADGE_DEFINITIONS, type BadgeDefinition, type BadgeId } from '../constants/badges';
import type { GameId } from './gameStorage';

export const DAILY_XP_TARGET = 150;

export interface UnlockedBadgeRecord {
  id: BadgeId;
  unlockedAt: number;
}

export interface GamificationState {
  streakDays: number;
  lastPracticeDate: string | null; // YYYY-MM-DD local
  dailyXp: number;
  dailyXpDate: string | null; // YYYY-MM-DD local
  totalXp: number;
  totalSessionsCompleted: number;
  homeRowModulesCompleted: number;
  gamesPlayed: GameId[];
  maxBubblesCombo: number;
  bestWpm: number;
  bestAccuracy: number;
  completedSpeedTest: boolean;
  unlockedBadges: UnlockedBadgeRecord[];
}

export interface ActivityProgressPayload {
  source: 'lesson' | 'game' | 'speedtest';
  xpEarned: number;
  wpm: number;
  accuracy: number;
  lessonId?: string;
  gameId?: GameId;
  bubblesCombo?: number;
  bubblesLevel?: number;
  todayOverride?: string;
}

const GAMIFICATION_STORAGE_KEY = 'ketikpro-v2-gamification';
const memoryGamificationStore: Record<string, string> = {};

function getItem(key: string): string | null {
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(key);
    } catch {
      return memoryGamificationStore[key] ?? null;
    }
  }
  return memoryGamificationStore[key] ?? null;
}

function setItem(key: string, value: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, value);
    } catch {
      memoryGamificationStore[key] = value;
    }
  } else {
    memoryGamificationStore[key] = value;
  }
}

function removeItem(key: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch {
      delete memoryGamificationStore[key];
    }
  } else {
    delete memoryGamificationStore[key];
  }
}

export function getLocalDateString(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPreviousDateString(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  const dt = new Date(parts[0]!, (parts[1]! - 1), parts[2]!);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateString(dt);
}

const DEFAULT_STATE: GamificationState = {
  streakDays: 0,
  lastPracticeDate: null,
  dailyXp: 0,
  dailyXpDate: null,
  totalXp: 0,
  totalSessionsCompleted: 0,
  homeRowModulesCompleted: 0,
  gamesPlayed: [],
  maxBubblesCombo: 0,
  bestWpm: 0,
  bestAccuracy: 0,
  completedSpeedTest: false,
  unlockedBadges: [],
};

export function loadGamificationState(todayStr = getLocalDateString()): GamificationState {
  try {
    const raw = getItem(GAMIFICATION_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<GamificationState>;
    const dailyXp = parsed.dailyXpDate === todayStr ? (parsed.dailyXp ?? 0) : 0;

    // Reset visible streak if user missed more than 1 day
    let streakDays = parsed.streakDays ?? 0;
    const yesterdayStr = getPreviousDateString(todayStr);
    if (
      parsed.lastPracticeDate &&
      parsed.lastPracticeDate !== todayStr &&
      parsed.lastPracticeDate !== yesterdayStr
    ) {
      streakDays = 0;
    }

    return {
      ...DEFAULT_STATE,
      ...parsed,
      streakDays,
      dailyXp,
      gamesPlayed: Array.isArray(parsed.gamesPlayed) ? parsed.gamesPlayed : [],
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function persistGamificationState(state: GamificationState, newlyUnlocked: BadgeDefinition[]): void {
  setItem(GAMIFICATION_STORAGE_KEY, JSON.stringify(state));
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event('ketikpro-gamification-update'));
    if (newlyUnlocked.length > 0 && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ketikpro-badge-unlocked', { detail: newlyUnlocked })
      );
    }
  }
}

export function recordActivityProgress(payload: ActivityProgressPayload): {
  state: GamificationState;
  newlyUnlocked: BadgeDefinition[];
} {
  const today = payload.todayOverride ?? getLocalDateString();
  const prev = loadGamificationState(today);
  const yesterday = getPreviousDateString(today);

  // Update Daily Streak
  let nextStreak = prev.streakDays;
  if (prev.lastPracticeDate === today) {
    nextStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastPracticeDate === yesterday) {
    nextStreak = prev.streakDays + 1;
  } else {
    nextStreak = 1;
  }

  // Update Daily & Total XP
  const prevTodayXp = prev.dailyXpDate === today ? prev.dailyXp : 0;
  const gainedXp = Math.max(5, Math.round(payload.xpEarned));
  const nextDailyXp = prevTodayXp + gainedXp;
  const nextTotalXp = prev.totalXp + gainedXp;

  // Update Achievement Counters
  const nextGamesPlayed = new Set<GameId>(prev.gamesPlayed);
  if (payload.source === 'game' && payload.gameId) {
    nextGamesPlayed.add(payload.gameId);
  }

  const isHomeRowLesson =
    payload.source === 'lesson' &&
    Boolean(payload.lessonId?.startsWith('1-'));
  const isHomeRowBubbles =
    payload.source === 'game' &&
    payload.gameId === 'bubbles' &&
    (payload.bubblesLevel === 1 || payload.bubblesLevel === 2) &&
    payload.accuracy >= 90;

  const nextState: GamificationState = {
    streakDays: nextStreak,
    lastPracticeDate: today,
    dailyXp: nextDailyXp,
    dailyXpDate: today,
    totalXp: nextTotalXp,
    totalSessionsCompleted: prev.totalSessionsCompleted + 1,
    homeRowModulesCompleted:
      prev.homeRowModulesCompleted + (isHomeRowLesson ? 1 : 0),
    gamesPlayed: Array.from(nextGamesPlayed),
    maxBubblesCombo: Math.max(prev.maxBubblesCombo, payload.bubblesCombo ?? 0),
    bestWpm: Math.max(prev.bestWpm, Math.round(payload.wpm)),
    bestAccuracy: Math.max(prev.bestAccuracy, Math.round(payload.accuracy)),
    completedSpeedTest: prev.completedSpeedTest || payload.source === 'speedtest',
    unlockedBadges: [...prev.unlockedBadges],
  };

  // Evaluate all 8 badges
  const alreadyUnlocked = new Set<BadgeId>(nextState.unlockedBadges.map((b) => b.id));
  const newlyUnlocked: BadgeDefinition[] = [];

  const checkAndUnlock = (id: BadgeId, condition: boolean) => {
    if (condition && !alreadyUnlocked.has(id)) {
      alreadyUnlocked.add(id);
      nextState.unlockedBadges.push({ id, unlockedAt: Date.now() });
      const def = BADGE_DEFINITIONS.find((b) => b.id === id);
      if (def) newlyUnlocked.push(def);
    }
  };

  checkAndUnlock('langkah-pertama', nextState.totalSessionsCompleted >= 1);
  checkAndUnlock(
    'penakluk-home-row',
    nextState.homeRowModulesCompleted >= 5 || isHomeRowBubbles
  );
  checkAndUnlock('combo-30-bubbles', nextState.maxBubblesCombo >= 30);
  checkAndUnlock('akurasi-98', nextState.bestAccuracy >= 98);
  checkAndUnlock('kecepatan-40-wpm', nextState.bestWpm >= 40);
  checkAndUnlock('streak-7-hari', nextState.streakDays >= 7);
  checkAndUnlock('penjelajah-arcade', nextState.gamesPlayed.length >= 5);
  checkAndUnlock('master-tes-kecepatan', nextState.completedSpeedTest);

  persistGamificationState(nextState, newlyUnlocked);

  return { state: nextState, newlyUnlocked };
}

export function resetGamificationState(): void {
  removeItem(GAMIFICATION_STORAGE_KEY);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event('ketikpro-gamification-update'));
  }
}
