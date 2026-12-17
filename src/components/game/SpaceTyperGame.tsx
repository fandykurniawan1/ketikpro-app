import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Play, ArrowLeft, Rocket, Sparkles, Trophy, BookOpen, Gauge } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_MAX_HP,
  FJKD_DRILL_WORDS,
  SPACE_TYPER_DIFFICULTIES,
  SPACE_TYPER_DURATION_SECONDS,
  WORD_BUBBLES_WORDS_EN,
  WORD_BUBBLES_WORDS_ID,
  buildLockedModuleWordPool,
  type SpaceTyperDifficultyConfig,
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
  SpaceThreeArena,
  type SpaceAsteroidRenderItem,
  type SpaceThreeArenaHandle,
} from './SpaceThreeArena';

type LangMode = 'fjkd' | 'id' | 'en' | 'mix';

interface AsteroidItem {
  id: number;
  word: string;
  typedCount: number;
  x: number; // % 14..86
  y: number; // % 6..84
  speed: number;
}

interface ExplosionEffect {
  id: number;
  x: number;
  y: number;
  label: string;
  createdAt: number;
}

function computeSpaceMultiplier(combo: number): number {
  if (combo >= 12) return 5;
  if (combo >= 9) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export const SpaceTyperGame: React.FC<CommonArcadeGameProps> = ({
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
    triggerSpaceLaserPewSound,
    triggerSpaceAsteroidBoomSound,
    triggerSpaceShieldHitSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const [langMode, setLangMode] = useState<LangMode>('fjkd');
  const [selectedDifficulty, setSelectedDifficulty] = useState<SpaceTyperDifficultyConfig>(
    () => SPACE_TYPER_DIFFICULTIES[0]!
  );
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [asteroids, setAsteroids] = useState<AsteroidItem[]>([]);
  const [explosions, setExplosions] = useState<ExplosionEffect[]>([]);
  const [lockedId, setLockedId] = useState<number | null>(null);
  const [wave, setWave] = useState(1);
  const [isShieldFlash, setIsShieldFlash] = useState(false);

  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(SPACE_TYPER_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('space-typer'));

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
      const sized = FJKD_DRILL_WORDS.filter(
        (w) =>
          w.length >= selectedDifficulty.minWordLen && w.length <= selectedDifficulty.maxWordLen
      );
      return sized.length >= 4 ? sized : FJKD_DRILL_WORDS;
    }

    const raw =
      langMode === 'id'
        ? WORD_BUBBLES_WORDS_ID
        : langMode === 'en'
          ? WORD_BUBBLES_WORDS_EN
          : [...WORD_BUBBLES_WORDS_ID, ...WORD_BUBBLES_WORDS_EN];

    const sized = raw.filter(
      (w) =>
        w.length >= selectedDifficulty.minWordLen && w.length <= selectedDifficulty.maxWordLen
    );
    const base = sized.length >= 8 ? sized : raw;

    if (cleanFocus.length === 0) return base;
    const focused = base.filter((w) => cleanFocus.some((k) => w.includes(k)));
    return focused.length >= 4 ? focused : base;
  }, [langMode, selectedDifficulty, focusKeys, lockFocusKeys]);

  const threeRef = useRef<SpaceThreeArenaHandle | null>(null);
  const asteroidsRef = useRef<AsteroidItem[]>([]);
  const explosionsRef = useRef<ExplosionEffect[]>([]);
  const lockedIdRef = useRef<number | null>(null);
  const wordPoolRef = useRef<string[]>(wordPool);
  const difficultyRef = useRef<SpaceTyperDifficultyConfig>(selectedDifficulty);

  const waveRef = useRef(1);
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

  const syncThree = useCallback((list: AsteroidItem[], activeLock: number | null) => {
    const items: SpaceAsteroidRenderItem[] = list.map((a) => ({
      id: a.id,
      xPct: a.x,
      yPct: a.y,
      wordLen: a.word.length,
      isLocked: a.id === activeLock,
    }));
    threeRef.current?.syncAsteroids(items);
  }, []);

  const spawnAsteroid = useCallback((waveNum: number): AsteroidItem => {
    const pool = wordPoolRef.current;
    const activeFirstChars = asteroidsRef.current.map((a) => a.word[0]);
    const nonConflicting = pool.filter((w) => !activeFirstChars.includes(w[0]));
    const candidates = nonConflicting.length > 0 ? nonConflicting : pool;
    const word = candidates[Math.floor(Math.random() * candidates.length)] ?? 'roket';

    const topSlots = asteroidsRef.current.filter((a) => a.y < 28).map((a) => a.x);
    let x = 16 + Math.random() * 68;
    for (let attempt = 0; attempt < 6; attempt++) {
      const tryX = 16 + Math.random() * 68;
      if (topSlots.every((sx) => Math.abs(sx - tryX) >= 16)) {
        x = tryX;
        break;
      }
    }

    const diff = difficultyRef.current;
    return {
      id: nextIdRef.current++,
      word,
      typedCount: 0,
      x,
      y: 8,
      speed: diff.baseSpeed + (waveNum - 1) * diff.waveSpeedBonus,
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

      const { isNewBest, bestScore } = saveGameScore('space-typer', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'space-typer',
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
        gameTitle: 'Space Typer',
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
    asteroidsRef.current = [];
    const first = spawnAsteroid(1);
    asteroidsRef.current = [first];
    explosionsRef.current = [];
    lockedIdRef.current = null;
    waveRef.current = 1;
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

    setAsteroids([first]);
    setExplosions([]);
    setLockedId(null);
    setWave(1);
    setIsShieldFlash(false);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(SPACE_TYPER_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setLastHit(null);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [spawnAsteroid]);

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

  // 60 FPS Asteroid Descent Loop + Three.js Sync
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    let rafId = 0;
    lastFrameAtRef.current = performance.now();
    syncThree(asteroidsRef.current, lockedIdRef.current);

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;
      sinceLastSpawnRef.current += dtMs;

      const rem = Math.max(0, SPACE_TYPER_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      const diff = difficultyRef.current;
      const intervalMs = Math.max(
        900,
        diff.spawnIntervalMs - (waveRef.current - 1) * 160
      );
      if (
        asteroidsRef.current.length === 0 ||
        (sinceLastSpawnRef.current >= intervalMs &&
          asteroidsRef.current.length < diff.maxActive)
      ) {
        asteroidsRef.current.push(spawnAsteroid(waveRef.current));
        sinceLastSpawnRef.current = 0;
      }

      const dtSec = dtMs / 1000;
      const surviving: AsteroidItem[] = [];
      let impacts = 0;

      for (const a of asteroidsRef.current) {
        const nextY = a.y + a.speed * dtSec;
        if (nextY >= 80) {
          impacts += 1;
          if (lockedIdRef.current === a.id) {
            lockedIdRef.current = null;
            setLockedId(null);
          }
          const ch = a.word[a.typedCount] ?? a.word[0];
          if (ch) {
            recordKeyPress(ch, false);
            weakKeysRef.current[ch] = (weakKeysRef.current[ch] ?? 0) + 1;
          }
        } else {
          surviving.push({ ...a, y: nextY });
        }
      }

      asteroidsRef.current = surviving;
      if (impacts > 0) {
        hpRef.current = Math.max(0, hpRef.current - impacts);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        threeRef.current?.triggerShieldImpact();
        triggerSpaceShieldHitSound();
        setIsShieldFlash(true);
        window.setTimeout(() => setIsShieldFlash(false), 320);

        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
      }

      if (explosionsRef.current.length > 0) {
        explosionsRef.current = explosionsRef.current.filter((ex) => now - ex.createdAt < 700);
        setExplosions([...explosionsRef.current]);
      }

      syncThree(surviving, lockedIdRef.current);
      setAsteroids([...surviving]);

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(correctCharsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnAsteroid, syncThree, finishSession, triggerSpaceShieldHitSound]);

  // Typing + Auto-Lock + Laser Fire + Backspace/Esc Cancel Lock
  useEffect(() => {
    if (phase !== 'playing') return;

    const unlockTarget = () => {
      const curLock = lockedIdRef.current;
      if (curLock === null) return false;
      asteroidsRef.current = asteroidsRef.current.map((a) =>
        a.id === curLock ? { ...a, typedCount: 0 } : a
      );
      lockedIdRef.current = null;
      setLockedId(null);
      syncThree(asteroidsRef.current, null);
      setAsteroids([...asteroidsRef.current]);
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

      const active = asteroidsRef.current;
      if (active.length === 0) return;

      const sorted = [...active].sort((a, b) => b.y - a.y); // closest to rocket first
      const target =
        lockedIdRef.current !== null
          ? active.find((a) => a.id === lockedIdRef.current)
          : undefined;

      if (target) {
        const expected = target.word[target.typedCount]!;
        if (pressed === expected) {
          recordKeyPress(expected, true);
          correctCharsRef.current += 1;
          target.typedCount += 1;
          setLastHit({ key: pressed, ok: true, at: Date.now() });
          threeRef.current?.triggerFireLaser(target.id);

          if (target.typedCount >= target.word.length) {
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
            hitsRef.current += 1;

            const nextWave = 1 + Math.floor(hitsRef.current / 6);
            if (nextWave > waveRef.current) {
              waveRef.current = nextWave;
              setWave(nextWave);
            }

            const mult = computeSpaceMultiplier(nextCombo);
            const pts = target.word.length * 12 * mult;
            scoreRef.current += pts;

            threeRef.current?.triggerExplodeAsteroid(target.id, nextCombo);
            explosionsRef.current.push({
              id: nextIdRef.current++,
              x: target.x,
              y: target.y,
              label: mult > 1 ? `💥 +${pts} Combo ×${mult}!` : `💥 +${pts}`,
              createdAt: performance.now(),
            });

            asteroidsRef.current = active.filter((a) => a.id !== target.id);
            lockedIdRef.current = null;
            setLockedId(null);
            setScore(scoreRef.current);
            setCombo(nextCombo);
            setExplosions([...explosionsRef.current]);
            triggerSpaceAsteroidBoomSound(nextCombo);
          } else {
            triggerSpaceLaserPewSound(Math.max(1, comboRef.current));
          }
          syncThree(asteroidsRef.current, lockedIdRef.current);
          setAsteroids([...asteroidsRef.current]);
        } else {
          recordKeyPress(expected, false);
          weakKeysRef.current[expected] = (weakKeysRef.current[expected] ?? 0) + 1;
          errorsRef.current += 1;
          comboRef.current = 0;
          setCombo(0);
          setLastHit({ key: pressed, ok: false, at: Date.now() });
          triggerErrorSound();
        }
        return;
      }

      const matched = sorted.find((a) => a.word[0] === pressed);
      if (matched) {
        recordKeyPress(pressed, true);
        correctCharsRef.current += 1;
        matched.typedCount = 1;
        lockedIdRef.current = matched.id;
        setLockedId(matched.id);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        threeRef.current?.triggerFireLaser(matched.id);
        triggerSpaceLaserPewSound(Math.max(1, comboRef.current));
        syncThree(asteroidsRef.current, matched.id);
        setAsteroids([...asteroidsRef.current]);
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
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isPaused,
    syncThree,
    triggerSpaceLaserPewSound,
    triggerSpaceAsteroidBoomSound,
    triggerErrorSound,
  ]);

  const prioritized =
    (lockedId !== null ? asteroids.find((a) => a.id === lockedId) : null) ??
    [...asteroids].sort((a, b) => b.y - a.y)[0] ??
    null;
  const targetChar = prioritized
    ? (prioritized.word[prioritized.typedCount] ?? prioritized.word[0] ?? '')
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

        <div className="rounded-3xl border border-indigo-500/35 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-900 p-6 sm:p-8 text-white shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src="/images/games/space-typer.jpg"
                alt="Space Typer"
                className="h-16 w-16 rounded-2xl object-cover border-2 border-white/40 shadow-md shrink-0"
              />
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 border border-cyan-400/35 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider mb-1 text-cyan-200">
                  <Rocket className="h-3 w-3" />
                  <span>Blast the Asteroids 3D</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Space Typer 3D — Penembak Asteroid
                </h1>
                <p className="text-xs sm:text-sm text-indigo-100">
                  Lindungi pesawat roketmu! Ketik huruf awal untuk mengunci target & tembakkan laser 3D!
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-cyan-400/20 border border-cyan-300/40 px-3 py-0.5 text-xs font-extrabold text-cyan-100">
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
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white/10 border border-white/20 px-4 py-2 text-sm font-bold shrink-0">
                <Trophy className="h-4 w-4 text-amber-300" />
                <span>Best: {savedBest}</span>
              </div>
            )}
          </div>

          {focusKeys && focusKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3.5 py-1 text-xs font-bold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fokus Kata Mengandung: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
            </div>
          )}

          {/* Pilihan Bank Kata */}
          <div className="rounded-2xl bg-black/30 border border-white/15 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <BookOpen className="h-4 w-4 text-cyan-300" />
              <span>Pilihan Bank Kata Asteroid</span>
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
                  data-testid={`space-typer-lang-${opt.id}`}
                  onClick={() => setLangMode(opt.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer transition-all ${
                    langMode === opt.id
                      ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-md'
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
              <Gauge className="h-4 w-4 text-amber-300" />
              <span>Tingkat Kesulitan & Gelombang (Wave)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SPACE_TYPER_DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty.id === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    data-testid={`space-typer-diff-${diff.id}`}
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
                        active ? 'text-slate-800' : 'text-indigo-100/90'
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
            <div className="text-xs text-indigo-200 font-medium">
              Tips: Tekan Backspace / Esc untuk membatalkan kunci target asteroid.
            </div>
            <button
              type="button"
              data-testid="space-typer-start-btn"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-7 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Luncurkan Roket! (Enter)</span>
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
    <div className="h-full w-full flex flex-col gap-2 p-2 sm:p-3 overflow-hidden select-none">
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

      {/* 3D Deep Space Arena + Projected Word Labels */}
      <div
        className={`relative flex-1 min-h-0 w-full rounded-2xl border shadow-xl overflow-hidden transition-colors duration-200 ${
          isShieldFlash
            ? 'border-rose-500 ring-4 ring-rose-500/45'
            : 'border-indigo-500/40'
        }`}
      >
        <SpaceThreeArena ref={threeRef} isPaused={isPaused} />

        {/* Wave & Target Cancel Pill */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-10">
          <div className="rounded-full border border-cyan-400/40 bg-slate-950/75 backdrop-blur-xs px-3.5 py-1 text-xs font-extrabold text-cyan-200 shadow-md">
            Gelombang (Wave) {wave} · {selectedDifficulty.label}
          </div>
          {lockedId !== null && (
            <div className="rounded-full bg-slate-950/75 border border-cyan-300/60 px-3 py-1 text-[11px] font-bold text-cyan-200">
              Target Terkunci · Tekan Backspace / Esc untuk batal
            </div>
          )}
        </div>

        {/* Shield Impact Red Vignette */}
        {isShieldFlash && (
          <div className="pointer-events-none absolute inset-0 bg-rose-500/20 z-20" />
        )}

        {/* Projected High-Contrast Asteroid Word Overlays */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {asteroids.map((a) => {
            const isLocked = a.id === lockedId;
            const typedPart = a.word.slice(0, a.typedCount);
            const nextChar = a.word[a.typedCount] ?? '';
            const restPart = a.word.slice(a.typedCount + 1);

            return (
              <div
                key={a.id}
                style={{ left: `${a.x}%`, top: `${a.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-xl px-3 py-1 backdrop-blur-[2px] transition-transform duration-75 ${
                  isLocked
                    ? 'bg-slate-950/90 ring-2 ring-cyan-300 shadow-xl scale-110'
                    : 'bg-slate-950/70 border border-white/15 shadow-md'
                }`}
              >
                <div className="font-mono text-sm sm:text-base font-black tracking-wide whitespace-nowrap">
                  {typedPart && (
                    <span className="text-cyan-300 underline decoration-2 underline-offset-4">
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

          {explosions.map((ex) => (
            <div
              key={ex.id}
              style={{ left: `${ex.x}%`, top: `${ex.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400 px-2.5 py-0.5 font-mono text-xs sm:text-sm font-black text-slate-950 shadow-lg animate-bounce"
            >
              {ex.label}
            </div>
          ))}
        </div>

        {isPaused && (
          <div className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
            <h3 className="text-2xl font-extrabold">Misi Dijeda</h3>
            <p className="text-xs text-slate-300">Tekan Esc atau klik tombol di bawah untuk melanjutkan.</p>
            <button
              type="button"
              onClick={() => setIsPaused(false)}
              className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-cyan-300 cursor-pointer"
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
            ? 'Tembak Huruf Berikutnya (Terkunci):'
            : 'Asteroid Terdekat Berikutnya:'
        }
      />
    </div>
  );
};
