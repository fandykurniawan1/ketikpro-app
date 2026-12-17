import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Flag,
  Gamepad2,
  Hand,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  X,
  Zap,
} from 'lucide-react';
import type { Level, PassCriteria } from '@/types/curriculum';
import { fingerMap } from '@/core/constants/curriculum';
import {
  computeWindingMapLayout,
  extractFocusKeyTokens,
  getLessonFingerBadges,
  getLessonStatus,
  getLessonVisualCategory,
  getLevelZoneTheme,
  type LessonProgressStatus,
} from '@/core/engine/curriculumViewHelpers';

interface WindingLevelMapProps {
  level: Level;
  levelCriteria: PassCriteria;
  lessonIndexMap: Map<string, number>;
  passedSet: Set<string>;
  attemptedSet: Set<string>;
  nextLessonId: string | null;
  getBestStars: (lessonId: string) => number;
  selectedLessonId: string | null;
  onSelectLesson: (lessonId: string | null) => void;
  onHoverKeys: (keys: string[]) => void;
  onLeaveKeys: () => void;
  onNodeClickSfx: () => void;
  /** Top-to-bottom unified map props */
  phaseOffset?: number;
  isFirstZone?: boolean;
  isLastZone?: boolean;
  prevZoneLastXPct?: number | null;
  nextZoneFirstXPct?: number | null;
  prevZoneCompleted?: boolean;
  zoneRef?: (el: HTMLElement | null) => void;
}

const ZONE_DECORATIONS: Record<string, string[]> = {
  meadow: ['🌸', '🌱', '🌼', '🦋', '🍀'],
  sky: ['☁️', '✨', '🌤️', '🎈', '🕊️'],
  beach: ['🐚', '☀️', '🌴', '⭐', '🦀'],
  space: ['🚀', '🪐', '🌟', '☄️', '✨'],
  master: ['🏆', '🌈', '💎', '⭐', '🎉'],
};

const ZONE_KEYCAP_PROPS: Record<number, string[]> = {
  1: ['F', 'J', 'D', 'K', 'A', ';'],
  2: ['R', 'U', 'E', 'I', 'W', 'O'],
  3: ['V', 'M', 'C', 'Z', 'X', '/'],
  4: ['A', 'S', 'Y', 'B', 'N', 'Z'],
};

export const WindingLevelMap: React.FC<WindingLevelMapProps> = ({
  level,
  levelCriteria,
  lessonIndexMap,
  passedSet,
  attemptedSet,
  nextLessonId,
  getBestStars,
  selectedLessonId,
  onSelectLesson,
  onHoverKeys,
  onLeaveKeys,
  onNodeClickSfx,
  phaseOffset = 0,
  isFirstZone = true,
  isLastZone = true,
  prevZoneLastXPct = null,
  nextZoneFirstXPct = null,
  prevZoneCompleted = false,
  zoneRef,
}) => {
  const theme = getLevelZoneTheme(level.level);
  const doneInLevel = level.lessons.filter((l) => passedSet.has(l.id)).length;
  const allDoneInLevel = level.lessons.length > 0 && doneInLevel === level.lessons.length;

  const [hoveredLessonId, setHoveredLessonId] = React.useState<string | null>(null);
  const hoverTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const scheduleHoverOpen = (lessonId: string, focusTokens: string[]) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredLessonId(lessonId);
    onHoverKeys(focusTokens);
  };

  const scheduleHoverClose = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = window.setTimeout(() => {
      setHoveredLessonId(null);
      onLeaveKeys();
    }, 180);
  };

  const layout = React.useMemo(
    () =>
      computeWindingMapLayout(level.lessons.length, {
        viewWidth: 1000,
        rowGapPx: 112,
        topPadPx: 132, // Room for floating Zone Header Banner without covering node #1
        bottomPadPx: 104,
        phaseOffset,
        prevZoneLastXPct,
        nextZoneFirstXPct,
      }),
    [level.lessons.length, phaseOffset, prevZoneLastXPct, nextZoneFirstXPct]
  );

  // Highlight path up to the furthest passed or active node in this zone
  const furthestReachedIdx = React.useMemo(() => {
    let best = -1;
    level.lessons.forEach((l, idx) => {
      if (passedSet.has(l.id) || l.id === nextLessonId) {
        best = Math.max(best, idx);
      }
    });
    return best;
  }, [level.lessons, passedSet, nextLessonId]);

  const completedPathD = React.useMemo(
    () => layout.buildCompletedPathD(furthestReachedIdx),
    [layout, furthestReachedIdx]
  );

  const combinedFullPathD = [layout.entryPathD, layout.fullPathD, layout.exitPathD]
    .filter(Boolean)
    .join(' ');

  const decorIcons = ZONE_DECORATIONS[theme.zoneId] ?? ZONE_DECORATIONS.master!;
  const zoneKeycaps = ZONE_KEYCAP_PROPS[level.level] ?? ['A', 'Z', '0', '9'];

  // Seamless rounded outer corners only at very top & very bottom of continuous map
  const cornerClass =
    isFirstZone && isLastZone
      ? 'rounded-[2rem]'
      : isFirstZone
        ? 'rounded-t-[2rem]'
        : isLastZone
          ? 'rounded-b-[2rem]'
          : '';

  return (
    <section
      ref={zoneRef}
      id={`winding-zone-level-${level.level}`}
      data-testid={`winding-zone-level-${level.level}`}
      className={`relative bg-gradient-to-b backdrop-blur-md scroll-mt-4 ${theme.containerClass} ${cornerClass}`}
    >
      {/* Top Soft Blend Seam from Previous Zone */}
      {!isFirstZone && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-white/35 dark:from-slate-950/30 to-transparent z-0"
        />
      )}

      {/* Continuous Top-to-Bottom Winding Path Canvas */}
      <div
        className="relative w-full overflow-visible px-2 sm:px-4"
        style={{ height: `${layout.totalHeightPx}px` }}
      >
        {/* Floating Zone Header Pill (sits softly over the top zone space while path connects behind!) */}
        <div className="relative z-20 mx-auto max-w-4xl pt-3.5 px-1 sm:px-2">
          <div className="rounded-2xl border-2 border-white/75 dark:border-white/15 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-4 py-2.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider shadow-2xs ${theme.headerBadgeClass}`}
                >
                  <span>{theme.zoneEmoji}</span>
                  <span>
                    Level {level.level} · {theme.zoneTitle}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground">
                  <Target className="h-3.5 w-3.5 text-emerald-500" />
                  <span>
                    Akurasi ≥ {levelCriteria.minAccuracy}%
                    {levelCriteria.minWpm > 0 ? ` · ≥ ${levelCriteria.minWpm} WPM` : ''}
                  </span>
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-foreground leading-snug">
                {level.title}
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border-2 border-emerald-300/80 dark:border-emerald-500/40 bg-emerald-50/95 dark:bg-emerald-950/50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0 self-start sm:self-center shadow-2xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>
                {doneInLevel}/{level.lessons.length} Tuntas
              </span>
            </div>
          </div>
        </div>

        {/* Smooth SVG Road & Inter-Zone Bridges */}
        <svg
          viewBox={`0 0 ${layout.viewWidth} ${layout.totalHeightPx}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {combinedFullPathD && (
            <>
              <path
                d={combinedFullPathD}
                fill="none"
                stroke="rgba(15, 23, 42, 0.1)"
                strokeWidth="34"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(0, 5)"
              />
              <path
                d={combinedFullPathD}
                fill="none"
                stroke={theme.roadBorderHex}
                strokeWidth="30"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={combinedFullPathD}
                fill="none"
                stroke={theme.roadFillHex}
                strokeWidth="22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={combinedFullPathD}
                fill="none"
                stroke={theme.roadDashHex}
                strokeOpacity="0.65"
                strokeWidth="4"
                strokeDasharray="10 12"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Completed entry bridge when previous zone is completed */}
          {prevZoneCompleted && layout.entryPathD && (
            <path
              d={layout.entryPathD}
              fill="none"
              stroke={theme.completedStrokeHex}
              strokeOpacity="0.88"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Glowing completed trail within zone */}
          {completedPathD && (
            <path
              d={completedPathD}
              fill="none"
              stroke={theme.completedStrokeHex}
              strokeOpacity="0.88"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Completed exit bridge when this zone is fully completed */}
          {allDoneInLevel && layout.exitPathD && (
            <path
              d={layout.exitPathD}
              fill="none"
              stroke={theme.completedStrokeHex}
              strokeOpacity="0.88"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>

        {/* Thematic Scenery Props & Decorative Pastel Keycaps Along Bends */}
        {layout.nodes.map((coord, idx) => {
          if (idx % 2 === 1 && idx !== layout.nodes.length - 1) return null;
          const isLeftDecor = coord.xPct >= 50;
          const decorX = isLeftDecor ? '10%' : '88%';
          const emoji = decorIcons[idx % decorIcons.length]!;
          const decorKey = zoneKeycaps[idx % zoneKeycaps.length]!;
          const lookupKey = decorKey.toLowerCase();
          const fIdx = fingerMap[lookupKey];
          const showKeyProp = idx % 4 === 2;

          return (
            <div
              key={`decor-${idx}`}
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 select-none flex items-center gap-1.5 opacity-85"
              style={{ left: decorX, top: `${coord.yPx}px` }}
            >
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-white/75 dark:border-white/15 text-xl shadow-2xs backdrop-blur-xs">
                {emoji}
              </span>
              {showKeyProp && (
                <span
                  className="hidden sm:grid h-8 w-8 place-items-center rounded-xl border-2 border-b-[4px] font-mono text-xs font-black bg-white/85 dark:bg-slate-900/80 text-foreground shadow-xs rotate-6"
                  style={
                    typeof fIdx === 'number'
                      ? {
                          borderColor: `var(--finger-${fIdx})`,
                          backgroundColor: `color-mix(in oklab, var(--finger-${fIdx}) 22%, var(--card))`,
                        }
                      : undefined
                  }
                >
                  {decorKey}
                </span>
              )}
            </div>
          );
        })}

        {/* Grand Finish Flag at End of Map or Zone */}
        {isLastZone && layout.nodes.length > 0 && (
          <div
            aria-hidden="true"
            data-testid="winding-map-finish-flag"
            className="pointer-events-none absolute -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white border-2 border-white px-3.5 py-1 text-xs font-black shadow-md"
            style={{
              left: `${layout.nodes[layout.nodes.length - 1]!.xPct}%`,
              top: `${layout.totalHeightPx - 36}px`,
            }}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Garis Finis Petualangan!</span>
          </div>
        )}

        {/* Glossy 3D Toy-Like Level Nodes + Click/Hover Popovers */}
        {level.lessons.map((lesson, idx) => {
          const coord = layout.nodes[idx]!;
          const globalIdx = lessonIndexMap.get(lesson.id) ?? idx;
          const lessonNum = String(globalIdx + 1).padStart(2, '0');
          const status: LessonProgressStatus = getLessonStatus(
            lesson.id,
            passedSet,
            attemptedSet,
            nextLessonId
          );
          const category = getLessonVisualCategory(lesson);
          const isGameNode = category === 'game';
          const isNextPlayerNode = lesson.id === nextLessonId && status !== 'completed';
          const isPinned = selectedLessonId === lesson.id;
          const isHoveredOpen = !selectedLessonId && hoveredLessonId === lesson.id;
          const isPopoverOpen = isPinned || isHoveredOpen;

          const rawStars = getBestStars(lesson.id);
          const earnedLessonStars =
            status === 'completed' ? Math.min(3, Math.max(1, rawStars)) : 0;
          const focusTokens = extractFocusKeyTokens(lesson);
          const fingerBadges = getLessonFingerBadges(lesson, 3);

          const nodeButtonClass = isGameNode
            ? status === 'completed'
              ? 'bg-gradient-to-b from-fuchsia-400 via-purple-500 to-pink-600 text-white border-purple-900 ring-2 ring-amber-300'
              : 'bg-gradient-to-b from-purple-400 via-fuchsia-500 to-pink-600 text-white border-purple-900'
            : status === 'completed'
              ? 'bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-600 text-white border-emerald-800'
              : status === 'in_progress' || isNextPlayerNode
                ? 'bg-gradient-to-b from-amber-400 via-orange-500 to-orange-600 text-white border-orange-800'
                : 'bg-gradient-to-b from-white via-slate-50 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-700 dark:text-slate-200 border-slate-400 dark:border-slate-600';

          const openAbove = idx >= level.lessons.length - 2 && level.lessons.length > 2;
          const horizontalPosClass =
            coord.xPct < 38
              ? '-left-6'
              : coord.xPct > 62
                ? '-right-6'
                : 'left-1/2 -translate-x-1/2';

          return (
            <div
              key={lesson.id}
              onMouseEnter={() => scheduleHoverOpen(lesson.id, focusTokens)}
              onMouseLeave={scheduleHoverClose}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${coord.xPct}%`,
                top: `${coord.yPx}px`,
                zIndex: isPopoverOpen ? 45 : isNextPlayerNode ? 25 : 15,
              }}
            >
              {/* 1–3 Arched Gold Stars above Completed Nodes */}
              {status === 'completed' && (
                <div
                  data-testid={`lesson-stars-${lesson.id}`}
                  aria-label={`${earnedLessonStars} dari 3 bintang`}
                  className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 flex items-end gap-0.5 z-20"
                >
                  {[1, 2, 3].map((sIdx) => {
                    const rot =
                      sIdx === 1
                        ? '-rotate-15 translate-y-1'
                        : sIdx === 2
                          ? '-translate-y-0.5 scale-110'
                          : 'rotate-15 translate-y-1';
                    return (
                      <Star
                        key={sIdx}
                        className={`h-4 w-4 ${rot} ${
                          sIdx <= earnedLessonStars
                            ? 'fill-amber-400 text-amber-500 drop-shadow-[0_1px_3px_rgba(245,158,11,0.8)]'
                            : 'fill-slate-200/80 text-slate-400'
                        }`}
                      />
                    );
                  })}
                </div>
              )}

              {/* Bouncing Player Position Indicator on Active / Next Node */}
              {isNextPlayerNode && (
                <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center animate-bounce">
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-md whitespace-nowrap border border-amber-200">
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>Lanjut!</span>
                  </span>
                </div>
              )}

              {/* Crown / Boss Badge above Game Nodes */}
              {isGameNode && status !== 'completed' && !isNextPlayerNode && (
                <div className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-20">
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 text-amber-950 px-1.5 py-0.5 text-[9px] font-black shadow-xs border border-amber-200">
                    <Crown className="h-2.5 w-2.5" />
                    <span>GAME</span>
                  </span>
                </div>
              )}

              {/* Pulse Aura Ring for Active Node */}
              {(status === 'in_progress' || isNextPlayerNode) && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -m-1.5 rounded-full bg-orange-400/45 animate-ping"
                />
              )}

              {/* Tactile 3D Round Level Node */}
              <button
                type="button"
                data-testid={`lesson-card-${lesson.id}`}
                aria-expanded={isPopoverOpen}
                aria-label={`${lessonNum} - ${lesson.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onNodeClickSfx();
                  onSelectLesson(isPinned ? null : lesson.id);
                }}
                className={`group relative flex items-center justify-center border-2 border-b-[6px] shadow-md transition-all duration-150 cursor-pointer hover:scale-110 hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 ${
                  isGameNode ? 'h-16 w-16 rounded-[1.35rem]' : 'h-14 w-14 rounded-full'
                } ${nodeButtonClass} ${
                  isPinned ? 'ring-4 ring-primary ring-offset-2 ring-offset-background scale-110' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1 inset-x-2.5 h-3 rounded-full bg-white/40 blur-[0.5px]"
                />
                <div className="relative flex flex-col items-center leading-none">
                  {isGameNode ? (
                    <>
                      <Gamepad2 className="h-4.5 w-4.5 mb-0.5 drop-shadow-xs" />
                      <span className="font-mono text-xs font-black">{lessonNum}</span>
                    </>
                  ) : (
                    <span className="font-mono text-sm sm:text-base font-black">{lessonNum}</span>
                  )}
                </div>
              </button>

              {/* Node Short Caption Pill Underneath */}
              <div className="pointer-events-none mt-1.5 flex flex-col items-center">
                <span
                  className={`max-w-[140px] sm:max-w-[170px] truncate rounded-full px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold shadow-2xs border ${
                    isGameNode
                      ? 'bg-purple-50/95 dark:bg-purple-950/90 text-purple-800 dark:text-purple-200 border-purple-300/80'
                      : 'bg-white/90 dark:bg-slate-900/90 text-foreground border-border/80'
                  }`}
                >
                  {lesson.title}
                </span>
              </div>

              {/* Interactive Playful Detail Popover (Opens on Click or Hover) */}
              {isPopoverOpen && (
                <div
                  data-testid={`lesson-popover-${lesson.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute w-[min(80vw,300px)] rounded-3xl border-2 border-b-[5px] border-primary/50 bg-card/98 dark:bg-slate-900/98 backdrop-blur-xl p-4 shadow-2xl z-50 animate-in zoom-in-95 fade-in duration-150 ${horizontalPosClass} ${
                    openAbove ? 'bottom-[calc(100%+18px)]' : 'top-[calc(100%+10px)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex h-6 items-center rounded-lg bg-primary/15 px-2 font-mono text-xs font-black text-primary">
                        #{lessonNum}
                      </span>
                      {isGameNode ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 px-2.5 py-0.5 text-[10px] font-black text-white">
                          <Gamepad2 className="h-3 w-3" />
                          <span>GAME</span>
                        </span>
                      ) : category === 'practice' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-200">
                          <Zap className="h-3 w-3" />
                          <span>Latihan</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-extrabold text-sky-800 dark:text-sky-200">
                          <span>Materi</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setHoveredLessonId(null);
                        onSelectLesson(null);
                      }}
                      className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      aria-label="Tutup detail modul"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="mt-2 text-sm sm:text-base font-extrabold text-foreground leading-snug">
                    {lesson.title}
                  </h3>
                  <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                    {lesson.desc}
                  </p>

                  {fingerBadges.length > 0 && (
                    <div
                      className="mt-2.5 flex flex-wrap items-center gap-1.5"
                      data-testid={`lesson-finger-badges-${lesson.id}`}
                    >
                      {fingerBadges.map((fb) => (
                        <span
                          key={fb.fingerIndex}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-bold text-foreground whitespace-nowrap"
                        >
                          <Hand className="h-2.5 w-2.5 shrink-0" style={{ color: fb.cssVar }} />
                          <span>{fb.shortLabel}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {focusTokens.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1">
                      {focusTokens.slice(0, 8).map((tok) => {
                        const lookup = tok === 'spasi' ? ' ' : tok;
                        const fIdx = fingerMap[lookup];
                        return (
                          <span
                            key={tok}
                            className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border-2 border-b-[3px] px-1.5 font-mono text-[11px] font-black uppercase bg-background text-foreground"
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
                      {focusTokens.length > 8 && (
                        <span className="text-[10px] font-bold text-muted-foreground px-1">
                          +{focusTokens.length - 8}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-border/80 flex items-center justify-between gap-2">
                    <div className="space-y-0.5 text-[11px] font-bold text-muted-foreground">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((sIdx) => (
                          <Star
                            key={sIdx}
                            className={`h-3.5 w-3.5 ${
                              sIdx <= earnedLessonStars
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      <div>
                        Akurasi ≥{levelCriteria.minAccuracy}%
                        {levelCriteria.minWpm > 0 ? ` · ≥${levelCriteria.minWpm} WPM` : ''}
                      </div>
                    </div>

                    <Link
                      to={`/latihan/${lesson.id}`}
                      data-testid={`lesson-start-btn-${lesson.id}`}
                      onClick={onNodeClickSfx}
                      className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-white shadow-md border-b-[4px] hover:brightness-105 active:translate-y-0.5 active:border-b-0 transition-all ${
                        status === 'completed'
                          ? 'bg-emerald-500 border-emerald-700'
                          : isGameNode
                            ? 'bg-gradient-to-r from-purple-600 to-pink-500 border-purple-800'
                            : 'bg-gradient-to-r from-orange-500 to-amber-500 border-orange-700'
                      }`}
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
                    </Link>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
