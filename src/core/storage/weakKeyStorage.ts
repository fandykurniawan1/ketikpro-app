export interface KeyStatEntry {
  errorCount: number;
  totalPresses: number;
}

export type KeyStatsMap = Record<string, KeyStatEntry>;

export interface WeakKeySummary {
  key: string;
  errorCount: number;
  totalPresses: number;
  errorRate: number; // 0..100
}

const KEY_STATS_STORAGE_KEY = 'ketikpro-v2-key-stats';
const memoryKeyStore: Record<string, string> = {};

function getItem(key: string): string | null {
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(key);
    } catch {
      return memoryKeyStore[key] ?? null;
    }
  }
  return memoryKeyStore[key] ?? null;
}

function setItem(key: string, value: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, value);
    } catch {
      memoryKeyStore[key] = value;
    }
  } else {
    memoryKeyStore[key] = value;
  }
}

function removeItem(key: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch {
      delete memoryKeyStore[key];
    }
  } else {
    delete memoryKeyStore[key];
  }
}

function normalizeTrackableKey(rawKey: string): string | null {
  if (!rawKey) return null;
  const k = rawKey.toLowerCase();
  if (k.length !== 1) return null;
  if (k === '\n' || k === '\t') return null;
  return k;
}

export function loadKeyStats(): KeyStatsMap {
  try {
    const raw = getItem(KEY_STATS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as KeyStatsMap;
    }
    return {};
  } catch {
    return {};
  }
}

function persistKeyStats(map: KeyStatsMap): void {
  setItem(KEY_STATS_STORAGE_KEY, JSON.stringify(map));
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event('ketikpro-key-stats-update'));
  }
}

export function recordKeyPress(rawKey: string, isCorrect: boolean): void {
  const key = normalizeTrackableKey(rawKey);
  if (!key) return;
  const stats = loadKeyStats();
  const prev = stats[key] ?? { errorCount: 0, totalPresses: 0 };
  stats[key] = {
    totalPresses: prev.totalPresses + 1,
    errorCount: prev.errorCount + (isCorrect ? 0 : 1),
  };
  persistKeyStats(stats);
}

export function recordKeyStatsBatch(
  batch: Record<string, { errorCount: number; totalPresses: number }>
): void {
  const entries = Object.entries(batch);
  if (entries.length === 0) return;

  const stats = loadKeyStats();
  let changed = false;

  for (const [rawKey, delta] of entries) {
    const key = normalizeTrackableKey(rawKey);
    if (!key) continue;
    if (delta.totalPresses <= 0 && delta.errorCount <= 0) continue;

    const prev = stats[key] ?? { errorCount: 0, totalPresses: 0 };
    stats[key] = {
      totalPresses: prev.totalPresses + Math.max(0, delta.totalPresses),
      errorCount: prev.errorCount + Math.max(0, delta.errorCount),
    };
    changed = true;
  }

  if (changed) {
    persistKeyStats(stats);
  }
}

/**
 * Mengembalikan daftar N tombol dengan tingkat kesalahan tertinggi (mengutamakan tombol dengan error >= 1).
 */
export function getTopWeakKeys(limit = 3): WeakKeySummary[] {
  const stats = loadKeyStats();
  return Object.entries(stats)
    .filter(([k, entry]) => k !== ' ' && entry.errorCount > 0)
    .map(([key, entry]) => {
      const presses = Math.max(entry.errorCount, entry.totalPresses);
      const errorRate = presses > 0 ? Math.round((entry.errorCount / presses) * 100) : 0;
      return {
        key,
        errorCount: entry.errorCount,
        totalPresses: presses,
        errorRate,
      };
    })
    .sort((a, b) => {
      if (b.errorCount !== a.errorCount) return b.errorCount - a.errorCount;
      return b.errorRate - a.errorRate;
    })
    .slice(0, limit);
}

export function resetKeyStats(): void {
  removeItem(KEY_STATS_STORAGE_KEY);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event('ketikpro-key-stats-update'));
  }
}
