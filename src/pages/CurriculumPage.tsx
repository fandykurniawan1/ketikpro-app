import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Star,
  BookOpen,
  Sliders,
  Sparkles,
  Trophy,
  ChevronDown,
  ChevronUp,
  Gamepad2,
  ArrowRight,
  Flame,
  Zap,
  Target,
  Play,
  RotateCcw,
  Compass,
  Hand,
} from 'lucide-react';
import {
  curriculum,
  defaultPassCriteria,
  fingerMap,
} from '@/core/constants/curriculum';
import {
  CURRICULUM_FILTER_OPTIONS,
  computeTotalEarnedStars,
  extractFocusKeyTokens,
  filterCurriculumLevels,
  findNextIncompleteLesson,
  getLessonFingerBadges,
  getLessonStatus,
  getLessonVisualCategory,
  getMotivationalCopy,
  type CurriculumFilterId,
} from '@/core/engine/curriculumViewHelpers';
import { useUserProgress } from '@/hooks/useUserProgress';
import { useSound } from '@/hooks/useSound';
import {
  loadGamificationState,
  type GamificationState,
} from '@/core/storage/gamificationStorage';
import { LevelOneGuide } from '@/components/keyboard/LevelOneGuide';
import { LearnThreeBackground } from '@/components/curriculum/LearnThreeBackground';

const KetikCatMascot: React.FC = () => (
  <div
    className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 dark:from-amber-500/30 dark:to-orange-500/30 border-2 border-amber-300/80 shadow-sm"
    aria-hidden="true"
  >
    <svg viewBox="0 0 64 64" className="h-13 w-13 drop-shadow-xs animate-[bounce_3s_ease-in-out_infinite]">
      {/* Ears */}
      <polygon points="14,26 18,9 29,20" fill="#fb923c" stroke="#c2410c" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="50,26 46,9 35,20" fill="#fb923c" stroke="#c2410c" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="17,23 20,14 26,20" fill="#fed7aa" />
      <polygon points="47,23 44,14 38,20" fill="#fed7aa" />
      {/* Head */}
      <ellipse cx="32" cy="34" rx="20" ry="17" fill="#fdba74" stroke="#c2410c" strokeWidth="2" />
      {/* Tabby forehead stripes */}
      <path d="M29 19 L32 24 L35 19" fill="none" stroke="#ea580c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Happy eyes */}
      <circle cx="24" cy="33" r="3.2" fill="#1e293b" />
      <circle cx="40" cy="33" r="3.2" fill="#1e293b" />
      <circle cx="23" cy="31.8" r="1.1" fill="#ffffff" />
      <circle cx="39" cy="31.8" r="1.1" fill="#ffffff" />
      {/* Rosy cheeks */}
      <ellipse cx="18.5" cy="37.5" rx="3" ry="1.8" fill="#fb7185" opacity="0.65" />
      <ellipse cx="45.5" cy="37.5" rx="3" ry="1.8" fill="#fb7185" opacity="0.65" />
      {/* Nose & cheerful smile */}
      <polygon points="30,36 34,36 32,39" fill="#f43f5e" />
      <path d="M27 40.5 Q32 45 37 40.5" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
      {/* Cute mini paws */}
      <ellipse cx="22" cy="51" rx="5" ry="3.5" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.6" />
      <ellipse cx="42" cy="51" rx="5" ry="3.5" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.6" />
    </svg>
  </div>
);

export const CurriculumPage: React.FC = () => {
  const { results, passed, getBestStars, criteria } = useUserProgress();
  const { triggerBubblePopSound } = useSound();
  const [showLevelOneGuide, setShowLevelOneGuide] = useState(false);
  const [activeFilter, setActiveFilter] = useState<CurriculumFilterId>('all');
  const [gamification, setGamification] = useState<GamificationState>(() =>
    loadGamificationState()
  );

  // Refs for Three.js hover reactivity without re-mounting canvas
  const hoveredKeysRef = useRef<string[]>([]);
  const hoverPulseRef = useRef<number>(0);

  useEffect(() => {
    const syncGamification = () => setGamification(loadGamificationState());
    window.addEventListener('ketikpro-gamification-update', syncGamification);
    window.addEventListener('storage', syncGamification);
    return () => {
      window.removeEventListener('ketikpro-gamification-update', syncGamification);
      window.removeEventListener('storage', syncGamification);
    };
  }, []);

  const allLessons = useMemo(() => curriculum.flatMap((c) => c.lessons), []);
  const lessonIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    allLessons.forEach((l, i) => map.set(l.id, i));
    return map;
  }, [allLessons]);

  const attemptedSet = useMemo(
    () => new Set(results.map((r) => r.lessonId)),
    [results]
  );

  const completedCount = allLessons.filter((l) => passed.has(l.id)).length;
  const progressPercent =
    allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

  const { earnedStars, maxStars } = useMemo(
    () => computeTotalEarnedStars(allLessons, results),
    [allLessons, results]
  );

  const nextLesson = useMemo(
    () => findNextIncompleteLesson(curriculum, passed),
    [passed]
  );

  const filteredLevels = useMemo(
    () => filterCurriculumLevels(curriculum, activeFilter),
    [activeFilter]
  );

  const lastLevel = curriculum[curriculum.length - 1];
  const isMasterPassed = lastLevel
    ? lastLevel.lessons.every((l) => passed.has(l.id))
    : false;

  const activeFilterMeta =
    CURRICULUM_FILTER_OPTIONS.find((opt) => opt.id === activeFilter) ??
    CURRICULUM_FILTER_OPTIONS[0]!;

  const motivation = useMemo(
    () => getMotivationalCopy(completedCount, allLessons.length, gamification.streakDays),
    [completedCount, allLessons.length, gamification.streakDays]
  );

  const handleCardHover = (keys: string[]) => {
    hoveredKeysRef.current = keys;
    hoverPulseRef.current += 1;
  };

  const handleCardLeave = () => {
    hoveredKeysRef.current = [];
  };

  const playPopSfx = () => {
    triggerBubblePopSound(2);
  };

  return (
    <div className="relative min-h-[calc(100vh-8rem)] overflow-x-hidden">
      {/* Subtle 60 FPS Three.js Floating Keycaps & Confetti Backdrop */}
      <LearnThreeBackground
        hoveredKeysRef={hoveredKeysRef}
        hoverPulseRef={hoverPulseRef}
      />

      <div className="relative z-10 space-y-7 animate-in fade-in duration-300">
        {/* Cheerful Playful Hero Banner */}
        <section
          className="rounded-3xl border-2 border-b-[5px] border-orange-300/80 dark:border-orange-500/40 bg-gradient-to-br from-amber-50/95 via-orange-50/90 to-sky-50/90 dark:from-slate-900/90 dark:via-orange-950/35 dark:to-slate-900/90 backdrop-blur-xl p-5 sm:p-7 shadow-lg space-y-5"
          data-testid="learn-hero-banner"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/25 border border-amber-400/50 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-orange-700 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Petualangan Mengetik 10 Jari</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                Peta Belajar Mengetik 10 Jari
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Taklukkan misi demi misi dari tombol dasar{' '}
                <span className="font-mono font-bold text-primary">F &amp; J</span>,{' '}
                <span className="font-mono font-bold text-primary">D &amp; K</span>, hingga game seru agar jarimu makin lincah tanpa melihat keyboard!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {nextLesson && (
                <Link
                  to={`/latihan/${nextLesson.id}`}
                  onClick={playPopSfx}
                  data-testid="continue-learning-btn"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 border-b-4 border-orange-700 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-0 transition-all"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Lanjutkan Latihan</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <Link
                to="/pengaturan"
                onClick={playPopSfx}
                className="inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 border-border bg-card/90 hover:bg-muted px-4 py-2.5 text-xs font-bold text-foreground active:translate-y-0.5 active:border-b-2 transition-all shadow-2xs"
              >
                <Sliders className="h-4 w-4 text-primary" />
                <span>Atur Kriteria</span>
              </Link>
            </div>
          </div>

          {/* Mascot Encouragement + Overall Progress + Stars / XP / Streak */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch pt-1">
            {/* Mascot + Progress Bar */}
            <div className="lg:col-span-7 rounded-2xl border-2 border-amber-200/80 dark:border-amber-500/25 bg-white/80 dark:bg-card/80 backdrop-blur-md p-3.5 sm:p-4 flex flex-col sm:flex-row items-center gap-3.5 shadow-2xs">
              <KetikCatMascot />

              <div className="flex-1 w-full space-y-2">
                {/* Cheerful Mascot Speech Bubble */}
                <div className="rounded-xl bg-amber-100/80 dark:bg-amber-500/15 border border-amber-300/60 dark:border-amber-400/30 px-3 py-1.5 text-xs">
                  <span className="font-extrabold text-orange-800 dark:text-amber-200">
                    {motivation.headline}{' '}
                  </span>
                  <span className="text-orange-700/90 dark:text-amber-100/85 font-medium">
                    {motivation.subline}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-muted-foreground uppercase tracking-wider text-[11px]">
                      Progres Keseluruhan
                    </span>
                    <span className="font-mono text-foreground" data-testid="learn-progress-text">
                      {completedCount}/{allLessons.length} Modul ({progressPercent}%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-muted border border-amber-200/70 dark:border-border">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-500 transition-all duration-500"
                      style={{ width: `${Math.max(progressPercent, completedCount > 0 ? 5 : 0)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Adventure Stat Tiles */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border-2 border-b-4 border-amber-300/80 dark:border-amber-500/35 bg-white/85 dark:bg-card/85 backdrop-blur-md p-3 flex flex-col justify-center items-center text-center gap-1">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-400/20 text-amber-500">
                  <Star className="h-4.5 w-4.5 fill-amber-400 text-amber-500" />
                </span>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Bintang
                </div>
                <div className="font-mono text-sm sm:text-base font-black text-foreground">
                  {earnedStars}
                  <span className="text-[11px] font-semibold text-muted-foreground">/{maxStars}</span>
                </div>
              </div>

              <div className="rounded-2xl border-2 border-b-4 border-sky-300/80 dark:border-sky-500/35 bg-white/85 dark:bg-card/85 backdrop-blur-md p-3 flex flex-col justify-center items-center text-center gap-1">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-400/20 text-sky-600 dark:text-sky-400">
                  <Zap className="h-4.5 w-4.5" />
                </span>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Total XP
                </div>
                <div className="font-mono text-sm sm:text-base font-black text-foreground">
                  {gamification.totalXp}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-b-4 border-orange-300/80 dark:border-orange-500/35 bg-white/85 dark:bg-card/85 backdrop-blur-md p-3 flex flex-col justify-center items-center text-center gap-1">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-orange-400/20 text-orange-500">
                  <Flame className="h-4.5 w-4.5 fill-orange-500/85" />
                </span>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Streak
                </div>
                <div className="font-mono text-sm sm:text-base font-black text-foreground">
                  {gamification.streakDays} Hari
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Master Completion Celebration Banner */}
        {isMasterPassed && (
          <div className="rounded-3xl border-2 border-b-[5px] border-amber-400 bg-gradient-to-r from-amber-100/90 via-orange-50/90 to-emerald-100/90 dark:from-amber-950/60 dark:to-emerald-950/60 backdrop-blur-md p-6 shadow-md flex flex-col sm:flex-row items-center gap-5">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-400/25 text-amber-500 shrink-0">
              <Trophy className="h-8 w-8" />
            </div>
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-xs font-extrabold text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                <Sparkles className="h-3 w-3" />
                <span>Gelar Kehormatan</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                Selamat! Kamu Adalah Master Touch Typing
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Kamu telah menuntaskan seluruh {curriculum.length} level kurikulum 10 jari tanpa melihat keyboard. Terus asah kecepatanmu lewat Tes Kecepatan dan Menu Game!
              </p>
            </div>
          </div>
        )}

        {/* Tactile Filter Bar + Level 1 Guide Toggle */}
        <section className="space-y-3">
          <div className="rounded-2xl border-2 border-b-4 border-border/85 bg-card/85 backdrop-blur-md p-3.5 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter baris modul">
              {CURRICULUM_FILTER_OPTIONS.map((opt) => {
                const isActive = activeFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`filter-chip-${opt.id}`}
                    onClick={() => {
                      playPopSfx();
                      setActiveFilter(opt.id);
                    }}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-primary text-primary-foreground border-b-[3px] border-orange-700 shadow-sm -translate-y-0.5'
                        : 'border border-b-[3px] border-border bg-background/85 text-muted-foreground hover:text-foreground hover:bg-muted/80 active:translate-y-0.5 active:border-b'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Compass className="h-4 w-4 text-primary shrink-0" />
              <span className="font-bold text-foreground">{activeFilterMeta.label}:</span>
              <span>{activeFilterMeta.desc}</span>
            </div>
          </div>

          {/* Collapsible Level 1 Orientation Guide */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                playPopSfx();
                setShowLevelOneGuide((prev) => !prev);
              }}
              className="w-full flex items-center justify-between rounded-2xl border-2 border-b-4 border-sky-200 dark:border-border bg-sky-50/80 dark:bg-card/85 backdrop-blur-md px-4 py-3 text-xs sm:text-sm font-extrabold text-foreground hover:bg-sky-100/80 dark:hover:bg-muted/60 transition-all shadow-2xs cursor-pointer"
            >
              <span className="flex items-center gap-2 text-sky-700 dark:text-sky-300">
                <Hand className="h-4 w-4" />
                <span>Panduan Posisi Jari Level 1: Home Row, Postur, &amp; Penanda F / J</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-bold">
                {showLevelOneGuide ? 'Sembunyikan' : 'Lihat Panduan'}
                {showLevelOneGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </button>

            {showLevelOneGuide && (
              <div className="rounded-2xl border-2 border-border/80 bg-card/90 backdrop-blur-md p-2 shadow-sm">
                <LevelOneGuide />
              </div>
            )}
          </div>
        </section>

        {/* Interactive Skill Path Levels & Tactile Toy-like Cards */}
        <div className="space-y-8">
          {filteredLevels.map((lv) => {
            const levelCriteria = criteria[lv.level] ?? defaultPassCriteria[lv.level]!;
            const doneInLevel = lv.lessons.filter((l) => passed.has(l.id)).length;

            return (
              <section key={lv.level} className="space-y-4">
                {/* Level Header Strip */}
                <div className="rounded-2xl border-2 border-b-4 border-border/80 bg-card/85 backdrop-blur-md px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-xl bg-primary text-primary-foreground px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider shadow-2xs">
                        Level {lv.level}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground">
                        <Target className="h-3.5 w-3.5 text-emerald-500" />
                        <span>
                          Target Lulus: Akurasi ≥ {levelCriteria.minAccuracy}%
                          {levelCriteria.minWpm > 0 ? ` · Kecepatan ≥ ${levelCriteria.minWpm} WPM` : ''}
                        </span>
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-foreground">
                      {lv.title}
                    </h2>
                    <p className="text-xs text-muted-foreground">{lv.desc}</p>
                  </div>

                  <div className="inline-flex items-center gap-2 rounded-xl border-2 border-emerald-300/70 dark:border-emerald-500/35 bg-emerald-50/90 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0 self-start sm:self-center">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span>
                      {doneInLevel}/{lv.lessons.length} Tuntas
                    </span>
                  </div>
                </div>

                {/* Tactile Playful Cards Grid (full-width responsive without truncation) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                  {lv.lessons.map((lesson) => {
                    const globalIdx = lessonIndexMap.get(lesson.id) ?? 0;
                    const lessonNum = String(globalIdx + 1).padStart(2, '0');
                    const status = getLessonStatus(
                      lesson.id,
                      passed,
                      attemptedSet,
                      nextLesson?.id ?? null
                    );
                    const rawStars = getBestStars(lesson.id);
                    const earnedLessonStars =
                      status === 'completed' ? Math.min(3, Math.max(1, rawStars)) : 0;
                    const fingerBadges = getLessonFingerBadges(lesson, 2);
                    const focusTokens = extractFocusKeyTokens(lesson);
                    const category = getLessonVisualCategory(lesson);

                    const cardPaletteClass =
                      status === 'completed'
                        ? 'bg-gradient-to-br from-emerald-50/95 via-teal-50/85 to-lime-50/90 dark:from-emerald-950/75 dark:to-teal-950/70 border-emerald-400 border-b-emerald-500 shadow-emerald-500/10'
                        : category === 'game'
                          ? 'bg-gradient-to-br from-fuchsia-50/95 via-purple-50/85 to-pink-50/90 dark:from-fuchsia-950/65 dark:to-purple-950/60 border-purple-300 border-b-purple-400 dark:border-purple-500/60 dark:border-b-purple-600'
                          : category === 'practice'
                            ? 'bg-gradient-to-br from-amber-50/95 via-orange-50/85 to-yellow-50/90 dark:from-amber-950/60 dark:to-orange-950/55 border-amber-300 border-b-amber-400 dark:border-amber-500/60 dark:border-b-amber-600'
                            : 'bg-gradient-to-br from-sky-50/95 via-cyan-50/85 to-emerald-50/90 dark:from-sky-950/65 dark:to-cyan-950/60 border-sky-300 border-b-sky-400 dark:border-sky-500/60 dark:border-b-sky-600';

                    const categoryBadge =
                      category === 'game' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 px-2.5 py-0.5 text-[10px] font-black text-white shadow-xs tracking-wide">
                          <Gamepad2 className="h-3 w-3" />
                          <span>GAME</span>
                        </span>
                      ) : category === 'practice' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 border border-amber-400/60 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-200">
                          <Zap className="h-3 w-3 text-amber-600 dark:text-amber-300" />
                          <span>Latihan</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/20 border border-sky-400/50 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-800 dark:text-sky-200">
                          <BookOpen className="h-3 w-3 text-sky-600 dark:text-sky-300" />
                          <span>Materi</span>
                        </span>
                      );

                    const ctaPaletteClass =
                      status === 'completed'
                        ? 'bg-emerald-500 text-white border-b-[3px] border-emerald-700 hover:bg-emerald-400'
                        : category === 'game'
                          ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white border-b-[3px] border-purple-800 hover:brightness-110'
                          : category === 'practice'
                            ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-b-[3px] border-orange-700 hover:brightness-105'
                            : 'bg-gradient-to-r from-sky-500 to-teal-500 text-white border-b-[3px] border-sky-700 hover:brightness-105';

                    return (
                      <Link
                        key={lesson.id}
                        to={`/latihan/${lesson.id}`}
                        data-testid={`lesson-card-${lesson.id}`}
                        onClick={playPopSfx}
                        onMouseEnter={() => handleCardHover(focusTokens)}
                        onMouseLeave={handleCardLeave}
                        className={`group relative flex flex-col justify-between rounded-3xl border-2 border-b-[5px] backdrop-blur-md p-4 transition-all duration-200 hover:-translate-y-2 hover:scale-[1.015] hover:shadow-xl active:translate-y-0.5 active:border-b-2 ${cardPaletteClass} ${
                          status === 'in_progress'
                            ? 'ring-2 ring-orange-400 ring-offset-2 ring-offset-background shadow-md'
                            : 'shadow-sm'
                        }`}
                      >
                        <div className="space-y-2.5">
                          {/* Row 1: Module Number + Category Icon Pill + Status/Stars */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex h-7 min-w-8 items-center justify-center rounded-xl bg-white/90 dark:bg-slate-900/90 border border-border px-2 font-mono text-xs font-black text-foreground shadow-2xs">
                                {lessonNum}
                              </span>
                              {categoryBadge}
                            </div>

                            {status === 'completed' ? (
                              <div
                                className="flex items-center gap-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 border border-emerald-300 px-2 py-0.5 shadow-2xs"
                                title={`Selesai · ${earnedLessonStars}/3 Bintang`}
                                data-testid={`lesson-stars-${lesson.id}`}
                              >
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`h-4 w-4 transition-transform duration-300 group-hover:scale-110 ${
                                      s <= earnedLessonStars
                                        ? 'fill-amber-400 text-amber-500 drop-shadow-[0_0_5px_rgba(251,191,36,0.7)]'
                                        : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />
                                ))}
                              </div>
                            ) : status === 'in_progress' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 text-white px-2.5 py-0.5 text-[10px] font-extrabold shadow-2xs whitespace-nowrap">
                                <Sparkles className="h-3 w-3" />
                                <span>Berikutnya</span>
                              </span>
                            ) : null}
                          </div>

                          {/* Row 2: Unclipped Full Finger Badges */}
                          {fingerBadges.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5" data-testid={`lesson-finger-badges-${lesson.id}`}>
                              {fingerBadges.map((fb) => (
                                <span
                                  key={fb.fingerIndex}
                                  title={fb.fullLabel}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-white/90 dark:bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-bold text-foreground shadow-2xs whitespace-nowrap"
                                >
                                  <Hand
                                    className="h-3 w-3 shrink-0"
                                    style={{ color: fb.cssVar }}
                                  />
                                  <span>{fb.shortLabel}</span>
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Row 3: Lesson Title */}
                          <h3 className="text-sm sm:text-[15px] font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2 min-h-[2.4rem]">
                            {lesson.title}
                          </h3>

                          {/* Row 4: Focus Keycaps */}
                          <div className="flex flex-wrap items-center gap-1.5 min-h-[28px]">
                            {focusTokens.slice(0, 6).map((tok) => {
                              const lookup = tok === 'spasi' ? ' ' : tok;
                              const fIdx = fingerMap[lookup];
                              return (
                                <span
                                  key={tok}
                                  className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border-2 border-b-[3px] px-1.5 font-mono text-xs font-black uppercase text-foreground bg-white/95 dark:bg-slate-900/90 shadow-2xs"
                                  style={
                                    typeof fIdx === 'number'
                                      ? {
                                          borderColor: `var(--finger-${fIdx})`,
                                          backgroundColor: `color-mix(in oklab, var(--finger-${fIdx}) 18%, var(--card))`,
                                        }
                                      : undefined
                                  }
                                >
                                  {tok}
                                </span>
                              );
                            })}
                            {focusTokens.length > 6 && (
                              <span className="text-[11px] font-extrabold text-muted-foreground px-1">
                                +{focusTokens.length - 6}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Bottom Footer: Target Criteria + 3D Game CTA Button */}
                        <div className="mt-4 pt-2.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
                          <div className="text-[11px] font-bold text-muted-foreground leading-tight">
                            {status === 'completed' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-extrabold">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Selesai!</span>
                              </span>
                            ) : (
                              <>
                                <div>Akurasi ≥{levelCriteria.minAccuracy}%</div>
                                <div>
                                  {levelCriteria.minWpm > 0
                                    ? `≥${levelCriteria.minWpm} WPM`
                                    : 'Fokus Akurasi'}
                                </div>
                              </>
                            )}
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold shadow-xs transition-all group-hover:scale-105 active:translate-y-0.5 active:border-b-0 ${ctaPaletteClass}`}
                          >
                            {status === 'completed' ? (
                              <>
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Ulangi</span>
                              </>
                            ) : (
                              <>
                                <span>Mulai</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </>
                            )}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
