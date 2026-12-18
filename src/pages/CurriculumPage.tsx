import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Sliders,
  Sparkles,
  Trophy,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Flame,
  Zap,
  Play,
  Compass,
  Hand,
} from 'lucide-react';
import {
  curriculum,
  defaultPassCriteria,
} from '@/core/constants/curriculum';
import {
  CURRICULUM_FILTER_OPTIONS,
  computeTotalEarnedStars,
  filterCurriculumLevels,
  findNextIncompleteLesson,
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
import { WindingLevelMap } from '@/components/curriculum/WindingLevelMap';

const KetikCatMascot: React.FC = () => (
  <div
    className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 dark:from-amber-500/30 dark:to-orange-500/30 border border-amber-300/80 shadow-xs"
    aria-hidden="true"
  >
    <svg viewBox="0 0 64 64" className="h-10 w-10 drop-shadow-xs animate-gentle-float">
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
  const { triggerBubblePopSound, triggerMascotSqueakSound } = useSound();
  const [showLevelOneGuide, setShowLevelOneGuide] = useState(false);
  const [activeFilter, setActiveFilter] = useState<CurriculumFilterId>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [focusedNodeTarget, setFocusedNodeTarget] = useState<{
    id: string;
    xPct: number;
  } | null>(null);
  const [gamification, setGamification] = useState<GamificationState>(() =>
    loadGamificationState()
  );

  // Refs for smooth zone & active-node scrolling
  const mapAnchorRef = useRef<HTMLDivElement | null>(null);
  const zoneRefs = useRef<Record<number, HTMLElement | null>>({});
  const didInitialAutoScrollRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedLessonId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const displayedLevels = useMemo(
    () => (activeFilter === 'game' ? filterCurriculumLevels(curriculum, 'game') : curriculum),
    [activeFilter]
  );

  // Hitung phaseOffset dan koordinat sambungan kurva antarzona agar Level 1 -> Level 4 mengalir mulus
  const zoneChainMeta = useMemo(() => {
    const calcXPct = (globalNodeIdx: number) =>
      50 + 23 * Math.sin(globalNodeIdx * 1.12 - 0.55);

    let offset = 0;
    return displayedLevels.map((lv, idx) => {
      const count = lv.lessons.length;
      const startOffset = offset;
      offset += count;
      const prevLv = idx > 0 ? displayedLevels[idx - 1]! : null;
      const nextLv = idx < displayedLevels.length - 1 ? displayedLevels[idx + 1]! : null;

      const prevZoneLastXPct =
        activeFilter !== 'game' && prevLv && prevLv.lessons.length > 0
          ? calcXPct(startOffset - 1)
          : null;
      const nextZoneFirstXPct =
        activeFilter !== 'game' && nextLv && nextLv.lessons.length > 0
          ? calcXPct(startOffset + count)
          : null;
      const prevZoneCompleted = prevLv
        ? prevLv.lessons.length > 0 && prevLv.lessons.every((l) => passed.has(l.id))
        : false;

      return {
        level: lv,
        phaseOffset: activeFilter !== 'game' ? startOffset : 0,
        isFirstZone: idx === 0,
        isLastZone: idx === displayedLevels.length - 1,
        prevZoneLastXPct,
        nextZoneFirstXPct,
        prevZoneCompleted,
      };
    });
  }, [displayedLevels, activeFilter, passed]);

  // Smooth scroll otomatis ke node aktif saat membuka halaman jika progres sudah melewati 4 modul awal
  useEffect(() => {
    if (didInitialAutoScrollRef.current) return;
    didInitialAutoScrollRef.current = true;
    if (!nextLesson || activeFilter === 'game') return;
    const idx = lessonIndexMap.get(nextLesson.id) ?? 0;
    if (idx < 4) return;

    const timer = window.setTimeout(() => {
      const nodeEl = document.querySelector(`[data-testid="lesson-card-${nextLesson.id}"]`);
      nodeEl?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [nextLesson, activeFilter, lessonIndexMap]);

  const smoothScrollToZone = (levelNum: number | null) => {
    window.requestAnimationFrame(() => {
      if (levelNum === null) {
        mapAnchorRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        return;
      }
      const target =
        zoneRefs.current[levelNum] ??
        document.getElementById(`winding-zone-level-${levelNum}`);
      target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleFilterChipClick = (filterId: CurriculumFilterId) => {
    playPopSfx();
    setSelectedLessonId(null);
    setActiveFilter(filterId);

    const filterTargetLevel: Record<CurriculumFilterId, number | null> = {
      all: null,
      'home-row': 1,
      'top-row': 2,
      'bottom-row': 3,
      game: null,
    };

    window.setTimeout(() => {
      smoothScrollToZone(filterTargetLevel[filterId]);
    }, 60);
  };

  const handleContinueLearningClick = () => {
    playPopSfx();
    if (!nextLesson) return;
    if (activeFilter === 'game') {
      setActiveFilter('all');
    }
    window.setTimeout(() => {
      const nodeEl = document.querySelector(`[data-testid="lesson-card-${nextLesson.id}"]`);
      nodeEl?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      setSelectedLessonId(nextLesson.id);
    }, 80);
  };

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
    <div
      className="relative min-h-[calc(100vh-8rem)] overflow-x-clip"
      onClick={() => {
        setSelectedLessonId(null);
        setFocusedNodeTarget(null);
      }}
    >
      {/* Subtle 60 FPS Three.js Floating Keycaps & Confetti Backdrop */}
      <LearnThreeBackground
        hoveredKeysRef={hoveredKeysRef}
        hoverPulseRef={hoverPulseRef}
      />

      <div className="relative z-10 space-y-3 animate-in fade-in duration-300">
        {/* Ultra-Compact Cheerful Hero Banner (Gives Maximum Screen Space to Winding Map) */}
        <section
          className="rounded-2xl border border-b-[3px] border-orange-200/90 dark:border-orange-500/35 bg-gradient-to-br from-amber-50/96 via-orange-50/95 to-sky-50/95 dark:from-slate-900/95 dark:via-orange-950/50 dark:to-slate-900/95 p-3.5 sm:p-4 shadow-[0_8px_24px_-8px_rgba(249,115,22,0.16)] space-y-2.5"
          data-testid="learn-hero-banner"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="space-y-0.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-orange-700 dark:text-amber-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>Petualangan 10 Jari</span>
                </span>
                <span className="hidden sm:inline text-xs text-muted-foreground">
                  Kuasai <span className="font-mono font-bold text-primary">F &amp; J</span> hingga mengetik tanpa melihat keyboard!
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground leading-tight">
                Peta Belajar Mengetik 10 Jari
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {nextLesson && (
                <button
                  type="button"
                  onClick={handleContinueLearningClick}
                  data-testid="continue-learning-btn"
                  className="squishy-btn inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 border-b-[4px] border-orange-700 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-md hover:brightness-105 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Lanjutkan Latihan</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              <Link
                to="/pengaturan"
                onClick={playPopSfx}
                className="squishy-btn inline-flex items-center gap-1.5 rounded-2xl border border-b-[3px] border-border bg-card/95 hover:bg-muted px-3 py-2 text-xs font-bold text-foreground shadow-xs"
              >
                <Sliders className="h-3.5 w-3.5 text-primary" />
                <span>Atur Kriteria</span>
              </Link>
            </div>
          </div>

          {/* Mascot Encouragement + Overall Progress + Elegant Soft-Shadow Stat Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
            {/* Mascot + Animated Progress Bar */}
            <div className="lg:col-span-7 rounded-2xl border border-b-[3px] border-amber-200/85 dark:border-amber-500/25 bg-white/95 dark:bg-card/95 p-2.5 sm:px-3.5 sm:py-2.5 flex flex-col sm:flex-row items-center gap-2.5 shadow-[0_6px_16px_-6px_rgba(15,23,42,0.08)] transition-transform duration-200 hover:-translate-y-0.5">
              <KetikCatMascot />

              <div className="flex-1 w-full space-y-1">
                <div className="rounded-xl bg-amber-100/80 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-400/25 px-2.5 py-1 text-[11px] sm:text-xs">
                  <span className="font-extrabold text-orange-800 dark:text-amber-200">
                    {motivation.headline}{' '}
                  </span>
                  <span className="text-orange-700/90 dark:text-amber-100/85 font-medium">
                    {motivation.subline}
                  </span>
                </div>

                {/* Smooth Animated Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-muted-foreground uppercase tracking-wider text-[10px]">
                      Progres Keseluruhan
                    </span>
                    <span className="font-mono text-foreground" data-testid="learn-progress-text">
                      {completedCount}/{allLessons.length} Modul ({progressPercent}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-muted border border-amber-200/70 dark:border-border">
                    <div
                      className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-500 transition-[width] duration-700 ease-out"
                      style={{ width: `${Math.max(progressPercent, completedCount > 0 ? 5 : 0)}%` }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-progress-sheen"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Elegant Soft-Shadow Stat Cards with Hover Lift */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-b-[3px] border-amber-200/90 dark:border-amber-500/35 bg-white/95 dark:bg-card/95 px-2.5 py-2 flex flex-col justify-center items-center text-center gap-0.5 shadow-[0_6px_16px_-6px_rgba(245,158,11,0.18)] transition-transform duration-200 hover:-translate-y-0.5">
                <span className="grid h-6 w-6 place-items-center rounded-lg bg-amber-400/20 text-amber-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                </span>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Bintang
                </div>
                <div className="font-mono text-xs sm:text-sm font-black text-foreground">
                  {earnedStars}
                  <span className="text-[10px] font-semibold text-muted-foreground">/{maxStars}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-b-[3px] border-sky-200/90 dark:border-sky-500/35 bg-white/95 dark:bg-card/95 px-2.5 py-2 flex flex-col justify-center items-center text-center gap-0.5 shadow-[0_6px_16px_-6px_rgba(14,165,233,0.16)] transition-transform duration-200 hover:-translate-y-0.5">
                <span className="grid h-6 w-6 place-items-center rounded-lg bg-sky-400/20 text-sky-600 dark:text-sky-400">
                  <Zap className="h-3.5 w-3.5" />
                </span>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Total XP
                </div>
                <div className="font-mono text-xs sm:text-sm font-black text-foreground">
                  {gamification.totalXp}
                </div>
              </div>

              <div className="rounded-2xl border border-b-[3px] border-orange-200/90 dark:border-orange-500/35 bg-white/95 dark:bg-card/95 px-2.5 py-2 flex flex-col justify-center items-center text-center gap-0.5 shadow-[0_6px_16px_-6px_rgba(249,115,22,0.18)] transition-transform duration-200 hover:-translate-y-0.5">
                <span className="grid h-6 w-6 place-items-center rounded-lg bg-orange-400/20 text-orange-500">
                  <Flame className="h-3.5 w-3.5 fill-orange-500/85" />
                </span>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Streak
                </div>
                <div className="font-mono text-xs sm:text-sm font-black text-foreground">
                  {gamification.streakDays} Hari
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Master Completion Celebration Banner */}
        {isMasterPassed && (
          <div className="rounded-3xl border-2 border-b-[4px] border-amber-400 bg-gradient-to-r from-amber-100/95 via-orange-50/95 to-emerald-100/95 dark:from-amber-950/85 dark:to-emerald-950/85 p-5 shadow-md flex flex-col sm:flex-row items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-400/25 text-amber-500 shrink-0">
              <Trophy className="h-7 w-7" />
            </div>
            <div className="space-y-0.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                <Sparkles className="h-3 w-3" />
                <span>Gelar Kehormatan</span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-foreground">
                Selamat! Kamu Adalah Master Touch Typing
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Kamu telah menuntaskan seluruh {curriculum.length} level kurikulum 10 jari tanpa melihat keyboard. Terus asah kecepatanmu lewat Tes Kecepatan dan Menu Game!
              </p>
            </div>
          </div>
        )}

        {/* Slim Sticky Zone Filter Bar (Backdrop Blur Applied Exclusively to Sticky Bar & Open Popover) */}
        <div
          data-testid="sticky-zone-filter-bar"
          className="sticky top-2.5 z-35 rounded-2xl border-2 border-b-[3px] border-border/85 bg-card/90 backdrop-blur-md px-3 py-2 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter baris modul">
            {CURRICULUM_FILTER_OPTIONS.map((opt) => {
              const isActive = activeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`filter-chip-${opt.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFilterChipClick(opt.id);
                  }}
                  className={`spring-chip rounded-xl px-3 py-1 text-xs font-extrabold cursor-pointer ${
                    isActive
                      ? 'bg-primary text-primary-foreground border-b-[3px] border-orange-700 shadow-xs -translate-y-0.5'
                      : 'border border-b-[2px] border-border bg-background/95 text-muted-foreground hover:text-foreground hover:bg-muted/85'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              type="button"
              data-testid="jump-zone-level-4"
              onClick={(e) => {
                e.stopPropagation();
                playPopSfx();
                setSelectedLessonId(null);
                if (activeFilter === 'game') setActiveFilter('all');
                window.setTimeout(() => smoothScrollToZone(4), 60);
              }}
              className="spring-chip rounded-xl px-2.5 py-1 text-xs font-extrabold border border-b-[2px] border-violet-300/80 dark:border-violet-500/40 bg-violet-50/95 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 hover:bg-violet-100/90 cursor-pointer"
            >
              🚀 Zona Angkasa (Lv 4)
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground shrink-0">
            <Compass className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="font-bold text-foreground">{activeFilterMeta.label}:</span>
            <span className="truncate max-w-[240px] sm:max-w-none">{activeFilterMeta.desc}</span>
          </div>
        </div>

        {/* Collapsible Level 1 Orientation Guide */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              playPopSfx();
              setShowLevelOneGuide((prev) => !prev);
            }}
            className="w-full flex items-center justify-between rounded-2xl border-2 border-b-[3px] border-sky-200 dark:border-border bg-sky-50/95 dark:bg-card/95 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-foreground hover:bg-sky-100/90 dark:hover:bg-muted/70 transition-colors shadow-2xs cursor-pointer"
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
            <div className="rounded-2xl border-2 border-border/80 bg-card/95 p-2 shadow-sm">
              <LevelOneGuide />
            </div>
          )}
        </div>

        {/* Candy-Crush-Style Continuous Top-to-Bottom Winding Level Map */}
        <div
          ref={mapAnchorRef}
          data-testid="winding-adventure-map"
          className={
            activeFilter === 'game'
              ? 'space-y-6 scroll-mt-20'
              : 'rounded-[2rem] border-2 border-b-[5px] border-white/80 dark:border-white/15 shadow-xl overflow-visible scroll-mt-20'
          }
        >
          {zoneChainMeta.map((meta) => {
            const lv = meta.level;
            const levelCriteria = criteria[lv.level] ?? defaultPassCriteria[lv.level]!;
            return (
              <WindingLevelMap
                key={lv.level}
                level={lv}
                levelCriteria={levelCriteria}
                lessonIndexMap={lessonIndexMap}
                passedSet={passed}
                attemptedSet={attemptedSet}
                nextLessonId={nextLesson?.id ?? null}
                getBestStars={getBestStars}
                selectedLessonId={selectedLessonId}
                onSelectLesson={setSelectedLessonId}
                onHoverKeys={handleCardHover}
                onLeaveKeys={handleCardLeave}
                onNodeClickSfx={playPopSfx}
                onMascotSqueak={triggerMascotSqueakSound}
                focusedNodeTarget={focusedNodeTarget}
                onFocusNodeTarget={setFocusedNodeTarget}
                phaseOffset={meta.phaseOffset}
                isFirstZone={meta.isFirstZone}
                isLastZone={meta.isLastZone}
                prevZoneLastXPct={meta.prevZoneLastXPct}
                nextZoneFirstXPct={meta.nextZoneFirstXPct}
                prevZoneCompleted={meta.prevZoneCompleted}
                zoneRef={(el) => {
                  zoneRefs.current[lv.level] = el;
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
