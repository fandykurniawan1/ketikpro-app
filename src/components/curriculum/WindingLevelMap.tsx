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
import { ZoneScenery } from '@/components/curriculum/ZoneScenery';
import {
  COMPANION_ENCOURAGEMENTS,
  ZoneMascots,
} from '@/components/curriculum/ZoneMascots';
import { ClickSparkBurst } from '@/components/curriculum/ClickSparkBurst';
import { computeStaggerDelayMs, useScrollReveal } from '@/hooks/useScrollReveal';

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
  onMascotSqueak: (pitchOffset?: number) => void;
  focusedNodeTarget?: { id: string; xPct: number } | null;
  onFocusNodeTarget?: (target: { id: string; xPct: number } | null) => void;
  /** Top-to-bottom unified map props */
  phaseOffset?: number;
  isFirstZone?: boolean;
  isLastZone?: boolean;
  prevZoneLastXPct?: number | null;
  nextZoneFirstXPct?: number | null;
  prevZoneCompleted?: boolean;
  zoneRef?: (el: HTMLElement | null) => void;
}

const ZONE_KEYCAP_PROPS: Record<number, string[]> = {
  1: ['F', 'J', 'D', 'K', 'A', ';'],
  2: ['R', 'U', 'E', 'I', 'W', 'O'],
  3: ['V', 'M', 'C', 'Z', 'X', '/'],
  4: ['A', 'S', 'Y', 'B', 'N', 'Z'],
};

const GAME_SPARKLE_POSITIONS = [
  { className: '-top-2 -left-3.5 text-amber-300', delay: '0s', size: 'h-3.5 w-3.5' },
  { className: '-top-1 -right-3.5 text-pink-300', delay: '0.6s', size: 'h-3 w-3' },
  { className: '-bottom-1 -left-3 text-fuchsia-300', delay: '1.2s', size: 'h-3 w-3' },
  { className: '-bottom-2 -right-3 text-yellow-200', delay: '1.75s', size: 'h-3.5 w-3.5' },
];

const AdventureMascot: React.FC<{
  mood: 'idle' | 'happy';
  label: string;
  lookDirection?: 'left' | 'right';
  companionSide?: 'left' | 'right';
  speechText?: string | null;
  onSqueak?: (pitchOffset?: number) => void;
  testId?: string;
}> = ({
  mood,
  label,
  lookDirection = 'right',
  companionSide = 'left',
  speechText,
  onSqueak,
  testId,
}) => {
  const [localBounce, setLocalBounce] = React.useState(false);
  const [localBubble, setLocalBubble] = React.useState<string | null>(null);
  const [msgIdx, setMsgIdx] = React.useState(0);
  const [burstKey, setBurstKey] = React.useState(0);
  const bubbleTimerRef = React.useRef<number | null>(null);
  const bounceTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    };
  }, []);

  const triggerTouch = (playSfx: boolean) => {
    const nextMsg = COMPANION_ENCOURAGEMENTS[msgIdx % COMPANION_ENCOURAGEMENTS.length]!;
    setMsgIdx((p) => p + 1);
    setLocalBubble(nextMsg);
    setLocalBounce(false);
    window.requestAnimationFrame(() => setLocalBounce(true));
    if (playSfx) onSqueak?.(2);
    if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setLocalBubble(null), 2000);
    if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => setLocalBounce(false), 650);
  };

  const isHappy = mood === 'happy';
  const activeBubble = localBubble ?? speechText ?? null;

  return (
    <div data-testid={testId} className="pointer-events-none absolute inset-0 z-30">
      {/* Crisp Centered Badge Above Active Node (Never Collides with Cat or Zone Header) */}
      <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 animate-gentle-float">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-md whitespace-nowrap border ${
            isHappy
              ? 'bg-emerald-500 text-white border-emerald-200'
              : 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-amber-200'
          }`}
        >
          <Sparkles className="h-2.5 w-2.5" />
          <span>{label}</span>
        </span>
      </div>

      {/* Cute Floating Cat Companion Positioned Gracefully Beside Upper Shoulder of Active Node */}
      <div
        className={`pointer-events-none absolute -top-5 flex flex-col items-center ${
          companionSide === 'left' ? '-left-13' : '-right-13'
        }`}
      >
        {activeBubble && (
          <div
            data-testid={testId ? `${testId}-speech` : undefined}
            className="pointer-events-none absolute -top-8 z-40 whitespace-nowrap rounded-2xl border-2 border-orange-300 bg-white/95 dark:bg-slate-900/95 px-2.5 py-0.5 text-[10px] font-extrabold text-orange-700 dark:text-amber-300 shadow-md animate-speech-pop"
          >
            {activeBubble}
          </div>
        )}

        <button
          type="button"
          aria-label="Maskot Ketik Mini — klik untuk menyapa"
          onClick={(e) => {
            e.stopPropagation();
            setBurstKey((k) => k + 1);
            triggerTouch(true);
          }}
          className={`relative pointer-events-auto cursor-pointer focus:outline-none ${
            localBounce
              ? 'animate-mascot-squash-bounce'
              : isHappy
                ? 'animate-mascot-joy-jump'
                : 'animate-gentle-float'
          }`}
        >
          <ClickSparkBurst burstKey={burstKey} ringColorClass="border-orange-400" />
          <div style={{ transform: lookDirection === 'left' ? 'scaleX(-1)' : 'scaleX(1)' }}>
            <svg viewBox="0 0 54 44" className="h-10 w-12 drop-shadow-sm" aria-hidden="true">
              {/* Ears */}
              <polygon points="11,18 14,5 22,13" fill="#fb923c" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
              <polygon points="43,18 40,5 32,13" fill="#fb923c" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
              <polygon points="14,15 16,9 20,13" fill="#fed7aa" />
              <polygon points="40,15 38,9 34,13" fill="#fed7aa" />
              {/* Head */}
              <ellipse cx="27" cy="24" rx="15" ry="12" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
              {/* Cute rosy cheeks */}
              <ellipse cx="17.5" cy="26.5" rx="2.5" ry="1.4" fill="#fb7185" opacity="0.65" />
              <ellipse cx="36.5" cy="26.5" rx="2.5" ry="1.4" fill="#fb7185" opacity="0.65" />
              {/* Eyes: happy curved vs blinking round */}
              {isHappy ? (
                <>
                  <path d="M19 23 Q21.5 19.5 24 23" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M30 23 Q32.5 19.5 35 23" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
                </>
              ) : (
                <g className="animate-mascot-blink">
                  <circle cx="21.5" cy="22.5" r="2.3" fill="#1e293b" />
                  <circle cx="32.5" cy="22.5" r="2.3" fill="#1e293b" />
                  <circle cx="20.8" cy="21.7" r="0.8" fill="#ffffff" />
                  <circle cx="31.8" cy="21.7" r="0.8" fill="#ffffff" />
                </g>
              )}
              <polygon points="25.5,25 28.5,25 27,27.2" fill="#f43f5e" />
              <path d="M23.5 29 Q27 32 30.5 29" fill="none" stroke="#7c2d12" strokeWidth="1.8" strokeLinecap="round" />
              {/* Waving Paw */}
              <g className="animate-mascot-paw-wave" style={{ transformOrigin: '43px 31px' }}>
                <ellipse cx="45" cy="26" rx="4.2" ry="3.4" fill="#fff7ed" stroke="#9a3412" strokeWidth="1.7" />
              </g>
            </svg>
          </div>
        </button>
      </div>
    </div>
  );
};

const GAME_SPRITE_PHRASES = ['Bonus Game Seru!', 'Ayo main bareng!', 'Kejar skor tertinggi!'];

const GameNodeSprite: React.FC<{
  lessonId: string;
  side: 'left' | 'right';
  onSqueak?: (pitchOffset?: number) => void;
}> = ({ lessonId, side, onSqueak }) => {
  const [speech, setSpeech] = React.useState<string | null>(null);
  const [bouncing, setBouncing] = React.useState(false);
  const [idx, setIdx] = React.useState(0);
  const [burstKey, setBurstKey] = React.useState(0);
  const speechTimer = React.useRef<number | null>(null);
  const bounceTimer = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (speechTimer.current !== null) window.clearTimeout(speechTimer.current);
      if (bounceTimer.current !== null) window.clearTimeout(bounceTimer.current);
    };
  }, []);

  const react = (playAudio: boolean) => {
    setSpeech(GAME_SPRITE_PHRASES[idx % GAME_SPRITE_PHRASES.length]!);
    setIdx((p) => p + 1);
    setBouncing(false);
    window.requestAnimationFrame(() => setBouncing(true));
    if (playAudio) onSqueak?.(4);
    if (speechTimer.current !== null) window.clearTimeout(speechTimer.current);
    speechTimer.current = window.setTimeout(() => setSpeech(null), 2000);
    if (bounceTimer.current !== null) window.clearTimeout(bounceTimer.current);
    bounceTimer.current = window.setTimeout(() => setBouncing(false), 620);
  };

  return (
    <div
      className={`pointer-events-auto hidden sm:flex absolute top-1/2 -translate-y-1/2 z-20 flex-col items-center ${
        side === 'left' ? 'right-[calc(100%+10px)]' : 'left-[calc(100%+10px)]'
      }`}
    >
      {speech && (
        <div
          data-testid={`game-sprite-speech-${lessonId}`}
          className="pointer-events-none absolute -top-8 z-40 whitespace-nowrap rounded-2xl border-2 border-fuchsia-300 bg-white/95 dark:bg-slate-900/95 px-2 py-0.5 text-[10px] font-extrabold text-purple-700 dark:text-fuchsia-300 shadow-md animate-speech-pop"
        >
          {speech}
        </div>
      )}
      <button
        type="button"
        data-testid={`game-sprite-${lessonId}`}
        aria-label={`Mini Sprite Game ${lessonId}`}
        onClick={(e) => {
          e.stopPropagation();
          setBurstKey((k) => k + 1);
          react(true);
        }}
        onMouseEnter={(e) => {
          e.stopPropagation();
          react(false);
        }}
        className={`relative cursor-pointer rounded-xl p-0.5 focus:outline-none hover:scale-110 transition-transform ${
          bouncing ? 'animate-mascot-squash-bounce' : 'animate-gentle-float'
        }`}
      >
        <ClickSparkBurst burstKey={burstKey} ringColorClass="border-fuchsia-400" />
        <svg viewBox="0 0 52 52" className="h-9 w-9 drop-shadow-xs" aria-hidden="true">
          {/* Tiny gold crown */}
          <polygon points="16,15 20,6 26,12 32,6 36,15" fill="#fbbf24" stroke="#d97706" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Cute purple-pink game sprite body */}
          <circle cx="26" cy="28" r="14" fill="#d946ef" stroke="#86198f" strokeWidth="2" />
          <g className="animate-mascot-blink">
            <circle cx="21" cy="26" r="2.2" fill="#ffffff" />
            <circle cx="31" cy="26" r="2.2" fill="#ffffff" />
            <circle cx="21.4" cy="26" r="1.1" fill="#1e293b" />
            <circle cx="31.4" cy="26" r="1.1" fill="#1e293b" />
          </g>
          <path d="M22 31.5 Q26 35 30 31.5" fill="none" stroke="#fdf4ff" strokeWidth="1.8" strokeLinecap="round" />
          {/* Mini gamepad held by sprite */}
          <rect x="17" y="36" width="18" height="10" rx="5" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.6" />
          <circle cx="22" cy="41" r="1.6" fill="#fef08a" />
          <circle cx="30" cy="41" r="1.6" fill="#fda4af" />
        </svg>
      </button>
    </div>
  );
};

const MilestoneChest: React.FC<{
  levelNum: number;
  isOpen: boolean;
  doneCount: number;
  totalCount: number;
  xPct: number;
  yPx: number;
}> = ({ levelNum, isOpen, doneCount, totalCount, xPct, yPx }) => {
  const { ref: revealRef, isVisible } = useScrollReveal<HTMLDivElement>();
  return (
    <div
      ref={revealRef}
      data-revealed={isVisible ? 'true' : 'false'}
      data-testid={`milestone-chest-level-${levelNum}`}
      data-chest-state={isOpen ? 'open' : 'locked'}
      aria-label={
        isOpen
          ? `Peti Hadiah Level ${levelNum} terbuka`
          : `Peti Hadiah Level ${levelNum} (${doneCount} dari ${totalCount} modul selesai)`
      }
      className="scroll-reveal-item pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center select-none"
      style={{ left: `${xPct}%`, top: `${yPx}px` }}
    >
      <div className="relative flex items-center justify-center overflow-hidden rounded-2xl p-1">
        {isOpen && (
          <span
            aria-hidden="true"
            className="absolute inset-0 -m-3 rounded-full bg-amber-300/65 blur-md animate-chest-glow"
          />
        )}

        {isOpen && (
          <div className="absolute -top-5 inset-x-0 flex justify-center gap-1.5 animate-gentle-float">
            <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-500 animate-star-shimmer" />
            <Star
              className="h-4 w-4 -translate-y-1 fill-yellow-300 text-amber-500 animate-star-shimmer"
              style={{ animationDelay: '0.25s' }}
            />
            <Star
              className="h-3.5 w-3.5 fill-amber-300 text-amber-500 animate-star-shimmer"
              style={{ animationDelay: '0.5s' }}
            />
          </div>
        )}

        <svg
          viewBox="0 0 84 72"
          className={`relative h-14 w-16 sm:h-16 sm:w-20 drop-shadow-md ${
            isOpen ? 'animate-gentle-float' : ''
          }`}
          aria-hidden="true"
        >
          <ellipse cx="42" cy="65" rx="28" ry="5" fill="#0f172a" opacity="0.16" />
          {isOpen ? (
            <>
              {/* Open Lid */}
              <path d="M14,27 C14,12 70,12 70,27 Z" fill="#b45309" stroke="#78350f" strokeWidth="2.5" />
              <path d="M14,27 H70" stroke="#fbbf24" strokeWidth="4" />
              {/* Radiant Gold Inside */}
              <ellipse cx="42" cy="34" rx="22" ry="8" fill="#fef08a" />
              <circle cx="32" cy="32" r="5" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
              <circle cx="42" cy="30" r="5.5" fill="#fde047" stroke="#d97706" strokeWidth="1.5" />
              <circle cx="52" cy="32" r="5" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
              {/* Chest Base */}
              <rect x="14" y="34" width="56" height="27" rx="6" fill="#d97706" stroke="#78350f" strokeWidth="2.5" />
              <rect x="22" y="34" width="7" height="27" fill="#fbbf24" />
              <rect x="55" y="34" width="7" height="27" fill="#fbbf24" />
              <rect x="37" y="32" width="10" height="10" rx="3" fill="#fde047" stroke="#92400e" strokeWidth="1.8" />
            </>
          ) : (
            <>
              {/* Closed Curved Lid */}
              <path d="M14,35 C14,16 70,16 70,35 Z" fill="#b45309" stroke="#78350f" strokeWidth="2.5" />
              <rect x="22" y="21" width="7" height="14" fill="#fbbf24" />
              <rect x="55" y="21" width="7" height="14" fill="#fbbf24" />
              {/* Chest Base */}
              <rect x="14" y="34" width="56" height="27" rx="6" fill="#d97706" stroke="#78350f" strokeWidth="2.5" />
              <rect x="22" y="34" width="7" height="27" fill="#fbbf24" />
              <rect x="55" y="34" width="7" height="27" fill="#fbbf24" />
              <line x1="14" y1="35" x2="70" y2="35" stroke="#fbbf24" strokeWidth="3.5" />
              {/* Cute Lock Clasp */}
              <rect x="36" y="31" width="12" height="13" rx="3.5" fill="#fde047" stroke="#78350f" strokeWidth="2" />
              <circle cx="42" cy="36.5" r="2" fill="#78350f" />
              <rect x="41" y="37" width="2" height="4" fill="#78350f" />
            </>
          )}
        </svg>

        {/* Periodic Diagonal Glossy Shimmer Sweep across Milestone Chest */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-glossy-sweep"
          style={{ animationDelay: `${(levelNum % 3) * 0.85}s` }}
        />
      </div>

      <span
        className={`mt-0.5 rounded-full px-2 py-0.5 text-[9px] font-black shadow-xs border whitespace-nowrap ${
          isOpen
            ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white border-amber-200'
            : 'bg-white/95 dark:bg-slate-900/95 text-amber-800 dark:text-amber-300 border-amber-300/80'
        }`}
      >
        {isOpen ? `Peti Lv ${levelNum} Terbuka!` : `Peti Lv ${levelNum} · ${doneCount}/${totalCount}`}
      </span>
    </div>
  );
};

const ScrollRevealNodeWrapper: React.FC<{
  staggerIdx: number;
  xPct: number;
  yPx: number;
  zIndex: number;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  children: React.ReactNode;
}> = ({ staggerIdx, xPct, yPx, zIndex, onMouseEnter, onMouseLeave, children }) => {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>({
    initiallyVisible: staggerIdx < 3,
  });
  return (
    <div
      ref={ref}
      data-revealed={isVisible ? 'true' : 'false'}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="scroll-reveal-item absolute -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${xPct}%`,
        top: `${yPx}px`,
        zIndex,
        transitionDelay: `${computeStaggerDelayMs(staggerIdx)}ms`,
      }}
    >
      {children}
    </div>
  );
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
  onMascotSqueak,
  focusedNodeTarget = null,
  onFocusNodeTarget,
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
  const [nodeBurstKeys, setNodeBurstKeys] = React.useState<Record<string, number>>({});
  const hoverTimerRef = React.useRef<number | null>(null);
  const { ref: headerRevealRef, isVisible: headerRevealed } = useScrollReveal<HTMLDivElement>({
    initiallyVisible: isFirstZone,
  });

  React.useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const scheduleHoverOpen = (lessonId: string, focusTokens: string[], xPct: number) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredLessonId(lessonId);
    onHoverKeys(focusTokens);
    onFocusNodeTarget?.({ id: lessonId, xPct });
  };

  const scheduleHoverClose = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = window.setTimeout(() => {
      setHoveredLessonId(null);
      onLeaveKeys();
      onFocusNodeTarget?.(null);
    }, 180);
  };

  const layout = React.useMemo(
    () =>
      computeWindingMapLayout(level.lessons.length, {
        viewWidth: 1000,
        rowGapPx: 124,
        topPadPx: 152, // Generous headroom below floating Zone Header Banner
        bottomPadPx: 112,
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
      className={`relative bg-gradient-to-b scroll-mt-20 ${theme.containerClass} ${cornerClass}`}
    >
      {/* Continuous Top-to-Bottom Winding Path Canvas */}
      <div
        className="relative w-full overflow-visible px-2 sm:px-4"
        style={{ height: `${layout.totalHeightPx}px` }}
      >
        {/* Layered Kid-Friendly Thematic Vector Scenery Backdrop */}
        <ZoneScenery
          zoneId={theme.zoneId}
          totalHeightPx={layout.totalHeightPx}
          isFirstZone={isFirstZone}
          isLastZone={isLastZone}
        />

        {/* Interactive Thematic Zone Guardian Mascots (Click/Hover-to-React) */}
        <ZoneMascots zoneId={theme.zoneId} onMascotSqueak={onMascotSqueak} />

        {/* Floating Zone Header Pill (sits softly over the top zone space while path connects behind!) */}
        <div
          ref={headerRevealRef}
          data-revealed={headerRevealed ? 'true' : 'false'}
          className="scroll-reveal-item relative z-20 mx-auto max-w-4xl pt-3.5 px-1 sm:px-2"
        >
          <div className="rounded-2xl border-2 border-white/80 dark:border-white/15 bg-white/90 dark:bg-slate-900/90 px-4 py-2.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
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

        {/* Smooth SVG Road & Inter-Zone Bridges with Lightweight Soft Static Shadow (Zero Filter Repaint) */}
        <svg
          viewBox={`0 0 ${layout.viewWidth} ${layout.totalHeightPx}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {combinedFullPathD && (
            <>
              {/* Soft layered ambient shadow under the 3D pastel winding path */}
              <path
                d={combinedFullPathD}
                fill="none"
                stroke="rgba(15, 23, 42, 0.09)"
                strokeWidth="48"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(0, 6)"
              />
              {/* Crisp soft-white outer halo stroke so road stays legible over every pastel zone */}
              <path
                d={combinedFullPathD}
                fill="none"
                stroke="rgba(255, 255, 255, 0.92)"
                strokeWidth="40"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={combinedFullPathD}
                fill="none"
                stroke={theme.roadBorderHex}
                strokeWidth="31"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={combinedFullPathD}
                fill="none"
                stroke={theme.roadFillHex}
                strokeWidth="23"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={combinedFullPathD}
                fill="none"
                stroke={theme.roadDashHex}
                strokeOpacity="0.62"
                strokeWidth="4.2"
                strokeDasharray="10 12"
                strokeLinecap="round"
                className="animate-path-flow"
              />
            </>
          )}

          {/* Completed entry bridge when previous zone is completed */}
          {prevZoneCompleted && layout.entryPathD && (
            <>
              <path
                d={layout.entryPathD}
                fill="none"
                stroke={theme.completedStrokeHex}
                strokeOpacity="0.88"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={layout.entryPathD}
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.72"
                strokeWidth="3.5"
                strokeDasharray="10 12"
                strokeLinecap="round"
                className="animate-path-flow"
              />
            </>
          )}

          {/* Glowing completed trail & animated light stream leading to active node */}
          {completedPathD && (
            <>
              <path
                d={completedPathD}
                fill="none"
                stroke={theme.completedStrokeHex}
                strokeOpacity="0.32"
                strokeWidth="15"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={completedPathD}
                fill="none"
                stroke={theme.completedStrokeHex}
                strokeOpacity="0.92"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={completedPathD}
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.78"
                strokeWidth="3.5"
                strokeDasharray="10 12"
                strokeLinecap="round"
                className="animate-path-flow"
              />
            </>
          )}

          {/* Completed exit bridge when this zone is fully completed */}
          {allDoneInLevel && layout.exitPathD && (
            <>
              <path
                d={layout.exitPathD}
                fill="none"
                stroke={theme.completedStrokeHex}
                strokeOpacity="0.88"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={layout.exitPathD}
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.72"
                strokeWidth="3.5"
                strokeDasharray="10 12"
                strokeLinecap="round"
                className="animate-path-flow"
              />
            </>
          )}
        </svg>

        {/* Subtle Decorative Pastel Keycaps Along Outer Curve Bends */}
        {layout.nodes.map((coord, idx) => {
          if (idx % 5 !== 2) return null;
          const isLeftDecor = coord.xPct >= 50;
          const decorX = isLeftDecor ? '14%' : '86%';
          const decorKey = zoneKeycaps[idx % zoneKeycaps.length]!;
          const lookupKey = decorKey.toLowerCase();
          const fIdx = fingerMap[lookupKey];

          return (
            <div
              key={`decor-key-${idx}`}
              aria-hidden="true"
              className="pointer-events-none hidden sm:flex absolute -translate-x-1/2 -translate-y-1/2 select-none items-center opacity-80 animate-gentle-float"
              style={{ left: decorX, top: `${coord.yPx}px`, animationDelay: `${(idx % 4) * 0.45}s` }}
            >
              <span
                className="grid h-9 w-9 place-items-center rounded-xl border-2 border-b-[4px] font-mono text-xs font-black bg-white/90 dark:bg-slate-900/85 text-foreground shadow-xs rotate-6"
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
            </div>
          );
        })}

        {/* Milestone Treasure Chest at End of Each Zone (Level 1-4) */}
        {layout.nodes.length > 0 && (
          <MilestoneChest
            levelNum={level.level}
            isOpen={allDoneInLevel}
            doneCount={doneInLevel}
            totalCount={level.lessons.length}
            xPct={layout.nodes[layout.nodes.length - 1]!.xPct >= 50 ? 18 : 82}
            yPx={layout.nodes[layout.nodes.length - 1]!.yPx}
          />
        )}

        {/* Grand Finish Flag at End of Map */}
        {isLastZone && layout.nodes.length > 0 && (
          <div
            aria-hidden="true"
            data-testid="winding-map-finish-flag"
            className="pointer-events-none absolute -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white border-2 border-white px-4 py-1.5 text-xs font-black shadow-md z-20"
            style={{
              left: `${layout.nodes[layout.nodes.length - 1]!.xPct}%`,
              top: `${layout.totalHeightPx - 38}px`,
            }}
          >
            <Flag className="h-3.5 w-3.5 animate-scenery-sway" />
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

          const isLookingAtOtherNode = Boolean(
            isNextPlayerNode && focusedNodeTarget && focusedNodeTarget.id !== lesson.id
          );
          const companionLookDir =
            focusedNodeTarget && focusedNodeTarget.xPct < coord.xPct ? 'left' : 'right';
          const companionSpeech = isLookingAtOtherNode
            ? COMPANION_ENCOURAGEMENTS[
                (focusedNodeTarget!.id.charCodeAt(focusedNodeTarget!.id.length - 1) || 0) %
                  COMPANION_ENCOURAGEMENTS.length
              ]!
            : null;

          return (
            <ScrollRevealNodeWrapper
              key={lesson.id}
              staggerIdx={idx}
              xPct={coord.xPct}
              yPx={coord.yPx}
              zIndex={isPopoverOpen ? 45 : isNextPlayerNode ? 25 : 15}
              onMouseEnter={() => scheduleHoverOpen(lesson.id, focusTokens, coord.xPct)}
              onMouseLeave={scheduleHoverClose}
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
                        style={
                          sIdx <= earnedLessonStars
                            ? { animationDelay: `${(sIdx - 1) * 0.24}s` }
                            : undefined
                        }
                        className={`h-4 w-4 ${rot} ${
                          sIdx <= earnedLessonStars
                            ? 'fill-amber-400 text-amber-500 animate-star-shimmer'
                            : 'fill-slate-200/80 text-slate-400'
                        }`}
                      />
                    );
                  })}
                </div>
              )}

              {/* Interactive Main Companion Mascot on Active Node */}
              {isNextPlayerNode && (
                <AdventureMascot
                  mood={
                    hoveredLessonId === lesson.id || isPinned || isLookingAtOtherNode
                      ? 'happy'
                      : 'idle'
                  }
                  label={hoveredLessonId === lesson.id || isPinned ? 'Ayo!' : 'Lanjut!'}
                  lookDirection={isLookingAtOtherNode ? companionLookDir : 'right'}
                  companionSide={coord.xPct < 36 ? 'right' : 'left'}
                  speechText={companionSpeech}
                  onSqueak={onMascotSqueak}
                  testId="active-node-mascot"
                />
              )}

              {/* Joyful Jumping Mascot Celebration when Hovering Completed Node */}
              {status === 'completed' && !isNextPlayerNode && (hoveredLessonId === lesson.id || isPinned) && (
                <AdventureMascot
                  mood="happy"
                  label="Hore!"
                  companionSide={coord.xPct < 36 ? 'right' : 'left'}
                  onSqueak={onMascotSqueak}
                  testId="completed-node-mascot"
                />
              )}

              {/* Special Interactive Mini Sprite next to GAME Nodes */}
              {isGameNode && (
                <GameNodeSprite
                  lessonId={lesson.id}
                  side={coord.xPct >= 50 ? 'left' : 'right'}
                  onSqueak={onMascotSqueak}
                />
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

              {/* Subtle Sparkle Juice Particles & Pastel Glow around Special GAME Nodes */}
              {isGameNode && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
                  <span className="absolute -inset-2 rounded-[1.6rem] bg-fuchsia-400/25 blur-sm" />
                  {GAME_SPARKLE_POSITIONS.map((sp, spIdx) => (
                    <Sparkles
                      key={spIdx}
                      style={{ animationDelay: sp.delay }}
                      className={`absolute ${sp.className} ${sp.size} animate-game-sparkle drop-shadow-[0_0_4px_rgba(244,114,182,0.8)]`}
                    />
                  ))}
                </div>
              )}

              {/* Smooth GPU Pulse Aura Ring for Active Node */}
              {(status === 'in_progress' || isNextPlayerNode) && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -m-1.5 rounded-full bg-orange-400/55 animate-soft-pulse-ring"
                />
              )}

              {/* Magnetic Node Group with Dynamic Underlay Ground Shadow + Click Ripple/Confetti */}
              <div className="node-group relative flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="node-ground-shadow pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-3 w-12 rounded-full bg-slate-900/35 blur-[2px]"
                />
                <ClickSparkBurst
                  burstKey={nodeBurstKeys[lesson.id] ?? 0}
                  ringColorClass={isGameNode ? 'border-fuchsia-400' : 'border-amber-400'}
                />
                <button
                  type="button"
                  data-testid={`lesson-card-${lesson.id}`}
                  aria-expanded={isPopoverOpen}
                  aria-label={`${lessonNum} - ${lesson.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onNodeClickSfx();
                    setNodeBurstKeys((prev) => ({
                      ...prev,
                      [lesson.id]: (prev[lesson.id] ?? 0) + 1,
                    }));
                    onSelectLesson(isPinned ? null : lesson.id);
                    onFocusNodeTarget?.(isPinned ? null : { id: lesson.id, xPct: coord.xPct });
                  }}
                  className={`spring-node group relative flex items-center justify-center border-2 border-b-[5px] shadow-[0_10px_22px_-6px_rgba(15,23,42,0.22),0_3px_6px_-2px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55)] cursor-pointer overflow-hidden ${
                    isGameNode ? 'h-16 w-16 rounded-2xl' : 'h-14 w-14 rounded-full'
                  } ${nodeButtonClass} ${
                    isPinned ? 'ring-4 ring-primary ring-offset-2 ring-offset-background scale-108' : ''
                  }`}
                >
                  {isGameNode && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-glossy-sweep"
                      style={{ animationDelay: `${(idx % 4) * 0.7}s` }}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 inset-x-2.5 h-2.5 rounded-full bg-white/45 blur-[0.5px]"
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
              </div>

              {/* High-Contrast Pill Label Anchored Below Node (Does Not Shift Node Center off Road!) */}
              <div className="pointer-events-none absolute top-[calc(100%+7px)] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
                <span
                  className={`max-w-[152px] sm:max-w-[186px] truncate rounded-full px-3 py-0.5 text-[10.5px] sm:text-[11px] font-extrabold shadow-sm border ${
                    isGameNode
                      ? 'bg-purple-50/96 dark:bg-purple-950/95 text-purple-800 dark:text-purple-200 border-purple-300/90'
                      : 'bg-white/96 dark:bg-slate-900/95 text-foreground border-border/90'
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
                  className={`absolute w-[min(80vw,300px)] rounded-3xl border-2 border-b-[5px] border-primary/50 bg-card/95 dark:bg-slate-900/95 backdrop-blur-md p-4 shadow-2xl z-50 animate-popover-pop-in ${horizontalPosClass} ${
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
                      className={`squishy-btn inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-white shadow-md border-b-[4px] hover:brightness-105 ${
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
            </ScrollRevealNodeWrapper>
          );
        })}
      </div>
    </section>
  );
};
