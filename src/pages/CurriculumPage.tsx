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
      50 + 27 * Math.sin(globalNodeIdx * 1.12 - 0.55);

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
      className="relative min-h-[calc(100vh-8rem)] overflow-x-hidden"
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
                <button
                  type="button"
                  onClick={handleContinueLearningClick}
                  data-testid="continue-learning-btn"
                  className="squishy-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 border-b-4 border-orange-700 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:brightness-105 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Lanjutkan Latihan</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFilterChipClick(opt.id);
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
                className="rounded-xl px-3 py-1.5 text-xs font-extrabold border border-b-[3px] border-violet-300/80 dark:border-violet-500/40 bg-violet-50/90 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100/80 transition-all cursor-pointer active:translate-y-0.5 active:border-b"
              >
                🚀 Zona Angkasa (Lv 4)
              </button>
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

        {/* Candy-Crush-Style Continuous Top-to-Bottom Winding Level Map */}
        <div
          ref={mapAnchorRef}
          data-testid="winding-adventure-map"
          className={
            activeFilter === 'game'
              ? 'space-y-6'
              : 'rounded-[2rem] border-2 border-b-[6px] border-white/75 dark:border-white/15 shadow-xl overflow-visible scroll-mt-4'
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
