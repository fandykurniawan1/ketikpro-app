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
