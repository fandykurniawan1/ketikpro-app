import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  curriculum,
  allLessons,
  keyFor,
  fingerMap,
  fingerNames,
  defaultPassCriteria,
  criteriaPresets,
  testTexts,
} from '../core/constants/curriculum';
import {
  unlockedLevels,
  isPassed,
  stars,
  saveResult,
  loadResults,
  resetAllProgress,
  exportProgressAsJson,
  importProgressFromJson,
  savePassCriteria,
  loadPassCriteria,
  resetPassCriteria,
} from '../core/storage/progressStorage';
import {
  calculateWpm,
  calculateCpm,
  calculateAccuracy,
  evaluateAccuracyPriority,
  getPersonalRecords,
  getAggregatedWeakKeys,
  generateRemedialDrill,
} from '../core/engine/evaluationEngine';
import {
  GAME_CATALOG,
  FJKD_DEFAULT_KEYS,
  FJKD_DRILL_WORDS,
  parseKeysQueryParam,
  encodeKeysQueryParam,
  getPlayModuleConfig,
  buildLockedModuleWordPool,
  isFjdkSubset,
  BUBBLES_LEVELS,
  BUBBLES_INDONESIAN_WORDS,
  BUBBLES_DURATION_SECONDS,
  BUBBLES_MAX_HP,
  buildFocusedWordPool,
  KEY_ROW_LEVEL_PRESETS,
  GAME_WORDS_ID_SHORT,
  GAME_WORDS_EN_SHORT,
  RAIN_LEVELS,
  WHACK_KEY_PRESETS,
  WHACK_DIFFICULTIES,
  LETTER_GARDEN_KEY_PRESETS,
  LETTER_GARDEN_DIFFICULTIES,
  RHYTHM_KEY_PRESETS,
  RHYTHM_DIFFICULTIES,
  CAT_CHASE_KEY_PRESETS,
  CAT_CHASE_DIFFICULTIES,
  WORD_BUBBLES_WORDS_ID,
  WORD_BUBBLES_WORDS_EN,
  WORD_BUBBLES_DIFFICULTIES,
  PARROT_KEY_PRESETS,
  PARROT_DIFFICULTIES,
  PARROT_MAX_HP,
  SPACE_TYPER_DIFFICULTIES,
} from '../core/constants/games';
import {
  getGameBestScore,
  loadGameScores,
  saveGameScore,
  resetGameScores,
} from '../core/storage/gameStorage';
import {
  recordKeyPress,
  loadKeyStats,
  getTopWeakKeys,
  resetKeyStats,
} from '../core/storage/weakKeyStorage';
import { analyzeGameRecommendation } from '../core/engine/recommendationEngine';
import {
  FINGER_SLOT_SPECS,
  getFingerInstruction,
  resolveFingerSlotForKey,
} from '../core/engine/lessonKeyboardHelpers';
import {
  buildHumanHandSvgPaths,
  buildProceduralHand,
  projectHandToScreen,
  updateProceduralHandRig,
  type FingerChainName,
  type FingerTargetInput,
} from '../components/keyboard/proceduralHands3D';
import {
  filterCurriculumLevels,
  extractFocusKeyTokens,
  getLessonFingerBadges,
  getLessonStatus,
  getLessonVisualCategory,
  getMotivationalCopy,
  findNextIncompleteLesson,
  computeTotalEarnedStars,
  getLevelZoneTheme,
  computeWindingMapLayout,
} from '../core/engine/curriculumViewHelpers';
import { BADGE_DEFINITIONS } from '../core/constants/badges';
import {
  DAILY_XP_TARGET,
  loadGamificationState,
  recordActivityProgress,
  resetGamificationState,
} from '../core/storage/gamificationStorage';
import {
  ZONE_MASCOT_SPECS,
  COMPANION_ENCOURAGEMENTS,
} from '../components/curriculum/ZoneMascots';
import { computeStaggerDelayMs } from '../hooks/useScrollReveal';
import { CLICK_SPARK_ANGLES } from '../components/curriculum/ClickSparkBurst';
import type { Result } from '../types/typing';

const createResult = (lessonId: string, accuracy: number, wpm: number): Result => ({
  lessonId,
  accuracy,
  wpm,
  errors: 0,
  date: Date.now(),
});

describe('Struktur Kurikulum 9 Level Lengkap', () => {
  it('Memiliki tepat 9 Level terstruktur', () => {
    expect(curriculum).toHaveLength(9);
    expect(curriculum.map((l) => l.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('Level 1 mencakup Home Row lengkap (23 pelajaran: F & J, Spasi, D & K, S & L, A & ;, First 8 Keys, G & H, hingga Play Home Row)', () => {
    const lvl1 = curriculum[0]!;
    expect(lvl1.title).toBe('Home Row');
    expect(lvl1.lessons).toHaveLength(23);
    const titles = lvl1.lessons.map((l) => l.title);
    expect(titles.some((t) => t.includes('Introduction to Typing'))).toBe(true);
    expect(titles.some((t) => t.includes('Keys f & j'))).toBe(true);
    expect(titles.some((t) => t.includes('Space Bar'))).toBe(true);
    expect(titles.some((t) => t.includes('Keys d & k'))).toBe(true);
    expect(titles.some((t) => t.includes('Keys s & l'))).toBe(true);
    expect(titles.some((t) => t.includes('Keys a & ;'))).toBe(true);
    expect(titles.some((t) => t.includes('First 8 Keys'))).toBe(true);
    expect(titles.some((t) => t.includes('Keys g & h'))).toBe(true);
    expect(titles.some((t) => t.includes('Home Row Review'))).toBe(true);
    expect(titles.some((t) => t.includes('Play Home Row'))).toBe(true);

    const lesson12 = lvl1.lessons.find((l) => l.id === '1-2')!;
    expect(lesson12.title).toBe('Keys f & j');
    expect(lesson12.keys).toBe('fj');
    expect(/^[fj]+$/.test(lesson12.text)).toBe(true);
    expect(lesson12.text.includes(' ')).toBe(false);

    const lesson13 = lvl1.lessons.find((l) => l.id === '1-3')!;
    expect(lesson13.title).toBe('Space Bar');
    expect(lesson13.keys).toBe('fj ');
    expect(lesson13.text.includes(' ')).toBe(true);
    expect(/^[fj ]+$/.test(lesson13.text)).toBe(true);

    const lesson17 = lvl1.lessons.find((l) => l.id === '1-7')!;
    expect(lesson17.title).toBe('Practice: d & k');
    expect(lesson17.text).toContain('ffff ddd jjjj kkkk df df jk jk jjj');
    expect(/^[fdjk ]+$/.test(lesson17.text)).toBe(true);

    const lesson110 = lvl1.lessons.find((l) => l.id === '1-10')!;
    expect(lesson110.title).toBe('Review: s & l');
    expect(lesson110.text).toBe('ll ss ssll slsl lsssl slls lsll ssl llss ssll slsl llsslsll ssl ssll slsl lsll ll');
    expect(/^[sl ]+$/.test(lesson110.text)).toBe(true);

    const lesson111 = lvl1.lessons.find((l) => l.id === '1-11')!;
    expect(lesson111.title).toBe('Practice: s & l');
    expect(lesson111.text).toBe('jj ff kk dd ll ssssd df fj jk kl sdfsk dl ks jf kd lslfl kl js kd jf sdfllk kkj jjf');
    expect(/^[sldkfj ]+$/.test(lesson111.text)).toBe(true);

    const lesson112 = lvl1.lessons.find((l) => l.id === '1-12')!;
    expect(lesson112.title).toBe('Keys a & ;');
    expect(lesson112.desc).toContain('Tekan tombol huruf a menggunakan jari kelingking tangan kiri');
    expect(lesson112.desc).toContain('Tekan tombol titik koma (;) menggunakan jari kelingking tangan kanan');
  });

  it('Level 2 mencakup Top Row (Q W E R T Y U I O P) dimulai dari nomor 24 (Keys r & u) hingga kelulusan baris atas (nomor 51)', () => {
    const lvl2 = curriculum[1]!;
    expect(lvl2.title).toBe('Top Row');
    expect(lvl2.lessons).toHaveLength(28);

    const allLessons = curriculum.flatMap((c) => c.lessons);
    const globalIdx24 = allLessons.findIndex((l) => l.id === '2-1');
    expect(globalIdx24 + 1).toBe(24);

    const lesson24 = lvl2.lessons[0]!;
    expect(lesson24.id).toBe('2-1');
    expect(lesson24.title).toBe('Keys r & u');
    expect(lesson24.keys).toBe('ru ');
    expect(/^[ru ]+$/.test(lesson24.text)).toBe(true);
    expect(lesson24.desc).toContain('telunjuk kiri');
    expect(lesson24.desc).toContain('telunjuk kanan');

    // Verifikasi penugasan jari (fingering) tuts R dan U
    expect(fingerMap['r']).toBe(3); // Telunjuk kiri
    expect(fingerMap['u']).toBe(5); // Telunjuk kanan
    expect(fingerNames[fingerMap['r']!]).toBe('Telunjuk kiri');
    expect(fingerNames[fingerMap['u']!]).toBe('Telunjuk kanan');

    // Verifikasi Modul 25: Review: r & u (Pelajaran 2-2)
    const globalIdx25 = allLessons.findIndex((l) => l.id === '2-2');
    expect(globalIdx25 + 1).toBe(25);

    const lesson25 = lvl2.lessons[1]!;
    expect(lesson25.id).toBe('2-2');
    expect(lesson25.title).toBe('Review: r & u');
    expect(lesson25.keys).toBe('fruj ');
    expect(/^[fruj ]+$/.test(lesson25.text)).toBe(true);
    expect(lesson25.desc).toContain('jangkar F dan J');
    expect(lesson25.text).toContain('fr ju');
    expect(lesson25.text).toContain('fur ruj');

    // Verifikasi Modul 26: Practice: r & u (Pelajaran 2-3)
    const globalIdx26 = allLessons.findIndex((l) => l.id === '2-3');
    expect(globalIdx26 + 1).toBe(26);

    const lesson26 = lvl2.lessons[2]!;
    expect(lesson26.id).toBe('2-3');
    expect(lesson26.title).toBe('Practice: r & u');
    expect(lesson26.keys).toContain('ru');
    expect(/^[asdfghjklru; ]+$/.test(lesson26.text)).toBe(true);
    expect(lesson26.text).toContain('rusa');
    expect(lesson26.text).toContain('kuda');
    expect(lesson26.text).toContain('fajar');
    expect(lesson26.text).toContain('surau');
    expect(lesson26.text).toContain('kuras');

    // Verifikasi Modul 27: Keys e & i (Pelajaran 2-4)
    const globalIdx27 = allLessons.findIndex((l) => l.id === '2-4');
    expect(globalIdx27 + 1).toBe(27);

    const lesson27 = lvl2.lessons[3]!;
    expect(lesson27.id).toBe('2-4');
    expect(lesson27.title).toBe('Keys e & i');
    expect(lesson27.keys).toBe('ei ');
    expect(/^[ei ]+$/.test(lesson27.text)).toBe(true);
    expect(lesson27.desc).toContain('tengah kiri');
    expect(lesson27.desc).toContain('tengah kanan');

    // Verifikasi penugasan jari (fingering) tuts E dan I
    expect(fingerMap['e']).toBe(2); // Tengah kiri
    expect(fingerMap['i']).toBe(6); // Tengah kanan
    expect(fingerNames[fingerMap['e']!]).toBe('Tengah kiri');
    expect(fingerNames[fingerMap['i']!]).toBe('Tengah kanan');

    // Verifikasi Modul 28: Review: e & i (Pelajaran 2-5)
    const globalIdx28 = allLessons.findIndex((l) => l.id === '2-5');
    expect(globalIdx28 + 1).toBe(28);

    const lesson28 = lvl2.lessons[4]!;
    expect(lesson28.id).toBe('2-5');
    expect(lesson28.title).toBe('Review: e & i');
    expect(lesson28.keys).toBe('deik ');
    expect(/^[deik ]+$/.test(lesson28.text)).toBe(true);
    expect(lesson28.desc).toContain('jangkar jari tengah D dan K');
    expect(lesson28.text).toContain('de ki');
    expect(lesson28.text).toContain('dek kid');

    // Verifikasi Modul 29: Practice: e & i (Pelajaran 2-6)
    const globalIdx29 = allLessons.findIndex((l) => l.id === '2-6');
    expect(globalIdx29 + 1).toBe(29);

    const lesson29 = lvl2.lessons[5]!;
    expect(lesson29.id).toBe('2-6');
    expect(lesson29.title).toBe('Practice: e & i');
    expect(lesson29.keys).toContain('ei');
    expect(/^[asdfghjklruei; ]+$/.test(lesson29.text)).toBe(true);
    expect(lesson29.text).toContain('dia');
    expect(lesson29.text).toContain('ide');
    expect(lesson29.text).toContain('adik');
    expect(lesson29.text).toContain('kedai');
    expect(lesson29.text).toContain('keledai');

    // Verifikasi Modul 35: Keys w & o (Pelajaran 2-12)
    const globalIdx35 = allLessons.findIndex((l) => l.id === '2-12');
    expect(globalIdx35 + 1).toBe(35);

    const lesson35 = lvl2.lessons[11]!;
    expect(lesson35.id).toBe('2-12');
    expect(lesson35.title).toBe('Keys w & o');
    expect(lesson35.keys).toBe('wo ');
    expect(/^[wo ]+$/.test(lesson35.text)).toBe(true);
    expect(lesson35.desc).toContain('manis kiri');
    expect(lesson35.desc).toContain('manis kanan');

    // Verifikasi penugasan jari (fingering) tuts W dan O
    expect(fingerMap['w']).toBe(1); // Manis kiri
    expect(fingerMap['o']).toBe(7); // Manis kanan
    expect(fingerNames[fingerMap['w']!]).toBe('Manis kiri');
    expect(fingerNames[fingerMap['o']!]).toBe('Manis kanan');

    // Verifikasi Modul 36: Review: w & o (Pelajaran 2-13)
    const globalIdx36 = allLessons.findIndex((l) => l.id === '2-13');
    expect(globalIdx36 + 1).toBe(36);

    const lesson36 = lvl2.lessons[12]!;
    expect(lesson36.id).toBe('2-13');
    expect(lesson36.title).toBe('Review: w & o');
    expect(lesson36.keys).toBe('swlo ');
    expect(/^[swloaj ]+$/.test(lesson36.text)).toBe(true);
    expect(lesson36.desc).toContain('jangkar jari manis S dan L');
    expect(lesson36.text).toContain('sw lo');
    expect(lesson36.text).toContain('wol low');

    // Verifikasi Modul 37: Practice: w & o (Pelajaran 2-14)
    const globalIdx37 = allLessons.findIndex((l) => l.id === '2-14');
    expect(globalIdx37 + 1).toBe(37);

    const lesson37 = lvl2.lessons[13]!;
    expect(lesson37.id).toBe('2-14');
    expect(lesson37.title).toBe('Practice: w & o');
    expect(lesson37.keys).toContain('w');
    expect(lesson37.keys).toContain('o');
    // Memastikan seluruh karakter teks latihan 2-14 hanya menggunakan tuts yang telah diajarkan
    expect(/^[asdfghjkl;rueiwo ]+$/.test(lesson37.text)).toBe(true);
    expect(lesson37.text).toContain('sawo');
    expect(lesson37.text).toContain('sekolah');
    expect(lesson37.desc).toContain('tuts W dan O');

    // Verifikasi Modul 39: Keys q & y (Pelajaran 2-16)
    const globalIdx39 = allLessons.findIndex((l) => l.id === '2-16');
    expect(globalIdx39 + 1).toBe(39);

    const lesson39 = lvl2.lessons[15]!;
    expect(lesson39.id).toBe('2-16');
    expect(lesson39.title).toBe('Keys q & y');
    expect(lesson39.keys).toBe('qy ');
    expect(/^[qy ]+$/.test(lesson39.text)).toBe(true);
    expect(lesson39.desc).toContain('kelingking kiri');
    expect(lesson39.desc).toContain('telunjuk kanan');

    // Verifikasi penugasan jari (fingering) tuts Q dan Y
    expect(fingerMap['q']).toBe(0); // Kelingking kiri
    expect(fingerMap['y']).toBe(5); // Telunjuk kanan
    expect(fingerNames[fingerMap['q']!]).toBe('Kelingking kiri');
    expect(fingerNames[fingerMap['y']!]).toBe('Telunjuk kanan');

    // Verifikasi Modul 40: Review: q & y (Pelajaran 2-17)
    const globalIdx40 = allLessons.findIndex((l) => l.id === '2-17');
    expect(globalIdx40 + 1).toBe(40);

    const lesson40 = lvl2.lessons[16]!;
    expect(lesson40.id).toBe('2-17');
    expect(lesson40.title).toBe('Review: q & y');
    expect(lesson40.keys).toBe('aqjy ');
    expect(/^[aqjysrkuogifh ]+$/.test(lesson40.text)).toBe(true);
    expect(lesson40.desc).toContain('tuts jangkar A dan J');
    expect(lesson40.text).toContain('aq jy');
    expect(lesson40.text).toContain('jaya raya');

    // Verifikasi Modul 41: Practice: q & y (Pelajaran 2-18)
    const globalIdx41 = allLessons.findIndex((l) => l.id === '2-18');
    expect(globalIdx41 + 1).toBe(41);

    const lesson41 = lvl2.lessons[17]!;
    expect(lesson41.id).toBe('2-18');
    expect(lesson41.title).toBe('Practice: q & y');
    expect(lesson41.keys).toContain('q');
    expect(lesson41.keys).toContain('y');
    // Memastikan seluruh karakter teks latihan 2-18 hanya menggunakan tuts yang telah diajarkan
    expect(/^[asdfghjkl;rueiwoqy ]+$/.test(lesson41.text)).toBe(true);
    expect(lesson41.desc).toContain('tuts Q dan Y');
    expect(lesson41.text).toContain('karya');
    expect(lesson41.text).toContain('syahdu');
    expect(lesson41.text).toContain('qori');

    // Verifikasi Modul 42: Keys t & p / Keys p & t (Pelajaran 2-19)
    const globalIdx42 = allLessons.findIndex((l) => l.id === '2-19');
    expect(globalIdx42 + 1).toBe(42);

    const lesson42 = lvl2.lessons[18]!;
    expect(lesson42.id).toBe('2-19');
    expect(lesson42.title).toBe('Keys t & p');
    expect(lesson42.keys).toBe('tp ');
    expect(/^[tp ]+$/.test(lesson42.text)).toBe(true);
    expect(lesson42.desc).toContain('telunjuk kiri');
    expect(lesson42.desc).toContain('kelingking kanan');

    // Verifikasi penugasan jari (fingering) tuts T dan P
    expect(fingerMap['t']).toBe(3); // Telunjuk kiri
    expect(fingerMap['p']).toBe(8); // Kelingking kanan
    expect(fingerNames[fingerMap['t']!]).toBe('Telunjuk kiri');
    expect(fingerNames[fingerMap['p']!]).toBe('Kelingking kanan');

    // Verifikasi Modul 43: Review: t & p / Review: p & t (Pelajaran 2-20)
    const globalIdx43 = allLessons.findIndex((l) => l.id === '2-20');
    expect(globalIdx43 + 1).toBe(43);

    const lesson43 = lvl2.lessons[19]!;
    expect(lesson43.id).toBe('2-20');
    expect(lesson43.title).toBe('Review: t & p');
    expect(lesson43.keys).toBe('ft;p ');
    expect(/^[ft;paeiohu ]+$/.test(lesson43.text)).toBe(true);
    expect(lesson43.desc).toContain('tuts jangkar F');
    expect(lesson43.text).toContain('ft ;p');
    expect(lesson43.text).toContain('patah putih');

    // Verifikasi Modul 44: Practice: t & p / Practice: p & t (Pelajaran 2-21)
    const globalIdx44 = allLessons.findIndex((l) => l.id === '2-21');
    expect(globalIdx44 + 1).toBe(44);

    const lesson44 = lvl2.lessons[20]!;
    expect(lesson44.id).toBe('2-21');
    expect(lesson44.title).toBe('Practice: t & p');
    expect(lesson44.keys).toContain('t');
    expect(lesson44.keys).toContain('p');
    // Memastikan seluruh karakter teks latihan 2-21 hanya menggunakan tuts yang telah diajarkan
    expect(/^[qwertyuiopasdfghjkl; ]+$/.test(lesson44.text)).toBe(true);
    expect(lesson44.desc).toContain('tuts T dan P');
    expect(lesson44.text).toContain('topi');
    expect(lesson44.text).toContain('tepat');
    expect(lesson44.text).toContain('potret');

    const titles = lvl2.lessons.map((l) => l.title);
    expect(titles[0]).toBe('Keys r & u'); // 24
    expect(titles[1]).toBe('Review: r & u'); // 25
    expect(titles[2]).toBe('Practice: r & u'); // 26
    expect(titles[3]).toBe('Keys e & i'); // 27
    expect(titles[4]).toBe('Review: e & i'); // 28
    expect(titles[5]).toBe('Practice: e & i'); // 29
    expect(titles[6]).toBe('Sit Straight, Be Healthy'); // 30
    expect(titles[7]).toBe('Review: Home + ruei'); // 31
    expect(titles[8]).toBe('Top Row: Left Hand'); // 32
    expect(titles[9]).toBe('Top Row: Right Hand'); // 33
    expect(titles[10]).toBe('Play: ruei'); // 34
    expect(titles[11]).toBe('Keys w & o'); // 35
    expect(titles[12]).toBe('Review: w & o'); // 36
    expect(titles[13]).toBe('Practice: w & o'); // 37
    expect(titles[14]).toBe('Play: Top 6 Keys'); // 38
    expect(titles[15]).toBe('Keys q & y'); // 39
    expect(titles[16]).toBe('Review: q & y'); // 40
    expect(titles[17]).toBe('Practice: q & y'); // 41
    expect(titles[18]).toBe('Keys t & p'); // 42
    expect(titles[19]).toBe('Review: t & p'); // 43
    expect(titles[20]).toBe('Practice: t & p'); // 44
    expect(titles[21]).toBe('Travel R Top'); // 45
    expect(titles[22]).toBe('Travel L Top'); // 46
    expect(titles[23]).toBe('Top Row: Combined'); // 47
    expect(titles[24]).toBe('Top Row Words'); // 48
    expect(titles[25]).toBe('Top Row Review'); // 49
    expect(titles[26]).toBe('Take a Break: Stretch'); // 50
    expect(titles[27]).toBe('Play: Top Row'); // 51
  });

  it('Level 3 mencakup Bottom Row (Z X C V B N M , . /) tepat dari kartu nomor 52 (Keys v & m) hingga kartu nomor 88 (Dynamic Practice)', () => {
    const lvl3 = curriculum[2]!;
    expect(lvl3.title).toBe('Bottom Row');
    expect(lvl3.lessons).toHaveLength(37);

    const allLessons = curriculum.flatMap((c) => c.lessons);
    
    // Verifikasi penomoran global kartu 52: Keys v & m (Pelajaran 3-1)
    const globalIdx52 = allLessons.findIndex((l) => l.id === '3-1');
    expect(globalIdx52 + 1).toBe(52);

    const lesson52 = lvl3.lessons[0]!;
    expect(lesson52.id).toBe('3-1');
    expect(lesson52.title).toBe('Keys v & m');
    expect(lesson52.keys).toBe('vm ');
    expect(/^[vm ]+$/.test(lesson52.text)).toBe(true);
    expect(lesson52.desc).toContain('telunjuk kiri');
    expect(lesson52.desc).toContain('telunjuk kanan');
    expect(lesson52.desc).toContain('jangkar F');
    expect(lesson52.desc).toContain('jangkar J');

    // Verifikasi alur New Key Introduction progresif pada teks modul 52
    expect(lesson52.text).toContain('v m v m');
    expect(lesson52.text).toContain('vv mm');
    expect(lesson52.text).toContain('vm mv');
    expect(lesson52.text).toContain('vmv mvm');
    expect(lesson52.text).toContain('vvv mmm');
    expect(lesson52.text).toContain('vmvm mvmv');

    // Verifikasi penugasan jari (fingering) tuts V dan M
    expect(fingerMap['v']).toBe(3); // Telunjuk kiri
    expect(fingerMap['m']).toBe(5); // Telunjuk kanan
    expect(fingerNames[fingerMap['v']!]).toBe('Telunjuk kiri');
    expect(fingerNames[fingerMap['m']!]).toBe('Telunjuk kanan');

    // Verifikasi penomoran global kartu 53: Review: v & m (Pelajaran 3-2)
    const globalIdx53 = allLessons.findIndex((l) => l.id === '3-2');
    expect(globalIdx53 + 1).toBe(53);
    const lesson53 = lvl3.lessons[1]!;
    expect(lesson53.id).toBe('3-2');
    expect(lesson53.title).toBe('Review: v & m');
    expect(lesson53.keys).toBe('fvmj ');
    expect(lesson53.desc).toContain('jangkar');
    expect(lesson53.desc).toContain('F dan J');
    expect(lesson53.text).toContain('fv jm');
    expect(lesson53.text).toContain('fvmj jmvf');
    expect(lesson53.text).toContain('mama vila');
    expect(lesson53.text).toContain('diva java');

    // Verifikasi penomoran global kartu 54: Practice: v & m (Pelajaran 3-3)
    const globalIdx54 = allLessons.findIndex((l) => l.id === '3-3');
    expect(globalIdx54 + 1).toBe(54);
    const lesson54 = lvl3.lessons[2]!;
    expect(lesson54.id).toBe('3-3');
    expect(lesson54.title).toBe('Practice: v & m');
    expect(lesson54.keys).toContain('v');
    expect(lesson54.keys).toContain('m');
    expect(/^[qwertyuiopasdfghjkl;vm ]+$/.test(lesson54.text)).toBe(true);
    expect(lesson54.desc).toContain('tuts bawah V dan M');
    expect(lesson54.text).toContain('mama vila');
    expect(lesson54.text).toContain('malam diva');
    expect(lesson54.text).toContain('maju visa');
    expect(lesson54.text).toContain('madu maka');

    // Verifikasi penomoran global kartu 57: Keys c & , (Pelajaran 3-6)
    const globalIdx57 = allLessons.findIndex((l) => l.id === '3-6');
    expect(globalIdx57 + 1).toBe(57);
    const lesson57 = lvl3.lessons[5]!;
    expect(lesson57.id).toBe('3-6');
    expect(lesson57.title).toBe('Keys c & ,');
    expect(lesson57.keys).toBe('c, ');
    expect(/^[c, ]+$/.test(lesson57.text)).toBe(true);
    expect(lesson57.desc).toContain('tengah kiri');
    expect(lesson57.desc).toContain('tengah kanan');
    expect(lesson57.desc).toContain('jangkar D');
    expect(lesson57.desc).toContain('jangkar K');

    // Verifikasi alur New Key Introduction progresif pada teks modul 57
    expect(lesson57.text).toContain('c , c ,');
    expect(lesson57.text).toContain('cc ,,');
    expect(lesson57.text).toContain('c, ,c');
    expect(lesson57.text).toContain('c,c ,c,');
    expect(lesson57.text).toContain('ccc ,,,');
    expect(lesson57.text).toContain('c,c, ,c,c');

    // Verifikasi penugasan jari (fingering) tuts C dan koma (,)
    expect(fingerMap['c']).toBe(2); // Tengah kiri
    expect(fingerMap[',']).toBe(6); // Tengah kanan
    expect(fingerNames[fingerMap['c']!]).toBe('Tengah kiri');
    expect(fingerNames[fingerMap[',']!]).toBe('Tengah kanan');

    // Verifikasi penomoran global kartu 58: Review: c & , (Pelajaran 3-7)
    const globalIdx58 = allLessons.findIndex((l) => l.id === '3-7');
    expect(globalIdx58 + 1).toBe(58);
    const lesson58 = lvl3.lessons[6]!;
    expect(lesson58.id).toBe('3-7');
    expect(lesson58.title).toBe('Review: c & ,');
    expect(lesson58.keys).toBe('dc,k ');
    expect(/^[qwertyuiopasdfghjkl;vmc, ]+$/.test(lesson58.text)).toBe(true);
    expect(lesson58.desc).toContain('jangkar');
    expect(lesson58.desc).toContain('D dan K');
    expect(lesson58.text).toContain('dc k,');
    expect(lesson58.text).toContain('dc,k k,cd');
    expect(lesson58.text).toContain('kaca, cuka, cuci,');
    expect(lesson58.text).toContain('kecap,');

    // Verifikasi penomoran global kartu 59: Practice: c & , (Pelajaran 3-8)
    const globalIdx59 = allLessons.findIndex((l) => l.id === '3-8');
    expect(globalIdx59 + 1).toBe(59);
    const lesson59 = lvl3.lessons[7]!;
    expect(lesson59.id).toBe('3-8');
    expect(lesson59.title).toBe('Practice: c & ,');
    expect(lesson59.keys).toContain('c');
    expect(lesson59.keys).toContain(',');
    expect(/^[qwertyuiopasdfghjkl;vmc, ]+$/.test(lesson59.text)).toBe(true);
    expect(lesson59.desc).toContain('tanda koma (,)');
    expect(lesson59.text).toContain('kaca, cuka, cuci, cocok, cepat,');
    expect(lesson59.text).toContain('cerah, cicak, kecap,');

    // Verifikasi penomoran global kartu 64: Keys x & . (Pelajaran 3-13)
    const globalIdx64 = allLessons.findIndex((l) => l.id === '3-13');
    expect(globalIdx64 + 1).toBe(64);
    const lesson64 = lvl3.lessons[12]!;
    expect(lesson64.id).toBe('3-13');
    expect(lesson64.title).toBe('Keys x & .');
    expect(lesson64.keys).toBe('x. ');
    expect(/^[x. ]+$/.test(lesson64.text)).toBe(true);
    expect(lesson64.desc).toContain('manis kiri');
    expect(lesson64.desc).toContain('manis kanan');
    expect(lesson64.desc).toContain('jangkar S');
    expect(lesson64.desc).toContain('jangkar L');

    // Verifikasi alur New Key Introduction progresif pada teks modul 64
    expect(lesson64.text).toContain('x . x .');
    expect(lesson64.text).toContain('xx ..');
    expect(lesson64.text).toContain('x. .x');
    expect(lesson64.text).toContain('x.x .x.');
    expect(lesson64.text).toContain('xxx ...');
    expect(lesson64.text).toContain('x.x. .x.x');

    // Verifikasi penugasan jari: x (1 - Manis Kiri) dan . (7 - Manis Kanan)
    expect(fingerMap['x']).toBe(1); // Manis kiri
    expect(fingerMap['.']).toBe(7); // Manis kanan
    expect(fingerNames[fingerMap['x']!]).toBe('Manis kiri');
    expect(fingerNames[fingerMap['.']!]).toBe('Manis kanan');

    // Verifikasi penomoran global kartu 65: Review: x & . (Pelajaran 3-14)
    const globalIdx65 = allLessons.findIndex((l) => l.id === '3-14');
    expect(globalIdx65 + 1).toBe(65);
    const lesson65 = lvl3.lessons[13]!;
    expect(lesson65.id).toBe('3-14');
    expect(lesson65.title).toBe('Review: x & .');
    expect(lesson65.keys).toContain('s');
    expect(lesson65.keys).toContain('x');
    expect(lesson65.keys).toContain('.');
    expect(lesson65.keys).toContain('l');
    expect(/^[qwertyuiopasdfghjkl;vmc,x. ]+$/.test(lesson65.text)).toBe(true);
    expect(lesson65.desc).toContain('jangkar S dan L');
    expect(lesson65.desc).toContain('tuts bawah X dan tanda titik (.)');

    // Verifikasi transisi jangkar dan integrasi kata berakhiran titik
    expect(lesson65.text).toContain('sx l.');
    expect(lesson65.text).toContain('xs .l');
    expect(lesson65.text).toContain('sx.l l.xs');
    expect(lesson65.text).toContain('taksi.');
    expect(lesson65.text).toContain('lux.');
    expect(lesson65.text).toContain('expo.');
    expect(lesson65.text).toContain('teks.');
    expect(lesson65.text).toContain('max.');
    expect(lesson65.text).toContain('fix.');
    expect(lesson65.text).toContain('six.');
    expect(lesson65.text).toContain('alex.');
    expect(lesson65.text).toContain('reflex.');

    // Verifikasi pemetaan jari jangkar & jangkau
    expect(fingerMap['s']).toBe(1); // Manis kiri
    expect(fingerMap['x']).toBe(1); // Manis kiri
    expect(fingerMap['l']).toBe(7); // Manis kanan
    expect(fingerMap['.']).toBe(7); // Manis kanan

    // Verifikasi penomoran global kartu 66: Practice: x & . (Pelajaran 3-15)
    const globalIdx66 = allLessons.findIndex((l) => l.id === '3-15');
    expect(globalIdx66 + 1).toBe(66);
    const lesson66 = lvl3.lessons[14]!;
    expect(lesson66.id).toBe('3-15');
    expect(lesson66.title).toBe('Practice: x & .');
    expect(lesson66.keys).toContain('x');
    expect(lesson66.keys).toContain('.');
    expect(/^[qwertyuiopasdfghjkl;vmc,x. ]+$/.test(lesson66.text)).toBe(true);
    expect(lesson66.desc).toContain('tuts X dan tanda titik (.)');

    // Verifikasi keberadaan kalimat bermakna dan penutupan kalimat tanda titik
    expect(lesson66.text).toContain('alex sewa taksi.');
    expect(lesson66.text).toContain('laju taksi cepat.');
    expect(lesson66.text).toContain('koki masak soto sedap.');
    expect(lesson66.text).toContain('kami siap expo.');
    expect(lesson66.text).toContain('teks expo sudah rapi.');
    expect(lesson66.text).toContain('alex ketik teks ekstra.');
    expect(lesson66.text).toContain('pakar uji gerak reflex.');
    expect(lesson66.text).toContain('hasil kerja fix rapi.');
    expect(lesson66.text).toContain('kita pasti sukses selalu.');

    // Verifikasi penomoran global kartu 69: Keys z & / (Pelajaran 3-18)
    const globalIdx69 = allLessons.findIndex((l) => l.id === '3-18');
    expect(globalIdx69 + 1).toBe(69);
    const lesson69 = lvl3.lessons[17]!;
    expect(lesson69.id).toBe('3-18');
    expect(lesson69.title).toBe('Keys z & /');
    expect(lesson69.keys).toBe('z/ ');
    expect(/^[z/ ]+$/.test(lesson69.text)).toBe(true);
    expect(lesson69.desc).toContain('kelingking kiri');
    expect(lesson69.desc).toContain('kelingking kanan');
    expect(lesson69.desc).toContain('jangkar A');
    expect(lesson69.desc).toContain('jangkar ;');

    // Verifikasi alur New Key Introduction progresif pada teks modul 69
    expect(lesson69.text).toContain('z / z /');
    expect(lesson69.text).toContain('zz //');
    expect(lesson69.text).toContain('z/ /z');
    expect(lesson69.text).toContain('z/z /z/');
    expect(lesson69.text).toContain('zzz ///');
    expect(lesson69.text).toContain('z/z/ /z/z');

    // Verifikasi penugasan jari: z (0 - Kelingking kiri) dan / (8 - Kelingking kanan)
    expect(fingerMap['z']).toBe(0); // Kelingking kiri
    expect(fingerMap['/']).toBe(8); // Kelingking kanan
    expect(fingerNames[fingerMap['z']!]).toBe('Kelingking kiri');
    expect(fingerNames[fingerMap['/']!]).toBe('Kelingking kanan');

    // Verifikasi penomoran global kartu 70: Review: z & / (Pelajaran 3-19)
    const globalIdx70 = allLessons.findIndex((l) => l.id === '3-19');
    expect(globalIdx70 + 1).toBe(70);
    const lesson70 = lvl3.lessons[18]!;
    expect(lesson70.id).toBe('3-19');
    expect(lesson70.title).toBe('Review: z & /');
    expect(lesson70.keys).toContain('a');
    expect(lesson70.keys).toContain('z');
    expect(lesson70.keys).toContain('/');
    expect(lesson70.keys).toContain(';');
    expect(/^[qwertyuiopasdfghjkl;vmc,x.z/ ]+$/.test(lesson70.text)).toBe(true);
    expect(lesson70.desc).toContain('jangkar A dan titik koma (;)');
    expect(lesson70.desc).toContain('tuts bawah Z dan garis miring (/)');

    // Verifikasi transisi jangkar dan integrasi kata-kata huruf Z dengan garis miring
    expect(lesson70.text).toContain('az ;/');
    expect(lesson70.text).toContain('za /;');
    expect(lesson70.text).toContain('az;/ /;za');
    expect(lesson70.text).toContain('zat /');
    expect(lesson70.text).toContain('gizi /');
    expect(lesson70.text).toContain('zakat /');
    expect(lesson70.text).toContain('lazim /');
    expect(lesson70.text).toContain('ijazah /');
    expect(lesson70.text).toContain('ziarah /');
    expect(lesson70.text).toContain('jazz /');
    expect(lesson70.text).toContain('plaza /');
    expect(lesson70.text).toContain('zero /');

    // Verifikasi pemetaan jari jangkar & jangkau
    expect(fingerMap['a']).toBe(0); // Kelingking kiri
    expect(fingerMap['z']).toBe(0); // Kelingking kiri
    expect(fingerMap[';']).toBe(8); // Kelingking kanan
    expect(fingerMap['/']).toBe(8); // Kelingking kanan

    // Verifikasi penomoran global kartu 71: Practice: z & / (Pelajaran 3-20)
    const globalIdx71 = allLessons.findIndex((l) => l.id === '3-20');
    expect(globalIdx71 + 1).toBe(71);
    const lesson71 = lvl3.lessons[19]!;
    expect(lesson71.id).toBe('3-20');
    expect(lesson71.title).toBe('Practice: z & /');
    expect(lesson71.keys).toContain('z');
    expect(lesson71.keys).toContain('/');
    expect(/^[qwertyuiopasdfghjkl;vmc,x.z/ ]+$/.test(lesson71.text)).toBe(true);
    expect(lesson71.desc).toContain('tuts Z');
    expect(lesson71.desc).toContain('garis miring');

    // Verifikasi pasangan alternatif garis miring dan frasa kata huruf Z
    expect(lesson71.text).toContain('ya/tidak');
    expect(lesson71.text).toContain('kopi/teh');
    expect(lesson71.text).toContain('pagi/sore');
    expect(lesson71.text).toContain('putra/putri');
    expect(lesson71.text).toContain('luar/dalam');
    expect(lesson71.text).toContain('setuju/tolak');
    expect(lesson71.text).toContain('zat cair');
    expect(lesson71.text).toContain('gizi cukup');
    expect(lesson71.text).toContain('ijazah resmi');
    expect(lesson71.text).toContain('ziarah suci');
    expect(lesson71.text).toContain('zamrud khatulistiwa');
    expect(lesson71.text).toContain('plaza megah');
    expect(lesson71.text).toContain('titik zero');
    expect(lesson71.text).toContain('irama jazz');

    // Verifikasi penomoran global kartu 75: Keys b & n (Pelajaran 3-24)
    const globalIdx75 = allLessons.findIndex((l) => l.id === '3-24');
    expect(globalIdx75 + 1).toBe(75);
    const lesson75 = lvl3.lessons[23]!;
    expect(lesson75.id).toBe('3-24');
    expect(lesson75.title).toBe('Keys b & n');
    expect(lesson75.keys).toBe('bn ');
    expect(/^[bn ]+$/.test(lesson75.text)).toBe(true);
    expect(lesson75.desc).toContain('telunjuk kiri');
    expect(lesson75.desc).toContain('telunjuk kanan');
    expect(lesson75.desc).toContain('jangkar F');
    expect(lesson75.desc).toContain('jangkar J');

    // Verifikasi alur New Key Introduction progresif pada teks modul 75
    expect(lesson75.text).toContain('b n b n');
    expect(lesson75.text).toContain('bb nn');
    expect(lesson75.text).toContain('bn nb');
    expect(lesson75.text).toContain('bnb nbn');
    expect(lesson75.text).toContain('bbb nnn');
    expect(lesson75.text).toContain('bnbn nbnb');

    // Verifikasi penugasan jari: b (3 - Telunjuk kiri) dan n (5 - Telunjuk kanan)
    expect(fingerMap['b']).toBe(3); // Telunjuk kiri
    expect(fingerMap['n']).toBe(5); // Telunjuk kanan
    expect(fingerNames[fingerMap['b']!]).toBe('Telunjuk kiri');
    expect(fingerNames[fingerMap['n']!]).toBe('Telunjuk kanan');

    // Verifikasi penomoran global kartu 76: Review: b & n (Pelajaran 3-25)
    const globalIdx76 = allLessons.findIndex((l) => l.id === '3-25');
    expect(globalIdx76 + 1).toBe(76);
    const lesson76 = lvl3.lessons[24]!;
    expect(lesson76.id).toBe('3-25');
    expect(lesson76.title).toBe('Review: b & n');
    expect(lesson76.keys).toContain('f');
    expect(lesson76.keys).toContain('b');
    expect(lesson76.keys).toContain('n');
    expect(lesson76.keys).toContain('j');
    expect(/^[a-z ]+$/i.test(lesson76.text)).toBe(true);
    expect(lesson76.desc).toContain('jangkar bertonjolan F dan J');
    expect(lesson76.desc).toContain('bawah tengah B dan N');

    // Verifikasi transisi jangkar dan integrasi kata-kata huruf B & N
    expect(lesson76.text).toContain('fb jn');
    expect(lesson76.text).toContain('bf nj');
    expect(lesson76.text).toContain('fbnj jnfb');
    expect(lesson76.text).toContain('ban');
    expect(lesson76.text).toContain('nabi');
    expect(lesson76.text).toContain('bina');
    expect(lesson76.text).toContain('nusa');
    expect(lesson76.text).toContain('bani');
    expect(lesson76.text).toContain('laba');
    expect(lesson76.text).toContain('bumi');
    expect(lesson76.text).toContain('aman');
    expect(lesson76.text).toContain('nama');
    expect(lesson76.text).toContain('budi');
    expect(lesson76.text).toContain('benih');
    expect(lesson76.text).toContain('sabun');

    // Verifikasi pemetaan jari jangkar & jangkau
    expect(fingerMap['f']).toBe(3); // Telunjuk kiri
    expect(fingerMap['b']).toBe(3); // Telunjuk kiri
    expect(fingerMap['j']).toBe(5); // Telunjuk kanan
    expect(fingerMap['n']).toBe(5); // Telunjuk kanan

    // Verifikasi penomoran global kartu 77: Practice: b & n (Pelajaran 3-26)
    const globalIdx77 = allLessons.findIndex((l) => l.id === '3-26');
    expect(globalIdx77 + 1).toBe(77);
    const lesson77 = lvl3.lessons[25]!;
    expect(lesson77.id).toBe('3-26');
    expect(lesson77.title).toBe('Practice: b & n');
    expect(lesson77.keys).toContain('b');
    expect(lesson77.keys).toContain('n');
    expect(/^[a-z. ]+$/i.test(lesson77.text)).toBe(true);
    expect(lesson77.desc).toContain('tuts B');
    expect(lesson77.desc).toContain('tuts N');
    expect(lesson77.desc).toContain('seluruh huruf alfabet yang telah dikuasai');

    // Verifikasi integrasi kata dan kalimat penuh bahasa Indonesia dengan tuts B & N
    expect(lesson77.text).toContain('budi bawa buku baru.');
    expect(lesson77.text).toContain('nina makan nanas manis.');
    expect(lesson77.text).toContain('bina bangsa nan jaya.');
    expect(lesson77.text).toContain('bunga mekar di kebun asri.');
    expect(lesson77.text).toContain('benih padi subur menghijau.');
    expect(lesson77.text).toContain('badan bugar dan batin tenang.');
    expect(lesson77.text).toContain('bulan bersinar di malam sunyi.');
    expect(lesson77.text).toContain('kita belajar tekun dan benar.');

    // Verifikasi pemetaan jari: b (3 - Telunjuk kiri) dan n (5 - Telunjuk kanan)
    expect(fingerMap['b']).toBe(3);
    expect(fingerMap['n']).toBe(5);

    // Verifikasi penomoran global kartu 88: Dynamic Practice (Pelajaran 3-37)
    const globalIdx88 = allLessons.findIndex((l) => l.id === '3-37');
    expect(globalIdx88 + 1).toBe(88);
    const lesson88 = lvl3.lessons[36]!;
    expect(lesson88.id).toBe('3-37');
    expect(lesson88.title).toBe('Dynamic Practice');

    const titles = lvl3.lessons.map((l) => l.title);
    expect(titles[0]).toBe('Keys v & m'); // 52
    expect(titles[1]).toBe('Review: v & m'); // 53
    expect(titles[2]).toBe('Practice: v & m'); // 54
    expect(titles[3]).toBe('Travel R Index'); // 55
    expect(titles[4]).toBe('Travel L Index'); // 56
    expect(titles[5]).toBe('Keys c & ,'); // 57
    expect(titles[6]).toBe('Review: c & ,'); // 58
    expect(titles[7]).toBe('Practice: c & ,'); // 59
    expect(titles[8]).toBe('Travel R Middle'); // 60
    expect(titles[9]).toBe('Travel L Middle'); // 61
    expect(titles[10]).toBe('Play: vmc,'); // 62
    expect(titles[11]).toBe('History of QWERTY'); // 63
    expect(titles[12]).toBe('Keys x & .'); // 64
    expect(titles[13]).toBe('Review: x & .'); // 65
    expect(titles[14]).toBe('Practice: x & .'); // 66
    expect(titles[15]).toBe('Travel R Ring'); // 67
    expect(titles[16]).toBe('Travel L Ring'); // 68
    expect(titles[17]).toBe('Keys z & /'); // 69
    expect(titles[18]).toBe('Review: z & /'); // 70
    expect(titles[19]).toBe('Practice: z & /'); // 71
    expect(titles[20]).toBe('Travel R Pinky'); // 72
    expect(titles[21]).toBe('Travel L Pinky'); // 73
    expect(titles[22]).toBe('Play: Bottom Row'); // 74
    expect(titles[23]).toBe('Keys b & n'); // 75
    expect(titles[24]).toBe('Review: b & n'); // 76
    expect(titles[25]).toBe('Practice: b & n'); // 77
    expect(titles[26]).toBe('Take a Break Get Active'); // 78
    expect(titles[27]).toBe('Bottom Row: L Hand'); // 79
    expect(titles[28]).toBe('Bottom Row: R Hand'); // 80
    expect(titles[29]).toBe('Practice Bottom Row'); // 81
    expect(titles[30]).toBe('Play: Bottom Row'); // 82
    expect(titles[31]).toBe('Play: Bottom Row'); // 83
    expect(titles[32]).toBe('Travel R All'); // 84
    expect(titles[33]).toBe('Travel L All'); // 85
    expect(titles[34]).toBe('One Small Space, One Giant Leap'); // 86
    expect(titles[35]).toBe('Practice: Tab'); // 87
    expect(titles[36]).toBe('Dynamic Practice'); // 88
  });

  it('Level 4 mencakup alfabet lengkap, pola sering dipakai, kata, kalimat, dan mode tanpa melihat keyboard', () => {
    const lvl4 = curriculum[3]!;
    expect(lvl4.title).toBe('Kombinasi Seluruh Huruf');
    expect(lvl4.lessons.some((l) => l.blind === true)).toBe(true);

    // Verifikasi pemutakhiran Basic Level 1 (nomor 89 hingga 126)
    expect(lvl4.lessons.length).toBe(38);

    const allLessons = curriculum.flatMap((c) => c.lessons);
    const globalIdx89 = allLessons.findIndex((l) => l.id === '4-1');
    expect(globalIdx89 + 1).toBe(89);
    expect(lvl4.lessons[0]!.title).toBe('Using Ten Fingers');

    const globalIdx126 = allLessons.findIndex((l) => l.id === '4-38');
    expect(globalIdx126 + 1).toBe(126);
    expect(lvl4.lessons[37]!.title).toBe('Dynamic Practice');

    // Verifikasi kriteria kelulusan Level 4: Akurasi >= 90%, Kecepatan >= 10 WPM
    expect(defaultPassCriteria[4]!.minAccuracy).toBe(90);
    expect(defaultPassCriteria[4]!.minWpm).toBe(10);

    // Verifikasi beberapa judul kartu kunci pada Basic Level 1
    const titles = lvl4.lessons.map((l) => l.title);
    expect(titles[0]).toBe('Using Ten Fingers'); // 89
    expect(titles[1]).toBe('Increase Speed'); // 90
    expect(titles[2]).toBe('Practice'); // 91
    expect(titles[3]).toBe("Don't Look Down"); // 92
    expect(titles[4]).toBe('Practice R Hand'); // 93
    expect(titles[5]).toBe('Play: Words'); // 94
    expect(titles[6]).toBe('Staring at Screen'); // 95
    expect(titles[7]).toBe('Take Breaks'); // 96
    expect(titles[8]).toBe('Look Away'); // 97
    expect(titles[9]).toBe('Active Breaks'); // 98
    expect(titles[10]).toBe('Practice L Hand'); // 99
    expect(titles[11]).toBe('Play: Numbers'); // 100
    expect(titles[12]).toBe('Muscle Memory'); // 101
    expect(titles[13]).toBe('Good Posture'); // 102
    expect(titles[14]).toBe('Adjust Your Screen'); // 103
    expect(titles[15]).toBe('Trust Yourself'); // 104
    expect(titles[16]).toBe('Practice R Hand'); // 105
    expect(titles[17]).toBe('Play: Words'); // 106
    expect(titles[18]).toBe('Brain Power'); // 107
    expect(titles[19]).toBe('Repeat Lessons'); // 108
    expect(titles[20]).toBe('Never Stop'); // 109
    expect(titles[21]).toBe('No Peeking'); // 110
    expect(titles[22]).toBe('Practice L Hand'); // 111
    expect(titles[23]).toBe('Play: Words'); // 112
    expect(titles[24]).toBe('Home Row'); // 113
    expect(titles[25]).toBe('Moving Forward'); // 114
    expect(titles[26]).toBe('Type Correctly'); // 115
    expect(titles[27]).toBe('Train Your Muscles'); // 116
    expect(titles[28]).toBe('Practice R Hand'); // 117
    expect(titles[29]).toBe('Play: Words'); // 118
    expect(titles[30]).toBe('Virtual Guide'); // 119
    expect(titles[31]).toBe('Bumps on J & F'); // 120
    expect(titles[32]).toBe('Become a Pro'); // 121
    expect(titles[33]).toBe('The Shift Key'); // 122
    expect(titles[34]).toBe('Practice L Hand'); // 123
    expect(titles[35]).toBe('Play: Words'); // 124
    expect(titles[36]).toBe('Fastest Typist in the World'); // 125
    expect(titles[37]).toBe('Dynamic Practice'); // 126

    // Verifikasi mendalam kartu 89 (Pelajaran 4-1: Using Ten Fingers)
    const lesson89 = lvl4.lessons[0]!;
    expect(lesson89.id).toBe('4-1');
    expect(lesson89.title).toBe('Using Ten Fingers');
    expect(lesson89.desc).toContain('sepuluh jari aktif bekerja mandiri');
    expect(lesson89.desc).toContain('zona wilayah tuts masing-masing');
    expect(/^[a-z.,/; ]+$/i.test(lesson89.text)).toBe(true);

    // Verifikasi keberadaan pola 10 jari dan kalimat integrasi
    expect(lesson89.text).toContain('asdf jkl;');
    expect(lesson89.text).toContain('qaz p;/');
    expect(lesson89.text).toContain('wsx ol.');
    expect(lesson89.text).toContain('edc ik,');
    expect(lesson89.text).toContain('rfv ujm tgb yhn');
    expect(lesson89.text).toContain('fakta juri');
    expect(lesson89.text).toContain('cermat pulau');
    expect(lesson89.text).toContain('sepuluh jari secara teratur dan mandiri');

    // Verifikasi pemetaan lengkap kesepuluh jari
    expect(fingerMap['a']).toBe(0); // Kelingking kiri
    expect(fingerMap['s']).toBe(1); // Manis kiri
    expect(fingerMap['d']).toBe(2); // Tengah kiri
    expect(fingerMap['f']).toBe(3); // Telunjuk kiri
    expect(fingerMap[' ']).toBe(4); // Ibu jari
    expect(fingerMap['j']).toBe(5); // Telunjuk kanan
    expect(fingerMap['k']).toBe(6); // Tengah kanan
    expect(fingerMap['l']).toBe(7); // Manis kanan
    expect(fingerMap[';']).toBe(8); // Kelingking kanan
  });

  it('Level 5 mencakup Shift kiri, Shift kanan, kapital, tanda baca, Enter, dan Backspace', () => {
    const lvl5 = curriculum[4]!;
    expect(lvl5.title).toBe('Huruf Kapital dan Tanda Baca');
    const titles = lvl5.lessons.map((l) => l.title);
    expect(titles.some((t) => t.includes('Shift Kiri'))).toBe(true);
    expect(titles.some((t) => t.includes('Shift Kanan'))).toBe(true);
    expect(titles.some((t) => t.includes('Enter'))).toBe(true);
    expect(titles.some((t) => t.includes('Backspace'))).toBe(true);
  });

  it('Level 6 mencakup kata sehari-hari, paragraf pendek, cerita, dan teks profesional perkantoran', () => {
    const lvl6 = curriculum[5]!;
    expect(lvl6.title).toBe('Kata dan Kalimat');
    const titles = lvl6.lessons.map((l) => l.title);
    expect(titles.some((t) => t.includes('Profesional'))).toBe(true);
  });

  it('Level 7 mencakup baris angka, simbol umum, shift, dan angka/simbol pekerjaan', () => {
    const lvl7 = curriculum[6]!;
    expect(lvl7.title).toBe('Angka dan Simbol');
    expect(lvl7.lessons.some((l) => l.keys.includes('12345'))).toBe(true);
    expect(lvl7.lessons.some((l) => l.keys.includes('67890'))).toBe(true);
  });

  it('Level 8 mencakup tes 1 menit, 3 menit, 5 menit, akurasi, kecepatan, dan kombinasi kata/kalimat', () => {
    const lvl8 = curriculum[7]!;
    expect(lvl8.title).toBe('Latihan Kecepatan');
    const timeLimits = lvl8.lessons.map((l) => l.timeLimit).filter(Boolean);
    expect(timeLimits).toContain(60);
    expect(timeLimits).toContain(180);
    expect(timeLimits).toContain(300);
  });

  it('Level 9 mencakup ujian akhir komprehensif master touch typing', () => {
    const lvl9 = curriculum[8]!;
    expect(lvl9.title).toBe('Master Touch Typing');
    expect(lvl9.lessons.length).toBeGreaterThanOrEqual(3);
    expect(lvl9.lessons.every((l) => l.blind === true)).toBe(true);
  });
});

describe('Sistem Kelulusan & Kriteria Konfigurasi (Configurable Pass Criteria)', () => {
  it('Seluruh level dan menu pelajaran terbuka bebas untuk diakses kapan saja', () => {
    const allOpen = unlockedLevels([]);
    expect(allOpen.size).toBe(curriculum.length);
    curriculum.forEach((lv) => {
      expect(allOpen.has(lv.level)).toBe(true);
    });
  });

  it('Mendukung evaluasi kelulusan materi berdasarkan kriteria standar dan preset', () => {
    // Hasil: Akurasi 82%, WPM 5 pada materi 1-1
    // Di bawah standar default (min 90%), materi belum lulus
    expect(isPassed(createResult('1-1', 82, 5), defaultPassCriteria)).toBe(false);

    // Dengan kriteria kustom 'santai' (min 80%), materi lulus!
    const santaiCriteria = criteriaPresets.santai;
    expect(isPassed(createResult('1-1', 82, 5), santaiCriteria)).toBe(true);
  });

  it('Menyimpan dan memulihkan konfigurasi kriteria kelulusan', () => {
    const customConfig = {
      ...defaultPassCriteria,
      1: { minAccuracy: 75, minWpm: 0 },
      2: { minAccuracy: 80, minWpm: 2 },
    };
    savePassCriteria(customConfig);
    const loaded = loadPassCriteria();
    expect(loaded[1]!.minAccuracy).toBe(75);
    expect(loaded[2]!.minWpm).toBe(2);

    // Reset kembali ke default
    resetPassCriteria();
    const afterReset = loadPassCriteria();
    expect(afterReset[1]!.minAccuracy).toBe(defaultPassCriteria[1]!.minAccuracy);
  });
});

describe('Sistem Bintang Prestasi (Stars Calculation)', () => {
  it('Memberikan 3 bintang untuk akurasi >= 97% dan WPM >= 25', () => {
    expect(stars(98, 30)).toBe(3);
  });

  it('Memberikan 2 bintang untuk akurasi >= 92%', () => {
    expect(stars(94, 20)).toBe(2);
  });

  it('Memberikan 1 bintang untuk akurasi >= 80%', () => {
    expect(stars(85, 15)).toBe(1);
  });

  it('Memberikan 0 bintang untuk akurasi < 80%', () => {
    expect(stars(75, 40)).toBe(0);
  });
});

describe('Pemetaan Tombol Fisik & Shift (Key Mapping)', () => {
  it('Mendeteksi huruf kapital memerlukan tombol Shift', () => {
    expect(keyFor('A')).toEqual({ key: 'a', shift: true });
    expect(keyFor('B')).toEqual({ key: 'b', shift: true });
  });

  it('Mendeteksi huruf kecil tidak memerlukan Shift', () => {
    expect(keyFor('a')).toEqual({ key: 'a', shift: false });
    expect(keyFor('j')).toEqual({ key: 'j', shift: false });
  });

  it('Mendeteksi simbol Shift pada baris angka', () => {
    expect(keyFor('!')).toEqual({ key: '1', shift: true });
    expect(keyFor('@')).toEqual({ key: '2', shift: true });
    expect(keyFor('?')).toEqual({ key: '/', shift: true });
  });

  it('Mendeteksi tombol Enter dan Backspace secara tepat', () => {
    expect(keyFor('Backspace')).toEqual({ key: 'Backspace', shift: false });
    expect(keyFor('\n')).toEqual({ key: '\n', shift: false });
  });
});

describe('Pemetaan 10 Jari Standar Touch Typing (Finger Assignment)', () => {
  it('Memetakan tuts home row ke jari yang tepat', () => {
    expect(fingerMap['a']).toBe(0); // Kelingking kiri
    expect(fingerMap['s']).toBe(1); // Manis kiri
    expect(fingerMap['d']).toBe(2); // Tengah kiri
    expect(fingerMap['f']).toBe(3); // Telunjuk kiri
    expect(fingerMap[' ']).toBe(4); // Ibu jari
    expect(fingerMap['j']).toBe(5); // Telunjuk kanan
    expect(fingerMap['k']).toBe(6); // Tengah kanan
    expect(fingerMap['l']).toBe(7); // Manis kanan
    expect(fingerMap[';']).toBe(8); // Kelingking kanan
  });

  it('Telunjuk kiri bertugas pada tombol F dan kelompok tuts di sekitarnya (4, 5, R, T, F, G, V, B)', () => {
    const leftIndexKeys = '45rtfgvb'.split('');
    leftIndexKeys.forEach((char) => {
      expect(fingerMap[char]).toBe(3); // Telunjuk kiri
    });
  });

  it('Telunjuk kanan bertugas pada tombol J dan kelompok tuts di sekitarnya (6, 7, Y, U, H, J, N, M)', () => {
    const rightIndexKeys = '67yuhjnm'.split('');
    rightIndexKeys.forEach((char) => {
      expect(fingerMap[char]).toBe(5); // Telunjuk kanan
    });
  });

  it('Mengikuti prinsip Shift silang (huruf tangan kanan didukung Shift kiri, huruf tangan kiri didukung Shift kanan)', () => {
    // 'A' berada di tangan kiri (finger 0) -> butuh Shift kanan
    const keyA = keyFor('A');
    const fingerA = fingerMap[keyA.key]!;
    const shiftForA = fingerA >= 5 ? 'ShiftL' : 'ShiftR';
    expect(shiftForA).toBe('ShiftR');

    // 'J' berada di tangan kanan (finger 5) -> butuh Shift kiri
    const keyJ = keyFor('J');
    const fingerJ = fingerMap[keyJ.key]!;
    const shiftForJ = fingerJ >= 5 ? 'ShiftL' : 'ShiftR';
    expect(shiftForJ).toBe('ShiftL');
  });
});

describe('Cadangan Data Progres (JSON Export & Import)', () => {
  it('Mampu mengekspor struktur JSON yang valid', () => {
    const jsonStr = exportProgressAsJson();
    expect(typeof jsonStr).toBe('string');
    const parsed = JSON.parse(jsonStr);
    expect(parsed).toHaveProperty('version');
    expect(parsed).toHaveProperty('results');
    expect(parsed).toHaveProperty('criteria');
  });

  it('Mampu mengimpor kembali string JSON yang valid', () => {
    const testJson = JSON.stringify({
      version: '2.0',
      results: [createResult('1-1', 95, 15)],
      criteria: defaultPassCriteria,
    });
    expect(importProgressFromJson(testJson)).toBe(true);
  });

  it('Menolak string JSON yang rusak / tidak sesuai format', () => {
    expect(importProgressFromJson('bukan json valid')).toBe(false);
  });
});

describe('Aturan Mesin Latihan Mengetik (Typing Engine Rules)', () => {
  it('Menghitung akurasi dan WPM dengan formula standar tanpa menghitung ganda', () => {
    const totalKeystrokes = 100;
    const errors = 5;
    const accuracy = Math.round(((totalKeystrokes - errors) / totalKeystrokes) * 100);
    expect(accuracy).toBe(95);

    // 95 karakter benar dalam 60 detik (1 menit) = 19 WPM (1 kata = 5 karakter standar)
    const elapsedMinutes = 1;
    const correctCount = 95;
    const wpm = Math.round(correctCount / 5 / elapsedMinutes);
    expect(wpm).toBe(19);
  });

  it('Aturan penyelesaian: latihan teks tidak boleh selesai hanya karena waktu habis jika teks belum tuntas', () => {
    const textToType = 'Halo dunia!';
    const typedSoFar = 'Halo';
    const requireCompleteText = true;

    // Jika requireCompleteText = true dan typed belum mencapai text.length, latihan BELUM selesai
    const isCompleted = requireCompleteText ? typedSoFar.length >= textToType.length : true;
    expect(isCompleted).toBe(false);

    // Latihan baru selesai jika seluruh teks sudah diketik
    const fullyTyped = 'Halo dunia!';
    const isNowCompleted = requireCompleteText ? fullyTyped.length >= textToType.length : true;
    expect(isNowCompleted).toBe(true);
  });

  it('Aturan Backspace: mode koreksi ketat mewajibkan perbaikan error sebelum lanjut', () => {
    const expected = 'belajar';
    const currentTyped = 'bxl'; // 'x' adalah salah
    const strictCorrection = true;

    let firstWrong = -1;
    for (let i = 0; i < currentTyped.length; i++) {
      if (currentTyped[i] !== expected[i]) {
        firstWrong = i;
        break;
      }
    }
    expect(firstWrong).toBe(1); // salah pada index 1 ('x' bukan 'e')

    // Pada mode strict, tombol selanjutnya wajib Backspace
    const nextRequiredKey = firstWrong !== -1 && strictCorrection ? 'Backspace' : expected[currentTyped.length];
    expect(nextRequiredKey).toBe('Backspace');

    // Setelah Backspace menghapus karakter salah
    const correctedTyped = currentTyped.slice(0, 1); // kembali ke 'b'
    let newFirstWrong = -1;
    for (let i = 0; i < correctedTyped.length; i++) {
      if (correctedTyped[i] !== expected[i]) {
        newFirstWrong = i;
        break;
      }
    }
    expect(newFirstWrong).toBe(-1); // tidak ada salah lagi
    const nowRequiredKey = newFirstWrong !== -1 && strictCorrection ? 'Backspace' : expected[correctedTyped.length];
    expect(nowRequiredKey).toBe('e'); // sekarang boleh lanjut ketik 'e'
  });

  it('Mengabaikan tombol tidak relevan (Modifier, Tombol Fungsi, Navigasi)', () => {
    const ignoredKeys = [
      'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End',
      'PageUp', 'PageDown', 'Insert', 'Delete', 'Pause', 'PrintScreen', 'ContextMenu',
      'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
    ];

    // Simulasi filter input: setiap tombol di atas harus ditolak dan tidak mengubah typed
    const isIgnored = (key: string) => ignoredKeys.includes(key);
    ignoredKeys.forEach((key) => {
      expect(isIgnored(key)).toBe(true);
    });

    // Karakter valid tidak boleh diabaikan
    expect(isIgnored('a')).toBe(false);
    expect(isIgnored(' ')).toBe(false);
    expect(isIgnored('Backspace')).toBe(false);
  });

  it('Mencegah penghitungan ganda ketika tombol ditahan (repeat event filtering)', () => {
    // Fungsi simulasi filter event repeat
    const shouldProcessEvent = (e: { repeat: boolean; key: string }) => {
      if (e.repeat && e.key !== 'Backspace') return false;
      return true;
    };

    // Tombol biasa yang ditahan harus diabaikan setelah event pertama
    expect(shouldProcessEvent({ repeat: true, key: 'a' })).toBe(false);
    expect(shouldProcessEvent({ repeat: true, key: ' ' })).toBe(false);

    // Tombol biasa pertama kali ditekan harus diproses
    expect(shouldProcessEvent({ repeat: false, key: 'a' })).toBe(true);

    // Backspace yang ditahan diizinkan untuk kemudahan menghapus banyak karakter
    expect(shouldProcessEvent({ repeat: true, key: 'Backspace' })).toBe(true);
  });

  it('Tidak menghitung karakter yang sama dua kali meskipun terjadi koreksi Backspace berulang', () => {
    const targetText = 'program';
    // Simulasi: user ketik 'pro', salah ketik 'x', hapus dengan Backspace, lalu ketik 'g'
    let typed = 'pro';
    typed += 'x'; // 'prox'
    typed = typed.slice(0, -1); // 'pro'
    typed += 'g'; // 'prog'

    // Perhitungan karakter benar berbasis indeks unik
    const correctCount = typed
      .split('')
      .reduce((acc, char, idx) => (char === targetText[idx] ? acc + 1 : acc), 0);

    // Tepat 4 karakter benar (p, r, o, g) - tidak ada slot karakter yang dihitung ganda
    expect(correctCount).toBe(4);
    expect(typed).toBe('prog');
  });

  it('Mendukung durasi aktif yang mengecualikan waktu jeda (pause exclusion)', () => {
    let accumulatedMs = 0;
    let segmentStart = 1000;
    let now = 6000; // 5 detik berjalan

    // Jeda terjadi
    accumulatedMs += now - segmentStart;
    expect(accumulatedMs).toBe(5000); // 5 detik

    // Waktu berhenti selama 10 detik dijeda (tidak bertambah ke accumulatedMs)
    // Kemudian dilanjutkan
    segmentStart = 16000;
    now = 18000; // 2 detik lagi berjalan
    const totalActiveMs = accumulatedMs + (now - segmentStart);
    expect(totalActiveMs).toBe(7000); // Total 7 detik (bukan 17 detik)
  });
});

describe('Sistem Statistik dan Evaluasi (WPM, CPM, Akurasi, Prioritas, & Remedial Drill)', () => {
  it('Rumus WPM standar berbasis lima karakter per kata (WPM = (Karakter Benar / 5) / Menit)', () => {
    // 250 karakter benar dalam 2 menit = 50 kata standar = 25 WPM
    const wpm = calculateWpm(250, 2);
    expect(wpm).toBe(25);

    // 150 karakter benar dalam 1 menit = 30 WPM
    expect(calculateWpm(150, 1)).toBe(30);

    // Durasi sangat singkat / belum mulai menghasilkan 0
    expect(calculateWpm(10, 0)).toBe(0);
  });

  it('Rumus CPM dan hubungan WPM = CPM / 5 (Jangan menyamakan WPM dengan CPM)', () => {
    // 300 karakter benar dalam 1 menit = 300 CPM = 60 WPM
    const cpm = calculateCpm(300, 1);
    const wpm = calculateWpm(300, 1);
    expect(cpm).toBe(300);
    expect(wpm).toBe(60);
    expect(cpm / 5).toBe(wpm);
  });

  it('Hitung akurasi secara konsisten: Akurasi = ((Total Ketukan - Kesalahan) / Total Ketukan) * 100%', () => {
    // 100 ketukan, 0 kesalahan = 100%
    expect(calculateAccuracy(100, 0)).toBe(100);

    // 100 ketukan, 8 kesalahan = 92%
    expect(calculateAccuracy(100, 8)).toBe(92);

    // 50 ketukan, 5 kesalahan = 90%
    expect(calculateAccuracy(50, 5)).toBe(90);

    // 0 ketukan = 100% default
    expect(calculateAccuracy(0, 0)).toBe(100);
  });

  it('Prioritaskan akurasi terlebih dahulu: tidak mendorong pengguna mengetik terlalu cepat jika kesalahan masih tinggi', () => {
    // Akurasi 85% (di bawah 92%) harus memicu peringatan kritis dan canPushSpeed: false
    const evalLow = evaluateAccuracyPriority(85, 45);
    expect(evalLow.level).toBe('critical');
    expect(evalLow.canPushSpeed).toBe(false);
    expect(evalLow.title).toContain('Prioritaskan Akurasi');
    expect(evalLow.advice).toContain('Turunkan tempo');

    // Akurasi 93% (antara 92% dan 95%) fokus stabilisasi ritme, canPushSpeed: false
    const evalMedium = evaluateAccuracyPriority(93, 30);
    expect(evalMedium.level).toBe('good');
    expect(evalMedium.canPushSpeed).toBe(false);

    // Akurasi 98% (>= 96%) baru memberikan lampu hijau untuk meningkatkan tempo kecepatan
    const evalHigh = evaluateAccuracyPriority(98, 40);
    expect(evalHigh.level).toBe('master');
    expect(evalHigh.canPushSpeed).toBe(true);
    expect(evalHigh.title).toContain('Siap Tingkatkan Kecepatan');
  });

  it('Menghitung Rekor Pribadi (Personal Records) dan agregasi statistik kumulatif', () => {
    const dummyResults: Result[] = [
      { lessonId: '1-1', wpm: 20, cpm: 100, accuracy: 90, errors: 4, correctChars: 100, seconds: 60, date: 1000 },
      { lessonId: '1-2', wpm: 35, cpm: 175, accuracy: 96, errors: 2, correctChars: 175, seconds: 60, date: 2000 },
      { lessonId: '1-3', wpm: 28, cpm: 140, accuracy: 92, errors: 3, correctChars: 140, seconds: 60, date: 3000 },
    ];

    const records = getPersonalRecords(dummyResults);
    expect(records.bestWpm).toBe(35); // PB WPM tertinggi
    expect(records.bestAccuracy).toBe(96); // PB Akurasi tertinggi
    expect(records.totalSessions).toBe(3);
    expect(records.totalSeconds).toBe(180);
    expect(records.totalCorrectChars).toBe(415);
    expect(records.totalErrors).toBe(9);
    expect(records.avgWpm).toBe(28); // (20 + 35 + 28) / 3 = 27.67 -> 28
  });

  it('Mengagregasi tombol kelemahan (weak keys) dan mengurutkannya berdasarkan frekuensi kesalahan', () => {
    const dummyResults: Result[] = [
      { lessonId: '1-1', wpm: 20, accuracy: 90, errors: 3, date: 1, weakKeys: { e: 2, r: 1 } },
      { lessonId: '1-2', wpm: 25, accuracy: 92, errors: 4, date: 2, weakKeys: { e: 3, k: 2 } },
    ];

    const aggregated = getAggregatedWeakKeys(dummyResults);
    expect(aggregated[0]).toEqual({ key: 'e', count: 5 }); // 2 + 3 = 5
    expect(aggregated.some((w) => w.key === 'k' && w.count === 2)).toBe(true);
    expect(aggregated.some((w) => w.key === 'r' && w.count === 1)).toBe(true);
  });

  it('Membangkitkan materi latihan tambahan/remedial otomatis berdasarkan tombol lemah', () => {
    const weakKeys = ['e', 'r', 'k'];
    const drill = generateRemedialDrill(weakKeys);

    expect(drill.title).toContain('E, R, K');
    expect(drill.targetKeys).toEqual(['e', 'r', 'k']);
    expect(drill.text.length).toBeGreaterThan(20);

    // Teks harus mengandung huruf-huruf target yang ingin dilatih
    expect(drill.text.toLowerCase()).toContain('e');
    expect(drill.text.toLowerCase()).toContain('r');
    expect(drill.text.toLowerCase()).toContain('k');
  });

  describe('Home Row: Posisi Dasar Jari Tangan Specification', () => {
    it('Memvalidasi pemetaan posisi tuts Home Row tangan kiri: A (kelingking), S (manis), D (tengah), F (telunjuk)', () => {
      expect(fingerMap['a']).toBe(0); // Kelingking Kiri
      expect(fingerMap['s']).toBe(1); // Manis Kiri
      expect(fingerMap['d']).toBe(2); // Tengah Kiri
      expect(fingerMap['f']).toBe(3); // Telunjuk Kiri
    });

    it('Memvalidasi pemetaan posisi tuts Home Row tangan kanan: J (telunjuk), K (tengah), L (manis), ; (kelingking)', () => {
      expect(fingerMap['j']).toBe(5); // Telunjuk Kanan
      expect(fingerMap['k']).toBe(6); // Tengah Kanan
      expect(fingerMap['l']).toBe(7); // Manis Kanan
      expect(fingerMap[';']).toBe(8); // Kelingking Kanan
    });

    it('Memvalidasi tombol spasi untuk kedua ibu jari', () => {
      expect(fingerMap[' ']).toBe(4); // Ibu Jari
    });
  });

  describe('Modul 12: Keys a & ; (Alur New Key Introduction)', () => {
    const lvl1 = curriculum[0]!;
    const lesson12 = lvl1.lessons.find((l) => l.id === '1-12')!;
    const lesson13 = lvl1.lessons.find((l) => l.id === '1-13')!;
    const lesson14 = lvl1.lessons.find((l) => l.id === '1-14')!;

    it('Mendefinisikan modul 12 dengan judul "Keys a & ;" dan penugasan jari kelingking', () => {
      expect(lesson12.id).toBe('1-12');
      expect(lesson12.title).toBe('Keys a & ;');
      expect(lesson12.keys).toBe('a; ');
      expect(lesson12.desc).toContain('jari kelingking tangan kiri');
      expect(lesson12.desc).toContain('jari kelingking tangan kanan');
      expect(fingerMap['a']).toBe(0); // Kelingking kiri
      expect(fingerMap[';']).toBe(8); // Kelingking kanan
      expect(keyFor('a')).toEqual({ key: 'a', shift: false });
      expect(keyFor(';')).toEqual({ key: ';', shift: false });
    });

    it('Teks latihan modul 12 hanya berisi tuts baru a, ;, dan spasi untuk melatih memori otot', () => {
      expect(/^[a; ]+$/.test(lesson12.text)).toBe(true);
      expect(lesson12.text).toContain('a');
      expect(lesson12.text).toContain(';');
      expect(lesson12.text).toContain(' ');
      expect(lesson12.guide).toBe(true);
    });

    it('Kelanjutan modul terstruktur: 12 (Keys a & ;) -> 13 (Review: a & ;) -> 14 (First 8 Keys)', () => {
      expect(lesson13.id).toBe('1-13');
      expect(lesson13.title).toBe('Review: a & ;');
      expect(lesson13.keys).toContain('a;');

      expect(lesson14.id).toBe('1-14');
      expect(lesson14.title).toBe('First 8 Keys');
      expect(lesson14.keys).toContain('asdfjkl;');
    });
  });

  describe('Modul 13: Review: a & ; (Alur Review & Pemantapan Koordinasi)', () => {
    const lvl1 = curriculum[0]!;
    const lesson13 = lvl1.lessons.find((l) => l.id === '1-13')!;

    it('Mendefinisikan modul 13 dengan ulasan koordinasi 8 tuts Home Row', () => {
      expect(lesson13.id).toBe('1-13');
      expect(lesson13.title).toBe('Review: a & ;');
      expect(lesson13.desc).toContain('Ulasan tombol kelingking luar yang dipadukan dengan tuts home row lainnya');
      expect(lesson13.keys).toBe('a;sldkfj ');
      expect(lesson13.guide).toBe(true);
    });

    it('Teks latihan modul 13 menguji integrasi 8 tuts Home Row dengan kata dan pola ritmis terstruktur', () => {
      // Seluruh karakter dalam teks latihan harus berasal dari {a, s, d, f, j, k, l, ;, spasi}
      expect(/^[asdfjkl; ]+$/.test(lesson13.text)).toBe(true);
      expect(lesson13.text.length).toBeGreaterThan(60);

      // Menguji keberadaan tuts kelingking luar a dan ;
      expect(lesson13.text).toContain('a;');
      expect(lesson13.text).toContain(';a');
      expect(lesson13.text).toContain('asdf');
      expect(lesson13.text).toContain(';lkj');

      // Menguji keberadaan kata-kata bahasa Indonesia alami yang terbentuk dari 8 tuts Home Row
      expect(lesson13.text).toContain('ada');
      expect(lesson13.text).toContain('alas');
      expect(lesson13.text).toContain('lada');
      expect(lesson13.text).toContain('salak');
    });

    it('Memvalidasi penugasan jari seluruh 8 tuts pada modul 13', () => {
      // Tangan kiri
      expect(fingerMap['a']).toBe(0); // Kelingking
      expect(fingerMap['s']).toBe(1); // Manis
      expect(fingerMap['d']).toBe(2); // Tengah
      expect(fingerMap['f']).toBe(3); // Telunjuk
      // Tangan kanan
      expect(fingerMap['j']).toBe(5); // Telunjuk
      expect(fingerMap['k']).toBe(6); // Tengah
      expect(fingerMap['l']).toBe(7); // Manis
      expect(fingerMap[';']).toBe(8); // Kelingking
      // Spasi
      expect(fingerMap[' ']).toBe(4); // Ibu Jari
    });
  });

  describe('Modul 14: First 8 Keys (Integrasi Mengetik Kata Pertama)', () => {
    const lvl1 = curriculum[0]!;
    const lesson14 = lvl1.lessons.find((l) => l.id === '1-14')!;
    const lesson15 = lvl1.lessons.find((l) => l.id === '1-15')!;

    it('Mendefinisikan modul 14 dengan 8 tuts lengkap Home Row', () => {
      expect(lesson14.id).toBe('1-14');
      expect(lesson14.title).toBe('First 8 Keys');
      expect(lesson14.desc).toContain('Latihan integrasi lengkap 8 tombol utama home row: A S D F J K L ;');
      expect(lesson14.keys).toBe('asdfjkl; ');
      expect(lesson14.guide).toBe(true);
    });

    it('Teks latihan modul 14 hanya menggunakan karakter valid dari 8 tuts Home Row dan spasi', () => {
      expect(/^[asdfjkl; ]+$/.test(lesson14.text)).toBe(true);
      expect(lesson14.text.length).toBeGreaterThan(80);

      // Menguji keberadaan kata-kata utuh bahasa Indonesia berbasis 8 tombol Home Row
      expect(lesson14.text).toContain('ada');
      expect(lesson14.text).toContain('saja');
      expect(lesson14.text).toContain('jasa');
      expect(lesson14.text).toContain('lada');
      expect(lesson14.text).toContain('alas');
      expect(lesson14.text).toContain('kala');
      expect(lesson14.text).toContain('salak');
      expect(lesson14.text).toContain('jaksa');
      expect(lesson14.text).toContain('fasad');

      // Menguji penutupan dan pembukaan ritme 8 tuts
      expect(lesson14.text).toContain('asdf jkl;');
    });

    it('Kelanjutan modul terstruktur: 14 (First 8 Keys) -> 15 (Play: First 8 Keys)', () => {
      expect(lesson15.id).toBe('1-15');
      expect(lesson15.title).toBe('Play: First 8 Keys');
      expect(lesson15.keys).toContain('asdfjkl;');
    });
  });

  describe('Modul 17: Home Row: L Hand (Isolasi 4 Jari Tangan Kiri)', () => {
    const lvl1 = curriculum[0]!;
    const lesson17 = lvl1.lessons.find((l) => l.id === '1-17')!;
    const lesson18 = lvl1.lessons.find((l) => l.id === '1-18')!;

    it('Mendefinisikan modul 17 dengan isolasi tuts tangan kiri: asdf dan spasi', () => {
      expect(lesson17.id).toBe('1-17');
      expect(lesson17.title).toBe('Home Row: L Hand');
      expect(lesson17.desc).toContain('kelingking (A), manis (S), tengah (D), dan telunjuk (F)');
      expect(lesson17.keys).toBe('asdf ');
      expect(lesson17.guide).toBe(true);
    });

    it('Teks latihan modul 17 murni hanya menggunakan tuts tangan kiri {a, s, d, f} dan spasi', () => {
      expect(/^[asdf ]+$/.test(lesson17.text)).toBe(true);
      expect(lesson17.text.length).toBeGreaterThan(80);

      // Menguji keberadaan kata-kata murni tangan kiri
      expect(lesson17.text).toContain('ada');
      expect(lesson17.text).toContain('asa');
      expect(lesson17.text).toContain('dada');
      expect(lesson17.text).toContain('fasad');

      // Menguji pola roll tangan kiri
      expect(lesson17.text).toContain('asdf');
      expect(lesson17.text).toContain('fdsa');

      // Memastikan TIDAK ADA tuts tangan kanan (j, k, l, ;)
      expect(lesson17.text).not.toContain('j');
      expect(lesson17.text).not.toContain('k');
      expect(lesson17.text).not.toContain('l');
      expect(lesson17.text).not.toContain(';');
    });

    it('Memvalidasi penugasan 4 jari tangan kiri', () => {
      expect(fingerMap['a']).toBe(0); // Kelingking Kiri
      expect(fingerMap['s']).toBe(1); // Manis Kiri
      expect(fingerMap['d']).toBe(2); // Tengah Kiri
      expect(fingerMap['f']).toBe(3); // Telunjuk Kiri (Jangkar)
      expect(fingerNames[0]).toBe('Kelingking kiri');
      expect(fingerNames[1]).toBe('Manis kiri');
      expect(fingerNames[2]).toBe('Tengah kiri');
      expect(fingerNames[3]).toBe('Telunjuk kiri');
    });

    it('Kelanjutan modul terstruktur: 17 (Home Row: L Hand) -> 18 (Home Row: R Hand)', () => {
      expect(lesson18.id).toBe('1-18');
      expect(lesson18.title).toBe('Home Row: R Hand');
      expect(lesson18.keys).toContain('jkl;');
    });
  });

  describe('Modul 18: Home Row: R Hand (Isolasi 4 Jari Tangan Kanan)', () => {
    const lvl1 = curriculum[0]!;
    const lesson18 = lvl1.lessons.find((l) => l.id === '1-18')!;
    const lesson19 = lvl1.lessons.find((l) => l.id === '1-19')!;

    it('Mendefinisikan modul 18 dengan isolasi tuts tangan kanan: jkl; dan spasi', () => {
      expect(lesson18.id).toBe('1-18');
      expect(lesson18.title).toBe('Home Row: R Hand');
      expect(lesson18.desc).toContain('telunjuk (J), tengah (K), manis (L), dan kelingking (;)');
      expect(lesson18.keys).toBe('jkl; ');
      expect(lesson18.guide).toBe(true);
    });

    it('Teks latihan modul 18 murni hanya menggunakan tuts tangan kanan {j, k, l, ;} dan spasi', () => {
      expect(/^[jkl; ]+$/.test(lesson18.text)).toBe(true);
      expect(lesson18.text.length).toBeGreaterThan(80);

      // Menguji pola roll dan adjacent pairs tangan kanan
      expect(lesson18.text).toContain('jkl;');
      expect(lesson18.text).toContain(';lkj');
      expect(lesson18.text).toContain('jk kj');
      expect(lesson18.text).toContain('kl lk');
      expect(lesson18.text).toContain('l; ;l');

      // Memastikan TIDAK ADA tuts tangan kiri (a, s, d, f) maupun baris lain
      expect(lesson18.text).not.toContain('a');
      expect(lesson18.text).not.toContain('s');
      expect(lesson18.text).not.toContain('d');
      expect(lesson18.text).not.toContain('f');
      expect(lesson18.text).not.toContain('g');
      expect(lesson18.text).not.toContain('h');
    });

    it('Memvalidasi penugasan 4 jari tangan kanan dan ibu jari', () => {
      expect(fingerMap['j']).toBe(5); // Telunjuk Kanan (Jangkar)
      expect(fingerMap['k']).toBe(6); // Tengah Kanan
      expect(fingerMap['l']).toBe(7); // Manis Kanan
      expect(fingerMap[';']).toBe(8); // Kelingking Kanan
      expect(fingerMap[' ']).toBe(4); // Ibu Jari

      expect(fingerNames[5]).toBe('Telunjuk kanan');
      expect(fingerNames[6]).toBe('Tengah kanan');
      expect(fingerNames[7]).toBe('Manis kanan');
      expect(fingerNames[8]).toBe('Kelingking kanan');
      expect(fingerNames[4]).toBe('Ibu jari');
    });

    it('Kelanjutan modul terstruktur: 18 (Home Row: R Hand) -> 19 (Keys g & h)', () => {
      expect(lesson19.id).toBe('1-19');
      expect(lesson19.title).toBe('Keys g & h');
      expect(lesson19.keys).toContain('gh');
    });
  });

  describe('Modul 19: Keys g & h (New Key Introduction: Jangkau & Kembali)', () => {
    const lvl1 = curriculum[0]!;
    const lesson19 = lvl1.lessons.find((l) => l.id === '1-19')!;
    const lesson20 = lvl1.lessons.find((l) => l.id === '1-20')!;

    it('Mendefinisikan modul 19 dengan perkenalan tombol baru G & H', () => {
      expect(lesson19.id).toBe('1-19');
      expect(lesson19.title).toBe('Keys g & h');
      expect(lesson19.desc).toContain('telunjuk kiri ke G');
      expect(lesson19.desc).toContain('telunjuk kanan ke H');
      expect(lesson19.keys).toContain('gh');
      expect(lesson19.guide).toBe(true);
    });

    it('Teks latihan modul 19 murni hanya menggunakan tuts g, h, dan spasi', () => {
      expect(/^[gh ]+$/.test(lesson19.text)).toBe(true);
      expect(lesson19.text.length).toBeGreaterThan(80);

      // Menguji pola repetisi dan alternasi jangkauan telunjuk kiri & kanan
      expect(lesson19.text).toContain('g h');
      expect(lesson19.text).toContain('gg hh');
      expect(lesson19.text).toContain('gh hg');
      expect(lesson19.text).toContain('ghg hgh');
      expect(lesson19.text).toContain('ggg hhh');

      // Memastikan TIDAK ADA tuts home row lainnya pada tahap pengenalan awal G & H
      expect(lesson19.text).not.toContain('a');
      expect(lesson19.text).not.toContain('s');
      expect(lesson19.text).not.toContain('d');
      expect(lesson19.text).not.toContain('f');
      expect(lesson19.text).not.toContain('j');
      expect(lesson19.text).not.toContain('k');
      expect(lesson19.text).not.toContain('l');
      expect(lesson19.text).not.toContain(';');
    });

    it('Memvalidasi penugasan jari telunjuk untuk tuts G (3 - kiri) dan H (5 - kanan)', () => {
      expect(fingerMap['g']).toBe(3); // Telunjuk Kiri (Inward Reach dari F)
      expect(fingerMap['h']).toBe(5); // Telunjuk Kanan (Inward Reach dari J)
      expect(fingerNames[3]).toBe('Telunjuk kiri');
      expect(fingerNames[5]).toBe('Telunjuk kanan');
    });

    it('Kelanjutan modul terstruktur: 19 (Keys g & h) -> 20 (Review: g & h)', () => {
      expect(lesson20.id).toBe('1-20');
      expect(lesson20.title).toBe('Review: g & h');
      expect(lesson20.keys).toContain('fghj');
    });
  });

  describe('Menu Game & Game Bubbles (Kurikulum 10 Jari & Storage Skor)', () => {
    it('Katalog Game mencakup lengkap 9 game (5 eksisting + Cat Chase, Pattern Parrot, Word Bubbles, Space Typer)', () => {
      const titles = GAME_CATALOG.map((g) => g.title);
      expect(titles).toEqual([
        'Rain',
        'Whack-a-Key',
        'Letter Garden',
        'Rhythm Keys',
        'Bubbles',
        'Cat Chase',
        'Pattern Parrot',
        'Word Bubbles',
        'Space Typer',
      ]);

      const bubblesCard = GAME_CATALOG.find((g) => g.id === 'bubbles')!;
      expect(bubblesCard.playable).toBe(true);
      expect(bubblesCard.subtitle).toBe('Letters & Words · Adaptive focus & touch typing');
      expect(bubblesCard.thumbnail).toBe('/images/games/bubbles.jpg');

      const catCard = GAME_CATALOG.find((g) => g.id === 'cat-chase')!;
      expect(catCard.subtitle).toBe('Letters · Speed-based key matching');
      expect(catCard.thumbnail).toBe('/images/games/cat-chase.jpg');

      const parrotCard = GAME_CATALOG.find((g) => g.id === 'pattern-parrot')!;
      expect(parrotCard.subtitle).toBe('Memory · Memory and pattern recall');
      expect(parrotCard.thumbnail).toBe('/images/games/pattern-parrot.jpg');

      const wordBubblesCard = GAME_CATALOG.find((g) => g.id === 'word-bubbles')!;
      expect(wordBubblesCard.subtitle).toBe('Words · Pop the word bubbles');
      expect(wordBubblesCard.thumbnail).toBe('/images/games/word-bubbles.jpg');

      const spaceCard = GAME_CATALOG.find((g) => g.id === 'space-typer')!;
      expect(spaceCard.subtitle).toBe('Words · Blast the asteroids');
      expect(spaceCard.thumbnail).toBe('/images/games/space-typer.jpg');
    });

    it('Bubbles memiliki tepat 5 level bertahap sesuai kurikulum 10 jari dan durasi 90 detik / 5 HP', () => {
      expect(BUBBLES_DURATION_SECONDS).toBe(90);
      expect(BUBBLES_MAX_HP).toBe(5);
      expect(BUBBLES_LEVELS).toHaveLength(5);

      expect(BUBBLES_LEVELS[0]!.items).toEqual(['f', 'j', 'k', 'd']);
      expect(BUBBLES_LEVELS[0]!.spawnXRange).toEqual([30, 70]); // Zona fokus tengah F, J, K, D

      expect(BUBBLES_LEVELS[1]!.items).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);
      expect(BUBBLES_LEVELS[2]!.items).toEqual(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
      expect(BUBBLES_LEVELS[3]!.items).toEqual(['z', 'x', 'c', 'v', 'b', 'n', 'm']);
      expect(BUBBLES_LEVELS[4]!.mode).toBe('words');

      // Semua kata pendek level 5 sepanjang 3-5 huruf alfabet kecil
      for (const word of BUBBLES_INDONESIAN_WORDS) {
        expect(word.length).toBeGreaterThanOrEqual(3);
        expect(word.length).toBeLessThanOrEqual(5);
        expect(/^[a-z]+$/.test(word)).toBe(true);
      }
    });

    it('Menyimpan dan memperbarui skor terbaik game di storage hanya jika lebih tinggi', () => {
      resetGameScores();
      expect(getGameBestScore('bubbles')).toBeNull();
      expect(loadGameScores()).toEqual({});

      const res1 = saveGameScore('bubbles', 120, { wpm: 25, accuracy: 95, level: 1 });
      expect(res1.isNewBest).toBe(true);
      expect(res1.bestScore).toBe(120);
      expect(getGameBestScore('bubbles')).toBe(120);

      // Skor lebih rendah tidak menimpa rekor terbaik
      const res2 = saveGameScore('bubbles', 80, { wpm: 20, accuracy: 90, level: 1 });
      expect(res2.isNewBest).toBe(false);
      expect(res2.bestScore).toBe(120);
      expect(getGameBestScore('bubbles')).toBe(120);

      // Skor lebih tinggi memperbarui rekor terbaik
      const res3 = saveGameScore('bubbles', 240, { wpm: 32, accuracy: 98, level: 2 });
      expect(res3.isNewBest).toBe(true);
      expect(res3.bestScore).toBe(240);
      expect(getGameBestScore('bubbles')).toBe(240);

      resetGameScores();
    });

    it('Seluruh 9 game di katalog berstatus playable = true, mendukung buildFocusedWordPool, level presets & bank kata 3-6 huruf', () => {
      expect(GAME_CATALOG.every((g) => g.playable)).toBe(true);
      expect(GAME_CATALOG.every((g) => g.focusTag === 'Fokus: F, J, K, D')).toBe(true);
      const focused = buildFocusedWordPool(['z', 'b']);
      expect(focused.length).toBeGreaterThanOrEqual(4);
      expect(focused.every((w) => w.includes('z') || w.includes('b'))).toBe(true);

      expect(FJKD_DEFAULT_KEYS).toEqual(['f', 'j', 'k', 'd']);
      expect(FJKD_DRILL_WORDS.length).toBeGreaterThanOrEqual(20);
      expect(FJKD_DRILL_WORDS.every((w) => /^[fjkd]{2,4}$/.test(w))).toBe(true);

      const lesson08 = curriculum[0]!.lessons.find((l) => l.id === '1-8')!;
      expect(lesson08.title).toContain('F, J, K, D');
      expect(/^[fjkd ]+$/.test(lesson08.text)).toBe(true);
      expect(/^[fjkd ]+$/.test(lesson08.keys)).toBe(true);

      expect(KEY_ROW_LEVEL_PRESETS).toHaveLength(5);
      expect(KEY_ROW_LEVEL_PRESETS[0]!.keys).toEqual(['f', 'j', 'k', 'd']);
      expect(GAME_WORDS_ID_SHORT.every((w) => w.length >= 3 && w.length <= 6)).toBe(true);
      expect(GAME_WORDS_EN_SHORT.every((w) => w.length >= 3 && w.length <= 6)).toBe(true);

      resetGameScores();
      saveGameScore('cat-chase', 350);
      saveGameScore('pattern-parrot', 420);
      saveGameScore('word-bubbles', 510);
      saveGameScore('space-typer', 640);
      expect(getGameBestScore('cat-chase')).toBe(350);
      expect(getGameBestScore('pattern-parrot')).toBe(420);
      expect(getGameBestScore('word-bubbles')).toBe(510);
      expect(getGameBestScore('space-typer')).toBe(640);
      resetGameScores();
    });

    it('Rain memiliki 4 level kurikulum bertahap dengan bank kata valid sesuai baris keyboard', () => {
      expect(RAIN_LEVELS).toHaveLength(4);

      // Level 1: Fokus Latihan 08 {f, j, k, d}, 2-4 huruf
      const l1 = RAIN_LEVELS[0]!;
      expect(l1.wordsId.length).toBeGreaterThanOrEqual(20);
      for (const w of l1.wordsId) {
        expect(w.length).toBeGreaterThanOrEqual(2);
        expect(w.length).toBeLessThanOrEqual(4);
        expect(/^[fjkd]+$/.test(w)).toBe(true);
      }

      // Level 2: Home + Top Row murni, 3-5 huruf
      const l2 = RAIN_LEVELS[1]!;
      for (const w of l2.wordsId) {
        expect(w.length).toBeGreaterThanOrEqual(3);
        expect(w.length).toBeLessThanOrEqual(5);
        expect(/^[asdfghjklqwertyuiop]+$/.test(w)).toBe(true);
      }

      // Level 3: Semua Huruf Mudah, 3-5 huruf (ID & EN)
      const l3 = RAIN_LEVELS[2]!;
      expect(l3.wordsEn?.length).toBeGreaterThanOrEqual(15);
      for (const w of [...l3.wordsId, ...(l3.wordsEn ?? [])]) {
        expect(w.length).toBeGreaterThanOrEqual(3);
        expect(w.length).toBeLessThanOrEqual(5);
        expect(/^[a-z]+$/.test(w)).toBe(true);
      }

      // Level 4: Cepat & Panjang, 5-8 huruf (ID & EN)
      const l4 = RAIN_LEVELS[3]!;
      expect(l4.wordsEn?.length).toBeGreaterThanOrEqual(10);
      for (const w of [...l4.wordsId, ...(l4.wordsEn ?? [])]) {
        expect(w.length).toBeGreaterThanOrEqual(5);
        expect(w.length).toBeLessThanOrEqual(8);
        expect(/^[a-z]+$/.test(w)).toBe(true);
      }

      resetGameScores();
      saveGameScore('rain', 180, { wpm: 35, accuracy: 96, level: 2 });
      expect(getGameBestScore('rain')).toBe(180);
      resetGameScores();
    });

    it('Whack-a-Key memiliki preset Ganti Tombol (default F J K D) dan 3 tingkat kesulitan (Easy/Medium/Hard)', () => {
      expect(WHACK_KEY_PRESETS).toHaveLength(5);
      expect(WHACK_KEY_PRESETS[0]!.keys).toEqual(['f', 'j', 'k', 'd']);
      expect(WHACK_KEY_PRESETS[1]!.keys).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);
      expect(WHACK_KEY_PRESETS[2]!.keys).toEqual(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
      expect(WHACK_KEY_PRESETS[3]!.keys).toEqual(['z', 'x', 'c', 'v', 'b', 'n', 'm']);
      expect(WHACK_KEY_PRESETS[4]!.keys).toHaveLength(26);

      expect(WHACK_DIFFICULTIES).toHaveLength(3);
      expect(WHACK_DIFFICULTIES.map((d) => d.id)).toEqual(['easy', 'medium', 'hard']);
      expect(WHACK_DIFFICULTIES[0]!.stayDurationMs).toBeGreaterThan(
        WHACK_DIFFICULTIES[1]!.stayDurationMs
      );
      expect(WHACK_DIFFICULTIES[1]!.stayDurationMs).toBeGreaterThan(
        WHACK_DIFFICULTIES[2]!.stayDurationMs
      );

      resetGameScores();
      saveGameScore('whack-a-key', 275, { wpm: 38, accuracy: 97 });
      expect(getGameBestScore('whack-a-key')).toBe(275);
      resetGameScores();
    });

    it('Letter Garden memiliki preset Ganti Tombol (default F J K D) dan 3 tingkat kesulitan fokus akurasi', () => {
      expect(LETTER_GARDEN_KEY_PRESETS).toHaveLength(5);
      expect(LETTER_GARDEN_KEY_PRESETS[0]!.keys).toEqual(['f', 'j', 'k', 'd']);
      expect(LETTER_GARDEN_KEY_PRESETS[1]!.keys).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);
      expect(LETTER_GARDEN_KEY_PRESETS[2]!.keys).toEqual(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
      expect(LETTER_GARDEN_KEY_PRESETS[3]!.keys).toEqual(['z', 'x', 'c', 'v', 'b', 'n', 'm']);
      expect(LETTER_GARDEN_KEY_PRESETS[4]!.keys).toHaveLength(26);

      expect(LETTER_GARDEN_DIFFICULTIES).toHaveLength(3);
      expect(LETTER_GARDEN_DIFFICULTIES.map((d) => d.id)).toEqual(['easy', 'medium', 'hard']);
      expect(LETTER_GARDEN_DIFFICULTIES[0]!.guidedSequential).toBe(true);
      expect(LETTER_GARDEN_DIFFICULTIES[0]!.stepsToBloom).toBe(2);
      expect(LETTER_GARDEN_DIFFICULTIES[1]!.potCount).toBe(3);
      expect(LETTER_GARDEN_DIFFICULTIES[1]!.stepsToBloom).toBe(3);
      expect(LETTER_GARDEN_DIFFICULTIES[2]!.potCount).toBe(5);
      expect(LETTER_GARDEN_DIFFICULTIES[2]!.wiltOnTypo).toBe(true);

      resetGameScores();
      saveGameScore('letter-garden', 320, { wpm: 24, accuracy: 99 });
      expect(getGameBestScore('letter-garden')).toBe(320);
      resetGameScores();
    });

    it('Rhythm Keys memiliki preset Ganti Tombol (default F J K D) dan 3 tingkat tempo BPM', () => {
      expect(RHYTHM_KEY_PRESETS).toHaveLength(5);
      expect(RHYTHM_KEY_PRESETS[0]!.keys).toEqual(['f', 'j', 'k', 'd']);
      expect(RHYTHM_KEY_PRESETS[1]!.keys).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);
      expect(RHYTHM_KEY_PRESETS[2]!.keys).toEqual(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
      expect(RHYTHM_KEY_PRESETS[3]!.keys).toEqual(['z', 'x', 'c', 'v', 'b', 'n', 'm']);
      expect(RHYTHM_KEY_PRESETS[4]!.keys).toHaveLength(26);

      expect(RHYTHM_DIFFICULTIES).toHaveLength(3);
      expect(RHYTHM_DIFFICULTIES.map((d) => d.id)).toEqual(['easy', 'medium', 'hard']);
      expect(RHYTHM_DIFFICULTIES[0]!.bpm).toBeLessThan(RHYTHM_DIFFICULTIES[1]!.bpm);
      expect(RHYTHM_DIFFICULTIES[1]!.bpm).toBeLessThan(RHYTHM_DIFFICULTIES[2]!.bpm);
      expect(RHYTHM_DIFFICULTIES[0]!.travelTimeSec).toBeGreaterThan(
        RHYTHM_DIFFICULTIES[2]!.travelTimeSec
      );

      resetGameScores();
      saveGameScore('rhythm-keys', 410, { wpm: 42, accuracy: 95 });
      expect(getGameBestScore('rhythm-keys')).toBe(410);
      resetGameScores();
    });

    it('Cat Chase memiliki preset Ganti Tombol (default F J K D) dan 3 tingkat kesulitan memantul', () => {
      expect(CAT_CHASE_KEY_PRESETS).toHaveLength(5);
      expect(CAT_CHASE_KEY_PRESETS[0]!.keys).toEqual(['f', 'j', 'k', 'd']);
      expect(CAT_CHASE_KEY_PRESETS[1]!.keys).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);
      expect(CAT_CHASE_KEY_PRESETS[2]!.keys).toEqual(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
      expect(CAT_CHASE_KEY_PRESETS[3]!.keys).toEqual(['z', 'x', 'c', 'v', 'b', 'n', 'm']);
      expect(CAT_CHASE_KEY_PRESETS[4]!.keys).toHaveLength(26);

      expect(CAT_CHASE_DIFFICULTIES).toHaveLength(3);
      expect(CAT_CHASE_DIFFICULTIES.map((d) => d.id)).toEqual(['easy', 'medium', 'hard']);
      expect(CAT_CHASE_DIFFICULTIES.map((d) => d.maxBalls)).toEqual([1, 2, 3]);
      expect(CAT_CHASE_DIFFICULTIES[0]!.ballLimitMs).toBeGreaterThan(
        CAT_CHASE_DIFFICULTIES[2]!.ballLimitMs
      );

      resetGameScores();
      saveGameScore('cat-chase', 355, { wpm: 46, accuracy: 96 });
      expect(getGameBestScore('cat-chase')).toBe(355);
      resetGameScores();
    });

    it('Word Bubbles memiliki 3 tingkat kesulitan (Easy/Medium/Hard), bank kata ID & EN memadai, dan skor localStorage', () => {
      expect(WORD_BUBBLES_DIFFICULTIES).toHaveLength(3);
      expect(WORD_BUBBLES_DIFFICULTIES.map((d) => d.id)).toEqual(['easy', 'medium', 'hard']);
      expect(WORD_BUBBLES_DIFFICULTIES[0]!.baseSpeed).toBeLessThan(
        WORD_BUBBLES_DIFFICULTIES[2]!.baseSpeed
      );

      for (const diff of WORD_BUBBLES_DIFFICULTIES) {
        const idCount = WORD_BUBBLES_WORDS_ID.filter(
          (w) => w.length >= diff.minWordLen && w.length <= diff.maxWordLen
        ).length;
        const enCount = WORD_BUBBLES_WORDS_EN.filter(
          (w) => w.length >= diff.minWordLen && w.length <= diff.maxWordLen
        ).length;
        expect(idCount).toBeGreaterThanOrEqual(15);
        expect(enCount).toBeGreaterThanOrEqual(15);
      }

      resetGameScores();
      saveGameScore('word-bubbles', 480, { wpm: 44, accuracy: 97 });
      expect(getGameBestScore('word-bubbles')).toBe(480);
      resetGameScores();
    });

    it('Pattern Parrot memiliki preset Ganti Tombol (default F J K D), 3 tingkat kesulitan, 3 nyawa, dan skor localStorage', () => {
      expect(PARROT_MAX_HP).toBe(3);
      expect(PARROT_KEY_PRESETS).toHaveLength(5);
      expect(PARROT_KEY_PRESETS[0]!.keys).toEqual(['f', 'j', 'k', 'd']);
      expect(PARROT_KEY_PRESETS[1]!.keys).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);
      expect(PARROT_KEY_PRESETS[2]!.keys).toEqual(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
      expect(PARROT_KEY_PRESETS[3]!.keys).toEqual(['z', 'x', 'c', 'v', 'b', 'n', 'm']);
      expect(PARROT_KEY_PRESETS[4]!.keys).toHaveLength(26);

      expect(PARROT_DIFFICULTIES).toHaveLength(3);
      expect(PARROT_DIFFICULTIES.map((d) => d.id)).toEqual(['easy', 'medium', 'hard']);
      expect(PARROT_DIFFICULTIES[0]!.stepDelayMs).toBeGreaterThan(
        PARROT_DIFFICULTIES[2]!.stepDelayMs
      );
      expect(PARROT_DIFFICULTIES[0]!.allowEasyHint).toBe(true);
      expect(PARROT_DIFFICULTIES[2]!.recallTimeLimitMs).toBe(10000);

      resetGameScores();
      saveGameScore('pattern-parrot', 375, { wpm: 32, accuracy: 98 });
      expect(getGameBestScore('pattern-parrot')).toBe(375);
      resetGameScores();
    });

    it('Space Typer memiliki 3 tingkat kesulitan (Easy/Medium/Hard), eskalasi wave, dan skor localStorage', () => {
      expect(SPACE_TYPER_DIFFICULTIES).toHaveLength(3);
      expect(SPACE_TYPER_DIFFICULTIES.map((d) => d.id)).toEqual(['easy', 'medium', 'hard']);
      expect(SPACE_TYPER_DIFFICULTIES[0]!.baseSpeed).toBeLessThan(
        SPACE_TYPER_DIFFICULTIES[2]!.baseSpeed
      );
      expect(SPACE_TYPER_DIFFICULTIES[0]!.waveSpeedBonus).toBeLessThan(
        SPACE_TYPER_DIFFICULTIES[2]!.waveSpeedBonus
      );
      expect(SPACE_TYPER_DIFFICULTIES[0]!.maxActive).toBe(4);
      expect(SPACE_TYPER_DIFFICULTIES[2]!.maxActive).toBe(6);

      resetGameScores();
      saveGameScore('space-typer', 540, { wpm: 50, accuracy: 98 });
      expect(getGameBestScore('space-typer')).toBe(540);
      resetGameScores();
    });
  });

  describe('Pelacakan Weak Keys & Mesin Rekomendasi Game Otomatis', () => {
    it('Mencatat errorCount dan totalPresses per tombol serta mengurutkan 3 weak keys teratas', () => {
      resetKeyStats();
      recordKeyPress('f', false);
      recordKeyPress('f', false);
      recordKeyPress('f', true);
      recordKeyPress('j', false);
      recordKeyPress('j', false);
      recordKeyPress('j', false);
      recordKeyPress('a', false);
      recordKeyPress('k', true);

      const stats = loadKeyStats();
      expect(stats['f']).toEqual({ errorCount: 2, totalPresses: 3 });
      expect(stats['j']).toEqual({ errorCount: 3, totalPresses: 3 });
      expect(stats['k']).toEqual({ errorCount: 0, totalPresses: 1 });

      const top3 = getTopWeakKeys(3);
      expect(top3.map((w) => w.key)).toEqual(['j', 'f', 'a']);
      expect(top3[0]!.errorRate).toBe(100);
      resetKeyStats();
    });

    it('Merekomendasikan Bubbles untuk tombol Home Row lemah dan menyusun CTA spesifik', () => {
      const recHome = analyzeGameRecommendation([
        { key: 'f', errorCount: 4, totalPresses: 10, errorRate: 40 },
        { key: 'j', errorCount: 3, totalPresses: 10, errorRate: 30 },
        { key: 'd', errorCount: 2, totalPresses: 10, errorRate: 20 },
      ]);
      expect(recHome).not.toBeNull();
      expect(recHome!.gameId).toBe('bubbles');
      expect(recHome!.badgeLabel).toBe('Direkomendasikan Untukmu');
      expect(recHome!.ctaLabel).toBe('Latih Tombol [F, J, D] Sekarang');

      const recTopBottom = analyzeGameRecommendation([
        { key: 'q', errorCount: 2, totalPresses: 8, errorRate: 25 },
        { key: 'z', errorCount: 2, totalPresses: 8, errorRate: 25 },
      ]);
      expect(recTopBottom!.gameId).toBe('letter-garden');

      const recRain = analyzeGameRecommendation([
        { key: 'q', errorCount: 4, totalPresses: 10, errorRate: 40 },
        { key: 'w', errorCount: 3, totalPresses: 10, errorRate: 30 },
        { key: 'z', errorCount: 3, totalPresses: 10, errorRate: 30 },
      ]);
      expect(recRain!.gameId).toBe('rain');
    });
  });

  describe('Gamifikasi Harian: Daily Streak, XP Harian, & 8 Lencana', () => {
    it('Memiliki tepat 8 definisi lencana pencapaian dan target XP harian 150', () => {
      expect(BADGE_DEFINITIONS).toHaveLength(8);
      expect(DAILY_XP_TARGET).toBe(150);
    });

    it('Menghitung Daily Streak, XP Harian, dan membuka seluruh lencana saat syarat terpenuhi', () => {
      resetGamificationState();

      // Hari 1: selesai 1 modul belajar akurasi 98% & 42 WPM
      const day1 = recordActivityProgress({
        source: 'lesson',
        lessonId: '1-1',
        xpEarned: 50,
        wpm: 42,
        accuracy: 98,
        todayOverride: '2026-12-01',
      });
      expect(day1.state.streakDays).toBe(1);
      expect(day1.state.dailyXp).toBe(50);
      expect(day1.newlyUnlocked.map((b) => b.id)).toEqual(
        expect.arrayContaining(['langkah-pertama', 'akurasi-98', 'kecepatan-40-wpm'])
      );

      // Hari 2..7 beruntun + main ke-5 game + combo 30x Bubbles + Speed Test
      recordActivityProgress({ source: 'game', gameId: 'bubbles', bubblesCombo: 32, bubblesLevel: 1, xpEarned: 40, wpm: 30, accuracy: 95, todayOverride: '2026-12-02' });
      recordActivityProgress({ source: 'game', gameId: 'rain', xpEarned: 30, wpm: 30, accuracy: 92, todayOverride: '2026-12-03' });
      recordActivityProgress({ source: 'game', gameId: 'whack-a-key', xpEarned: 30, wpm: 30, accuracy: 92, todayOverride: '2026-12-04' });
      recordActivityProgress({ source: 'game', gameId: 'letter-garden', xpEarned: 30, wpm: 30, accuracy: 92, todayOverride: '2026-12-05' });
      recordActivityProgress({ source: 'game', gameId: 'rhythm-keys', xpEarned: 30, wpm: 30, accuracy: 92, todayOverride: '2026-12-06' });
      const day7 = recordActivityProgress({
        source: 'speedtest',
        xpEarned: 60,
        wpm: 45,
        accuracy: 96,
        todayOverride: '2026-12-07',
      });

      expect(day7.state.streakDays).toBe(7);
      expect(day7.state.unlockedBadges.length).toBe(8);
      expect(loadGamificationState('2026-12-07').streakDays).toBe(7);

      // Jika hari ke-8 & ke-9 terlewat, cek di hari ke-9 reset ke 0
      expect(loadGamificationState('2026-12-09').streakDays).toBe(0);
      resetGamificationState();
    });

    it('Bank paragraf Tes Kecepatan memiliki 6 teks Bahasa Indonesia terkurasi', () => {
      expect(testTexts.length).toBe(6);
      for (const t of testTexts) {
        expect(t.length).toBeGreaterThan(150);
      }
    });
  });

  describe('Alur Latihan 08 (/#/latihan/1-8) berformat Menu Game F, J, D, K', () => {
    it('parseKeysQueryParam dan isFjdkSubset memvalidasi query ?keys=fjdk dengan ketat', () => {
      expect(parseKeysQueryParam('fjdk')).toEqual(['f', 'j', 'd', 'k']);
      expect(parseKeysQueryParam('F, J, D, K')).toEqual(['f', 'j', 'd', 'k']);
      expect(parseKeysQueryParam('ffjjdk')).toEqual(['f', 'j', 'd', 'k']);
      expect(parseKeysQueryParam(null)).toEqual([]);

      expect(isFjdkSubset(['f', 'j', 'd', 'k'])).toBe(true);
      expect(isFjdkSubset(['f', 'j'])).toBe(true);
      expect(isFjdkSubset(['f', 'j', 'a'])).toBe(false);
      expect(isFjdkSubset([])).toBe(false);
    });

    it('FJKD_DRILL_WORDS hanya berisi pola 2-4 huruf dari himpunan {f, j, d, k}', () => {
      expect(FJKD_DRILL_WORDS.length).toBeGreaterThanOrEqual(20);
      for (const word of FJKD_DRILL_WORDS) {
        expect(word).toMatch(/^[fjdk]{2,4}$/);
      }
      expect(FJKD_DRILL_WORDS).toEqual(
        expect.arrayContaining(['ff', 'jj', 'dd', 'kk', 'fj', 'jd', 'dk', 'kf', 'fjd', 'jdk', 'dkf', 'fjdk'])
      );
    });

    it('Menyimpan progres kelulusan lessonId 1-8 ke localStorage setelah sesi game dari Latihan 08 selesai', () => {
      resetAllProgress();
      saveResult({
        lessonId: '1-8',
        wpm: 24,
        cpm: 120,
        accuracy: 96,
        errors: 1,
        correctChars: 119,
        keystrokes: 120,
        seconds: 45,
        date: 1797500000000,
      });
      const results = loadResults();
      const entry = results.find((r) => r.lessonId === '1-8');
      expect(entry).toBeDefined();
      expect(entry!.wpm).toBe(24);
      expect(entry!.accuracy).toBe(96);
      expect(isPassed(entry!)).toBe(true);
      resetAllProgress();
    });

    it('Standardisasi seluruh modul GAME (15, 23, 34, 38, 51, vmc,, Numbers) mengikuti pola 08 dengan kunci terkunci & pool kata murni', () => {
      const targetIds = ['1-8', '1-15', '1-23', '2-11', '2-15', '2-28', '3-11', '4-12'];
      for (const id of targetIds) {
        const lesson = allLessons.find((l) => l.id === id);
        expect(lesson).toBeDefined();
        const cfg = getPlayModuleConfig(lesson!);
        expect(cfg.keys.length).toBeGreaterThanOrEqual(4);

        // Round-trip query param encoding termasuk tanda koma & titik koma
        const encoded = encodeKeysQueryParam(cfg.keys);
        expect(parseKeysQueryParam(encoded)).toEqual(cfg.keys);

        // Pool kata terkunci 100% hanya memakai karakter milik modul tersebut
        const pool = buildLockedModuleWordPool(cfg.keys, 2, 5);
        expect(pool.length).toBeGreaterThanOrEqual(4);
        const allowed = new Set(cfg.keys);
        for (const word of pool) {
          for (const ch of word) {
            expect(allowed.has(ch)).toBe(true);
          }
        }
      }

      // Cek label & cakupan spesifik sesuai spesifikasi kurikulum
      expect(getPlayModuleConfig(allLessons.find((l) => l.id === '1-15')!).keys).toEqual([
        'a', 's', 'd', 'f', 'j', 'k', 'l', ';',
      ]);
      expect(getPlayModuleConfig(allLessons.find((l) => l.id === '2-11')!).keys).toEqual([
        'r', 'u', 'e', 'i',
      ]);
      expect(getPlayModuleConfig(allLessons.find((l) => l.id === '2-15')!).keys).toEqual([
        'r', 'u', 'e', 'i', 'w', 'o',
      ]);
      expect(getPlayModuleConfig(allLessons.find((l) => l.id === '2-28')!).keys).toEqual([
        'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p',
      ]);

      // Verifikasi penyimpanan progres untuk modul 15 (1-15), 34 (2-11), dan 51 (2-28)
      resetAllProgress();
      for (const id of ['1-15', '2-11', '2-28']) {
        saveResult({
          lessonId: id,
          wpm: 26,
          cpm: 130,
          accuracy: 97,
          errors: 1,
          correctChars: 99,
          keystrokes: 100,
          seconds: 40,
          date: Date.now(),
        });
      }
      const savedIds = loadResults().map((r) => r.lessonId);
      expect(savedIds).toEqual(expect.arrayContaining(['1-15', '2-11', '2-28']));
      resetAllProgress();
    });
  });

  describe('Redesign Halaman Belajar (/#/belajar): Filter Baris, Status Modul, & Bintang', () => {
    it('filterCurriculumLevels menyaring Home Row, Top Row, Bottom Row, dan Game Latihan dengan akurat', () => {
      expect(filterCurriculumLevels(curriculum, 'all').length).toBe(curriculum.length);

      const homeLevels = filterCurriculumLevels(curriculum, 'home-row');
      expect(homeLevels.map((l) => l.level)).toEqual([1]);

      const topLevels = filterCurriculumLevels(curriculum, 'top-row');
      expect(topLevels.map((l) => l.level)).toEqual([2]);

      const bottomLevels = filterCurriculumLevels(curriculum, 'bottom-row');
      expect(bottomLevels.map((l) => l.level)).toEqual([3]);

      const gameLevels = filterCurriculumLevels(curriculum, 'game');
      const allGameLessons = gameLevels.flatMap((l) => l.lessons);
      expect(allGameLessons.length).toBeGreaterThanOrEqual(5);
      expect(allGameLessons.some((l) => l.id === '1-8')).toBe(true);
    });

    it('extractFocusKeyTokens dan getLessonFingerBadges memetakan huruf fokus serta warna jari dengan benar', () => {
      const fjkdLesson = curriculum[0]!.lessons.find((l) => l.id === '1-8')!;
      expect(extractFocusKeyTokens(fjkdLesson)).toEqual(['f', 'j', 'k', 'd']);

      const badges = getLessonFingerBadges(fjkdLesson, 4);
      expect(badges.length).toBe(4);
      expect(badges.map((b) => b.fingerIndex)).toEqual([3, 5, 6, 2]);
      expect(badges[0]!.cssVar).toBe('var(--finger-3)');
      expect(badges.map((b) => b.shortLabel)).toEqual([
        'Telunjuk Kiri',
        'Telunjuk Kanan',
        'Tengah Kanan',
        'Tengah Kiri',
      ]);
    });

    it('getLessonVisualCategory dan getMotivationalCopy membedakan kategori modul dan pesan penyemangat', () => {
      const introLesson = curriculum[0]!.lessons.find((l) => l.id === '1-2')!;
      const reviewLesson = curriculum[0]!.lessons.find((l) => l.id === '1-4')!;
      const gameLesson = curriculum[0]!.lessons.find((l) => l.id === '1-8')!;

      expect(getLessonVisualCategory(introLesson)).toBe('intro');
      expect(getLessonVisualCategory(reviewLesson)).toBe('practice');
      expect(getLessonVisualCategory(gameLesson)).toBe('game');

      expect(getMotivationalCopy(0, 100, 0).headline).toContain('petualangan');
      expect(getMotivationalCopy(3, 100, 1).headline).toContain('1 modul lagi');
      expect(getMotivationalCopy(5, 100, 5).headline).toContain('Streak 5 hari');
      expect(getMotivationalCopy(100, 100, 2).headline).toContain('Juara');
    });

    it('Menghitung status modul, modul Lanjutkan Latihan, dan total bintang 1-3', () => {
      const all = curriculum.flatMap((l) => l.lessons);
      const passed = new Set<string>(['1-1', '1-2']);
      const attempted = new Set<string>(['1-1', '1-2', '1-3']);
      const next = findNextIncompleteLesson(curriculum, passed);

      expect(next?.id).toBe('1-3');
      expect(getLessonStatus('1-1', passed, attempted, next?.id ?? null)).toBe('completed');
      expect(getLessonStatus('1-3', passed, attempted, next?.id ?? null)).toBe('in_progress');
      expect(getLessonStatus('1-4', passed, attempted, next?.id ?? null)).toBe('ready');

      const starTotals = computeTotalEarnedStars(all, [
        createResult('1-1', 99, 45),
        createResult('1-2', 93, 15),
      ]);
      expect(starTotals.maxStars).toBe(all.length * 3);
      expect(starTotals.earnedStars).toBeGreaterThanOrEqual(2);
    });

    it('getLevelZoneTheme dan computeWindingMapLayout menghasilkan tema zona Level 1-4 dan kurva S berkelok valid tanpa overflow', () => {
      expect(getLevelZoneTheme(1).zoneId).toBe('meadow');
      expect(getLevelZoneTheme(2).zoneId).toBe('sky');
      expect(getLevelZoneTheme(3).zoneId).toBe('beach');
      expect(getLevelZoneTheme(4).zoneId).toBe('space');

      const layout = computeWindingMapLayout(23);
      expect(layout.nodes).toHaveLength(23);
      expect(layout.fullPathD).toContain('M ');
      expect(layout.fullPathD).toContain('C ');
      expect(layout.fullPathD).not.toContain('NaN');
      expect(layout.buildCompletedPathD(7)).toContain('C ');
      expect(layout.buildCompletedPathD(0)).toBe('');

      for (const n of layout.nodes) {
        expect(n.xPct).toBeGreaterThanOrEqual(20);
        expect(n.xPct).toBeLessThanOrEqual(80);
        expect(n.yPx).toBeGreaterThan(0);
        expect(n.yPx).toBeLessThan(layout.totalHeightPx);
      }

      // Verifikasi jembatan kurva S antarzona (Level 1 -> Level 2) dengan phaseOffset
      const zone1Layout = computeWindingMapLayout(5, { phaseOffset: 0, nextZoneFirstXPct: 50 });
      const zone2FirstXPct = 50 + 27 * Math.sin(5 * 1.12 - 0.55);
      const zone1WithExactBridge = computeWindingMapLayout(5, {
        phaseOffset: 0,
        nextZoneFirstXPct: zone2FirstXPct,
      });
      const zone2Layout = computeWindingMapLayout(4, {
        phaseOffset: 5,
        prevZoneLastXPct: zone1Layout.nodes[4]!.xPct,
      });
      expect(zone1WithExactBridge.exitPathD).toContain('M ');
      expect(zone1WithExactBridge.exitPathD).toContain('C ');
      expect(zone1WithExactBridge.exitPathD).not.toContain('NaN');
      expect(zone2Layout.entryPathD).toContain('M ');
      expect(zone2Layout.entryPathD).toContain('C ');
      expect(zone2Layout.entryPathD).not.toContain('NaN');
      expect(zone2Layout.nodes[0]!.xPct).toBeCloseTo(zone2FirstXPct, 5);
    });

    it('ZONE_MASCOT_SPECS dan COMPANION_ENCOURAGEMENTS menyediakan 3 maskot per zona Level 1-4 dengan pesan semangat', () => {
      const zones = ['meadow', 'sky', 'beach', 'space'] as const;
      for (const z of zones) {
        const mascots = ZONE_MASCOT_SPECS.filter((m) => m.zoneId === z);
        expect(mascots.length).toBeGreaterThanOrEqual(3);
        for (const m of mascots) {
          expect(m.name.length).toBeGreaterThan(2);
          expect(m.phrases.length).toBeGreaterThanOrEqual(2);
          expect(m.topPct).toBeGreaterThan(10);
          expect(m.topPct).toBeLessThan(90);
        }
      }
      expect(COMPANION_ENCOURAGEMENTS.length).toBeGreaterThanOrEqual(4);
    });

    it('computeStaggerDelayMs dan CLICK_SPARK_ANGLES menghasilkan jeda scroll-reveal berurutan dan 6 sudut spark merata', () => {
      expect(computeStaggerDelayMs(0)).toBe(0);
      expect(computeStaggerDelayMs(1)).toBe(45);
      expect(computeStaggerDelayMs(5)).toBe(225);
      expect(computeStaggerDelayMs(6)).toBe(0);
      expect(computeStaggerDelayMs(-2)).toBe(0);

      expect(CLICK_SPARK_ANGLES).toHaveLength(6);
      expect(CLICK_SPARK_ANGLES[0]).toBe(0);
      expect(CLICK_SPARK_ANGLES[5]).toBe(300);
    });
  });

  describe('Panduan Jari Keyboard 3D Latihan (/#/latihan/1-1)', () => {
    it('getFingerInstruction menghasilkan petunjuk jari ramah anak untuk F, J, Spasi, dan Shift', () => {
      const instF = getFingerInstruction('f');
      expect(instF.targetKeyId).toBe('f');
      expect(instF.fingerIndex).toBe(3);
      expect(instF.instructionText).toBe('Jari Telunjuk kiri → F');
      expect(instF.needShift).toBe(false);

      const instJ = getFingerInstruction('j');
      expect(instJ.targetKeyId).toBe('j');
      expect(instJ.fingerIndex).toBe(5);
      expect(instJ.instructionText).toBe('Jari Telunjuk kanan → J');

      const instSpace = getFingerInstruction(' ');
      expect(instSpace.targetKeyId).toBe(' ');
      expect(instSpace.fingerIndex).toBe(4);
      expect(instSpace.instructionText).toBe('Ibu Jari → Spasi');

      const instUpperF = getFingerInstruction('F');
      expect(instUpperF.needShift).toBe(true);
      expect(instUpperF.shiftSide).toBe('right');
      expect(instUpperF.instructionText).toContain('+ Shift Kanan');
    });

    it('resolveFingerSlotForKey dan FINGER_SLOT_SPECS memetakan 10 jari pada home row, baris atas, dan baris bawah', () => {
      expect(FINGER_SLOT_SPECS).toHaveLength(10);
      expect(FINGER_SLOT_SPECS.map((s) => s.homeKeyId)).toEqual([
        'a', 's', 'd', 'f', ' ', ' ', 'j', 'k', 'l', ';',
      ]);

      // Home row kiri & kanan
      expect(resolveFingerSlotForKey('a')).toBe('L0');
      expect(resolveFingerSlotForKey('d')).toBe('L2');
      expect(resolveFingerSlotForKey('f')).toBe('L3');
      expect(resolveFingerSlotForKey('j')).toBe('R5');
      expect(resolveFingerSlotForKey('k')).toBe('R6');
      expect(resolveFingerSlotForKey(';')).toBe('R8');

      // Baris atas & bawah & spasi & modifier
      expect(resolveFingerSlotForKey('r')).toBe('L3');
      expect(resolveFingerSlotForKey('u')).toBe('R5');
      expect(resolveFingerSlotForKey('z')).toBe('L0');
      expect(resolveFingerSlotForKey('/')).toBe('R8');
      expect(resolveFingerSlotForKey(' ')).toBe('R4');
      expect(resolveFingerSlotForKey('ShiftL')).toBe('L0');
      expect(resolveFingerSlotForKey('ShiftR')).toBe('R8');
    });

    it('buildProceduralHand membangun hierarki WristGroup -> PalmMesh -> 5 rantai jari (Proximal -> Middle -> Distal) beserta animasi jangkau & dispose()', () => {
      const leftHand = buildProceduralHand('left');
      const rightHand = buildProceduralHand('right');

      for (const hand of [leftHand, rightHand]) {
        expect(hand.wristGroup).toBe(hand.root);
        expect(hand.palmMesh).toBeDefined();
        expect(hand.fingerList).toHaveLength(5);
        expect(hand.palmMesh.material).toMatchObject({
          transparent: true,
          depthWrite: false,
        });

        for (const chain of ['pinky', 'ring', 'middle', 'index', 'thumb'] as const) {
          const rig = hand.fingers[chain];
          expect(rig.proximalGroup.parent).toBe(rig.basePivot);
          expect(rig.middleGroup.parent).toBe(rig.proximalGroup);
          expect(rig.distalGroup.parent).toBe(rig.middleGroup);
          expect(rig.nailMesh.parent).toBe(rig.distalGroup);
          expect(rig.material.opacity).toBeGreaterThanOrEqual(0.3);
          expect(rig.material.opacity).toBeLessThanOrEqual(0.65);
          expect(rig.outlineMaterial.opacity).toBeGreaterThan(0.7);
        }
      }

      const makeIdleTargets = (): Record<FingerChainName, FingerTargetInput> => ({
        pinky: {
          targetWorldX: -5.4, targetWorldY: 0.44, targetWorldZ: 0.04,
          homeWorldX: -5.4, homeWorldY: 0.44, homeWorldZ: 0.04,
          isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0,
        },
        ring: {
          targetWorldX: -4.37, targetWorldY: 0.44, targetWorldZ: 0.04,
          homeWorldX: -4.37, homeWorldY: 0.44, homeWorldZ: 0.04,
          isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0,
        },
        middle: {
          targetWorldX: -3.34, targetWorldY: 0.44, targetWorldZ: 0.04,
          homeWorldX: -3.34, homeWorldY: 0.44, homeWorldZ: 0.04,
          isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0,
        },
        index: {
          targetWorldX: -2.31, targetWorldY: 0.44, targetWorldZ: 0.04,
          homeWorldX: -2.31, homeWorldY: 0.44, homeWorldZ: 0.04,
          isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0,
        },
        thumb: {
          targetWorldX: -1.44, targetWorldY: 0.44, targetWorldZ: 2.1,
          homeWorldX: -1.44, homeWorldY: 0.44, homeWorldZ: 2.1,
          isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0,
        },
      });

      const baseIndexRotX = leftHand.fingers.index.proximalGroup.rotation.x;

      // Reach & tap top-row 'R' / 'T' with left index
      const reachTargets = makeIdleTargets();
      reachTargets.index.targetWorldX = -1.28;
      reachTargets.index.targetWorldZ = -0.99;
      reachTargets.index.isGuideTarget = true;
      reachTargets.index.isPressing = true;
      reachTargets.index.pressProgress = 0.5;

      for (let step = 0; step < 12; step++) {
        updateProceduralHandRig(leftHand, reachTargets, step * 0.016, 0.016);
      }

      expect(leftHand.fingers.index.proximalGroup.rotation.x).not.toBeCloseTo(baseIndexRotX, 3);
      expect(leftHand.fingers.index.basePivot.rotation.y).not.toBeCloseTo(leftHand.fingers.index.restYaw, 3);
      expect(leftHand.fingers.index.material.emissiveIntensity).toBeGreaterThan(0.1);

      // Verify 3D spring skeleton projection -> smooth human anatomical SVG paths (no NaN, monotonic left/right order)
      const cam = new THREE.PerspectiveCamera(36, 1280 / 460, 0.1, 100);
      cam.position.set(0, 12.0, 10.0);
      cam.lookAt(0, -0.05, 0.85);
      cam.updateMatrixWorld();

      leftHand.restWristPos.set(-3.95, 1.14, 2.14);
      leftHand.curWristPos.copy(leftHand.restWristPos);
      leftHand.fingers.index.reachTimer = 0;
      leftHand.fingers.index.reachKeyId = null;
      rightHand.restWristPos.set(2.42, 1.14, 2.14);
      rightHand.curWristPos.copy(rightHand.restWristPos);

      const leftHomeTargets = makeIdleTargets();
      const rightYTargets: Record<FingerChainName, FingerTargetInput> = {
        pinky: { targetWorldX: 3.87, targetWorldY: 0.44, targetWorldZ: 0.04, homeWorldX: 3.87, homeWorldY: 0.44, homeWorldZ: 0.04, isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0 },
        ring: { targetWorldX: 2.84, targetWorldY: 0.44, targetWorldZ: 0.04, homeWorldX: 2.84, homeWorldY: 0.44, homeWorldZ: 0.04, isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0 },
        middle: { targetWorldX: 1.81, targetWorldY: 0.44, targetWorldZ: 0.04, homeWorldX: 1.81, homeWorldY: 0.44, homeWorldZ: 0.04, isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0 },
        index: { targetWorldX: -0.25, targetWorldY: 0.44, targetWorldZ: -0.99, homeWorldX: 0.78, homeWorldY: 0.44, homeWorldZ: 0.04, isGuideTarget: true, isErrorShake: false, isPressing: true, pressProgress: 0.35 },
        thumb: { targetWorldX: -0.04, targetWorldY: 0.44, targetWorldZ: 2.1, homeWorldX: -0.04, homeWorldY: 0.44, homeWorldZ: 2.1, isGuideTarget: false, isErrorShake: false, isPressing: false, pressProgress: 0 },
      };

      for (let step = 0; step < 30; step++) {
        updateProceduralHandRig(leftHand, leftHomeTargets, step * 0.016, 0.016);
        updateProceduralHandRig(rightHand, rightYTargets, step * 0.016, 0.016);
      }

      const leftFrame = projectHandToScreen(leftHand, cam, 1280, 460, 58, 'index');
      const rightFrame = projectHandToScreen(rightHand, cam, 1280, 460, 58, 'index');

      // Non-crossing horizontal order: Left pinky < ring < middle < index < thumb; Right pinky > ring > middle > index > thumb
      expect(leftFrame.fingers[0].tip.x).toBeLessThan(leftFrame.fingers[1].tip.x);
      expect(leftFrame.fingers[1].tip.x).toBeLessThan(leftFrame.fingers[2].tip.x);
      expect(leftFrame.fingers[2].tip.x).toBeLessThan(leftFrame.fingers[3].tip.x);
      expect(leftFrame.fingers[3].tip.x).toBeLessThan(leftFrame.fingers[4].tip.x);

      expect(rightFrame.fingers[0].tip.x).toBeGreaterThan(rightFrame.fingers[1].tip.x);
      expect(rightFrame.fingers[1].tip.x).toBeGreaterThan(rightFrame.fingers[2].tip.x);
      expect(rightFrame.fingers[2].tip.x).toBeGreaterThan(rightFrame.fingers[3].tip.x);
      // When right index reaches across to 'Y', its knuckle base still stays strictly right of thumb base (no loop/twist)
      expect(rightFrame.fingers[3].base.x).toBeGreaterThan(rightFrame.fingers[4].base.x);

      for (const frame of [leftFrame, rightFrame]) {
        const svg = buildHumanHandSvgPaths(frame);
        expect(svg.silhouetteD).not.toContain('NaN');
        expect(svg.silhouetteD).not.toContain('Infinity');
        expect(svg.silhouetteD).not.toMatch(/\bA\b/);
        expect(svg.silhouetteD).toContain('C ');
        expect(svg.activeFingerD.length).toBeGreaterThan(40);
        expect(svg.detailsD.length).toBeGreaterThan(20);
      }

      expect(() => {
        leftHand.dispose();
        rightHand.dispose();
      }).not.toThrow();
    });
  });
});
