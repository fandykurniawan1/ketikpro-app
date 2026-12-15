import type { GameId } from '../storage/gameStorage';
import type { WeakKeySummary } from '../storage/weakKeyStorage';
import { getTopWeakKeys } from '../storage/weakKeyStorage';

export interface GameRecommendation {
  gameId: GameId;
  gameTitle: string;
  weakKeys: string[];
  badgeLabel: string;
  reason: string;
  ctaLabel: string;
}

const HOME_ROW_KEYS = new Set(['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';']);
const TOP_ROW_KEYS = new Set(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
const BOTTOM_ROW_KEYS = new Set(['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/']);

function formatKeyList(keys: string[]): string {
  return keys.map((k) => k.toUpperCase()).join(', ');
}

export function analyzeGameRecommendation(weakKeysInput?: WeakKeySummary[]): GameRecommendation | null {
  const topWeak = weakKeysInput ?? getTopWeakKeys(3);
  if (topWeak.length === 0) return null;

  const keys = topWeak.map((w) => w.key);
  const formatted = formatKeyList(keys);

  let homeCount = 0;
  let topBottomCount = 0;
  let totalErrors = 0;

  for (const item of topWeak) {
    totalErrors += item.errorCount;
    if (HOME_ROW_KEYS.has(item.key)) homeCount += 1;
    if (TOP_ROW_KEYS.has(item.key) || BOTTOM_ROW_KEYS.has(item.key)) topBottomCount += 1;
  }

  // Aturan adaptif berbasis profil tombol lemah pengguna
  if (homeCount >= 2 || (homeCount >= 1 && keys.length <= 2)) {
    return {
      gameId: 'bubbles',
      gameTitle: 'Bubbles',
      weakKeys: keys,
      badgeLabel: 'Direkomendasikan Untukmu',
      reason: `Tombol Home Row (${formatted}) tercatat masih sering meleset (${totalErrors} kesalahan). Latih refleks jari dari jangkar F & J di Bubbles!`,
      ctaLabel: `Latih Tombol [${formatted}] Sekarang`,
    };
  }

  if (topBottomCount >= 2 && totalErrors <= 6) {
    return {
      gameId: 'letter-garden',
      gameTitle: 'Letter Garden',
      weakKeys: keys,
      badgeLabel: 'Direkomendasikan Untukmu',
      reason: `Jangkauan tuts baris atas/bawah (${formatted}) butuh ketelitian ekstra. Siram bunga di Letter Garden untuk mengunci akurasi!`,
      ctaLabel: `Latih Tombol [${formatted}] Sekarang`,
    };
  }

  if (keys.length >= 3 && totalErrors >= 7) {
    return {
      gameId: 'rain',
      gameTitle: 'Rain',
      weakKeys: keys,
      badgeLabel: 'Direkomendasikan Untukmu',
      reason: `Akurasi kata pada huruf [${formatted}] perlu diperkuat. Pecahkan tetesan kata yang memuat huruf tersebut di Rain!`,
      ctaLabel: `Latih Tombol [${formatted}] Sekarang`,
    };
  }

  return {
    gameId: 'whack-a-key',
    gameTitle: 'Whack-a-Key',
    weakKeys: keys,
    badgeLabel: 'Direkomendasikan Untukmu',
    reason: `Refleks pengenalan tombol [${formatted}] dapat diasah cepat dengan tantangan reaksi spontan di Whack-a-Key.`,
    ctaLabel: `Latih Tombol [${formatted}] Sekarang`,
  };
}
