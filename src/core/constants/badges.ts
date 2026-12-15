export type BadgeId =
  | 'langkah-pertama'
  | 'penakluk-home-row'
  | 'combo-30-bubbles'
  | 'akurasi-98'
  | 'kecepatan-40-wpm'
  | 'streak-7-hari'
  | 'penjelajah-arcade'
  | 'master-tes-kecepatan';

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  description: string;
  iconName: 'footprints' | 'anchor' | 'sparkles' | 'target' | 'zap' | 'flame' | 'gamepad' | 'award';
  accentClass: string;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'langkah-pertama',
    title: 'Langkah Pertama',
    description: 'Selesaikan 1 modul belajar atau sesi permainan pertama.',
    iconName: 'footprints',
    accentClass: 'from-amber-400 to-orange-500 text-white',
  },
  {
    id: 'penakluk-home-row',
    title: 'Penakluk Home Row',
    description: 'Lulus minimal 5 modul Level 1 (Home Row) atau capai akurasi >= 90% di Level 1–2 Bubbles.',
    iconName: 'anchor',
    accentClass: 'from-cyan-400 to-blue-600 text-white',
  },
  {
    id: 'combo-30-bubbles',
    title: 'Combo 30x di Bubbles',
    description: 'Cetak combo beruntun minimal 30x dalam satu sesi game Bubbles.',
    iconName: 'sparkles',
    accentClass: 'from-sky-400 to-indigo-600 text-white',
  },
  {
    id: 'akurasi-98',
    title: 'Akurasi 98%',
    description: 'Raih akurasi mengetik >= 98% pada modul belajar, game, atau tes.',
    iconName: 'target',
    accentClass: 'from-emerald-400 to-teal-600 text-white',
  },
  {
    id: 'kecepatan-40-wpm',
    title: 'Kecepatan 40 WPM',
    description: 'Capai kecepatan minimal 40 WPM pada sesi latihan atau tes kecepatan.',
    iconName: 'zap',
    accentClass: 'from-amber-400 to-rose-500 text-white',
  },
  {
    id: 'streak-7-hari',
    title: 'Streak 7 Hari',
    description: 'Berlatih mengetik secara rutin 7 hari berturut-turut.',
    iconName: 'flame',
    accentClass: 'from-orange-500 to-red-600 text-white',
  },
  {
    id: 'penjelajah-arcade',
    title: 'Penjelajah Arcade',
    description: 'Mainkan semua 5 game: Rain, Whack-a-Key, Letter Garden, Rhythm Keys, dan Bubbles.',
    iconName: 'gamepad',
    accentClass: 'from-violet-500 to-purple-600 text-white',
  },
  {
    id: 'master-tes-kecepatan',
    title: 'Master Tes Kecepatan',
    description: 'Selesaikan sesi Tes Kecepatan dan tinjau evaluasi Keyboard Heatmap.',
    iconName: 'award',
    accentClass: 'from-pink-500 to-rose-600 text-white',
  },
];
