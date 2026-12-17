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
  isPlayModule,
  type CurriculumFilterId,
} from '@/core/engine/curriculumViewHelpers';
import { useUserProgress } from '@/hooks/useUserProgress';
import {
  loadGamificationState,
  type GamificationState,
} from '@/core/storage/gamificationStorage';
import { LevelOneGuide } from '@/components/keyboard/LevelOneGuide';
import { LearnThreeBackground } from '@/components/curriculum/LearnThreeBackground';

export const CurriculumPage: React.FC = () => {
  const { results, passed, getBestStars, criteria } = useUserProgress();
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

  const handleCardHover = (keys: string[]) => {
    hoveredKeysRef.current = keys;
    hoverPulseRef.current += 1;
  };

  const handleCardLeave = () => {
    hoveredKeysRef.current = [];
  };

  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      {/* Subtle 60 FPS Three.js Floating Keycaps & Particles Backdrop */}
      <LearnThreeBackground
        hoveredKeysRef={hoveredKeysRef}
        hoverPulseRef={hoverPulseRef}
      />

      <div className="relative z-10 space-y-7 animate-in fade-in duration-300">
        {/* Compact Glassmorphism Hero Banner */}
        <section
          className="rounded-3xl border border-primary/25 bg-gradient-to-br from-orange-500/12 via-amber-400/10 to-card/85 backdrop-blur-xl p-5 sm:p-7 shadow-lg space-y-5"
          data-testid="learn-hero-banner"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-primary">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Kurikulum 10 Jari Bertahap</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                Peta Belajar Mengetik 10 Jari
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Ikuti jalur latihan interaktif dari tombol beranda <span className="font-mono font-bold text-foreground">F &amp; J</span>, <span className="font-mono font-bold text-foreground">D &amp; K</span>, hingga menguasai seluruh papan ketik tanpa melihat keyboard.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {nextLesson && (
                <Link
                  to={`/latihan/${nextLesson.id}`}
                  data-testid="continue-learning-btn"
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-extrabold text-primary-foreground shadow-md hover:brightness-105 hover:-translate-y-0.5 active:scale-95 transition-all"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Lanjutkan Latihan</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <Link
                to="/pengaturan"
                className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card/80 backdrop-blur-md hover:bg-muted px-4 py-3 text-xs font-bold text-foreground transition-all shadow-2xs"
              >
                <Sliders className="h-4 w-4 text-primary" />
                <span>Atur Kriteria</span>
              </Link>
            </div>
          </div>

          {/* Progress Bar + Stars + XP + Daily Streak */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center pt-1">
            <div className="md:col-span-6 rounded-2xl border border-border/70 bg-background/70 backdrop-blur-md p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-muted-foreground uppercase tracking-wider text-[11px]">
                  Progres Keseluruhan
                </span>
                <span className="font-mono text-foreground" data-testid="learn-progress-text">
                  {completedCount}/{allLessons.length} Modul ({progressPercent}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 transition-all duration-500"
                  style={{ width: `${Math.max(progressPercent, completedCount > 0 ? 4 : 0)}%` }}
                />
              </div>
              {nextLesson && (
                <div className="text-[11px] text-muted-foreground truncate">
                  Target berikutnya: <span className="font-bold text-foreground">{nextLesson.title}</span>
                </div>
              )}
            </div>

            <div className="md:col-span-6 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-amber-500/25 bg-background/70 backdrop-blur-md p-3 flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-500">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                    Bintang
                  </div>
                  <div className="font-mono text-sm sm:text-base font-black text-foreground">
                    {earnedStars}
                    <span className="text-[11px] font-semibold text-muted-foreground">/{maxStars}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-primary/25 bg-background/70 backdrop-blur-md p-3 flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                  <Zap className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                    Total XP
                  </div>
                  <div className="font-mono text-sm sm:text-base font-black text-foreground">
                    {gamification.totalXp}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-orange-500/25 bg-background/70 backdrop-blur-md p-3 flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-orange-500/15 text-orange-500">
                  <Flame className="h-4 w-4 fill-orange-500/80" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                    Streak
                  </div>
                  <div className="font-mono text-sm sm:text-base font-black text-foreground">
                    {gamification.streakDays} Hari
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Master Completion Celebration Banner */}
        {isMasterPassed && (
          <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-primary/10 to-amber-500/15 backdrop-blur-md p-6 shadow-md flex flex-col sm:flex-row items-center gap-5">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-500/20 text-amber-500 shrink-0">
              <Trophy className="h-8 w-8" />
            </div>
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                <Sparkles className="h-3 w-3" />
                <span>Gelar Kehormatan</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                Selamat! Kamu Adalah Master Touch Typing
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Kamu telah menuntaskan seluruh {curriculum.length} level kurikulum 10 jari tanpa melihat keyboard. Pertahankan refleks jarimu lewat Tes Kecepatan dan Menu Game!
              </p>
            </div>
          </div>
        )}

        {/* Filter Bar + Mini Preview + Level 1 Guide Toggle */}
        <section className="space-y-3">
          <div className="rounded-2xl border border-border/75 bg-card/75 backdrop-blur-md p-3.5 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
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
                    onClick={() => setActiveFilter(opt.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm scale-[1.02]'
                        : 'border border-border/80 bg-background/70 text-muted-foreground hover:text-foreground hover:bg-muted/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Compass className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="font-semibold text-foreground">{activeFilterMeta.label}:</span>
              <span>{activeFilterMeta.desc}</span>
            </div>
          </div>

          {/* Collapsible Level 1 Orientation Guide */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowLevelOneGuide((prev) => !prev)}
              className="w-full flex items-center justify-between rounded-2xl border border-border/75 bg-card/75 backdrop-blur-md px-4 py-3 text-xs sm:text-sm font-bold text-foreground hover:bg-muted/50 transition-colors shadow-2xs cursor-pointer"
            >
              <span className="flex items-center gap-2 text-primary">
                <Sparkles className="h-4 w-4" />
                <span>Panduan Posisi Jari Level 1: Home Row, Postur, &amp; Penanda F / J</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-semibold">
                {showLevelOneGuide ? 'Sembunyikan' : 'Lihat Panduan'}
                {showLevelOneGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </button>

            {showLevelOneGuide && (
              <div className="rounded-2xl border border-border/75 bg-card/85 backdrop-blur-md p-2 shadow-sm">
                <LevelOneGuide />
              </div>
            )}
          </div>
        </section>

        {/* Interactive Skill Path Levels & Glassmorphism Cards */}
        <div className="space-y-8">
          {filteredLevels.map((lv) => {
            const levelCriteria = criteria[lv.level] ?? defaultPassCriteria[lv.level]!;
            const doneInLevel = lv.lessons.filter((l) => passed.has(l.id)).length;

            return (
              <section key={lv.level} className="space-y-4">
                {/* Level Header Strip */}
                <div className="rounded-2xl border border-border/75 bg-card/75 backdrop-blur-md px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-lg bg-primary/15 border border-primary/30 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                        Level {lv.level}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                        <Target className="h-3.5 w-3.5 text-emerald-500" />
                        <span>
                          Syarat Lulus: Akurasi ≥ {levelCriteria.minAccuracy}%
                          {levelCriteria.minWpm > 0 ? ` · Kecepatan ≥ ${levelCriteria.minWpm} WPM` : ''}
                        </span>
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-foreground">
                      {lv.title}
                    </h2>
                    <p className="text-xs text-muted-foreground">{lv.desc}</p>
                  </div>

                  <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/75 px-3 py-1.5 text-xs font-bold text-foreground shrink-0 self-start sm:self-center">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    <span>
                      {doneInLevel}/{lv.lessons.length} Tuntas
                    </span>
                  </div>
                </div>

                {/* Skill Path Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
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
                    const isGameLesson = isPlayModule(lesson);

                    return (
                      <Link
                        key={lesson.id}
                        to={`/latihan/${lesson.id}`}
                        data-testid={`lesson-card-${lesson.id}`}
                        onMouseEnter={() => handleCardHover(focusTokens)}
                        onMouseLeave={handleCardLeave}
                        className={`group relative flex flex-col justify-between rounded-2xl border backdrop-blur-md p-4 transition-all duration-200 hover:-translate-y-1.5 hover:shadow-xl ${
                          status === 'in_progress'
                            ? 'bg-gradient-to-br from-primary/12 via-amber-400/10 to-card/85 border-primary/60 ring-2 ring-primary/30 shadow-md'
                            : status === 'completed'
                              ? 'bg-card/80 border-emerald-500/35 hover:border-emerald-500/60 shadow-sm'
                              : 'bg-card/75 border-border/75 hover:border-primary/50 shadow-xs'
                        }`}
                      >
                        {/* Top Row: Lesson Number + Finger Color Badge(s) + Progress Status */}
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-lg bg-background/85 border border-border px-1.5 font-mono text-[11px] font-black text-foreground">
                                {lessonNum}
                              </span>
                              {fingerBadges.map((fb) => (
                                <span
                                  key={fb.fingerIndex}
                                  title={fb.fullLabel}
                                  className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-background/80 px-2 py-0.5 text-[10px] font-bold text-foreground truncate"
                                >
                                  <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: fb.cssVar }}
                                  />
                                  <span className="truncate">{fb.shortLabel}</span>
                                </span>
                              ))}
                            </div>

                            {isGameLesson && (
                              <span
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-500"
                                title="Modul Game Latihan"
                              >
                                <Gamepad2 className="h-3.5 w-3.5" />
                              </span>
                            )}
                          </div>

                          {/* Status Row */}
                          <div className="flex items-center justify-between gap-2">
                            {status === 'completed' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Selesai</span>
                              </span>
                            ) : status === 'in_progress' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 border border-primary/35 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                                <Sparkles className="h-3 w-3" />
                                <span>Sedang Berjalan</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-muted/80 px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                Siap Dimulai
                              </span>
                            )}

                            {/* 1-3 Gold Stars */}
                            {status === 'completed' && (
                              <div
                                className="flex items-center gap-0.5"
                                title={`${earnedLessonStars}/3 Bintang`}
                              >
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`h-3.5 w-3.5 ${
                                      s <= earnedLessonStars
                                        ? 'fill-amber-400 text-amber-400 drop-shadow-2xs'
                                        : 'text-border'
                                    }`}
                                  />
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Title */}
                          <h3 className="text-sm font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
                            {lesson.title}
                          </h3>

                          {/* Focus Keys Chips */}
                          <div className="flex flex-wrap items-center gap-1 min-h-[26px]">
                            {focusTokens.slice(0, 6).map((tok) => {
                              const lookup = tok === 'spasi' ? ' ' : tok;
                              const fIdx = fingerMap[lookup];
                              return (
                                <span
                                  key={tok}
                                  className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-black uppercase text-foreground bg-background/80"
                                  style={
                                    typeof fIdx === 'number'
                                      ? {
                                          borderColor: `var(--finger-${fIdx})`,
                                          backgroundColor: `color-mix(in oklab, var(--finger-${fIdx}) 14%, transparent)`,
                                        }
                                      : undefined
                                  }
                                >
                                  {tok}
                                </span>
                              );
                            })}
                            {focusTokens.length > 6 && (
                              <span className="text-[10px] font-bold text-muted-foreground px-1">
                                +{focusTokens.length - 6}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Bottom Footer: Target WPM/Accuracy + CTA Button */}
                        <div className="mt-3.5 pt-2.5 border-t border-border/60 flex items-center justify-between gap-2">
                          <div className="text-[10px] font-semibold text-muted-foreground leading-tight">
                            <div>Target: ≥{levelCriteria.minAccuracy}%</div>
                            <div>
                              {levelCriteria.minWpm > 0
                                ? `≥${levelCriteria.minWpm} WPM`
                                : 'Fokus Akurasi'}
                            </div>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all group-hover:translate-x-0.5 ${
                              status === 'completed'
                                ? 'bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground'
                                : 'bg-primary text-primary-foreground shadow-2xs group-hover:brightness-105'
                            }`}
                          >
                            {status === 'completed' ? (
                              <>
                                <RotateCcw className="h-3 w-3" />
                                <span>Ulangi</span>
                              </>
                            ) : (
                              <>
                                <span>Mulai</span>
                                <ArrowRight className="h-3 w-3" />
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
