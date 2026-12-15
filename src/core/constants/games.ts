import type { GameId } from '../storage/gameStorage';

export interface GameCatalogItem {
  id: GameId;
  title: string;
  subtitle: string;
  thumbnail: string;
  playable: boolean;
  badgeText?: string;
}

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'rain',
    title: 'Rain',
    subtitle: 'Words · Type the falling words',
    thumbnail: '/images/games/rain.jpg',
    playable: true,
    badgeText: 'Mainkan',
  },
  {
    id: 'whack-a-key',
    title: 'Whack-a-Key',
    subtitle: 'Letters · Reflex-based key recognition',
    thumbnail: '/images/games/whack-a-key.jpg',
    playable: true,
    badgeText: 'Mainkan',
  },
  {
    id: 'letter-garden',
    title: 'Letter Garden',
    subtitle: 'Letters · Accuracy-focused key practice',
    thumbnail: '/images/games/letter-garden.jpg',
    playable: true,
    badgeText: 'Mainkan',
  },
  {
    id: 'rhythm-keys',
    title: 'Rhythm Keys',
    subtitle: 'Rhythm · Timing and rhythm typing',
    thumbnail: '/images/games/rhythm-keys.jpg',
    playable: true,
    badgeText: 'Mainkan',
  },
  {
    id: 'bubbles',
    title: 'Bubbles',
    subtitle: 'Letters & Words · Adaptive focus & touch typing',
    thumbnail: '/images/games/bubbles.jpg',
    playable: true,
    badgeText: 'Populer',
  },
  {
    id: 'cat-chase',
    title: 'Cat Chase',
    subtitle: 'Letters · Speed-based key matching',
    thumbnail: '/images/games/cat-chase.jpg',
    playable: true,
    badgeText: 'Baru',
  },
  {
    id: 'pattern-parrot',
    title: 'Pattern Parrot',
    subtitle: 'Memory · Memory and pattern recall',
    thumbnail: '/images/games/pattern-parrot.jpg',
    playable: true,
    badgeText: 'Baru',
  },
  {
    id: 'word-bubbles',
    title: 'Word Bubbles',
    subtitle: 'Words · Pop the word bubbles',
    thumbnail: '/images/games/word-bubbles.jpg',
    playable: true,
    badgeText: 'Baru',
  },
  {
    id: 'space-typer',
    title: 'Space Typer',
    subtitle: 'Words · Blast the asteroids',
    thumbnail: '/images/games/space-typer.jpg',
    playable: true,
    badgeText: 'Baru',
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
    title: 'Level 1: Home Row Dasar (F, J)',
    shortTitle: 'Home Row Dasar',
    focusZoneLabel: 'Zona Fokus Sempit (Tengah)',
    description: 'Fokus pada dua tuts jangkar bertonjolan F dan J di tengah layar.',
    spawnXRange: [38, 62],
    items: ['f', 'j'],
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
    title: 'Level 1: Home Row Dasar (F, J)',
    desc: 'Fokus pada dua tuts jangkar utama F dan J.',
    keys: ['f', 'j'],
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
    title: 'Level 1: Home Row Words (2–4 Huruf)',
    shortTitle: 'Home Row',
    desc: 'Kata 2–4 huruf khusus tombol baris beranda (A S D F J K L).',
    keyScopeLabel: 'Baris Beranda (A–L)',
    baseSpeed: 6.2,
    spawnIntervalMs: 2200,
    maxActive: 4,
    wordsId: [
      'ada', 'asa', 'jala', 'saja', 'kala', 'lala', 'asal', 'jasa',
      'lada', 'dada', 'alas', 'kasa', 'saka', 'fasa', 'laka', 'jaka',
      'daka', 'ala', 'las', 'jas', 'kas', 'sak', 'lak', 'fad',
    ],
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
