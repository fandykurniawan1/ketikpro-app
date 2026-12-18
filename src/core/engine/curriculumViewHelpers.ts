import type { Lesson, Level } from '@/types/curriculum';
import type { Result } from '@/types/typing';
import { fingerMap, fingerNames } from '@/core/constants/curriculum';
import { stars as calcStars } from '@/core/storage/progressStorage';

export type CurriculumFilterId = 'all' | 'home-row' | 'top-row' | 'bottom-row' | 'game';

export const CURRICULUM_FILTER_OPTIONS: Array<{
  id: CurriculumFilterId;
  label: string;
  desc: string;
}> = [
  { id: 'all', label: 'Semua Modul', desc: 'Seluruh kurikulum 10 jari' },
  { id: 'home-row', label: 'Home Row', desc: 'F, J, D, K, S, L, A, ;, G, H' },
  { id: 'top-row', label: 'Top Row', desc: 'Q, W, E, R, T, Y, U, I, O, P' },
  { id: 'bottom-row', label: 'Bottom Row', desc: 'Z, X, C, V, B, N, M, tanda baca' },
  { id: 'game', label: 'Game Latihan', desc: 'Tantangan & permainan interaktif' },
];

export type LessonProgressStatus = 'completed' | 'in_progress' | 'ready';
export type LessonVisualCategory = 'intro' | 'practice' | 'game';

export interface FingerBadgeInfo {
  fingerIndex: number;
  shortLabel: string;
  fullLabel: string;
  cssVar: string;
}

const FINGER_SHORT_NAMES = [
  'Kelingking Kiri',
  'Manis Kiri',
  'Tengah Kiri',
  'Telunjuk Kiri',
  'Ibu Jari',
  'Telunjuk Kanan',
  'Tengah Kanan',
  'Manis Kanan',
  'Kelingking Kanan',
];

export function isPlayModule(lesson: Lesson): boolean {
  const lower = lesson.title.toLowerCase();
  return lesson.id === '1-8' || lower.includes('play') || lower.includes('game');
}

export function getLessonVisualCategory(lesson: Lesson): LessonVisualCategory {
  if (isPlayModule(lesson)) return 'game';
  const lower = lesson.title.toLowerCase();
  if (
    lower.includes('review') ||
    lower.includes('practice') ||
    lower.includes('travel') ||
    lower.includes('break') ||
    lower.includes('hand') ||
    lower.includes('ulasan') ||
    lower.includes('uji') ||
    lower.includes('dynamic')
  ) {
    return 'practice';
  }
  return 'intro';
}

export function getMotivationalCopy(
  completedCount: number,
  totalCount: number,
  streakDays: number
): { headline: string; subline: string } {
  if (totalCount > 0 && completedCount >= totalCount) {
    return {
      headline: 'Luar biasa! Kamu Juara 10 Jari!',
      subline: 'Semua modul sudah tuntas. Terus asah kecepatanmu di Menu Game & Tes!',
    };
  }
  if (completedCount === 0) {
    return {
      headline: 'Halo! Yuk mulai petualangan jarimu hari ini!',
      subline: 'Pilih modul pertamamu dan kumpulkan bintang emas sebanyak-banyaknya!',
    };
  }
  if (streakDays >= 3) {
    return {
      headline: `Keren banget! Streak ${streakDays} hari menyala!`,
      subline: 'Semangat, jari kamu makin lincah — yuk selesaikan 1 modul lagi!',
    };
  }
  if (completedCount >= 10) {
    return {
      headline: 'Semangat, jari kamu makin jago!',
      subline: 'Sudah banyak modul selesai! Kejar modul Game berikutnya ya!',
    };
  }
  return {
    headline: 'Hebat! Yuk selesaikan 1 modul lagi hari ini!',
    subline: 'Pelan-pelan yang penting akurat, bintang emas menunggumu!',
  };
}

export function filterCurriculumLevels(
  levels: Level[],
  filter: CurriculumFilterId
): Level[] {
  switch (filter) {
    case 'home-row':
      return levels.filter((lv) => lv.level === 1);
    case 'top-row':
      return levels.filter((lv) => lv.level === 2);
    case 'bottom-row':
      return levels.filter((lv) => lv.level === 3);
    case 'game':
      return levels
        .map((lv) => ({
          ...lv,
          lessons: lv.lessons.filter(isPlayModule),
        }))
        .filter((lv) => lv.lessons.length > 0);
    case 'all':
    default:
      return levels;
  }
}

export function extractFocusKeyTokens(lesson: Lesson): string[] {
  const raw = (lesson.keys || '').trim();
  if (!raw) return [];
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const ch of raw) {
    if (ch === ' ') continue;
    const lower = ch.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      tokens.push(lower);
    }
  }
  if (tokens.length === 0 && (lesson.keys || '').includes(' ')) {
    tokens.push('spasi');
  }
  return tokens;
}

export function getLessonFingerBadges(lesson: Lesson, maxBadges = 3): FingerBadgeInfo[] {
  const tokens = extractFocusKeyTokens(lesson);
  const seenFinger = new Set<number>();
  const badges: FingerBadgeInfo[] = [];

  for (const tok of tokens) {
    const key = tok === 'spasi' ? ' ' : tok;
    const fIdx = fingerMap[key];
    if (typeof fIdx !== 'number' || seenFinger.has(fIdx)) continue;
    seenFinger.add(fIdx);
    badges.push({
      fingerIndex: fIdx,
      shortLabel: FINGER_SHORT_NAMES[fIdx] ?? 'Jari',
      fullLabel: fingerNames[fIdx] ?? 'Jari terkait',
      cssVar: `var(--finger-${fIdx})`,
    });
    if (badges.length >= maxBadges) break;
  }

  if (badges.length === 0 && (lesson.keys || '').includes(' ')) {
    badges.push({
      fingerIndex: 4,
      shortLabel: FINGER_SHORT_NAMES[4]!,
      fullLabel: fingerNames[4]!,
      cssVar: 'var(--finger-4)',
    });
  }

  return badges;
}

export function getLessonStatus(
  lessonId: string,
  passedSet: Set<string>,
  attemptedSet: Set<string>,
  nextLessonId: string | null
): LessonProgressStatus {
  if (passedSet.has(lessonId)) return 'completed';
  if (lessonId === nextLessonId || attemptedSet.has(lessonId)) return 'in_progress';
  return 'ready';
}

export function findNextIncompleteLesson(levels: Level[], passedSet: Set<string>): Lesson | null {
  for (const lv of levels) {
    for (const lesson of lv.lessons) {
      if (!passedSet.has(lesson.id)) {
        return lesson;
      }
    }
  }
  return levels[0]?.lessons[0] ?? null;
}

export function computeTotalEarnedStars(
  lessons: Lesson[],
  results: Result[]
): { earnedStars: number; maxStars: number } {
  const bestByLesson = new Map<string, number>();
  for (const r of results) {
    const s = Math.min(3, Math.max(0, calcStars(r.accuracy, r.wpm)));
    const prev = bestByLesson.get(r.lessonId) ?? 0;
    if (s > prev) bestByLesson.set(r.lessonId, s);
  }
  let earnedStars = 0;
  for (const l of lessons) {
    earnedStars += bestByLesson.get(l.id) ?? 0;
  }
  return {
    earnedStars,
    maxStars: lessons.length * 3,
  };
}

export interface LevelZoneTheme {
  zoneId: string;
  zoneTitle: string;
  zoneSubtitle: string;
  zoneEmoji: string;
  containerClass: string;
  headerBadgeClass: string;
  roadBorderHex: string;
  roadFillHex: string;
  roadDashHex: string;
  completedStrokeHex: string;
  accentTextClass: string;
}

const ZONE_THEMES: Record<number, LevelZoneTheme> = {
  1: {
    zoneId: 'meadow',
    zoneTitle: 'Zona Taman Hijau',
    zoneSubtitle: 'Padang Rumput Home Row',
    zoneEmoji: '🌿',
    containerClass:
      'from-emerald-100/92 via-lime-50/92 to-sky-50/92 dark:from-emerald-950/90 dark:via-teal-950/86 dark:to-sky-950/88 border-emerald-200/80 dark:border-emerald-500/30',
    headerBadgeClass: 'bg-emerald-600 text-white',
    roadBorderHex: '#86efac',
    roadFillHex: '#f0fdf4',
    roadDashHex: '#34d399',
    completedStrokeHex: '#10b981',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
  },
  2: {
    zoneId: 'sky',
    zoneTitle: 'Zona Langit Awan',
    zoneSubtitle: 'Petualangan Awan Top Row',
    zoneEmoji: '☁️',
    containerClass:
      'from-sky-50/92 via-cyan-50/90 to-amber-50/92 dark:from-sky-950/88 dark:via-cyan-950/84 dark:to-amber-950/84 border-sky-200/80 dark:border-sky-500/30',
    headerBadgeClass: 'bg-sky-600 text-white',
    roadBorderHex: '#7dd3fc',
    roadFillHex: '#f0f9ff',
    roadDashHex: '#38bdf8',
    completedStrokeHex: '#0284c7',
    accentTextClass: 'text-sky-700 dark:text-sky-300',
  },
  3: {
    zoneId: 'beach',
    zoneTitle: 'Zona Pantai Oranye',
    zoneSubtitle: 'Pesisir Pasir Bottom Row',
    zoneEmoji: '🏖️',
    containerClass:
      'from-amber-50/92 via-orange-50/90 to-violet-50/92 dark:from-amber-950/84 dark:via-orange-950/82 dark:to-violet-950/86 border-orange-200/80 dark:border-orange-500/30',
    headerBadgeClass: 'bg-orange-500 text-white',
    roadBorderHex: '#fdba74',
    roadFillHex: '#fff7ed',
    roadDashHex: '#fb923c',
    completedStrokeHex: '#ea580c',
    accentTextClass: 'text-orange-700 dark:text-orange-300',
  },
  4: {
    zoneId: 'space',
    zoneTitle: 'Zona Angkasa Berbintang',
    zoneSubtitle: 'Galaksi Kombinasi Huruf',
    zoneEmoji: '🚀',
    containerClass:
      'from-violet-50/92 via-purple-50/90 to-indigo-100/92 dark:from-violet-950/86 dark:via-purple-950/86 dark:to-indigo-950/90 border-violet-200/80 dark:border-violet-500/30',
    headerBadgeClass: 'bg-violet-600 text-white',
    roadBorderHex: '#c4b5fd',
    roadFillHex: '#f5f3ff',
    roadDashHex: '#a78bfa',
    completedStrokeHex: '#7c3aed',
    accentTextClass: 'text-violet-700 dark:text-violet-300',
  },
};

export function getLevelZoneTheme(levelNum: number): LevelZoneTheme {
  if (ZONE_THEMES[levelNum]) return ZONE_THEMES[levelNum]!;
  return {
    zoneId: 'master',
    zoneTitle: `Zona Petualangan Level ${levelNum}`,
    zoneSubtitle: 'Tantangan Lanjutan 10 Jari',
    zoneEmoji: '🏆',
    containerClass:
      'from-amber-100/92 via-rose-50/92 to-fuchsia-100/90 dark:from-amber-950/86 dark:via-rose-950/80 dark:to-fuchsia-950/82 border-amber-300/90 dark:border-amber-500/40',
    headerBadgeClass: 'bg-amber-600 text-white',
    roadBorderHex: '#fcd34d',
    roadFillHex: '#fffbeb',
    roadDashHex: '#f59e0b',
    completedStrokeHex: '#d97706',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
  };
}

export interface WindingNodeCoord {
  index: number;
  xPct: number; // 0..100 horizontal percentage
  xView: number; // 0..viewWidth in SVG coordinate space
  yPx: number;
}

export interface WindingMapLayout {
  viewWidth: number;
  totalHeightPx: number;
  nodes: WindingNodeCoord[];
  fullPathD: string;
  entryPathD: string;
  exitPathD: string;
  buildCompletedPathD: (upToIndex: number) => string;
}

/**
 * Menghitung posisi node pada kurva S berkelok arah ATAS KE BAWAH ala Candy Crush Saga
 * serta menghasilkan path SVG Cubic Bezier (C1-smooth) termasuk jembatan penghubung antar-zona.
 */
export function computeWindingMapLayout(
  count: number,
  options?: {
    viewWidth?: number;
    rowGapPx?: number;
    topPadPx?: number;
    bottomPadPx?: number;
    phaseOffset?: number;
    prevZoneLastXPct?: number | null;
    nextZoneFirstXPct?: number | null;
  }
): WindingMapLayout {
  const viewWidth = options?.viewWidth ?? 1000;
  const rowGapPx = options?.rowGapPx ?? 108;
  const topPadPx = options?.topPadPx ?? 88;
  const bottomPadPx = options?.bottomPadPx ?? 96;
  const phaseOffset = options?.phaseOffset ?? 0;

  if (count <= 0) {
    return {
      viewWidth,
      totalHeightPx: topPadPx + bottomPadPx,
      nodes: [],
      fullPathD: '',
      entryPathD: '',
      exitPathD: '',
      buildCompletedPathD: () => '',
    };
  }

  const nodes: WindingNodeCoord[] = [];
  for (let i = 0; i < count; i++) {
    // Organic S-curve across [27% .. 73%] horizontal span for generous laptop/tablet breathing room
    const wave = Math.sin((phaseOffset + i) * 1.12 - 0.55);
    const xPct = 50 + 23 * wave;
    const xView = (xPct / 100) * viewWidth;
    const yPx = topPadPx + i * rowGapPx;
    nodes.push({ index: i, xPct, xView, yPx });
  }

  const totalHeightPx = topPadPx + Math.max(0, count - 1) * rowGapPx + bottomPadPx;

  const buildPathSlice = (endIdx: number): string => {
    const clampedEnd = Math.min(nodes.length - 1, Math.max(0, endIdx));
    if (nodes.length === 0) return '';
    if (clampedEnd === 0) {
      const p0 = nodes[0]!;
      return `M ${p0.xView.toFixed(1)} ${p0.yPx.toFixed(1)}`;
    }
    const parts: string[] = [`M ${nodes[0]!.xView.toFixed(1)} ${nodes[0]!.yPx.toFixed(1)}`];
    for (let i = 0; i < clampedEnd; i++) {
      const pPrev = nodes[Math.max(0, i - 1)]!;
      const p0 = nodes[i]!;
      const p1 = nodes[i + 1]!;
      const pNext = nodes[Math.min(nodes.length - 1, i + 2)]!;

      const cp1x = p0.xView + (p1.xView - pPrev.xView) / 6;
      const cp1y = p0.yPx + (p1.yPx - pPrev.yPx) / 6;
      const cp2x = p1.xView - (pNext.xView - p0.xView) / 6;
      const cp2y = p1.yPx - (pNext.yPx - p0.yPx) / 6;

      parts.push(
        `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.xView.toFixed(1)} ${p1.yPx.toFixed(1)}`
      );
    }
    return parts.join(' ');
  };

  // C1-continuous inter-zone entry bridge (from y=0 boundary down to nodes[0])
  let entryPathD = '';
  if (typeof options?.prevZoneLastXPct === 'number' && nodes.length > 0) {
    const prevX = (options.prevZoneLastXPct / 100) * viewWidth;
    const first = nodes[0]!;
    const midX = (prevX + first.xView) * 0.5;
    const tanX = (first.xView - prevX) * 0.28;
    const tanY = 34;
    entryPathD = `M ${midX.toFixed(1)} 0 C ${(midX + tanX).toFixed(1)} ${tanY}, ${first.xView.toFixed(1)} ${Math.max(12, first.yPx - 44).toFixed(1)}, ${first.xView.toFixed(1)} ${first.yPx.toFixed(1)}`;
  }

  // C1-continuous inter-zone exit bridge (from nodes[last] down to y=totalHeightPx boundary)
  let exitPathD = '';
  if (typeof options?.nextZoneFirstXPct === 'number' && nodes.length > 0) {
    const nextX = (options.nextZoneFirstXPct / 100) * viewWidth;
    const last = nodes[nodes.length - 1]!;
    const midX = (last.xView + nextX) * 0.5;
    const tanX = (nextX - last.xView) * 0.28;
    const tanY = 34;
    exitPathD = `M ${last.xView.toFixed(1)} ${last.yPx.toFixed(1)} C ${last.xView.toFixed(1)} ${(last.yPx + 44).toFixed(1)}, ${(midX - tanX).toFixed(1)} ${(totalHeightPx - tanY).toFixed(1)}, ${midX.toFixed(1)} ${totalHeightPx.toFixed(1)}`;
  }

  return {
    viewWidth,
    totalHeightPx,
    nodes,
    fullPathD: buildPathSlice(count - 1),
    entryPathD,
    exitPathD,
    buildCompletedPathD: (upToIndex: number) =>
      upToIndex > 0 ? buildPathSlice(upToIndex) : '',
  };
}
