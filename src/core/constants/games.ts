import type { GameId } from '../storage/gameStorage';
import type { Lesson } from '@/types/curriculum';
import { allLessons } from './curriculum';

export interface GameCatalogItem {
  id: GameId;
  title: string;
  subtitle: string;
  thumbnail: string;
  playable: boolean;
  badgeText?: string;
  focusTag?: string;
}

export const FJKD_DEFAULT_KEYS: string[] = ['f', 'j', 'k', 'd'];

export const FJKD_DRILL_WORDS: string[] = [
  'ff', 'jj', 'dd', 'kk',
  'fj', 'jd', 'dk', 'kf', 'jk', 'kd', 'df',
  'fjd', 'jdk', 'dkf', 'fjk', 'jkd', 'kdf', 'dfj',
  'fjdk', 'fjkd', 'dkjf', 'kjfd', 'jfdk',
  'ffjj', 'ddkk', 'fdfd', 'jkjk',
];

/**
 * Mengurai parameter query `?keys=fjdk`, `?keys=f,j,d,k`, atau `?keys=v|m|c|,` menjadi array karakter unik terurut.
 */
export function parseKeysQueryParam(raw: string | null): string[] {
  if (!raw) return [];
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return [];
  let chars: string[];
  if (trimmed.includes('|')) {
    chars = trimmed
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s.length === 1);
  } else if (trimmed.includes(',') && !trimmed.endsWith(',') && !trimmed.includes(',,')) {
    chars = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length === 1);
  } else {
    chars = trimmed.split('').filter((s) => s.trim().length === 1);
  }
  return Array.from(new Set(chars));
}

/**
 * Mengenkode array kunci latihan menjadi query string yang aman (menggunakan pemisah `|` jika berisi tanda koma `,`).
 */
export function encodeKeysQueryParam(keys: string[]): string {
  const clean = keys.map((k) => k.toLowerCase()).filter((k) => k.length === 1 && k !== ' ');
  if (clean.includes(',')) {
    return clean.join('|');
  }
  return clean.join('');
}

/** Memeriksa apakah sekumpulan huruf seluruhnya merupakan himpunan bagian dari F, J, D, K */
export function isFjdkSubset(keys?: string[]): boolean {
  if (!keys || keys.length === 0) return false;
  return keys.every((k) => FJKD_DEFAULT_KEYS.includes(k.toLowerCase()));
}

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'rain',
    title: 'Rain',
    subtitle: 'Words · Type the falling words',
    thumbnail: '/images/games/rain.jpg',
    playable: true,
    badgeText: 'Mainkan',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'whack-a-key',
    title: 'Whack-a-Key',
    subtitle: 'Letters · Reflex-based key recognition',
    thumbnail: '/images/games/whack-a-key.jpg',
    playable: true,
    badgeText: 'Mainkan',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'letter-garden',
    title: 'Letter Garden',
    subtitle: 'Letters · Accuracy-focused key practice',
    thumbnail: '/images/games/letter-garden.jpg',
    playable: true,
    badgeText: 'Mainkan',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'rhythm-keys',
    title: 'Rhythm Keys',
    subtitle: 'Rhythm · Timing and rhythm typing',
    thumbnail: '/images/games/rhythm-keys.jpg',
    playable: true,
    badgeText: 'Mainkan',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'bubbles',
    title: 'Bubbles',
    subtitle: 'Letters & Words · Adaptive focus & touch typing',
    thumbnail: '/images/games/bubbles.jpg',
    playable: true,
    badgeText: 'Populer',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'cat-chase',
    title: 'Cat Chase',
    subtitle: 'Letters · Speed-based key matching',
    thumbnail: '/images/games/cat-chase.jpg',
    playable: true,
    badgeText: 'Baru',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'pattern-parrot',
    title: 'Pattern Parrot',
    subtitle: 'Memory · Memory and pattern recall',
    thumbnail: '/images/games/pattern-parrot.jpg',
    playable: true,
    badgeText: 'Baru',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'word-bubbles',
    title: 'Word Bubbles',
    subtitle: 'Words · Pop the word bubbles',
    thumbnail: '/images/games/word-bubbles.jpg',
    playable: true,
    badgeText: 'Baru',
    focusTag: 'Fokus: F, J, K, D',
  },
  {
    id: 'space-typer',
    title: 'Space Typer',
    subtitle: 'Words · Blast the asteroids',
    thumbnail: '/images/games/space-typer.jpg',
    playable: true,
    badgeText: 'Baru',
    focusTag: 'Fokus: F, J, K, D',
  },
];

export interface BubblesLevelConfig {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  shortTitle: string;
  focusZoneLabel: string;
  description: string;
  /** Rentang posisi horizontal X (persentase 0-100) tempat gelembung muncul */
  spawnXRange: [number, number];
  /** Pool huruf atau kata untuk level ini */
  items: string[];
  mode: 'letters' | 'words';
  /** Kecepatan naik dasar (% tinggi arena per detik) */
  baseSpeed: number;
  /** Interval kemunculan gelembung (ms) */
  spawnIntervalMs: number;
  /** Maksimum gelembung aktif bersamaan */
  maxActive: number;
  /** Poin dasar per gelembung pecah */
  basePoints: number;
}

export const BUBBLES_DURATION_SECONDS = 90;
export const BUBBLES_MAX_HP = 5;

export const BUBBLES_INDONESIAN_WORDS: string[] = [
  'buku', 'nusa', 'bina', 'kata', 'jari', 'maju', 'kota', 'pagi', 'rasa', 'alam',
  'aman', 'sari', 'roda', 'padi', 'kaca', 'luka', 'madu', 'vila', 'tiga', 'lima',
  'dua', 'satu', 'hari', 'baca', 'tulis', 'karya', 'sinar', 'indah', 'sejuk', 'damai',
  'fokus', 'tekun', 'cepat', 'tepat', 'suara', 'angin', 'awan', 'ombak', 'laut', 'biru',
  'pohon', 'daun', 'mekar', 'bunga', 'benih', 'subur', 'tanah', 'hujan', 'bulan', 'fajar',
  'senja', 'malam', 'lampu', 'pintu', 'meja', 'kursi', 'kopi', 'teh', 'gula', 'roti',
  'ikan', 'ayam', 'soto', 'nasi', 'buah', 'apel', 'melon', 'nanas', 'jeruk', 'jamu',
];

export const BUBBLES_LEVELS: BubblesLevelConfig[] = [
  {
    level: 1,
    title: 'Level 1: Fokus Latihan 08 (F, J, K, D)',
    shortTitle: 'Fokus F, J, K, D',
    focusZoneLabel: 'Tombol: F, J, K, D',
    description: 'Fokus empat tombol jangkar & jari tengah (F, J, K, D) di zona tengah layar.',
    spawnXRange: [30, 70],
    items: ['f', 'j', 'k', 'd'],
    mode: 'letters',
    baseSpeed: 10.5,
    spawnIntervalMs: 1450,
    maxActive: 5,
    basePoints: 10,
  },
  {
    level: 2,
    title: 'Level 2: Home Row Penuh (A S D F J K L ;)',
    shortTitle: 'Home Row Penuh',
    focusZoneLabel: 'Zona Fokus Menengah',
    description: 'Melatih kesepuluh jari berlabuh pada 8 tuts utama baris beranda.',
    spawnXRange: [24, 76],
    items: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
    mode: 'letters',
    baseSpeed: 11.5,
    spawnIntervalMs: 1350,
    maxActive: 6,
    basePoints: 15,
  },
  {
    level: 3,
    title: 'Level 3: Top Row (Q W E R T Y U I O P)',
    shortTitle: 'Top Row',
    focusZoneLabel: 'Zona Penuh',
    description: 'Jangkauan baris atas Q hingga P dengan refleks kembali ke Home Row.',
    spawnXRange: [12, 88],
    items: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    mode: 'letters',
    baseSpeed: 12.2,
    spawnIntervalMs: 1300,
    maxActive: 6,
    basePoints: 20,
  },
  {
    level: 4,
    title: 'Level 4: Bottom Row (Z X C V B N M)',
    shortTitle: 'Bottom Row',
    focusZoneLabel: 'Zona Penuh',
    description: 'Jangkauan baris bawah Z hingga M tanpa menggeser telapak tangan.',
    spawnXRange: [12, 88],
    items: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
    mode: 'letters',
    baseSpeed: 12.5,
    spawnIntervalMs: 1300,
    maxActive: 6,
    basePoints: 20,
  },
  {
    level: 5,
    title: 'Level 5: Semua Huruf & Kata Pendek Indonesia (3–5 huruf)',
    shortTitle: 'Kata Pendek',
    focusZoneLabel: 'Zona Penuh · Adaptive',
    description: 'Memecahkan gelembung kata bahasa Indonesia 3–5 huruf menggunakan 10 jari.',
    spawnXRange: [14, 86],
    items: BUBBLES_INDONESIAN_WORDS,
    mode: 'words',
    baseSpeed: 8.2,
    spawnIntervalMs: 2150,
    maxActive: 5,
    basePoints: 35,
  },
];

/**
 * Mengembalikan daftar kata pendek Bahasa Indonesia yang memprioritaskan tombol lemah (weak keys).
 */
export function buildFocusedWordPool(focusKeys?: string[]): string[] {
  const clean = (focusKeys ?? []).map((k) => k.toLowerCase()).filter((k) => k.length === 1 && k !== ' ');
  if (clean.length === 0) return BUBBLES_INDONESIAN_WORDS;

  const matchingWords = BUBBLES_INDONESIAN_WORDS.filter((w) =>
    clean.some((k) => w.includes(k))
  );
  return matchingWords.length >= 4 ? matchingWords : BUBBLES_INDONESIAN_WORDS;
}

export interface KeyRowDifficultyPreset {
  id: 'home-basic' | 'home-full' | 'top-row' | 'bottom-row' | 'all-letters';
  title: string;
  desc: string;
  keys: string[];
}

export const KEY_ROW_LEVEL_PRESETS: KeyRowDifficultyPreset[] = [
  {
    id: 'home-basic',
    title: 'Level 1: Fokus F, J, K, D',
    desc: 'Fokus empat tuts jari telunjuk & tengah (F, J, K, D).',
    keys: ['f', 'j', 'k', 'd'],
  },
  {
    id: 'home-full',
    title: 'Level 2: Home Row Penuh (A–;)',
    desc: 'Melatih seluruh 8 tuts baris beranda (A S D F J K L ;).',
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  },
  {
    id: 'top-row',
    title: 'Level 3: Top Row (Q–P)',
    desc: 'Jangkauan baris atas Q W E R T Y U I O P.',
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'bottom-row',
    title: 'Level 4: Bottom Row (Z–M)',
    desc: 'Jangkauan baris bawah Z X C V B N M.',
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
  {
    id: 'all-letters',
    title: 'Level 5: Semua Huruf (A–Z)',
    desc: 'Kombinasi seluruh huruf alfabet QWERTY.',
    keys: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  },
];

export const GAME_WORDS_ID_SHORT: string[] = [
  ...BUBBLES_INDONESIAN_WORDS,
  'bintang', 'cerah', 'lincah', 'kertas', 'pensil', 'taman', 'kucing', 'burung',
  'roket', 'planet', 'sinar', 'cepat', 'hebat', 'semua', 'pintar', 'mantap',
].filter((w) => w.length >= 3 && w.length <= 6);

export const GAME_WORDS_EN_SHORT: string[] = [
  'cat', 'fun', 'top', 'pen', 'sit', 'jam', 'sun', 'sky', 'key', 'run',
  'fast', 'jump', 'play', 'star', 'moon', 'ship', 'blue', 'glow', 'type', 'word',
  'code', 'game', 'note', 'tree', 'wind', 'rain', 'seed', 'book', 'desk', 'hand',
  'quick', 'smart', 'space', 'laser', 'orbit', 'light', 'spark', 'focus', 'happy', 'magic',
];

export interface RainLevelConfig {
  level: 1 | 2 | 3 | 4;
  title: string;
  shortTitle: string;
  desc: string;
  keyScopeLabel: string;
  baseSpeed: number; // % arena height per second
  spawnIntervalMs: number;
  maxActive: number;
  wordsId: string[];
  wordsEn?: string[];
}

export const RAIN_LEVELS: RainLevelConfig[] = [
  {
    level: 1,
    title: 'Level 1: Fokus F, J, K, D (2–4 Huruf)',
    shortTitle: 'Fokus F, J, K, D',
    desc: 'Pola latihan 2–4 huruf khusus tombol F, J, K, dan D sesuai Latihan 08.',
    keyScopeLabel: 'Tombol: F, J, K, D',
    baseSpeed: 6.2,
    spawnIntervalMs: 2200,
    maxActive: 4,
    wordsId: FJKD_DRILL_WORDS,
    wordsEn: FJKD_DRILL_WORDS,
  },
  {
    level: 2,
    title: 'Level 2: Home + Top Row (3–5 Huruf)',
    shortTitle: 'Home + Top Row',
    desc: 'Kombinasi kata 3–5 huruf dari baris beranda dan baris atas (Q–P).',
    keyScopeLabel: 'Beranda + Atas',
    baseSpeed: 7.4,
    spawnIntervalMs: 1950,
    maxActive: 5,
    wordsId: [
      'fajar', 'jari', 'kota', 'pagi', 'rasa', 'roda', 'padi', 'kata',
      'tulis', 'kopi', 'gula', 'roti', 'laut', 'kayu', 'hari', 'hati',
      'udara', 'sore', 'tahu', 'satu', 'tiga', 'dua', 'segar', 'sehat',
      'fokus', 'lagu', 'peta', 'rapi', 'kuat', 'pusat', 'gelas', 'surat',
      'tepat', 'sejuk',
    ],
  },
  {
    level: 3,
    title: 'Level 3: Semua Huruf — Mudah (3–5 Huruf)',
    shortTitle: 'Semua Huruf · Mudah',
    desc: 'Kosakata umum 3–5 huruf (pilihan Bahasa Indonesia atau Bahasa Inggris).',
    keyScopeLabel: '26 Huruf A–Z',
    baseSpeed: 8.4,
    spawnIntervalMs: 1750,
    maxActive: 5,
    wordsId: [
      'buku', 'nusa', 'bina', 'maju', 'alam', 'aman', 'bunga', 'bulan',
      'senja', 'cerah', 'awan', 'hujan', 'ombak', 'benih', 'subur', 'damai',
      'karya', 'indah', 'cepat', 'malam', 'fajar', 'suara', 'pintu', 'meja',
      'kursi', 'buah', 'apel', 'melon', 'nanas', 'jamu', 'kota', 'desa',
      'jari', 'taman', 'sinar',
    ],
    wordsEn: [
      'rain', 'home', 'row', 'play', 'cloud', 'drop', 'lake', 'blue',
      'fast', 'jump', 'word', 'star', 'moon', 'glow', 'type', 'code',
      'game', 'tree', 'wind', 'seed', 'book', 'hand', 'focus', 'light',
      'spark', 'cat', 'fun', 'top', 'pen', 'sky',
    ],
  },
  {
    level: 4,
    title: 'Level 4: Semua Huruf — Cepat & Panjang (5–8 Huruf)',
    shortTitle: 'Cepat & Panjang',
    desc: 'Kata 5–8 huruf dengan kecepatan jatuh dan intensitas hujan progresif.',
    keyScopeLabel: 'Mahir · 5–8 Huruf',
    baseSpeed: 9.2,
    spawnIntervalMs: 1550,
    maxActive: 6,
    wordsId: [
      'bintang', 'semangat', 'mentari', 'sahabat', 'pelangi', 'kualitas',
      'prestasi', 'komputer', 'mengetik', 'harmoni', 'bahagia', 'nyaman',
      'teratur', 'mandiri', 'berkarya', 'cahaya', 'gerakan', 'refleks',
      'akurasi', 'tangkas', 'cekatan', 'disiplin', 'pelajar', 'ilmuwan',
      'pustaka', 'jendela', 'tulisan', 'cerita', 'angkasa', 'samudra',
      'gemilang', 'terbang',
    ],
    wordsEn: [
      'keyboard', 'practice', 'accuracy', 'velocity', 'rainfall', 'droplet',
      'mountain', 'sunshine', 'learning', 'progress', 'festival', 'champion',
      'notebook', 'internet', 'computer', 'treasure', 'spectrum', 'creative',
      'dynamic', 'horizon',
    ],
  },
];

export interface WhackKeyPreset {
  id: 'default-fjdk' | 'home-full' | 'top-row' | 'bottom-row' | 'all-letters';
  label: string;
  desc: string;
  keys: string[];
}

export const WHACK_KEY_PRESETS: WhackKeyPreset[] = [
  {
    id: 'default-fjdk',
    label: 'F, J, K, D (Default)',
    desc: 'Empat tuts poros utama telunjuk & jari tengah (F, J, K, D).',
    keys: ['f', 'j', 'k', 'd'],
  },
  {
    id: 'home-full',
    label: 'Home Row Penuh (A–;)',
    desc: 'Seluruh 8 tuts baris beranda (A S D F J K L ;).',
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  },
  {
    id: 'top-row',
    label: 'Top Row (Q–P)',
    desc: 'Baris atas Q W E R T Y U I O P.',
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'bottom-row',
    label: 'Bottom Row (Z–M)',
    desc: 'Baris bawah Z X C V B N M.',
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
  {
    id: 'all-letters',
    label: 'Semua Huruf (A–Z)',
    desc: 'Tantangan seluruh 26 huruf alfabet QWERTY.',
    keys: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  },
];

export type WhackDifficultyId = 'easy' | 'medium' | 'hard';

export interface WhackDifficultyConfig {
  id: WhackDifficultyId;
  label: string;
  desc: string;
  stayDurationMs: number;
  maxConcurrent: number;
  spawnIntervalMs: number;
  basePoints: number;
}

export const WHACK_DIFFICULTIES: WhackDifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    desc: 'Waktu muncul lama, maks. 1–2 lubang aktif bersamaan.',
    stayDurationMs: 3200,
    maxConcurrent: 2,
    spawnIntervalMs: 1050,
    basePoints: 15,
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: 'Kecepatan seimbang, 2–3 lubang aktif bersamaan.',
    stayDurationMs: 2250,
    maxConcurrent: 3,
    spawnIntervalMs: 820,
    basePoints: 25,
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: 'Kecepatan tinggi & ritme refleks cepat (3–4 lubang).',
    stayDurationMs: 1450,
    maxConcurrent: 4,
    spawnIntervalMs: 560,
    basePoints: 40,
  },
];

export const LETTER_GARDEN_DURATION_SECONDS = 120;

export interface LetterGardenKeyPreset {
  id: 'default-fj' | 'home-full' | 'top-row' | 'bottom-row' | 'all-letters';
  label: string;
  desc: string;
  keys: string[];
}

export const LETTER_GARDEN_KEY_PRESETS: LetterGardenKeyPreset[] = [
  {
    id: 'default-fj',
    label: 'F, J, K, D (Default)',
    desc: 'Fokus santai pada empat tuts jangkar & jari tengah F, J, K, D.',
    keys: ['f', 'j', 'k', 'd'],
  },
  {
    id: 'home-full',
    label: 'Home Row Penuh (A–;)',
    desc: 'Melatih ketepatan 8 tuts baris beranda (A S D F J K L ;).',
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  },
  {
    id: 'top-row',
    label: 'Top Row (Q–P)',
    desc: 'Jangkauan baris atas Q W E R T Y U I O P.',
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'bottom-row',
    label: 'Bottom Row (Z–M)',
    desc: 'Jangkauan baris bawah Z X C V B N M.',
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
  {
    id: 'all-letters',
    label: 'Semua Huruf (A–Z)',
    desc: 'Variasi penuh seluruh 26 huruf alfabet QWERTY.',
    keys: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  },
];

export type LetterGardenDifficultyId = 'easy' | 'medium' | 'hard';

export interface LetterGardenDifficultyConfig {
  id: LetterGardenDifficultyId;
  label: string;
  desc: string;
  potCount: 3 | 5;
  /** Jika true, 1 pot disorot berurutan; jika false, ketik pot mana saja */
  guidedSequential: boolean;
  /** Jumlah ketikan benar agar bunga mekar penuh */
  stepsToBloom: 2 | 3 | 4;
  /** Apakah salah ketik melayukan tahap tumbuh sedikit (tanpa game over) */
  wiltOnTypo: boolean;
  stepPoints: number;
  bloomBonusPoints: number;
}

export const LETTER_GARDEN_DIFFICULTIES: LetterGardenDifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    desc: '3 pot terarah satu per satu, bunga cepat mekar (2 siraman). Cocok pemula.',
    potCount: 3,
    guidedSequential: true,
    stepsToBloom: 2,
    wiltOnTypo: false,
    stepPoints: 15,
    bloomBonusPoints: 40,
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: '3 pot aktif seimbang (Biji → Tunas → Kuncup → Mekar dalam 3 siraman).',
    potCount: 3,
    guidedSequential: false,
    stepsToBloom: 3,
    wiltOnTypo: false,
    stepPoints: 20,
    bloomBonusPoints: 60,
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: '5 pot sekaligus & butuh 4 ketikan presisi. Salah ketik membuat daun sedikit layu.',
    potCount: 5,
    guidedSequential: false,
    stepsToBloom: 4,
    wiltOnTypo: true,
    stepPoints: 25,
    bloomBonusPoints: 90,
  },
];

export const RHYTHM_DURATION_SECONDS = 90;

export interface RhythmKeyPreset {
  id: 'default-fjdk' | 'home-full' | 'top-row' | 'bottom-row' | 'all-letters';
  label: string;
  desc: string;
  keys: string[];
}

export const RHYTHM_KEY_PRESETS: RhythmKeyPreset[] = [
  {
    id: 'default-fjdk',
    label: 'F, J, K, D (Default)',
    desc: 'Empat jalur utama jari telunjuk & tengah (F, J, K, D).',
    keys: ['f', 'j', 'k', 'd'],
  },
  {
    id: 'home-full',
    label: 'Home Row Penuh (A–;)',
    desc: 'Delapan jalur baris beranda (A S D F J K L ;).',
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  },
  {
    id: 'top-row',
    label: 'Top Row (Q–P)',
    desc: 'Sepuluh jalur baris atas Q hingga P.',
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'bottom-row',
    label: 'Bottom Row (Z–M)',
    desc: 'Tujuh jalur baris bawah Z hingga M.',
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
  {
    id: 'all-letters',
    label: 'Semua Huruf (A–Z)',
    desc: 'Seluruh 26 huruf alfabet dipetakan ke 8 jalur warna jari.',
    keys: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  },
];

export type RhythmDifficultyId = 'easy' | 'medium' | 'hard';

export interface RhythmDifficultyConfig {
  id: RhythmDifficultyId;
  label: string;
  desc: string;
  bpm: number;
  /** Durasi not meluncur dari ujung cakrawala (y=0) menuju Hit Line (y=1.0) */
  travelTimeSec: number;
  /** Munculkan not setiap N ketukan beat */
  spawnEveryBeats: number;
  /** Peluang muncul pola not ganda berurutan cepat */
  doubleChance: number;
  maxActive: number;
}

export const RHYTHM_DIFFICULTIES: RhythmDifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    desc: 'Tempo santai 72 BPM dengan jarak antar not yang lega.',
    bpm: 72,
    travelTimeSec: 2.8,
    spawnEveryBeats: 2,
    doubleChance: 0,
    maxActive: 5,
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: 'Tempo sedang 96 BPM dengan pola ritme musikal berulang.',
    bpm: 96,
    travelTimeSec: 2.2,
    spawnEveryBeats: 1,
    doubleChance: 0.14,
    maxActive: 7,
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: 'Tempo cepat 124 BPM dengan kombinasi pola not cepat & ganda.',
    bpm: 124,
    travelTimeSec: 1.7,
    spawnEveryBeats: 1,
    doubleChance: 0.34,
    maxActive: 9,
  },
];

export const CAT_CHASE_DURATION_SECONDS = 90;

export interface CatChaseKeyPreset {
  id: 'default-fj' | 'home-full' | 'top-row' | 'bottom-row' | 'all-letters';
  label: string;
  desc: string;
  keys: string[];
}

export const CAT_CHASE_KEY_PRESETS: CatChaseKeyPreset[] = [
  {
    id: 'default-fj',
    label: 'F, J, K, D (Default)',
    desc: 'Kejar bola cepat khusus empat tuts poros utama F, J, K, D.',
    keys: ['f', 'j', 'k', 'd'],
  },
  {
    id: 'home-full',
    label: 'Home Row Penuh (A–;)',
    desc: 'Latihan refleks pada 8 tuts baris beranda (A S D F J K L ;).',
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  },
  {
    id: 'top-row',
    label: 'Top Row (Q–P)',
    desc: 'Kejar bola baris atas Q W E R T Y U I O P.',
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'bottom-row',
    label: 'Bottom Row (Z–M)',
    desc: 'Kejar bola baris bawah Z X C V B N M.',
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
  {
    id: 'all-letters',
    label: 'Semua Huruf (A–Z)',
    desc: 'Tantangan seluruh 26 huruf alfabet QWERTY.',
    keys: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  },
];

export type CatChaseDifficultyId = 'easy' | 'medium' | 'hard';

export interface CatChaseDifficultyConfig {
  id: CatChaseDifficultyId;
  label: string;
  desc: string;
  maxBalls: 1 | 2 | 3;
  ballLimitMs: number;
  spawnIntervalMs: number;
  bounceFreq: number;
  basePoints: number;
}

export const CAT_CHASE_DIFFICULTIES: CatChaseDifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    desc: '1 bola aktif dengan pantulan santai & durasi di layar lebih lama.',
    maxBalls: 1,
    ballLimitMs: 3600,
    spawnIntervalMs: 600,
    bounceFreq: 2.3,
    basePoints: 15,
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: 'Ritme cepat seimbang dengan hingga 2 bola memantul bersamaan.',
    maxBalls: 2,
    ballLimitMs: 2800,
    spawnIntervalMs: 1100,
    bounceFreq: 2.9,
    basePoints: 25,
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: 'Lari kencang & pantulan tinggi hingga 3 bola aktif untuk refleks kilat.',
    maxBalls: 3,
    ballLimitMs: 2050,
    spawnIntervalMs: 850,
    bounceFreq: 3.6,
    basePoints: 40,
  },
];

export const WORD_BUBBLES_DURATION_SECONDS = 90;

export const WORD_BUBBLES_WORDS_ID: string[] = [
  // 3–4 huruf ramah anak
  'aku', 'ibu', 'dua', 'tiga', 'lima', 'satu', 'pagi', 'hari', 'buku', 'bina',
  'kata', 'jari', 'kota', 'rasa', 'alam', 'aman', 'sari', 'roda', 'padi', 'kaca',
  'madu', 'vila', 'nusa', 'baca', 'laut', 'biru', 'daun', 'kopi', 'roti', 'ikan',
  'ayam', 'soto', 'nasi', 'apel', 'jamu', 'meja', 'bola', 'topi', 'kado', 'pita',
  // 5 huruf
  'tulis', 'karya', 'sinar', 'indah', 'sejuk', 'damai', 'fokus', 'tekun', 'cepat',
  'tepat', 'suara', 'angin', 'ombak', 'pohon', 'mekar', 'bunga', 'benih', 'subur',
  'tanah', 'hujan', 'bulan', 'fajar', 'senja', 'malam', 'lampu', 'pintu', 'kursi',
  'buah', 'melon', 'nanas', 'jeruk', 'cerah', 'taman', 'roket', 'hebat', 'semua',
  // 6–7 huruf
  'bintang', 'pelangi', 'mentari', 'sahabat', 'lincah', 'kertas', 'pensil', 'kucing',
  'burung', 'planet', 'pintar', 'mantap', 'harmoni', 'cahaya', 'belajar', 'prestasi',
  'mandiri', 'terbang', 'bahagia', 'kualitas',
];

export const WORD_BUBBLES_WORDS_EN: string[] = [
  // 3–4 letters
  'cat', 'fun', 'top', 'pen', 'sit', 'jam', 'sun', 'sky', 'key', 'run',
  'fast', 'jump', 'play', 'star', 'moon', 'ship', 'blue', 'glow', 'type', 'word',
  'code', 'game', 'note', 'tree', 'wind', 'rain', 'seed', 'book', 'desk', 'hand',
  'bird', 'cake', 'kite', 'leaf', 'fish', 'lamp', 'milk', 'song',
  // 5–7 letters
  'quick', 'smart', 'space', 'laser', 'orbit', 'light', 'spark', 'focus', 'happy',
  'magic', 'cloud', 'bubble', 'garden', 'pastel', 'silver', 'bright', 'rainbow',
  'dolphin', 'freedom', 'imagine', 'journey',
];

export type WordBubblesDifficultyId = 'easy' | 'medium' | 'hard';

export interface WordBubblesDifficultyConfig {
  id: WordBubblesDifficultyId;
  label: string;
  desc: string;
  minWordLen: number;
  maxWordLen: number;
  baseSpeed: number;
  spawnIntervalMs: number;
  maxActive: number;
  /** Tambahan kecepatan progresif per 100 poin skor */
  progressiveSpeedBonus: number;
}

export const WORD_BUBBLES_DIFFICULTIES: WordBubblesDifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    desc: 'Pola & kata pendek 2–4 huruf dengan laju apung santai (gentle float).',
    minWordLen: 2,
    maxWordLen: 4,
    baseSpeed: 5.8,
    spawnIntervalMs: 2300,
    maxActive: 4,
    progressiveSpeedBonus: 0.25,
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: 'Kata 3–5 huruf dengan kecepatan & jumlah gelembung seimbang.',
    minWordLen: 3,
    maxWordLen: 5,
    baseSpeed: 7.4,
    spawnIntervalMs: 1850,
    maxActive: 5,
    progressiveSpeedBonus: 0.55,
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: 'Kata 4–7 huruf dengan tempo naik progresif seiring bertambahnya skor.',
    minWordLen: 4,
    maxWordLen: 7,
    baseSpeed: 8.4,
    spawnIntervalMs: 1550,
    maxActive: 6,
    progressiveSpeedBonus: 0.95,
  },
];

export const PARROT_DURATION_SECONDS = 105;
export const PARROT_MAX_HP = 3;

export interface ParrotKeyPreset {
  id: 'default-fj' | 'home-full' | 'top-row' | 'bottom-row' | 'all-letters';
  label: string;
  desc: string;
  keys: string[];
}

export const PARROT_KEY_PRESETS: ParrotKeyPreset[] = [
  {
    id: 'default-fj',
    label: 'F, J, K, D (Default)',
    desc: 'Latih memori urutan pola empat tuts utama F, J, K, dan D.',
    keys: ['f', 'j', 'k', 'd'],
  },
  {
    id: 'home-full',
    label: 'Home Row Penuh (A–;)',
    desc: 'Urutan pola memori 8 tuts baris beranda (A S D F J K L ;).',
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  },
  {
    id: 'top-row',
    label: 'Top Row (Q–P)',
    desc: 'Memori pola huruf baris atas Q hingga P.',
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'bottom-row',
    label: 'Bottom Row (Z–M)',
    desc: 'Memori pola huruf baris bawah Z hingga M.',
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
  {
    id: 'all-letters',
    label: 'Semua Huruf (A–Z)',
    desc: 'Tantangan daya ingat seluruh 26 huruf alfabet QWERTY.',
    keys: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  },
];

export type ParrotDifficultyId = 'easy' | 'medium' | 'hard';

export interface ParrotDifficultyConfig {
  id: ParrotDifficultyId;
  label: string;
  desc: string;
  startLength: number;
  maxLength: number;
  stepDelayMs: number;
  /** Batas waktu berpikir per ronde pada fase Giliranmu (null = tanpa batas per ronde) */
  recallTimeLimitMs: number | null;
  allowEasyHint: boolean;
}

export const PARROT_DIFFICULTIES: ParrotDifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    desc: 'Peragaan pola lambat (2 huruf awal), jeda lega, dan opsi Hint Warna Jari.',
    startLength: 2,
    maxLength: 6,
    stepDelayMs: 780,
    recallTimeLimitMs: null,
    allowEasyHint: true,
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: 'Kecepatan peragaan seimbang (3 huruf awal) dengan memori otot murni.',
    startLength: 3,
    maxLength: 7,
    stepDelayMs: 560,
    recallTimeLimitMs: null,
    allowEasyHint: false,
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: 'Peragaan cepat (3–8 huruf) dengan batas waktu berpikir 10 detik per ronde.',
    startLength: 3,
    maxLength: 8,
    stepDelayMs: 400,
    recallTimeLimitMs: 10000,
    allowEasyHint: false,
  },
];

export const SPACE_TYPER_DURATION_SECONDS = 90;

export type SpaceTyperDifficultyId = 'easy' | 'medium' | 'hard';

export interface SpaceTyperDifficultyConfig {
  id: SpaceTyperDifficultyId;
  label: string;
  desc: string;
  minWordLen: number;
  maxWordLen: number;
  baseSpeed: number;
  spawnIntervalMs: number;
  maxActive: number;
  /** Tambahan kecepatan asteroid per kenaikan gelombang (Wave) */
  waveSpeedBonus: number;
}

export const SPACE_TYPER_DIFFICULTIES: SpaceTyperDifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    desc: 'Pola & kata pendek 2–4 huruf dengan laju asteroid santai.',
    minWordLen: 2,
    maxWordLen: 4,
    baseSpeed: 6.4,
    spawnIntervalMs: 2250,
    maxActive: 4,
    waveSpeedBonus: 0.7,
  },
  {
    id: 'medium',
    label: 'Medium',
    desc: 'Kata 3–5 huruf dengan kecepatan sedang & gelombang bertahap.',
    minWordLen: 3,
    maxWordLen: 5,
    baseSpeed: 7.8,
    spawnIntervalMs: 1850,
    maxActive: 5,
    waveSpeedBonus: 1.0,
  },
  {
    id: 'hard',
    label: 'Hard',
    desc: 'Kata 4–7 huruf; jumlah & kecepatan asteroid meningkat progresif per wave.',
    minWordLen: 4,
    maxWordLen: 7,
    baseSpeed: 8.8,
    spawnIntervalMs: 1500,
    maxActive: 6,
    waveSpeedBonus: 1.35,
  },
];

export interface PlayModuleConfig {
  lessonId: string;
  lessonNumberLabel: string;
  title: string;
  desc: string;
  keys: string[];
  focusShortLabel: string;
  preferWords: boolean;
}

const ALL_LETTERS_26 = 'abcdefghijklmnopqrstuvwxyz'.split('');
const DIGITS_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

const PLAY_MODULE_KEY_OVERRIDES: Record<string, { keys: string[]; preferWords?: boolean }> = {
  '1-8': { keys: ['f', 'j', 'd', 'k'] },
  '1-15': { keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'] },
  '1-23': { keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'] },
  '2-11': { keys: ['r', 'u', 'e', 'i'] },
  '2-15': { keys: ['r', 'u', 'e', 'i', 'w', 'o'] },
  '2-28': { keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'] },
  '3-11': { keys: ['v', 'm', 'c', ','] },
  '3-23': { keys: ['z', 'x', 'c', 'v', 'm', ',', '.', '/'] },
  '3-31': { keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'] },
  '3-32': { keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'] },
  '4-6': { keys: ALL_LETTERS_26, preferWords: true },
  '4-12': { keys: DIGITS_ROW, preferWords: false },
  '4-18': { keys: ALL_LETTERS_26, preferWords: true },
  '4-24': { keys: ALL_LETTERS_26, preferWords: true },
  '4-30': { keys: ALL_LETTERS_26, preferWords: true },
  '4-36': { keys: ALL_LETTERS_26, preferWords: true },
};

/**
 * Mengembalikan konfigurasi standar modul GAME (Play) untuk digunakan oleh LessonPage,
 * GamesPage, dan ke-9 komponen mini-game.
 */
export function getPlayModuleConfig(lesson: Lesson): PlayModuleConfig {
  const idx = allLessons.findIndex((l) => l.id === lesson.id);
  const lessonNumberLabel = idx >= 0 ? String(idx + 1).padStart(2, '0') : lesson.id;

  const override = PLAY_MODULE_KEY_OVERRIDES[lesson.id];
  const rawKeys = override
    ? override.keys
    : Array.from(
        new Set(
          (lesson.keys || '')
            .toLowerCase()
            .split('')
            .filter((k) => k.trim().length === 1)
        )
      );
  const keys = rawKeys.length > 0 ? rawKeys : FJKD_DEFAULT_KEYS;

  const isAllAlpha = keys.length === 26 && keys[0] === 'a' && keys[25] === 'z';
  const isDigitsOnly = keys.every((k) => /^[0-9]$/.test(k));
  const focusShortLabel = isAllAlpha
    ? 'A–Z (Semua Huruf)'
    : isDigitsOnly
      ? keys.join(', ')
      : keys.map((k) => k.toUpperCase()).join(', ');

  return {
    lessonId: lesson.id,
    lessonNumberLabel,
    title: lesson.title,
    desc: lesson.desc,
    keys,
    focusShortLabel,
    preferWords: Boolean(override?.preferWords || isAllAlpha),
  };
}

/**
 * Menghasilkan daftar kata / pola latihan 2–5 karakter yang 100% hanya terdiri dari
 * karakter dalam `focusKeys` (tanpa menyelipkan huruf di luar cakupan modul).
 */
export function buildLockedModuleWordPool(
  focusKeys: string[],
  minLen = 2,
  maxLen = 5
): string[] {
  const clean = Array.from(
    new Set(
      focusKeys
        .map((k) => k.toLowerCase())
        .filter((k) => k.length === 1 && k !== ' ')
    )
  );
  if (clean.length === 0) return FJKD_DRILL_WORDS;

  if (isFjdkSubset(clean)) {
    const sizedFjdk = FJKD_DRILL_WORDS.filter(
      (w) => w.length >= minLen && w.length <= maxLen
    );
    return sizedFjdk.length >= 4 ? sizedFjdk : FJKD_DRILL_WORDS;
  }

  const allowedSet = new Set(clean);
  const allCurated = Array.from(
    new Set([
      ...BUBBLES_INDONESIAN_WORDS,
      ...WORD_BUBBLES_WORDS_ID,
      ...WORD_BUBBLES_WORDS_EN,
      ...GAME_WORDS_ID_SHORT,
      ...GAME_WORDS_EN_SHORT,
    ])
  );

  // Filter kata nyata yang seluruh hurufnya termasuk ke dalam himpunan modul aktif
  const validCuratedWords = allCurated.filter(
    (w) =>
      w.length >= minLen &&
      w.length <= maxLen &&
      w.split('').every((ch) => allowedSet.has(ch))
  );

  if (validCuratedWords.length >= 20) {
    return validCuratedWords;
  }

  // Lengkapi dengan pola latihan terstruktur 2–5 huruf murni dari `clean`
  const results = [...validCuratedWords];
  const seen = new Set(results);
  const pushUnique = (w: string) => {
    if (w.length < minLen || w.length > maxLen) return;
    if (!seen.has(w)) {
      seen.add(w);
      results.push(w);
    }
  };

  const n = clean.length;
  // 1. Pasangan berulang & berseberangan (2 huruf)
  for (let i = 0; i < n; i++) {
    const a = clean[i]!;
    const b = clean[(i + 1) % n]!;
    const c = clean[(i + 2) % n]!;
    pushUnique(a + a);
    pushUnique(a + b);
    pushUnique(b + a);
    if (n >= 3) pushUnique(a + c);
  }

  // 2. Kombinasi 3 huruf berirama
  for (let i = 0; i < n; i++) {
    const a = clean[i]!;
    const b = clean[(i + 1) % n]!;
    const c = clean[(i + 2) % n]!;
    const d = clean[(i + 3) % n]!;
    pushUnique(a + b + c);
    pushUnique(c + b + a);
    pushUnique(a + b + a);
    pushUnique(b + d + c);
  }

  // 3. Kombinasi 4–5 huruf teratur untuk melatih transisi jari
  for (let i = 0; i < n; i++) {
    const a = clean[i]!;
    const b = clean[(i + 1) % n]!;
    const c = clean[(i + 2) % n]!;
    const d = clean[(i + 3) % n]!;
    const e = clean[(i + 4) % n]!;
    pushUnique(a + b + c + d);
    pushUnique(d + c + b + a);
    pushUnique(a + b + a + b);
    pushUnique(a + a + b + b);
    pushUnique(a + c + b + d);
    if (maxLen >= 5) {
      pushUnique(a + b + c + d + e);
      pushUnique(e + d + c + b + a);
      pushUnique(a + b + c + b + a);
    }
  }

  return results.length >= 4 ? results : [clean.join('').slice(0, maxLen) || 'ff'];
}
