import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Heart,
  Clock,
  Zap,
  Target,
  Trophy,
  Sparkles,
  AlertTriangle,
  Hand,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_DURATION_SECONDS,
  BUBBLES_LEVELS,
  BUBBLES_MAX_HP,
  type BubblesLevelConfig,
} from '@/core/constants/games';
import { fingerMap, fingerNames } from '@/core/constants/curriculum';
import { getGameBestScore, saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import type { CommonArcadeGameProps } from './GameHudShell';

interface ActiveBubble {
  id: number;
  text: string;
  typedCount: number;
  baseX: number; // percentage 0..100
  x: number; // current sinusoidal percentage
  y: number; // percentage 0 (top) .. 100 (bottom)
  speed: number; // % per sec
  amp: number; // % horizontal sway
  freq: number; // rad/sec
  phase: number;
  bornAt: number;
  paletteIndex: number;
  sizePx: number;
}

interface PopEffect {
  id: number;
  x: number;
  y: number;
  label: string;
  colorClass: string;
  createdAt: number;
}

const BUBBLE_PALETTES = [
  'from-sky-300/80 via-cyan-400/55 to-blue-500/75 border-cyan-200/80 shadow-cyan-500/30',
  'from-teal-300/80 via-emerald-400/55 to-teal-600/75 border-teal-200/80 shadow-teal-500/30',
  'from-indigo-300/80 via-violet-400/55 to-purple-600/75 border-indigo-200/80 shadow-indigo-500/30',
  'from-pink-300/80 via-rose-400/55 to-rose-500/75 border-pink-200/80 shadow-rose-500/30',
  'from-amber-200/85 via-orange-300/60 to-amber-500/75 border-amber-100/80 shadow-amber-500/30',
];

const MINI_KEYBOARD_ROWS: string[][] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

function computeMultiplier(combo: number): number {
  if (combo >= 12) return 5;
  if (combo >= 9) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

interface GameSummary {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  wpm: number;
  accuracy: number;
  poppedCount: number;
  maxCombo: number;
  topWeakKeys: Array<{ key: string; count: number }>;
  reason: 'timeup' | 'gameover';
}

export const BubblesGame: React.FC<CommonArcadeGameProps> = ({
  focusKeys,
  lockFocusKeys = false,
  autoStart = false,
  backLabel = 'Kembali ke Menu Game',
  onSessionComplete,
  onBackToMenu,
}) => {
  const {
    soundTheme,
    changeSoundTheme,
    triggerErrorSound,
    triggerSuccessSound,
    triggerBubblePopSound,
    triggerBubbleEscapeSound,
  } = useSound();

  const availableLevels = React.useMemo<BubblesLevelConfig[]>(() => {
    const cleanFocus = (focusKeys ?? [])
      .map((k) => k.toLowerCase())
      .filter((k) => k.length === 1 && k !== ' ');
    if (cleanFocus.length === 0) return BUBBLES_LEVELS;

    const adaptiveLevel: BubblesLevelConfig = {
      level: 1,
      title: lockFocusKeys
        ? `Latihan 08: Fokus [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`
        : `Mode Adaptif: Fokus Tombol [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`,
      shortTitle: lockFocusKeys ? 'Latihan 08' : 'Fokus Weak Keys',
      focusZoneLabel: lockFocusKeys ? 'Terkunci · Latihan 08' : 'Rekomendasi Cerdas · Weak Keys',
      description: lockFocusKeys
        ? `Fokus terkunci pada tombol Latihan 08 (${cleanFocus.map((k) => k.toUpperCase()).join(', ')}).`
        : `Latihan khusus memprioritaskan tombol lemah (${cleanFocus
            .map((k) => k.toUpperCase())
            .join(', ')}) yang paling sering meleset.`,
      spawnXRange: [26, 74],
      items: cleanFocus,
      mode: 'letters',
      baseSpeed: 10.8,
      spawnIntervalMs: 1350,
      maxActive: 6,
      basePoints: 20,
    };
    return lockFocusKeys ? [adaptiveLevel] : [adaptiveLevel, ...BUBBLES_LEVELS];
  }, [focusKeys, lockFocusKeys]);

  const [selectedLevel, setSelectedLevel] = useState<BubblesLevelConfig>(
    () => availableLevels[0]!
  );
  const [phase, setPhase] = useState<'select' | 'playing' | 'summary'>('select');
  const [isPaused, setIsPaused] = useState(false);

  // Renderable snapshots synced from refs
  const [bubbles, setBubbles] = useState<ActiveBubble[]>([]);
  const [popEffects, setPopEffects] = useState<PopEffect[]>([]);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lockedBubbleId, setLockedBubbleId] = useState<number | null>(null);
  const [lastHitKey, setLastHitKey] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [summary, setSummary] = useState<GameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('bubbles'));

  // Mutable simulation refs to avoid stale closures inside RAF & keydown
  const bubblesRef = useRef<ActiveBubble[]>([]);
  const popEffectsRef = useRef<PopEffect[]>([]);
  const hpRef = useRef(BUBBLES_MAX_HP);
  const timeLeftRef = useRef(BUBBLES_DURATION_SECONDS);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const poppedCountRef = useRef(0);
  const totalKeystrokesRef = useRef(0);
  const correctCharsRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const lockedIdRef = useRef<number | null>(null);
  const nextIdRef = useRef(1);
  const lastSpawnAtRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const elapsedMsRef = useRef(0);
  const levelRef = useRef<BubblesLevelConfig>(selectedLevel);
  const isEndingRef = useRef(false);
  const shakeTimerRef = useRef<number | null>(null);

  const triggerGentleShake = useCallback(() => {
    setIsShaking(true);
    if (shakeTimerRef.current) {
      window.clearTimeout(shakeTimerRef.current);
    }
    shakeTimerRef.current = window.setTimeout(() => {
      setIsShaking(false);
    }, 260);
  }, []);

  const spawnBubble = useCallback((now: number, cfg: BubblesLevelConfig): ActiveBubble => {
    const [minX, maxX] = cfg.spawnXRange;
    const baseX = minX + Math.random() * (maxX - minX);
    const pool = cfg.items;
    const text = pool[Math.floor(Math.random() * pool.length)]!;
    const speedJitter = 0.88 + Math.random() * 0.28;
    const id = nextIdRef.current++;
    const sizePx = cfg.mode === 'words' ? Math.max(82, 34 + text.length * 14) : 68;

    return {
      id,
      text,
      typedCount: 0,
      baseX,
      x: baseX,
      y: 96,
      speed: cfg.baseSpeed * speedJitter,
      amp: cfg.level === 1 ? 2.8 : 4.2 + Math.random() * 3.0,
      freq: 1.4 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      bornAt: now,
      paletteIndex: id % BUBBLE_PALETTES.length,
      sizePx,
    };
  }, []);

  const finishSession = useCallback(
    (reason: 'timeup' | 'gameover') => {
      if (isEndingRef.current) return;
      isEndingRef.current = true;

      const elapsedSec = Math.max(1, elapsedMsRef.current / 1000);
      const finalWpm = Math.round((correctCharsRef.current / 5) / (elapsedSec / 60));
      const totalKeys = totalKeystrokesRef.current;
      const finalAcc =
        totalKeys > 0
          ? Math.max(0, Math.round(((totalKeys - errorsRef.current) / totalKeys) * 100))
          : 100;

      const finalScore = scoreRef.current;
      const { isNewBest, bestScore } = saveGameScore('bubbles', finalScore, {
        wpm: finalWpm,
        accuracy: finalAcc,
        level: levelRef.current.level,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'bubbles',
        xpEarned: Math.max(20, Math.round(finalScore / 8) + 15),
        wpm: finalWpm,
        accuracy: finalAcc,
        bubblesCombo: maxComboRef.current,
        bubblesLevel: levelRef.current.level,
      });

      const topWeakKeys = Object.entries(weakKeysRef.current)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      if (reason === 'timeup' && finalScore > 0) {
        triggerSuccessSound();
        try {
          confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
        } catch {
          // Ignore canvas errors in headless tests
        }
      }

      setSummary({
        score: finalScore,
        bestScore,
        isNewBest,
        wpm: finalWpm,
        accuracy: finalAcc,
        poppedCount: poppedCountRef.current,
        maxCombo: maxComboRef.current,
        topWeakKeys,
        reason,
      });
      onSessionComplete?.({
        score: finalScore,
        wpm: finalWpm,
        accuracy: finalAcc,
        hitsCount: poppedCountRef.current,
        elapsedSeconds: Math.round(elapsedSec),
        weakKeys: { ...weakKeysRef.current },
      });
      setPhase('summary');
    },
    [triggerSuccessSound, onSessionComplete]
  );

  const startGame = useCallback(
    (cfg: BubblesLevelConfig) => {
      levelRef.current = cfg;
      setSelectedLevel(cfg);

      const now = performance.now();
      const firstBubble = spawnBubble(now, cfg);

      bubblesRef.current = [firstBubble];
      popEffectsRef.current = [];
      hpRef.current = BUBBLES_MAX_HP;
      timeLeftRef.current = BUBBLES_DURATION_SECONDS;
      scoreRef.current = 0;
      comboRef.current = 0;
      maxComboRef.current = 0;
      poppedCountRef.current = 0;
      totalKeystrokesRef.current = 0;
      correctCharsRef.current = 0;
      errorsRef.current = 0;
      weakKeysRef.current = {};
      lockedIdRef.current = null;
      lastSpawnAtRef.current = now;
      lastFrameAtRef.current = now;
      elapsedMsRef.current = 0;
      isEndingRef.current = false;

      setBubbles([firstBubble]);
      setPopEffects([]);
      setHp(BUBBLES_MAX_HP);
      setTimeLeft(BUBBLES_DURATION_SECONDS);
      setScore(0);
      setCombo(0);
      setWpm(0);
      setAccuracy(100);
      setLockedBubbleId(null);
      setLastHitKey(null);
      setSummary(null);
      setIsPaused(false);
      setPhase('playing');
    },
    [spawnBubble]
  );

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startGame(availableLevels[0]!);
    }
  }, [autoStart, availableLevels, startGame]);

  // Main 60fps simulation loop
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;

    let rafId = 0;
    lastFrameAtRef.current = performance.now();

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;

      // Update countdown timer
      const remaining = Math.max(0, BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      timeLeftRef.current = remaining;
      setTimeLeft(Math.ceil(remaining));

      if (remaining <= 0) {
        finishSession('timeup');
        return;
      }

      const cfg = levelRef.current;
      // Adaptive slight speed ramp over time (+0% to +25%)
      const rampFactor = 1 + (elapsedMsRef.current / (BUBBLES_DURATION_SECONDS * 1000)) * 0.25;

      // Spawn new bubbles on schedule
      const adaptiveInterval = Math.max(700, cfg.spawnIntervalMs / rampFactor);
      if (
        now - lastSpawnAtRef.current >= adaptiveInterval &&
        bubblesRef.current.length < cfg.maxActive
      ) {
        bubblesRef.current.push(spawnBubble(now, cfg));
        lastSpawnAtRef.current = now;
      }

      // Move bubbles upward with sinusoidal sway
      const dtSec = dtMs / 1000;
      const surviving: ActiveBubble[] = [];
      let escapedCount = 0;

      for (const b of bubblesRef.current) {
        const nextY = b.y - b.speed * rampFactor * dtSec;
        const ageSec = (now - b.bornAt) / 1000;
        const swayX = b.baseX + Math.sin(ageSec * b.freq + b.phase) * b.amp;
        const clampedX = Math.max(8, Math.min(92, swayX));

        if (nextY <= 4) {
          escapedCount += 1;
          if (lockedIdRef.current === b.id) {
            lockedIdRef.current = null;
            setLockedBubbleId(null);
          }
          // Track escaped bubble's next expected char as weak key too
          const missedChar = b.text[b.typedCount] ?? b.text[0];
          if (missedChar) {
            recordKeyPress(missedChar, false);
            weakKeysRef.current[missedChar] = (weakKeysRef.current[missedChar] ?? 0) + 1;
          }
        } else {
          surviving.push({ ...b, x: clampedX, y: nextY });
        }
      }

      bubblesRef.current = surviving;

      if (escapedCount > 0) {
        hpRef.current = Math.max(0, hpRef.current - escapedCount);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerBubbleEscapeSound();
        triggerGentleShake();

        if (hpRef.current <= 0) {
          setBubbles([]);
          finishSession('gameover');
          return;
        }
      }

      // Clean expired pop effects (> 650ms)
      if (popEffectsRef.current.length > 0) {
        popEffectsRef.current = popEffectsRef.current.filter((p) => now - p.createdAt < 650);
        setPopEffects([...popEffectsRef.current]);
      }

      // Live WPM & accuracy refresh
      const elapsedSec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round((correctCharsRef.current / 5) / (elapsedSec / 60)));
      const totalKeys = totalKeystrokesRef.current;
      setAccuracy(
        totalKeys > 0
          ? Math.max(0, Math.round(((totalKeys - errorsRef.current) / totalKeys) * 100))
          : 100
      );

      setBubbles([...bubblesRef.current]);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnBubble, finishSession, triggerBubbleEscapeSound, triggerGentleShake]);

  // Keyboard listener for bubble popping
  useEffect(() => {
    if (phase !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        return;
      }

      if (isPaused) return;
      if (e.key.length !== 1) return; // Ignore Shift, Tab, CapsLock, arrows, etc.

      const pressed = e.key.toLowerCase();
      if (pressed === ' ' || pressed === '/') {
        e.preventDefault();
      }

      totalKeystrokesRef.current += 1;

      const active = bubblesRef.current;
      if (active.length === 0) return;

      // Sort highest bubble first (smallest Y = closest to top)
      const sortedByHeight = [...active].sort((a, b) => a.y - b.y);

      let targetBubble: ActiveBubble | undefined;

      if (lockedIdRef.current !== null) {
        targetBubble = active.find((b) => b.id === lockedIdRef.current);
      }

      if (targetBubble) {
        const expected = targetBubble.text[targetBubble.typedCount];
        if (expected === pressed) {
          recordKeyPress(pressed, true);
          correctCharsRef.current += 1;
          targetBubble.typedCount += 1;
          setLastHitKey({ key: pressed, ok: true, at: Date.now() });

          if (targetBubble.typedCount >= targetBubble.text.length) {
            // Pop completed bubble!
            const newCombo = comboRef.current + 1;
            comboRef.current = newCombo;
            maxComboRef.current = Math.max(maxComboRef.current, newCombo);
            const mult = computeMultiplier(newCombo);
            const pts = levelRef.current.basePoints * mult;
            scoreRef.current += pts;
            poppedCountRef.current += 1;

            popEffectsRef.current.push({
              id: nextIdRef.current++,
              x: targetBubble.x,
              y: targetBubble.y,
              label: mult > 1 ? `+${pts} ×${mult}` : `+${pts}`,
              colorClass: 'text-emerald-300',
              createdAt: performance.now(),
            });

            bubblesRef.current = active.filter((b) => b.id !== targetBubble!.id);
            lockedIdRef.current = null;
            setLockedBubbleId(null);
            setScore(scoreRef.current);
            setCombo(newCombo);
            setBubbles([...bubblesRef.current]);
            setPopEffects([...popEffectsRef.current]);
            triggerBubblePopSound(newCombo);
          } else {
            // Mid-word correct hit
            triggerBubblePopSound(Math.max(1, comboRef.current));
            setBubbles([...bubblesRef.current]);
          }
        } else {
          // Wrong key while locked on a word
          errorsRef.current += 1;
          comboRef.current = 0;
          setCombo(0);
          setLastHitKey({ key: pressed, ok: false, at: Date.now() });
          if (expected) {
            recordKeyPress(expected, false);
            weakKeysRef.current[expected] = (weakKeysRef.current[expected] ?? 0) + 1;
          }
          triggerErrorSound();
          triggerGentleShake();
        }
        return;
      }

      // No bubble locked yet: find highest bubble starting with pressed char
      const matched = sortedByHeight.find((b) => b.text[0] === pressed);

      if (matched) {
        recordKeyPress(pressed, true);
        correctCharsRef.current += 1;
        matched.typedCount = 1;
        setLastHitKey({ key: pressed, ok: true, at: Date.now() });

        if (matched.text.length === 1) {
          // Single-letter bubble pops immediately!
          const newCombo = comboRef.current + 1;
          comboRef.current = newCombo;
          maxComboRef.current = Math.max(maxComboRef.current, newCombo);
          const mult = computeMultiplier(newCombo);
          const pts = levelRef.current.basePoints * mult;
          scoreRef.current += pts;
          poppedCountRef.current += 1;

          popEffectsRef.current.push({
            id: nextIdRef.current++,
            x: matched.x,
            y: matched.y,
            label: mult > 1 ? `+${pts} ×${mult}` : `+${pts}`,
            colorClass: 'text-cyan-200',
            createdAt: performance.now(),
          });

          bubblesRef.current = active.filter((b) => b.id !== matched.id);
          setScore(scoreRef.current);
          setCombo(newCombo);
          setBubbles([...bubblesRef.current]);
          setPopEffects([...popEffectsRef.current]);
          triggerBubblePopSound(newCombo);
        } else {
          // Lock onto word bubble
          lockedIdRef.current = matched.id;
          setLockedBubbleId(matched.id);
          triggerBubblePopSound(Math.max(1, comboRef.current));
          setBubbles([...bubblesRef.current]);
        }
      } else {
        // Wrong key pressed — record highest bubble's expected character as weak key
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        setLastHitKey({ key: pressed, ok: false, at: Date.now() });
        const topBubble = sortedByHeight[0];
        if (topBubble) {
          const expectedChar = topBubble.text[topBubble.typedCount] ?? topBubble.text[0];
          if (expectedChar) {
            recordKeyPress(expectedChar, false);
            weakKeysRef.current[expectedChar] = (weakKeysRef.current[expectedChar] ?? 0) + 1;
          }
        }
        triggerErrorSound();
        triggerGentleShake();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, isPaused, triggerBubblePopSound, triggerErrorSound, triggerGentleShake]);

  // Identify target bubble for virtual keyboard guidance (locked bubble or highest bubble)
  const prioritizedBubble = (() => {
    if (bubbles.length === 0) return null;
    if (lockedBubbleId !== null) {
      const locked = bubbles.find((b) => b.id === lockedBubbleId);
      if (locked) return locked;
    }
    return [...bubbles].sort((a, b) => a.y - b.y)[0] ?? null;
  })();

  const targetChar = prioritizedBubble
    ? prioritizedBubble.text[prioritizedBubble.typedCount] ?? prioritizedBubble.text[0] ?? ''
    : '';
  const targetFinger = targetChar ? fingerMap[targetChar.toLowerCase()] ?? -1 : -1;
  const targetFingerName = targetFinger >= 0 ? fingerNames[targetFinger] : null;
  const multiplier = computeMultiplier(combo);

  const toggleSound = () => {
    changeSoundTheme(soundTheme === 'off' ? 'mechanical' : 'off');
  };

  // ==========================================
  // RENDER 1: LEVEL SELECTION SCREEN
  // ==========================================
  if (phase === 'select') {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shadow-2xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </button>

          {savedBest !== null && (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>Rekor Terbaik: {savedBest} poin</span>
            </div>
          )}
        </div>

        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-sky-600 via-cyan-600 to-blue-700 p-6 sm:p-8 text-white shadow-lg">
          <div className="absolute -right-8 -top-10 h-44 w-44 rounded-full bg-white/15 blur-xl pointer-events-none" />
          <div className="absolute right-12 bottom-4 h-20 w-20 rounded-full border-2 border-white/25 bg-white/10 pointer-events-none" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Adaptive Touch Typing Game</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Bubbles</h1>
              <p className="text-sm sm:text-base text-sky-50/95 leading-relaxed">
                Pecahkan gelembung huruf dan kata yang melayang naik sebelum menyentuh batas atas! Dilengkapi kurikulum 5 tingkat, sorotan tuts keyboard virtual berwarna jari, serta efek audio Web API yang naik seiring combo.
              </p>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 border border-white/30 px-3 py-1 text-xs font-extrabold text-white">
                <span>Tombol: {selectedLevel.mode === 'words' ? 'Semua Huruf (Kata)' : selectedLevel.items.map((k) => k.toUpperCase()).join(', ')}</span>
              </div>
            </div>
            <img
              src="/images/games/bubbles.jpg"
              alt="Bubbles Game"
              className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl shrink-0"
            />
          </div>
        </div>

        {/* 5 Curriculum Levels Grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
              <Hand className="h-5 w-5 text-primary" />
              <span>Pilih Level Kurikulum 10 Jari</span>
            </h2>
            <span className="text-xs text-muted-foreground font-medium">
              Durasi: {BUBBLES_DURATION_SECONDS} detik · {BUBBLES_MAX_HP} Integrity Bars
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableLevels.map((lvl, idx) => {
              const isSelected = selectedLevel.title === lvl.title;
              return (
                <button
                  key={`${lvl.level}-${idx}`}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`text-left rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-md'
                      : 'border-border bg-card hover:border-primary/50 hover:bg-muted/40'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-lg bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                        {lvl.focusZoneLabel}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-muted-foreground">
                        +{lvl.basePoints} pts
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-foreground leading-snug">{lvl.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{lvl.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {(lvl.mode === 'words'
                      ? ['buku', 'nusa', 'bina', 'kata', 'jari']
                      : lvl.items
                    ).map((token) => (
                      <span
                        key={token}
                        className="rounded-md border border-border bg-background/80 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase text-foreground"
                      >
                        {token}
                      </span>
                    ))}
                    {lvl.mode === 'words' && (
                      <span className="text-[11px] text-muted-foreground px-1 self-center">
                        +{lvl.items.length - 5} kata
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Start Action Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="text-center sm:text-left">
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">
              Level Terpilih
            </div>
            <div className="text-base font-bold text-foreground">{selectedLevel.title}</div>
          </div>

          <button
            type="button"
            onClick={() => startGame(selectedLevel)}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Mulai Main Bubbles</span>
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER 2: SUMMARY / RESULT SCREEN
  // ==========================================
  if (phase === 'summary' && summary) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 py-4">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xl space-y-6 text-center">
          <div className="space-y-2">
            {summary.isNewBest && summary.score > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 px-3.5 py-1 text-xs font-extrabold text-amber-600 dark:text-amber-400">
                <Trophy className="h-3.5 w-3.5" />
                Rekor Baru Terpecahkan!
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 px-3.5 py-1 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                {summary.reason === 'timeup' ? 'Waktu 90 Detik Selesai!' : 'Integrity Habis (Game Over)'}
              </span>
            )}

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Hasil Sesi Bubbles
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">{selectedLevel.title}</p>
          </div>

          {/* Primary Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-border bg-muted/40 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Skor Akhir
              </div>
              <div className="mt-1 text-2xl font-black text-primary font-mono">{summary.score}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Best: {summary.bestScore}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/40 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Kecepatan
              </div>
              <div className="mt-1 text-2xl font-black text-foreground font-mono">
                {summary.wpm} <span className="text-xs font-semibold">WPM</span>
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                {summary.poppedCount} gelembung
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/40 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Akurasi
              </div>
              <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {summary.accuracy}%
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5">Ketepatan jari</div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/40 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Max Combo
              </div>
              <div className="mt-1 text-2xl font-black text-amber-500 font-mono">
                {summary.maxCombo}
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Hingga ×{computeMultiplier(summary.maxCombo)}
              </div>
            </div>
          </div>

          {/* Top 3 Weak Keys Evaluation */}
          <div className="rounded-2xl border border-border bg-muted/25 p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span>3 Tombol Paling Sering Salah / Terlewat (Weak Keys)</span>
            </div>

            {summary.topWeakKeys.length === 0 ? (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                Sempurna! Tidak ada tombol yang salah ditekan atau terlewat pada sesi ini.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {summary.topWeakKeys.map((wk, idx) => {
                  const fIdx = fingerMap[wk.key.toLowerCase()] ?? -1;
                  const fName = fIdx >= 0 ? fingerNames[fIdx] : 'Jari terkait';
                  return (
                    <div
                      key={wk.key}
                      className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-muted-foreground">#{idx + 1}</span>
                        <span
                          className="grid h-8 w-8 place-items-center rounded-lg font-mono text-sm font-black uppercase border"
                          style={{
                            borderColor: fIdx >= 0 ? `var(--finger-${fIdx})` : undefined,
                            backgroundColor:
                              fIdx >= 0 ? `color-mix(in oklab, var(--finger-${fIdx}) 18%, transparent)` : undefined,
                          }}
                        >
                          {wk.key}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{fName}</span>
                      </div>
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                        {wk.count}×
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startGame(selectedLevel)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-md hover:brightness-105 transition-all cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Main Lagi</span>
            </button>

            {!lockFocusKeys && (
              <button
                type="button"
                onClick={() => setPhase('select')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <span>Ganti Level</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToMenu}
              data-testid="summary-back-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-5 py-3 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{backLabel}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER 3: ACTIVE BUBBLES ARENA + KEYBOARD
  // ==========================================
  return (
    <div
      className={`space-y-3 max-w-5xl mx-auto select-none transition-transform duration-150 ${
        isShaking ? 'translate-x-1 -translate-y-0.5' : ''
      }`}
    >
      {/* Top HUD Bar */}
      <div className="rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3 sm:px-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        {/* Left: Back + Integrity HP (5 bars) & Timer */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBackToMenu}
            data-testid="game-back-btn"
            className="rounded-xl border border-border bg-background p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            title={backLabel}
            aria-label={backLabel}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex flex-col gap-1" title={`Integrity: ${hp}/${BUBBLES_MAX_HP}`}>
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Heart className="h-3 w-3 text-rose-500 fill-rose-500" />
              <span>Integrity</span>
            </div>
            <div className="flex items-center gap-1">
              {Array.from({ length: BUBBLES_MAX_HP }).map((_, i) => {
                const filled = i < hp;
                const barColor =
                  hp <= 1
                    ? 'bg-rose-500'
                    : hp <= 3
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';
                return (
                  <span
                    key={i}
                    className={`h-2.5 w-6 rounded-full transition-all duration-200 ${
                      filled ? barColor : 'bg-muted'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="h-8 w-px bg-border hidden sm:block" />

          <div className="flex items-center gap-2">
            <Clock
              className={`h-4 w-4 ${
                timeLeft <= 15 ? 'text-rose-500 animate-pulse' : 'text-cyan-500'
              }`}
            />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground leading-none">
                Waktu
              </div>
              <div
                className={`font-mono text-base font-black leading-tight ${
                  timeLeft <= 15 ? 'text-rose-500' : 'text-foreground'
                }`}
              >
                {timeLeft}s
              </div>
            </div>
          </div>
        </div>

        {/* Center: Live WPM, Accuracy, Score, Combo */}
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
              <Zap className="h-3 w-3 text-amber-500" />
              <span>WPM</span>
            </div>
            <div className="font-mono text-base font-black text-foreground">{wpm}</div>
          </div>

          <div className="text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
              <Target className="h-3 w-3 text-emerald-500" />
              <span>Akurasi</span>
            </div>
            <div className="font-mono text-base font-black text-emerald-600 dark:text-emerald-400">
              {accuracy}%
            </div>
          </div>

          <div className="text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Skor
            </div>
            <div className="font-mono text-lg font-black text-primary">{score}</div>
          </div>

          <div
            className={`rounded-xl border px-2.5 py-1 text-center transition-all ${
              multiplier > 1
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 scale-105'
                : 'border-border bg-muted/40 text-muted-foreground'
            }`}
          >
            <div className="text-[9px] font-bold uppercase tracking-wider leading-none">Combo</div>
            <div className="font-mono text-sm font-black leading-tight">
              ×{multiplier} <span className="text-[10px] opacity-80">({combo})</span>
            </div>
          </div>
        </div>

        {/* Right: Sound, Pause, Exit */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSound}
            className="rounded-xl border border-border bg-background p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={soundTheme === 'off' ? 'Nyalakan Suara' : 'Matikan Suara'}
          >
            {soundTheme === 'off' ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="rounded-xl border border-border bg-background p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={isPaused ? 'Lanjutkan (Esc)' : 'Jeda (Esc)'}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => finishSession('timeup')}
            className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            Selesai
          </button>
        </div>
      </div>

      {/* Ocean / Sky Bubble Arena */}
      <div
        className={`relative h-[340px] sm:h-[380px] w-full overflow-hidden rounded-3xl border shadow-lg transition-colors ${
          isShaking
            ? 'border-rose-500 ring-2 ring-rose-500/40'
            : 'border-cyan-500/30'
        } bg-gradient-to-b from-sky-900 via-cyan-800 to-blue-950`}
      >
        {/* Top Danger Escape Boundary Line */}
        <div className="absolute top-0 inset-x-0 h-5 bg-gradient-to-b from-rose-500/35 to-transparent border-b border-dashed border-rose-300/60 flex items-center justify-center pointer-events-none z-10">
          <span className="text-[9px] font-bold uppercase tracking-widest text-rose-100/90">
            Batas Atas — Pecahkan Sebelum Lolos!
          </span>
        </div>

        {/* Subtle Underwater Light Rays */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(125,211,252,0.22),transparent_70%)] pointer-events-none" />

        {/* Level Badge Watermark */}
        <div className="absolute bottom-3 left-4 z-10 rounded-full bg-black/25 backdrop-blur-xs border border-white/15 px-3 py-1 text-[11px] font-semibold text-sky-100">
          {selectedLevel.shortTitle} · {selectedLevel.focusZoneLabel}
        </div>

        {/* Active Rising Bubbles */}
        {bubbles.map((b) => {
          const isLocked = b.id === lockedBubbleId;
          const isPriority = prioritizedBubble?.id === b.id;
          const palette = BUBBLE_PALETTES[b.paletteIndex] ?? BUBBLE_PALETTES[0]!;
          const typedPart = b.text.slice(0, b.typedCount);
          const remainingPart = b.text.slice(b.typedCount);

          return (
            <div
              key={b.id}
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.sizePx}px`,
                height: `${b.sizePx}px`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br ${palette} border-2 backdrop-blur-xs shadow-lg flex items-center justify-center transition-transform duration-75 ${
                isLocked
                  ? 'ring-4 ring-amber-300 scale-110 z-20'
                  : isPriority
                  ? 'ring-2 ring-white/80 z-10'
                  : 'z-10'
              }`}
            >
              {/* Glossy Bubble Highlight Reflection */}
              <span className="absolute top-2 left-3 h-3 w-4 rounded-full bg-white/60 rotate-[-25deg] pointer-events-none" />

              <div className="font-mono text-base sm:text-lg font-black tracking-wide drop-shadow-sm px-1">
                {typedPart && (
                  <span className="text-emerald-200 underline decoration-2 underline-offset-4">
                    {typedPart}
                  </span>
                )}
                <span className="text-white">{remainingPart}</span>
              </div>
            </div>
          );
        })}

        {/* Popped Score Burst Effects */}
        {popEffects.map((ef) => (
          <div
            key={ef.id}
            style={{ left: `${ef.x}%`, top: `${ef.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 font-mono text-sm sm:text-base font-black ${ef.colorClass} animate-bounce pointer-events-none z-30 drop-shadow-md`}
          >
            {ef.label}
          </div>
        ))}

        {/* Pause Overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center gap-4 text-white">
            <h3 className="text-2xl font-extrabold">Permainan Dijeda</h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Lanjutkan</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('select')}
                className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20 cursor-pointer"
              >
                Ganti Level
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Minimalist QWERTY Finger-Coded Virtual Keyboard */}
      <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-muted-foreground">
              Target Tertinggi:
            </span>
            {targetChar ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-mono font-black text-primary uppercase">
                <span>{targetChar}</span>
                {targetFingerName && (
                  <span className="font-sans text-[11px] font-semibold text-foreground">
                    · {targetFingerName}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground italic">Menunggu gelembung...</span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'var(--finger-0)' }} />
            <span>Kelingking</span>
            <span className="inline-block h-2.5 w-2.5 rounded-full ml-1" style={{ background: 'var(--finger-1)' }} />
            <span>Manis</span>
            <span className="inline-block h-2.5 w-2.5 rounded-full ml-1" style={{ background: 'var(--finger-2)' }} />
            <span>Tengah</span>
            <span className="inline-block h-2.5 w-2.5 rounded-full ml-1" style={{ background: 'var(--finger-3)' }} />
            <span>Telunjuk</span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          {MINI_KEYBOARD_ROWS.map((row, rIdx) => (
            <div
              key={rIdx}
              className="flex items-center justify-center gap-1 sm:gap-1.5"
              style={{ paddingLeft: `${rIdx * 16}px` }}
            >
              {row.map((keyId) => {
                const fingerIdx = fingerMap[keyId] ?? 0;
                const isTarget = targetChar.toLowerCase() === keyId;
                const isHomeBump = keyId === 'f' || keyId === 'j';
                const recentHit =
                  lastHitKey &&
                  Date.now() - lastHitKey.at < 260 &&
                  lastHitKey.key === keyId
                    ? lastHitKey.ok
                      ? 'ok'
                      : 'bad'
                    : undefined;

                return (
                  <div
                    key={keyId}
                    data-active={isTarget ? 'true' : undefined}
                    data-hit={recentHit}
                    className={`key-cap relative grid h-9 w-8 sm:h-10 sm:w-10 place-items-center rounded-lg font-mono text-xs sm:text-sm font-bold uppercase transition-all ${
                      isTarget ? 'ring-2 ring-primary scale-105 z-10 shadow-md' : 'opacity-90'
                    }`}
                    style={{ ['--finger' as string]: `var(--finger-${fingerIdx})` }}
                    title={`${keyId.toUpperCase()} (${fingerNames[fingerIdx]})`}
                  >
                    <span>{keyId}</span>
                    {isHomeBump && (
                      <span className="absolute bottom-1 h-0.5 w-3 rounded-full bg-current opacity-80" />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
