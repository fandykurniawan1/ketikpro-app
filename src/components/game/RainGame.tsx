import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  CloudRain,
  Play,
  ArrowLeft,
  Sparkles,
  Trophy,
  Waves,
  Heart,
  Zap,
  Target,
  Volume2,
  VolumeX,
  Pause,
  Droplets,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_MAX_HP,
  FJKD_DRILL_WORDS,
  RAIN_LEVELS,
  buildFocusedWordPool,
  isFjdkSubset,
  type RainLevelConfig,
} from '@/core/constants/games';
import { getGameBestScore, saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import {
  GameSummaryCard,
  type ArcadeGameSummary,
  type CommonArcadeGameProps,
} from './GameHudShell';
import { MiniVirtualKeyboard } from './MiniVirtualKeyboard';
import { RainThreeBackdrop, type RainThreeBackdropHandle } from './RainThreeBackdrop';

type RainLangOption = 'id' | 'en' | 'mix';

interface RainDrop {
  id: number;
  word: string;
  typedCount: number;
  baseX: number;
  x: number;
  y: number;
  speed: number;
  bornAt: number;
  phase: number;
  swayAmp: number;
  spawnScale: number;
}

interface WaterSplash {
  id: number;
  x: number;
  createdAt: number;
}

interface PopBurst {
  id: number;
  x: number;
  y: number;
  label: string;
  createdAt: number;
}

function computeRainMultiplier(combo: number): number {
  if (combo >= 12) return 5;
  if (combo >= 9) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export const RainGame: React.FC<CommonArcadeGameProps> = ({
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
    triggerRainKeyTapSound,
    triggerRainDropSound,
    triggerRainSplashSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const availableLevels = useMemo(() => {
    const cleanFocus = (focusKeys ?? [])
      .map((k) => k.toLowerCase())
      .filter((k) => k.length === 1 && k !== ' ');
    if (cleanFocus.length === 0) return RAIN_LEVELS;

    const usePureFjdk = lockFocusKeys && isFjdkSubset(cleanFocus);
    const words = usePureFjdk ? FJKD_DRILL_WORDS : buildFocusedWordPool(cleanFocus);

    const adaptiveLevel: RainLevelConfig = {
      level: 1,
      title: usePureFjdk
        ? `Latihan 08: Fokus [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`
        : `Mode Adaptif: Fokus Tombol [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`,
      shortTitle: usePureFjdk ? 'Latihan 08 · FJDK' : 'Fokus Weak Keys',
      desc: usePureFjdk
        ? 'Pola 2–4 huruf murni menggunakan tombol F, J, D, K.'
        : `Memprioritaskan kata yang memuat tombol lemahmu (${cleanFocus
            .map((k) => k.toUpperCase())
            .join(', ')}).`,
      keyScopeLabel: usePureFjdk ? 'Terkunci · Tombol F, J, D, K' : 'Rekomendasi Weak Keys',
      baseSpeed: 6.4,
      spawnIntervalMs: 2100,
      maxActive: 4,
      wordsId: words,
      wordsEn: usePureFjdk ? words : undefined,
    };
    return lockFocusKeys ? [adaptiveLevel] : [adaptiveLevel, ...RAIN_LEVELS];
  }, [focusKeys, lockFocusKeys]);

  const [selectedLevel, setSelectedLevel] = useState<RainLevelConfig>(() => availableLevels[0]!);
  const [langOption, setLangOption] = useState<RainLangOption>('id');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [drops, setDrops] = useState<RainDrop[]>([]);
  const [splashes, setSplashes] = useState<WaterSplash[]>([]);
  const [popBursts, setPopBursts] = useState<PopBurst[]>([]);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [wave, setWave] = useState(1);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lockedId, setLockedId] = useState<number | null>(null);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [redAlertFlash, setRedAlertFlash] = useState(false);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('rain'));

  const wordPool = useMemo(() => {
    const enList = selectedLevel.wordsEn ?? [];
    if (enList.length === 0) return selectedLevel.wordsId;
    if (langOption === 'en') return enList;
    if (langOption === 'mix') return [...selectedLevel.wordsId, ...enList];
    return selectedLevel.wordsId;
  }, [selectedLevel, langOption]);

  // Simulation refs for smooth 60fps RAF and accurate keydown handling
  const dropsRef = useRef<RainDrop[]>([]);
  const threeRef = useRef<RainThreeBackdropHandle | null>(null);
  const splashesRef = useRef<WaterSplash[]>([]);
  const burstsRef = useRef<PopBurst[]>([]);
  const hpRef = useRef(BUBBLES_MAX_HP);
  const waveRef = useRef(1);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const correctCharsRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const lockedIdRef = useRef<number | null>(null);
  const nextIdRef = useRef(1);
  const elapsedMsRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const levelRef = useRef<RainLevelConfig>(selectedLevel);
  const poolRef = useRef<string[]>(wordPool);
  const isEndingRef = useRef(false);

  useEffect(() => {
    levelRef.current = selectedLevel;
    poolRef.current = wordPool;
  }, [selectedLevel, wordPool]);

  const triggerGentleShake = useCallback((withRedFlash = false) => {
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 240);
    if (withRedFlash) {
      setRedAlertFlash(true);
      window.setTimeout(() => setRedAlertFlash(false), 320);
    }
  }, []);

  /**
   * Memunculkan tetesan kata dengan menghindari awalan huruf yang sama dengan tetesan aktif
   * dan menjaga jarak horizontal agar posisi antar tetesan tidak menumpuk.
   */
  const spawnDrop = useCallback((waveNum: number): RainDrop => {
    const pool = poolRef.current;
    const active = dropsRef.current;

    // Prioritaskan hindari huruf awal yang sama dengan semua tetesan aktif (terutama di zona atas y < 55%)
    const usedInitialsUpper = new Set(
      active.filter((d) => d.y < 55).map((d) => d.word[0]?.toLowerCase()).filter(Boolean)
    );
    const usedInitialsAll = new Set(
      active.map((d) => d.word[0]?.toLowerCase()).filter(Boolean)
    );

    let candidates = pool.filter((w) => !usedInitialsAll.has(w[0]?.toLowerCase()));
    if (candidates.length === 0) {
      candidates = pool.filter((w) => !usedInitialsUpper.has(w[0]?.toLowerCase()));
    }
    if (candidates.length === 0) {
      candidates = pool;
    }

    const word = candidates[Math.floor(Math.random() * candidates.length)]!;

    // Pilih posisi X dengan jarak aman dari tetesan yang masih berada di bagian atas
    const upperDrops = active.filter((d) => d.y < 30);
    let chosenX = 14 + Math.random() * 72;
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidateX = 14 + Math.random() * 72;
      const tooClose = upperDrops.some((d) => Math.abs(d.x - candidateX) < 15);
      if (!tooClose) {
        chosenX = candidateX;
        break;
      }
    }

    const speedMultiplier = 1 + (waveNum - 1) * 0.14;
    const now = performance.now();
    threeRef.current?.pulseCloudAt(chosenX);

    return {
      id: nextIdRef.current++,
      word,
      typedCount: 0,
      baseX: chosenX,
      x: chosenX,
      y: 9,
      speed: levelRef.current.baseSpeed * speedMultiplier * (0.94 + Math.random() * 0.14),
      bornAt: now,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 1.2 + Math.random() * 1.4,
      spawnScale: 0.2,
    };
  }, []);

  const finishSession = useCallback(
    (reason: 'timeup' | 'gameover') => {
      if (isEndingRef.current) return;
      isEndingRef.current = true;

      const elapsedSec = Math.max(1, elapsedMsRef.current / 1000);
      const finalWpm = Math.round(correctCharsRef.current / 5 / (elapsedSec / 60));
      const totalK = totalKeysRef.current;
      const finalAcc =
        totalK > 0 ? Math.max(0, Math.round(((totalK - errorsRef.current) / totalK) * 100)) : 100;

      const { isNewBest, bestScore } = saveGameScore('rain', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
        level: levelRef.current.level,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'rain',
        xpEarned: Math.max(20, Math.round(scoreRef.current / 8) + 15),
        wpm: finalWpm,
        accuracy: finalAcc,
      });

      if (reason === 'timeup' && scoreRef.current > 0) {
        triggerSuccessSound();
        try {
          confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
        } catch {
          // Ignore headless canvas
        }
      }

      const topWeakKeys = Object.entries(weakKeysRef.current)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      setSummary({
        gameTitle: 'Rain',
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
        elapsedSeconds: Math.round(elapsedSec),
        weakKeys: { ...weakKeysRef.current },
      });
      setPhase('summary');
    },
    [triggerSuccessSound, onSessionComplete]
  );

  const startGame = useCallback(() => {
    levelRef.current = selectedLevel;
    poolRef.current = wordPool;
    dropsRef.current = [];
    splashesRef.current = [];
    burstsRef.current = [];

    const first = spawnDrop(1);
    dropsRef.current = [first];
    hpRef.current = BUBBLES_MAX_HP;
    waveRef.current = 1;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    correctCharsRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    lockedIdRef.current = null;
    elapsedMsRef.current = 0;
    const now = performance.now();
    lastSpawnAtRef.current = now;
    lastFrameAtRef.current = now;
    isEndingRef.current = false;

    setDrops([first]);
    setSplashes([]);
    setPopBursts([]);
    setHp(BUBBLES_MAX_HP);
    setWave(1);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setLockedId(null);
    setLastHit(null);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [selectedLevel, wordPool, spawnDrop]);

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startGame();
    }
  }, [autoStart, startGame]);

  // Pulse cloud gently when entering active arena so the initial drop lights up the sky
  useEffect(() => {
    if (phase !== 'playing') return;
    const raf = window.requestAnimationFrame(() => {
      const firstX = dropsRef.current[0]?.x ?? 50;
      threeRef.current?.pulseCloudAt(firstX);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [phase]);

  // 60fps falling rain physics & wave scaling loop
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    let rafId = 0;
    lastFrameAtRef.current = performance.now();

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;

      const cfg = levelRef.current;
      const currentWave = waveRef.current;
      const waveInterval = Math.max(820, cfg.spawnIntervalMs - (currentWave - 1) * 140);
      const maxDrops = Math.min(7, cfg.maxActive + Math.floor((currentWave - 1) / 2));

      if (now - lastSpawnAtRef.current >= waveInterval && dropsRef.current.length < maxDrops) {
        dropsRef.current.push(spawnDrop(currentWave));
        lastSpawnAtRef.current = now;
      }

      const dtSec = dtMs / 1000;
      const surviving: RainDrop[] = [];
      let missed = 0;

      for (const d of dropsRef.current) {
        const nextY = d.y + d.speed * dtSec;
        const ageSec = Math.max(0, (now - d.bornAt) / 1000);
        const spawnScale = Math.min(1, 0.2 + (ageSec / 0.34) * 0.8);
        const swayX = Math.max(
          10,
          Math.min(90, d.baseX + Math.sin(ageSec * 1.8 + d.phase) * d.swayAmp)
        );

        if (nextY >= 85) {
          missed += 1;
          if (lockedIdRef.current === d.id) {
            lockedIdRef.current = null;
            setLockedId(null);
          }
          splashesRef.current.push({
            id: nextIdRef.current++,
            x: swayX,
            createdAt: now,
          });
          threeRef.current?.spawnLakeImpactAt(swayX);
          const ch = d.word[d.typedCount] ?? d.word[0];
          if (ch) {
            recordKeyPress(ch, false);
            weakKeysRef.current[ch] = (weakKeysRef.current[ch] ?? 0) + 1;
          }
        } else {
          surviving.push({ ...d, x: swayX, y: nextY, spawnScale });
        }
      }

      dropsRef.current = surviving;

      if (missed > 0) {
        hpRef.current = Math.max(0, hpRef.current - missed);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        setSplashes([...splashesRef.current]);
        triggerRainSplashSound();
        triggerGentleShake(true);

        if (hpRef.current <= 0) {
          setDrops([]);
          finishSession('gameover');
          return;
        }
      }

      if (splashesRef.current.length > 0) {
        splashesRef.current = splashesRef.current.filter((s) => now - s.createdAt < 700);
        setSplashes([...splashesRef.current]);
      }
      if (burstsRef.current.length > 0) {
        burstsRef.current = burstsRef.current.filter((b) => now - b.createdAt < 650);
        setPopBursts([...burstsRef.current]);
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(correctCharsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      setDrops([...dropsRef.current]);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnDrop, finishSession, triggerRainSplashSound, triggerGentleShake]);

  // Keyboard listener with target auto-lock and Backspace/Esc unlock
  useEffect(() => {
    if (phase !== 'playing') return;

    const unlockTarget = () => {
      if (lockedIdRef.current === null) return false;
      dropsRef.current = dropsRef.current.map((d) =>
        d.id === lockedIdRef.current ? { ...d, typedCount: 0 } : d
      );
      lockedIdRef.current = null;
      setLockedId(null);
      setDrops([...dropsRef.current]);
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

      const active = dropsRef.current;
      if (active.length === 0) return;

      // Sort drops lowest first (closest to lake surface)
      const sortedLowestFirst = [...active].sort((a, b) => b.y - a.y);

      const lockedDrop =
        lockedIdRef.current !== null ? active.find((d) => d.id === lockedIdRef.current) : undefined;

      if (lockedDrop) {
        const exp = lockedDrop.word[lockedDrop.typedCount]!;
        const ok = exp === pressed;
        recordKeyPress(exp, ok);

        if (ok) {
          correctCharsRef.current += 1;
          lockedDrop.typedCount += 1;
          setLastHit({ key: pressed, ok: true, at: Date.now() });

          if (lockedDrop.typedCount >= lockedDrop.word.length) {
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
            hitsRef.current += 1;

            const nextWave = 1 + Math.floor(hitsRef.current / 6);
            if (nextWave > waveRef.current) {
              waveRef.current = nextWave;
              setWave(nextWave);
            }

            const mult = computeRainMultiplier(nextCombo);
            const pts = lockedDrop.word.length * 10 * mult;
            scoreRef.current += pts;

            burstsRef.current.push({
              id: nextIdRef.current++,
              x: lockedDrop.x,
              y: lockedDrop.y,
              label: mult > 1 ? `+${pts} · Combo ×${mult}!` : `+${pts}`,
              createdAt: performance.now(),
            });

            threeRef.current?.spawnWordSplashAt(lockedDrop.x, lockedDrop.y);
            dropsRef.current = active.filter((d) => d.id !== lockedDrop.id);
            lockedIdRef.current = null;
            setLockedId(null);
            setScore(scoreRef.current);
            setCombo(nextCombo);
            setPopBursts([...burstsRef.current]);
            triggerRainDropSound(nextCombo);
          } else {
            triggerRainKeyTapSound(comboRef.current);
          }
          setDrops([...dropsRef.current]);
        } else {
          errorsRef.current += 1;
          comboRef.current = 0;
          setCombo(0);
          setLastHit({ key: pressed, ok: false, at: Date.now() });
          weakKeysRef.current[exp] = (weakKeysRef.current[exp] ?? 0) + 1;
          triggerErrorSound();
          triggerGentleShake();
        }
        return;
      }

      // Auto-lock lowest raindrop whose first letter matches pressed key
      const matched = sortedLowestFirst.find((d) => d.word[0]?.toLowerCase() === pressed);
      if (matched) {
        recordKeyPress(pressed, true);
        correctCharsRef.current += 1;
        matched.typedCount = 1;
        setLastHit({ key: pressed, ok: true, at: Date.now() });

        if (matched.word.length === 1) {
          const nextCombo = comboRef.current + 1;
          comboRef.current = nextCombo;
          maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
          hitsRef.current += 1;
          const mult = computeRainMultiplier(nextCombo);
          const pts = 15 * mult;
          scoreRef.current += pts;
          threeRef.current?.spawnWordSplashAt(matched.x, matched.y);
          dropsRef.current = active.filter((d) => d.id !== matched.id);
          setScore(scoreRef.current);
          setCombo(nextCombo);
          triggerRainDropSound(nextCombo);
        } else {
          lockedIdRef.current = matched.id;
          setLockedId(matched.id);
          triggerRainKeyTapSound(comboRef.current);
        }
        setDrops([...dropsRef.current]);
      } else {
        const urgentExp = sortedLowestFirst[0]?.word[0]?.toLowerCase();
        if (urgentExp) {
          recordKeyPress(urgentExp, false);
          weakKeysRef.current[urgentExp] = (weakKeysRef.current[urgentExp] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        triggerErrorSound();
        triggerGentleShake();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isPaused,
    triggerRainKeyTapSound,
    triggerRainDropSound,
    triggerErrorSound,
    triggerGentleShake,
  ]);

  // Identify target drop for Virtual Keyboard guidance
  const prioritizedDrop =
    (lockedId !== null ? drops.find((d) => d.id === lockedId) : null) ??
    [...drops].sort((a, b) => b.y - a.y)[0] ??
    null;
  const nextChar = prioritizedDrop
    ? (prioritizedDrop.word[prioritizedDrop.typedCount] ?? prioritizedDrop.word[0] ?? '')
    : '';
  const multiplier = computeRainMultiplier(combo);
  const hasEnglishOption = Boolean(selectedLevel.wordsEn && selectedLevel.wordsEn.length > 0);

  // ==========================================
  // RENDER 1: LEVEL & LANGUAGE SELECTION
  // ==========================================
  if (phase === 'ready') {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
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

        {/* Hero Card */}
        <div className="relative overflow-hidden rounded-3xl border border-sky-500/30 bg-gradient-to-br from-slate-900 via-blue-900 to-sky-800 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-100">
              <CloudRain className="h-3.5 w-3.5" />
              <span>Falling Words & Target Auto-Lock</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Rain — Hujan Kata</h1>
            <p className="text-sm text-sky-100 leading-relaxed">
              Ketik huruf pertama untuk mengunci otomatis tetesan kata hujan terendah, ikuti sorotan huruf pada keyboard 10 jari, dan pecahkan sebelum menyentuh danau! Tekan <b>Backspace</b> atau <b>Esc</b> jika ingin membatalkan target kunci.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-extrabold text-white">
              <span>{selectedLevel.keyScopeLabel}</span>
            </div>
            {focusKeys && focusKeys.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-bold text-amber-200">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Fokus Tombol Lemah: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
              </div>
            )}
          </div>
          <img
            src="/images/games/rain.jpg"
            alt="Rain Game"
            className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl object-cover border-2 border-white/35 shadow-xl shrink-0"
          />
        </div>

        {/* 4 Curriculum Levels Grid */}
        <div className="space-y-3">
          <h2 className="text-base font-bold text-foreground">Pilih Tingkat Kesulitan Kurikulum</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {availableLevels.map((lvl, idx) => {
              const isSelected = selectedLevel.title === lvl.title;
              return (
                <button
                  key={`${lvl.level}-${idx}`}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  data-testid={`rain-level-${lvl.level}`}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-sm'
                      : 'border-border bg-card hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                      {lvl.keyScopeLabel}
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      Max {lvl.maxActive} tetesan
                    </span>
                  </div>
                  <div>
                    <div className="font-bold text-sm text-foreground">{lvl.title}</div>
                    <p className="text-xs text-muted-foreground mt-0.5">{lvl.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Language Selector for Level 3 & 4 */}
        {hasEnglishOption && (
          <div className="rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Bahasa Kosakata Level Ini:
            </span>
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'id' as RainLangOption, label: 'Bahasa Indonesia' },
                { id: 'en' as RainLangOption, label: 'Bahasa Inggris' },
                { id: 'mix' as RainLangOption, label: 'Campuran (ID + EN)' },
              ]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLangOption(opt.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border cursor-pointer transition-all ${
                    langOption === opt.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-border hover:bg-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={startGame}
            data-testid="start-rain-btn"
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg hover:brightness-105 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Mulai Main Rain</span>
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER 2: SUMMARY / GAME OVER SCREEN
  // ==========================================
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

  // ==========================================
  // RENDER 3: ACTIVE RAIN LAKE ARENA + KEYBOARD
  // ==========================================
  return (
    <div className={`space-y-3 max-w-5xl mx-auto select-none transition-transform ${isShaking ? 'translate-x-1' : ''}`}>
      {/* Clean Wave & Integrity HUD Bar */}
      <div className="rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3 sm:px-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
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

          {/* Tanggul Air / Integrity (5 bar) */}
          <div className="flex flex-col gap-1" title={`Tanggul Air: ${hp}/${BUBBLES_MAX_HP}`}>
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Heart className="h-3 w-3 text-rose-500 fill-rose-500" />
              <span>Tanggul Air</span>
            </div>
            <div className="flex items-center gap-1" data-testid="rain-hp-bars">
              {Array.from({ length: BUBBLES_MAX_HP }).map((_, i) => {
                const filled = i < hp;
                const barColor =
                  hp <= 1 ? 'bg-rose-500' : hp <= 3 ? 'bg-amber-500' : 'bg-emerald-500';
                return (
                  <span
                    key={i}
                    className={`h-2.5 w-5 rounded-full transition-all duration-200 ${
                      filled ? barColor : 'bg-muted'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Wave & Speed */}
          <div className="flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-1">
            <Waves className="h-4 w-4 text-sky-500" />
            <div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 leading-none">
                Gelombang
              </div>
              <div className="font-mono text-xs sm:text-sm font-black text-foreground leading-tight">
                Wave {wave} · {(1 + (wave - 1) * 0.14).toFixed(1)}×
              </div>
            </div>
          </div>
        </div>

        {/* Center Metrics */}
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
            <div className="font-mono text-lg font-black text-primary" data-testid="rain-score">
              {score}
            </div>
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

        {/* Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => changeSoundTheme(soundTheme === 'off' ? 'mechanical' : 'off')}
            data-testid="rain-mute-btn"
            className="rounded-xl border border-border bg-background p-2 text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            title={soundTheme === 'off' ? 'Nyalakan Audio' : 'Bisukan Audio'}
          >
            {soundTheme === 'off' ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            data-testid="rain-pause-btn"
            className="rounded-xl border border-border bg-background p-2 text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            title={isPaused ? 'Lanjutkan' : 'Jeda'}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => finishSession('timeup')}
            data-testid="rain-finish-btn"
            className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>

      {/* Rain Cloud & Lake Canvas (Three.js 3D Backdrop + Glass Teardrop Overlay) */}
      <div className="relative h-[380px] w-full overflow-hidden rounded-3xl border border-sky-500/35 bg-gradient-to-b from-[#071329] via-[#0c2348] to-[#0e3966] shadow-xl">
        {/* Three.js Atmospheric 3D Canvas (Clouds, Ambient Rain Streaks, Lake Ripples & Particle Bursts) */}
        <RainThreeBackdrop ref={threeRef} wave={wave} isPaused={isPaused} />

        {/* Soft Red Edge Warning Vignette Flash on Missed Raindrop */}
        {redAlertFlash && (
          <div
            data-testid="rain-red-alert-vignette"
            className="absolute inset-0 pointer-events-none z-30 shadow-[inset_0_0_75px_rgba(244,63,94,0.68)] bg-rose-500/12 transition-opacity duration-200"
          />
        )}

        {/* Auto-Lock Radiant Targeting Light Beam */}
        {lockedId !== null && prioritizedDrop && (
          <svg
            className="absolute inset-0 h-full w-full pointer-events-none z-15"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="rainLockBeamGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0.05)" />
                <stop offset="50%" stopColor="rgba(103, 232, 249, 0.45)" />
                <stop offset="100%" stopColor="rgba(251, 191, 36, 0.85)" />
              </linearGradient>
            </defs>
            <line
              x1={`${prioritizedDrop.x}%`}
              y1="88%"
              x2={`${prioritizedDrop.x}%`}
              y2={`${prioritizedDrop.y}%`}
              stroke="url(#rainLockBeamGrad)"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
          </svg>
        )}

        {/* Locked Drop Hint Pill */}
        {lockedId !== null && (
          <div className="absolute top-3 right-4 z-20 rounded-full bg-amber-500/20 border border-amber-300/40 backdrop-blur-xs px-3 py-1 text-[11px] font-bold text-amber-100">
            Tekan <kbd className="font-mono underline">Backspace</kbd> /{' '}
            <kbd className="font-mono underline">Esc</kbd> untuk ganti target
          </div>
        )}

        <div className="absolute top-3 left-4 z-20 rounded-full bg-white/10 border border-white/15 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-sky-100">
          {selectedLevel.shortTitle}
        </div>

        {/* Falling Glassmorphic Word Teardrops */}
        {drops.map((d) => {
          const isLocked = d.id === lockedId;
          const isLowest = prioritizedDrop?.id === d.id;
          const typedPart = d.word.slice(0, d.typedCount);
          const nextLetter = d.word[d.typedCount] ?? '';
          const remainingPart = d.word.slice(d.typedCount + 1);
          const effectiveScale = d.spawnScale * (isLocked ? 1.12 : 1);

          return (
            <div
              key={d.id}
              style={{
                left: `${d.x}%`,
                top: `${d.y}%`,
                transform: `translate(-50%, -50%) scale(${effectiveScale.toFixed(3)})`,
              }}
              data-testid={`raindrop-${d.word}`}
              data-locked={isLocked ? 'true' : undefined}
              className={`absolute flex flex-col items-center pointer-events-none ${
                isLocked ? 'z-20' : isLowest ? 'z-15' : 'z-10'
              }`}
            >
              {/* Thin Motion Water Trail Above Drop */}
              <div
                className={`w-0.5 rounded-full bg-gradient-to-b from-transparent ${
                  isLocked ? 'h-10 via-amber-200/70 to-cyan-200' : 'h-7 via-sky-200/35 to-cyan-200/80'
                }`}
              />

              {/* Pointed Water Teardrop Crest */}
              <div
                className={`h-3 w-3 rotate-45 -mb-2 rounded-tl-xs border-t-2 border-l-2 backdrop-blur-sm ${
                  isLocked
                    ? 'border-amber-300 bg-sky-500/85'
                    : 'border-cyan-200/80 bg-sky-200/25'
                }`}
              />

              {/* Glass/Refraction Water Teardrop Capsule */}
              <div
                className={`relative overflow-hidden rounded-b-3xl rounded-t-2xl border-2 px-4 py-1.5 font-mono text-base sm:text-lg font-black backdrop-blur-md shadow-[0_8px_24px_rgba(14,165,233,0.35)] ${
                  isLocked
                    ? 'border-amber-300 bg-gradient-to-b from-sky-400/75 via-cyan-600/80 to-blue-800/90 text-white ring-4 ring-amber-300/45'
                    : isLowest
                    ? 'border-cyan-200 bg-gradient-to-b from-white/30 via-sky-300/25 to-blue-900/65 text-white ring-2 ring-cyan-300/50'
                    : 'border-sky-200/65 bg-gradient-to-b from-white/20 via-sky-400/20 to-slate-900/60 text-sky-50'
                }`}
              >
                {/* Specular Water Refraction Highlight */}
                <span className="pointer-events-none absolute top-1 left-2.5 h-1.5 w-5 rounded-full bg-white/45 blur-[0.5px]" />

                <span className="relative z-10 drop-shadow-sm">
                  {typedPart && (
                    <span className="text-emerald-300 underline decoration-2 underline-offset-4">
                      {typedPart}
                    </span>
                  )}
                  {nextLetter && (
                    <span
                      className={
                        isLocked
                          ? 'rounded bg-amber-400 px-1 text-slate-950 mx-0.5 shadow-2xs'
                          : 'text-amber-300 font-black'
                      }
                    >
                      {nextLetter}
                    </span>
                  )}
                  <span>{remainingPart}</span>
                </span>
              </div>
            </div>
          );
        })}

        {/* Pop / Splash Score Bursts */}
        {popBursts.map((b) => (
          <div
            key={b.id}
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-sm sm:text-base font-black text-emerald-300 animate-bounce pointer-events-none z-30 drop-shadow"
          >
            {b.label}
          </div>
        ))}

        {/* Lake Surface Water Splash Ripples */}
        {splashes.map((s) => (
          <div
            key={s.id}
            style={{ left: `${s.x}%` }}
            data-testid="water-splash-ripple"
            className="absolute bottom-6 -translate-x-1/2 flex flex-col items-center pointer-events-none z-30"
          >
            <Droplets className="h-5 w-5 text-cyan-200 animate-bounce" />
            <div className="h-4 w-16 rounded-full border-2 border-cyan-200/90 animate-ping" />
          </div>
        ))}

        {/* Shimmering Lake Surface */}
        <div className="absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-sky-500/70 via-cyan-500/40 to-transparent border-t-2 border-cyan-300/60 flex items-center justify-center pointer-events-none z-10">
          <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-50/90 drop-shadow">
            Permukaan Danau — Pecahkan Tetesan Kata Sebelum Jatuh!
          </span>
        </div>

        {/* Pause Overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
            <h3 className="text-2xl font-extrabold">Permainan Dijeda</h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground cursor-pointer"
              >
                Lanjutkan
              </button>
              <button
                type="button"
                onClick={() => setPhase('ready')}
                className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20 cursor-pointer"
              >
                Ganti Level
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Real-time 10-Finger Color Virtual Keyboard Below Lake */}
      <MiniVirtualKeyboard
        targetChar={nextChar}
        lastHit={lastHit}
        caption={lockedId !== null ? 'Huruf Berikutnya (Kata Terkunci):' : 'Huruf Awal Kata Terendah:'}
      />
    </div>
  );
};
