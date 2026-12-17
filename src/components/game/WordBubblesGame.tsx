import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Play, ArrowLeft, Sparkles, Trophy, BookOpen, Gauge } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_MAX_HP,
  FJKD_DRILL_WORDS,
  WORD_BUBBLES_DIFFICULTIES,
  WORD_BUBBLES_DURATION_SECONDS,
  WORD_BUBBLES_WORDS_EN,
  WORD_BUBBLES_WORDS_ID,
  buildLockedModuleWordPool,
  type WordBubblesDifficultyConfig,
} from '@/core/constants/games';
import { getGameBestScore, saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import {
  GameHudBar,
  GameSummaryCard,
  type ArcadeGameSummary,
  type CommonArcadeGameProps,
} from './GameHudShell';
import { MiniVirtualKeyboard } from './MiniVirtualKeyboard';
import {
  WordBubblesThreeArena,
  type WordBubbleRenderItem,
  type WordBubblesThreeArenaHandle,
} from './WordBubblesThreeArena';

type LangMode = 'fjkd' | 'id' | 'en' | 'mix';

interface WordBubbleItem {
  id: number;
  word: string;
  typedCount: number;
  baseX: number;
  x: number;
  y: number;
  speed: number;
  amp: number;
  freq: number;
  phase: number;
  ageSec: number;
  paletteIndex: number;
}

interface PopBurst {
  id: number;
  x: number;
  y: number;
  label: string;
  createdAt: number;
}

function computeBubbleMultiplier(combo: number): number {
  if (combo >= 12) return 5;
  if (combo >= 9) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export const WordBubblesGame: React.FC<CommonArcadeGameProps> = ({
  focusKeys,
  lockFocusKeys = false,
  autoStart = false,
  moduleTitle,
  backLabel = 'Kembali ke Menu Game',
  onSessionComplete,
  onBackToMenu,
}) => {
  const {
    soundTheme,
    changeSoundTheme,
    triggerWordBubbleCharSound,
    triggerBubblePopSound,
    triggerBubbleEscapeSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const [langMode, setLangMode] = useState<LangMode>('fjkd');
  const [selectedDifficulty, setSelectedDifficulty] = useState<WordBubblesDifficultyConfig>(
    () => WORD_BUBBLES_DIFFICULTIES[0]!
  );
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [bubbles, setBubbles] = useState<WordBubbleItem[]>([]);
  const [bursts, setBursts] = useState<PopBurst[]>([]);
  const [lockedId, setLockedId] = useState<number | null>(null);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(WORD_BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [isEscapeFlash, setIsEscapeFlash] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('word-bubbles'));

  const wordPool = useMemo(() => {
    const cleanFocus = (focusKeys ?? []).map((k) => k.toLowerCase()).filter((k) => k.length === 1 && k !== ' ');
    if (lockFocusKeys && cleanFocus.length > 0) {
      return buildLockedModuleWordPool(
        cleanFocus,
        selectedDifficulty.minWordLen,
        selectedDifficulty.maxWordLen
      );
    }

    if (langMode === 'fjkd') {
      const byLength = FJKD_DRILL_WORDS.filter(
        (w) =>
          w.length >= selectedDifficulty.minWordLen && w.length <= selectedDifficulty.maxWordLen
      );
      return byLength.length >= 4 ? byLength : FJKD_DRILL_WORDS;
    }

    const raw =
      langMode === 'id'
        ? WORD_BUBBLES_WORDS_ID
        : langMode === 'en'
          ? WORD_BUBBLES_WORDS_EN
          : [...WORD_BUBBLES_WORDS_ID, ...WORD_BUBBLES_WORDS_EN];

    const byLength = raw.filter(
      (w) =>
        w.length >= selectedDifficulty.minWordLen && w.length <= selectedDifficulty.maxWordLen
    );
    const sized = byLength.length >= 8 ? byLength : raw;

    if (cleanFocus.length === 0) return sized;
    const focused = sized.filter((w) => cleanFocus.some((k) => w.includes(k)));
    return focused.length >= 4 ? focused : sized;
  }, [langMode, selectedDifficulty, focusKeys, lockFocusKeys]);

  const threeRef = useRef<WordBubblesThreeArenaHandle | null>(null);
  const bubblesRef = useRef<WordBubbleItem[]>([]);
  const burstsRef = useRef<PopBurst[]>([]);
  const lockedIdRef = useRef<number | null>(null);
  const wordPoolRef = useRef<string[]>(wordPool);
  const difficultyRef = useRef<WordBubblesDifficultyConfig>(selectedDifficulty);

  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const correctCharsRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const nextIdRef = useRef(1);
  const elapsedMsRef = useRef(0);
  const sinceLastSpawnRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const isEndingRef = useRef(false);

  useEffect(() => {
    wordPoolRef.current = wordPool;
    difficultyRef.current = selectedDifficulty;
  }, [wordPool, selectedDifficulty]);

  const syncThree = useCallback((list: WordBubbleItem[], activeLock: number | null) => {
    const renderItems: WordBubbleRenderItem[] = list.map((b) => ({
      id: b.id,
      xPct: b.x,
      yPct: b.y,
      scaleRatio: Math.min(1.42, 0.92 + Math.max(0, b.word.length - 3) * 0.11),
      paletteIndex: b.paletteIndex,
      isLocked: b.id === activeLock,
      ageSec: b.ageSec,
    }));
    threeRef.current?.syncBubbles(renderItems);
  }, []);

  const spawnBubble = useCallback((): WordBubbleItem => {
    const pool = wordPoolRef.current;
    const activeFirstChars = bubblesRef.current.map((b) => b.word[0]);
    const nonConflicting = pool.filter((w) => !activeFirstChars.includes(w[0]));
    const candidates = nonConflicting.length > 0 ? nonConflicting : pool;
    const word = candidates[Math.floor(Math.random() * candidates.length)] ?? 'bina';

    // Pick horizontal slot avoiding close collisions near bottom
    const bottomSlots = bubblesRef.current.filter((b) => b.y > 68).map((b) => b.baseX);
    let baseX = 16 + Math.random() * 68;
    for (let attempt = 0; attempt < 6; attempt++) {
      const tryX = 16 + Math.random() * 68;
      if (bottomSlots.every((sx) => Math.abs(sx - tryX) >= 16)) {
        baseX = tryX;
        break;
      }
    }

    const diff = difficultyRef.current;
    const progressiveBoost = Math.min(
      3.5,
      Math.floor(scoreRef.current / 100) * diff.progressiveSpeedBonus
    );
    const id = nextIdRef.current++;

    return {
      id,
      word,
      typedCount: 0,
      baseX,
      x: baseX,
      y: 92,
      speed: (diff.baseSpeed + progressiveBoost) * (0.92 + Math.random() * 0.16),
      amp: 2.6 + Math.random() * 2.2,
      freq: 1.15 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      ageSec: 0,
      paletteIndex: id % 5,
    };
  }, []);

  const finishSession = useCallback(
    (reason: 'timeup' | 'gameover') => {
      if (isEndingRef.current) return;
      isEndingRef.current = true;

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      const finalWpm = Math.round(correctCharsRef.current / 5 / (sec / 60));
      const tot = totalKeysRef.current;
      const finalAcc =
        tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100;

      const { isNewBest, bestScore } = saveGameScore('word-bubbles', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'word-bubbles',
        xpEarned: Math.max(20, Math.round(scoreRef.current / 8) + 15),
        wpm: finalWpm,
        accuracy: finalAcc,
      });

      if (reason === 'timeup' && scoreRef.current > 0) {
        triggerSuccessSound();
        try {
          confetti({ particleCount: 80, spread: 75, origin: { y: 0.6 } });
        } catch {
          // Ignore canvas
        }
      }

      const topWeakKeys = Object.entries(weakKeysRef.current)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      setSummary({
        gameTitle: 'Word Bubbles',
        score: scoreRef.current,
        bestScore,
        isNewBest,
        wpm: finalWpm,
        accuracy: finalAcc,
        hitsCount: hitsRef.current,
        maxCombo: maxComboRef.current,
        topWeakKeys,
        reason,
      });
      onSessionComplete?.({
        score: scoreRef.current,
        wpm: finalWpm,
        accuracy: finalAcc,
        hitsCount: hitsRef.current,
        elapsedSeconds: Math.round(sec),
        weakKeys: { ...weakKeysRef.current },
      });
      setPhase('summary');
    },
    [triggerSuccessSound, onSessionComplete]
  );

  const startGame = useCallback(() => {
    bubblesRef.current = [];
    const first = spawnBubble();
    bubblesRef.current = [first];
    burstsRef.current = [];
    lockedIdRef.current = null;
    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    correctCharsRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    sinceLastSpawnRef.current = 0;
    lastFrameAtRef.current = performance.now();
    isEndingRef.current = false;

    setBubbles([first]);
    setBursts([]);
    setLockedId(null);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(WORD_BUBBLES_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setLastHit(null);
    setIsEscapeFlash(false);
    setIsShaking(false);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [spawnBubble]);

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startGame();
    }
  }, [autoStart, startGame]);

  // Enter quick-start on ready screen
  useEffect(() => {
    if (phase !== 'ready') return;
    const onReadyKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.isComposing) {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onReadyKey);
    return () => window.removeEventListener('keydown', onReadyKey);
  }, [phase, startGame]);

  // 60 FPS Bubble Float Loop + Three.js Sync
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    let rafId = 0;
    lastFrameAtRef.current = performance.now();
    syncThree(bubblesRef.current, lockedIdRef.current);

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;
      sinceLastSpawnRef.current += dtMs;

      const rem = Math.max(0, WORD_BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      const diff = difficultyRef.current;
      const dynamicInterval = Math.max(
        950,
        diff.spawnIntervalMs - Math.floor(scoreRef.current / 120) * 65
      );
      if (
        bubblesRef.current.length === 0 ||
        (sinceLastSpawnRef.current >= dynamicInterval &&
          bubblesRef.current.length < diff.maxActive)
      ) {
        bubblesRef.current.push(spawnBubble());
        sinceLastSpawnRef.current = 0;
      }

      const dtSec = dtMs / 1000;
      const surviving: WordBubbleItem[] = [];
      let escaped = 0;

      for (const b of bubblesRef.current) {
        const nextY = b.y - b.speed * dtSec;
        const nextAge = b.ageSec + dtSec;
        const swayX = Math.max(
          11,
          Math.min(89, b.baseX + Math.sin(nextAge * b.freq + b.phase) * b.amp)
        );

        if (nextY <= 7) {
          escaped += 1;
          threeRef.current?.triggerEscapePop(b.id);
          if (lockedIdRef.current === b.id) {
            lockedIdRef.current = null;
            setLockedId(null);
          }
          const ch = b.word[b.typedCount] ?? b.word[0];
          if (ch) {
            recordKeyPress(ch, false);
            weakKeysRef.current[ch] = (weakKeysRef.current[ch] ?? 0) + 1;
          }
        } else {
          surviving.push({ ...b, x: swayX, y: nextY, ageSec: nextAge });
        }
      }

      bubblesRef.current = surviving;
      if (escaped > 0) {
        hpRef.current = Math.max(0, hpRef.current - escaped);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerBubbleEscapeSound();
        setIsEscapeFlash(true);
        window.setTimeout(() => setIsEscapeFlash(false), 320);
        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
      }

      if (burstsRef.current.length > 0) {
        burstsRef.current = burstsRef.current.filter((p) => now - p.createdAt < 700);
        setBursts([...burstsRef.current]);
      }

      syncThree(surviving, lockedIdRef.current);
      setBubbles([...surviving]);

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(correctCharsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnBubble, syncThree, finishSession, triggerBubbleEscapeSound]);

  // Typing + Auto-Lock + Backspace/Esc Unlock Handler
  useEffect(() => {
    if (phase !== 'playing') return;

    const unlockTarget = () => {
      const curLock = lockedIdRef.current;
      if (curLock === null) return false;
      bubblesRef.current = bubblesRef.current.map((b) =>
        b.id === curLock ? { ...b, typedCount: 0 } : b
      );
      lockedIdRef.current = null;
      setLockedId(null);
      syncThree(bubblesRef.current, null);
      setBubbles([...bubblesRef.current]);
      return true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (!isPaused && lockedIdRef.current !== null) {
          unlockTarget();
        } else {
          setIsPaused((p) => !p);
        }
        return;
      }

      if (isPaused) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        unlockTarget();
        return;
      }

      if (e.key.length !== 1) return;

      const pressed = e.key.toLowerCase();
      if (pressed === ' ' || pressed === '/') e.preventDefault();
      totalKeysRef.current += 1;

      const active = bubblesRef.current;
      if (active.length === 0) return;

      const sorted = [...active].sort((a, b) => a.y - b.y);
      const target =
        lockedIdRef.current !== null ? active.find((b) => b.id === lockedIdRef.current) : undefined;

      if (target) {
        const expected = target.word[target.typedCount]!;
        if (pressed === expected) {
          recordKeyPress(expected, true);
          correctCharsRef.current += 1;
          target.typedCount += 1;
          setLastHit({ key: pressed, ok: true, at: Date.now() });

          if (target.typedCount >= target.word.length) {
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
            const mult = computeBubbleMultiplier(nextCombo);
            const pts = target.word.length * 10 * mult;
            scoreRef.current += pts;
            hitsRef.current += 1;

            threeRef.current?.triggerPopBubble(target.id);
            burstsRef.current.push({
              id: nextIdRef.current++,
              x: target.x,
              y: target.y,
              label: mult > 1 ? `✨ +${pts} Combo ×${mult}!` : `✨ +${pts}`,
              createdAt: performance.now(),
            });

            bubblesRef.current = active.filter((b) => b.id !== target.id);
            lockedIdRef.current = null;
            setLockedId(null);
            setScore(scoreRef.current);
            setCombo(nextCombo);
            setBursts([...burstsRef.current]);
            triggerBubblePopSound(nextCombo);
          } else {
            triggerWordBubbleCharSound(Math.max(1, comboRef.current));
          }
          syncThree(bubblesRef.current, lockedIdRef.current);
          setBubbles([...bubblesRef.current]);
        } else {
          recordKeyPress(expected, false);
          weakKeysRef.current[expected] = (weakKeysRef.current[expected] ?? 0) + 1;
          errorsRef.current += 1;
          comboRef.current = 0;
          setCombo(0);
          setLastHit({ key: pressed, ok: false, at: Date.now() });
          triggerErrorSound();
          setIsShaking(true);
          window.setTimeout(() => setIsShaking(false), 200);
        }
        return;
      }

      // Auto-lock highest bubble starting with pressed character
      const matched = sorted.find((b) => b.word[0] === pressed);
      if (matched) {
        recordKeyPress(pressed, true);
        correctCharsRef.current += 1;
        matched.typedCount = 1;
        lockedIdRef.current = matched.id;
        setLockedId(matched.id);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        triggerWordBubbleCharSound(Math.max(1, comboRef.current));
        syncThree(bubblesRef.current, matched.id);
        setBubbles([...bubblesRef.current]);
      } else {
        const exp = sorted[0]?.word[0];
        if (exp) {
          recordKeyPress(exp, false);
          weakKeysRef.current[exp] = (weakKeysRef.current[exp] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        triggerErrorSound();
        setIsShaking(true);
        window.setTimeout(() => setIsShaking(false), 200);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isPaused,
    syncThree,
    triggerWordBubbleCharSound,
    triggerBubblePopSound,
    triggerErrorSound,
  ]);

  const prioritizedBubble =
    (lockedId !== null ? bubbles.find((b) => b.id === lockedId) : null) ??
    [...bubbles].sort((a, b) => a.y - b.y)[0] ??
    null;
  const targetChar = prioritizedBubble
    ? (prioritizedBubble.word[prioritizedBubble.typedCount] ?? prioritizedBubble.word[0] ?? '')
    : '';

  if (phase === 'ready') {
    return (
      <div className="h-full w-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </button>

        <div className="rounded-3xl border border-violet-500/30 bg-gradient-to-br from-sky-500 via-indigo-500 to-purple-600 p-6 sm:p-8 text-white shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src="/images/games/word-bubbles.jpg"
                alt="Word Bubbles"
                className="h-16 w-16 rounded-2xl object-cover border-2 border-white/40 shadow-md shrink-0"
              />
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider mb-1">
                  <Sparkles className="h-3 w-3 text-amber-200" />
                  <span>Words · Iridescent 3D Soap Bubbles</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Word Bubbles 3D — Gelembung Kata
                </h1>
                <p className="text-xs sm:text-sm text-sky-50">
                  Ketik kata di dalam gelembung sabun 3D mengilap sebelum melayang melewati batas atas!
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/20 border border-white/30 px-3 py-0.5 text-xs font-extrabold text-white">
                  <span>
                    {lockFocusKeys && focusKeys && focusKeys.length > 0
                      ? `${moduleTitle ?? 'Terkunci'}: ${focusKeys.map((k) => k.toUpperCase()).join(', ')}`
                      : langMode === 'fjkd'
                        ? 'Tombol: F, J, K, D'
                        : 'Tombol: Semua Huruf (Kata)'}
                  </span>
                </div>
              </div>
            </div>

            {savedBest !== null && (
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 border border-white/25 px-4 py-2 text-sm font-bold shrink-0">
                <Trophy className="h-4 w-4 text-amber-200" />
                <span>Best: {savedBest}</span>
              </div>
            )}
          </div>

          {focusKeys && focusKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 border border-amber-200/50 px-3.5 py-1 text-xs font-bold text-amber-50">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fokus Kata Mengandung: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
            </div>
          )}

          {/* Pilihan Bank Kata */}
          <div className="rounded-2xl bg-slate-950/25 border border-white/15 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <BookOpen className="h-4 w-4 text-amber-200" />
              <span>Pilihan Bank Kata</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'fjkd' as LangMode, label: 'Fokus F, J, K, D (Default)' },
                { id: 'id' as LangMode, label: 'Bahasa Indonesia' },
                { id: 'en' as LangMode, label: 'Bahasa Inggris Pendek' },
                { id: 'mix' as LangMode, label: 'Campuran (ID & EN)' },
              ]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`word-bubbles-lang-${opt.id}`}
                  onClick={() => setLangMode(opt.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer transition-all ${
                    langMode === opt.id
                      ? 'bg-white text-slate-900 border-amber-200 shadow-md'
                      : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Tingkat Kesulitan */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Gauge className="h-4 w-4 text-amber-200" />
              <span>Tingkat Kesulitan</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {WORD_BUBBLES_DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty.id === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    data-testid={`word-bubbles-diff-${diff.id}`}
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-lg'
                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black">{diff.label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active ? 'bg-slate-950/15 text-slate-900' : 'bg-white/15 text-white'
                        }`}
                      >
                        {diff.minWordLen}–{diff.maxWordLen} Huruf
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-snug ${
                        active ? 'text-slate-800' : 'text-sky-50/90'
                      }`}
                    >
                      {diff.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="text-xs text-sky-50 font-medium">
              Tips: Tekan Backspace / Esc untuk membatalkan kunci target kata.
            </div>
            <button
              type="button"
              data-testid="word-bubbles-start-btn"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Mulai Main Word Bubbles (Enter)</span>
            </button>
          </div>
        </div>
      </div>
      </div>
    );
  }

  if (phase === 'summary' && summary) {
    return (
      <GameSummaryCard
        summary={summary}
        onPlayAgain={startGame}
        onBackToMenu={onBackToMenu}
        backLabel={backLabel}
      />
    );
  }

  return (
    <div className={`h-full w-full flex flex-col gap-2 p-2 sm:p-3 overflow-hidden select-none ${isShaking ? 'translate-x-1' : ''}`}>
      <GameHudBar
        hp={hp}
        maxHp={BUBBLES_MAX_HP}
        timeLeft={timeLeft}
        wpm={wpm}
        accuracy={accuracy}
        score={score}
        combo={combo}
        isPaused={isPaused}
        isMuted={soundTheme === 'off'}
        onToggleMute={() => changeSoundTheme(soundTheme === 'off' ? 'mechanical' : 'off')}
        onTogglePause={() => setIsPaused((p) => !p)}
        onFinishEarly={() => finishSession('timeup')}
        onBackToMenu={onBackToMenu}
        backLabel={backLabel}
      />

      {/* Pastel 3D Sky & Soap Bubbles Arena + Projected Word Labels */}
      <div
        className={`relative flex-1 min-h-0 w-full rounded-2xl border shadow-lg overflow-hidden transition-colors duration-200 ${
          isEscapeFlash
            ? 'border-rose-500 ring-4 ring-rose-500/40'
            : 'border-violet-400/40'
        }`}
      >
        <WordBubblesThreeArena ref={threeRef} isPaused={isPaused} />

        {/* Top escape line indicator */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-6 bg-gradient-to-b from-rose-500/35 to-transparent border-b border-dashed border-rose-200/75 flex items-center justify-center z-10">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-950 dark:text-rose-100 drop-shadow-xs">
            Batas Atas — Pecahkan Gelembung Sebelum Lolos!
          </span>
        </div>

        {/* Soft Red Edge Vignette on Bubble Escape */}
        {isEscapeFlash && (
          <div className="pointer-events-none absolute inset-0 bg-rose-500/20 z-20 transition-opacity" />
        )}

        {/* Projected High-Contrast Word Overlays Centered Inside Each 3D Bubble */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {bubbles.map((b) => {
            const isLocked = b.id === lockedId;
            const typedPart = b.word.slice(0, b.typedCount);
            const nextChar = b.word[b.typedCount] ?? '';
            const restPart = b.word.slice(b.typedCount + 1);

            return (
              <div
                key={b.id}
                style={{ left: `${b.x}%`, top: `${b.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 backdrop-blur-[2px] transition-transform duration-75 ${
                  isLocked
                    ? 'bg-slate-950/85 ring-2 ring-amber-300 shadow-xl scale-110'
                    : 'bg-slate-950/65 shadow-md'
                }`}
              >
                <div className="font-mono text-sm sm:text-base font-black tracking-wide whitespace-nowrap">
                  {typedPart && (
                    <span className="text-emerald-300 underline decoration-2 underline-offset-4">
                      {typedPart}
                    </span>
                  )}
                  {nextChar && (
                    <span
                      className={
                        isLocked
                          ? 'rounded bg-amber-300 px-1 text-slate-950 mx-0.5'
                          : 'text-amber-200'
                      }
                    >
                      {nextChar}
                    </span>
                  )}
                  <span className="text-white">{restPart}</span>
                </div>
              </div>
            );
          })}

          {bursts.map((ef) => (
            <div
              key={ef.id}
              style={{ left: `${ef.x}%`, top: `${ef.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/95 px-2.5 py-0.5 font-mono text-xs sm:text-sm font-black text-slate-950 shadow-lg animate-bounce"
            >
              {ef.label}
            </div>
          ))}
        </div>

        {/* Target Lock Hint Pill */}
        {lockedId !== null && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-full bg-slate-950/75 border border-amber-300/60 px-3 py-1 text-[11px] font-bold text-amber-200">
            Target Terkunci · Tekan Backspace / Esc untuk batal
          </div>
        )}

        {isPaused && (
          <div className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
            <h3 className="text-2xl font-extrabold">Permainan Dijeda</h3>
            <p className="text-xs text-slate-300">Tekan Esc atau klik tombol di bawah untuk melanjutkan.</p>
            <button
              type="button"
              onClick={() => setIsPaused(false)}
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              Lanjutkan
            </button>
          </div>
        )}
      </div>

      {/* Real-time 10-finger Virtual Keyboard */}
      <MiniVirtualKeyboard
        targetChar={targetChar}
        lastHit={lastHit}
        caption={
          lockedId !== null
            ? 'Huruf Berikutnya (Terkunci):'
            : 'Gelembung Tertinggi Berikutnya:'
        }
      />
    </div>
  );
};
