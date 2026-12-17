import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  ArrowLeft,
  Sparkles,
  Trophy,
  Zap,
  SlidersHorizontal,
  Gauge,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_MAX_HP,
  CAT_CHASE_DIFFICULTIES,
  CAT_CHASE_DURATION_SECONDS,
  CAT_CHASE_KEY_PRESETS,
  type CatChaseDifficultyConfig,
  type CatChaseKeyPreset,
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
  CatChaseThreeArena,
  type CatChaseRenderBall,
  type CatChaseThreeArenaHandle,
} from './CatChaseThreeArena';

interface ActiveChaseBall {
  id: number;
  char: string;
  elapsedMs: number;
  limitMs: number;
  laneZ: number;
  colorHex: number;
}

interface FloatingCatchText {
  id: number;
  xPct: number;
  yPct: number;
  label: string;
  createdAt: number;
}

const BALL_HEX_PALETTE = [0xf97316, 0x0ea5e9, 0xf43f5e, 0x10b981, 0x8b5cf6];
const LANE_Z_SLOTS = [0, -1.05, 1.05];

function computeCatMultiplier(combo: number): number {
  if (combo >= 12) return 5;
  if (combo >= 9) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export const CatChaseGame: React.FC<CommonArcadeGameProps> = ({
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
    triggerCatBallBounceSound,
    triggerCatCatchSparkleSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const availablePresets = useMemo<CatChaseKeyPreset[]>(() => {
    const cleanFocus = (focusKeys ?? [])
      .map((k) => k.toLowerCase())
      .filter((k) => k.length === 1 && k !== ' ');
    if (cleanFocus.length === 0) return CAT_CHASE_KEY_PRESETS;

    const moduleLabel = moduleTitle ?? 'Latihan Terkunci';
    const adaptivePreset: CatChaseKeyPreset = {
      id: 'default-fj',
      label: lockFocusKeys
        ? `${moduleLabel}: [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`
        : `Fokus Weak Keys [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`,
      desc: lockFocusKeys
        ? `Fokus terkunci pada tombol ${moduleLabel}.`
        : 'Preset khusus tombol lemah yang perlu latihan kecepatan.',
      keys: cleanFocus,
    };
    return lockFocusKeys ? [adaptivePreset] : [adaptivePreset, ...CAT_CHASE_KEY_PRESETS];
  }, [focusKeys, lockFocusKeys, moduleTitle]);

  const [selectedPreset, setSelectedPreset] = useState<CatChaseKeyPreset>(
    () => availablePresets[0]!
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<CatChaseDifficultyConfig>(
    () => CAT_CHASE_DIFFICULTIES[0]!
  );
  const [showKeySelector, setShowKeySelector] = useState(true);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [urgentChar, setUrgentChar] = useState(() => availablePresets[0]?.keys[0] ?? 'f');
  const [ballReactPct, setBallReactPct] = useState(100);
  const [floatingPopups, setFloatingPopups] = useState<FloatingCatchText[]>([]);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(CAT_CHASE_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('cat-chase'));

  const threeRef = useRef<CatChaseThreeArenaHandle | null>(null);
  const ballsRef = useRef<ActiveChaseBall[]>([]);
  const presetRef = useRef<CatChaseKeyPreset>(selectedPreset);
  const difficultyRef = useRef<CatChaseDifficultyConfig>(selectedDifficulty);

  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const nextBallIdRef = useRef(1);
  const nextPopupIdRef = useRef(1);
  const colorCursorRef = useRef(0);
  const elapsedMsRef = useRef(0);
  const sinceLastSpawnRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const isEndingRef = useRef(false);

  useEffect(() => {
    presetRef.current = selectedPreset;
    difficultyRef.current = selectedDifficulty;
  }, [selectedPreset, selectedDifficulty]);

  const syncArenaBalls = useCallback(() => {
    const sorted = [...ballsRef.current].sort(
      (a, b) => b.elapsedMs / b.limitMs - a.elapsedMs / a.limitMs
    );
    const urgent = sorted[0];
    if (urgent) {
      setUrgentChar(urgent.char);
      setBallReactPct(Math.max(0, Math.round(100 - (urgent.elapsedMs / urgent.limitMs) * 100)));
    } else {
      setBallReactPct(100);
    }

    const renderList: CatChaseRenderBall[] = ballsRef.current.map((b) => ({
      id: b.id,
      char: b.char,
      progress: Math.min(1, b.elapsedMs / b.limitMs),
      laneZ: b.laneZ,
      colorHex: b.colorHex,
      isUrgent: urgent?.id === b.id,
    }));
    threeRef.current?.syncBalls(renderList, comboRef.current);
  }, []);

  const spawnBall = useCallback(() => {
    const diff = difficultyRef.current;
    if (ballsRef.current.length >= diff.maxBalls) return;

    const pool = presetRef.current.keys;
    const activeChars = ballsRef.current.map((b) => b.char);
    const candidates = pool.filter((k) => !activeChars.includes(k));
    const src = candidates.length > 0 ? candidates : pool;
    const char = src[Math.floor(Math.random() * src.length)] ?? 'f';

    const usedLanes = ballsRef.current.map((b) => b.laneZ);
    const freeLane = LANE_Z_SLOTS.find((z) => !usedLanes.includes(z)) ?? 0;

    // Speed tightens slightly at high combo, capped fairly
    const adaptiveLimit = Math.max(diff.ballLimitMs * 0.65, diff.ballLimitMs - comboRef.current * 35);
    const colorHex = BALL_HEX_PALETTE[colorCursorRef.current++ % BALL_HEX_PALETTE.length]!;

    ballsRef.current.push({
      id: nextBallIdRef.current++,
      char,
      elapsedMs: 0,
      limitMs: adaptiveLimit,
      laneZ: freeLane,
      colorHex,
    });
    sinceLastSpawnRef.current = 0;
  }, []);

  const pushFloatingPopup = useCallback((xPct: number, yPct: number, label: string) => {
    const p: FloatingCatchText = {
      id: nextPopupIdRef.current++,
      xPct,
      yPct,
      label,
      createdAt: Date.now(),
    };
    setFloatingPopups((prev) => [...prev.slice(-5), p]);
  }, []);

  const finishSession = useCallback(
    (reason: 'timeup' | 'gameover') => {
      if (isEndingRef.current) return;
      isEndingRef.current = true;

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      const finalWpm = Math.round(hitsRef.current / 5 / (sec / 60));
      const tot = totalKeysRef.current;
      const finalAcc =
        tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100;

      const { isNewBest, bestScore } = saveGameScore('cat-chase', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'cat-chase',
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
        gameTitle: 'Cat Chase',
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
    ballsRef.current = [];
    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    sinceLastSpawnRef.current = 0;
    lastFrameAtRef.current = performance.now();
    isEndingRef.current = false;

    spawnBall();

    setHp(BUBBLES_MAX_HP);
    setTimeLeft(CAT_CHASE_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setLastHit(null);
    setFloatingPopups([]);
    setStatusToast(null);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [spawnBall]);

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

  // 60 FPS Chase & Ball Physics Loop
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    let rafId = 0;
    lastFrameAtRef.current = performance.now();
    syncArenaBalls();

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;
      sinceLastSpawnRef.current += dtMs;

      const remSec = Math.max(0, CAT_CHASE_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(remSec));
      if (remSec <= 0) {
        finishSession('timeup');
        return;
      }

      const diff = difficultyRef.current;
      if (
        ballsRef.current.length === 0 ||
        (ballsRef.current.length < diff.maxBalls && sinceLastSpawnRef.current >= diff.spawnIntervalMs)
      ) {
        spawnBall();
      }

      const surviving: ActiveChaseBall[] = [];
      let escapedCount = 0;

      for (const b of ballsRef.current) {
        const nextAge = b.elapsedMs + dtMs;
        if (nextAge >= b.limitMs) {
          escapedCount += 1;
          totalKeysRef.current += 1;
          errorsRef.current += 1;
          recordKeyPress(b.char, false);
          weakKeysRef.current[b.char] = (weakKeysRef.current[b.char] ?? 0) + 1;
        } else {
          surviving.push({ ...b, elapsedMs: nextAge });
        }
      }

      ballsRef.current = surviving;

      if (escapedCount > 0) {
        hpRef.current = Math.max(0, hpRef.current - escapedCount);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        setStatusToast('Bola kabur! -1 Stamina');
        triggerErrorSound();

        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
        if (ballsRef.current.length === 0) {
          spawnBall();
        }
      }

      syncArenaBalls();

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      const epochNow = Date.now();
      setFloatingPopups((prev) => prev.filter((p) => epochNow - p.createdAt < 750));

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnBall, syncArenaBalls, finishSession, triggerErrorSound]);

  // Typing Catch & Stumble Handler
  useEffect(() => {
    if (phase !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsPaused((p) => !p);
        return;
      }
      if (isPaused || e.key.length !== 1) return;

      const pressed = e.key.toLowerCase();
      if (pressed === ' ' || pressed === '/') e.preventDefault();
      totalKeysRef.current += 1;

      // Find most urgent matching ball
      const matching = [...ballsRef.current]
        .filter((b) => b.char === pressed)
        .sort((a, b) => b.elapsedMs / b.limitMs - a.elapsedMs / a.limitMs);

      const hit = matching[0];
      if (hit) {
        recordKeyPress(pressed, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);

        const speedRatio = Math.max(0, 1 - hit.elapsedMs / hit.limitMs);
        const speedBonus = Math.round(speedRatio * 22);
        const mult = computeCatMultiplier(nextCombo);
        const pts = (difficultyRef.current.basePoints + speedBonus) * mult;

        scoreRef.current += pts;
        setScore(scoreRef.current);
        setCombo(nextCombo);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        setStatusToast(
          speedBonus >= 14 ? `Cepat! +${pts}` : nextCombo >= 5 ? `Combo ×${mult}! +${pts}` : null
        );
        triggerCatCatchSparkleSound(nextCombo);

        const pos = threeRef.current?.triggerCatchDash(hit.id, nextCombo) ?? {
          xPct: 60,
          yPct: 45,
        };
        pushFloatingPopup(
          pos.xPct,
          pos.yPct,
          speedBonus >= 14 ? `⚡ Cepat! +${pts}` : `🐾 +${pts}`
        );

        ballsRef.current = ballsRef.current.filter((b) => b.id !== hit.id);
        if (ballsRef.current.length === 0) {
          spawnBall();
        }
        syncArenaBalls();
      } else {
        // Typo: Cat stumbles gently & Combo resets (HP stays intact!)
        const urgent = [...ballsRef.current].sort(
          (a, b) => b.elapsedMs / b.limitMs - a.elapsedMs / a.limitMs
        )[0];
        if (urgent) {
          recordKeyPress(urgent.char, false);
          weakKeysRef.current[urgent.char] = (weakKeysRef.current[urgent.char] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        setStatusToast('Ups! Kucing tersandung — Combo reset ke ×1');
        threeRef.current?.triggerStumble();
        triggerErrorSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isPaused,
    spawnBall,
    syncArenaBalls,
    pushFloatingPopup,
    triggerCatCatchSparkleSound,
    triggerErrorSound,
  ]);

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

        <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700 p-6 sm:p-8 text-white shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src="/images/games/cat-chase.jpg"
                alt="Cat Chase"
                className="h-16 w-16 rounded-2xl object-cover border-2 border-white/40 shadow-md shrink-0"
              />
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider mb-1">
                  <Zap className="h-3 w-3 text-amber-200" />
                  <span>Speed-Based Key Matching</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Cat Chase 3D — Kejar Bola Huruf
                </h1>
                <p className="text-xs sm:text-sm text-emerald-50">
                  Bantu kucing oranye berlari & melompat menangkap bola huruf memantul secepat mungkin!
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/20 border border-white/30 px-3 py-0.5 text-xs font-extrabold text-white">
                  <span>Tombol: {selectedPreset.keys.slice(0, 8).map((k) => k.toUpperCase()).join(', ')}{selectedPreset.keys.length > 8 ? ' ...' : ''}</span>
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
              <span>Fokus Tombol Lemah Aktif: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
            </div>
          )}

          {/* Panel Ganti Tombol */}
          <div className="rounded-2xl bg-slate-950/25 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <SlidersHorizontal className="h-4 w-4 text-amber-200" />
                <span>Pilihan Tombol Latihan (Ganti Tombol)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowKeySelector((s) => !s)}
                data-testid="cat-toggle-keys-btn"
                className="rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25 cursor-pointer"
              >
                {showKeySelector ? 'Tutup Panel' : 'Ganti Tombol'}
              </button>
            </div>

            {showKeySelector ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {availablePresets.map((preset) => {
                  const active = selectedPreset.label === preset.label;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      data-testid={`cat-preset-${preset.id}`}
                      onClick={() => setSelectedPreset(preset)}
                      className={`text-left rounded-xl p-3 border transition-all cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 border-amber-300 shadow-md scale-[1.01]'
                          : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{preset.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 line-clamp-2 ${
                          active ? 'text-slate-600' : 'text-emerald-50/85'
                        }`}
                      >
                        {preset.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-emerald-50 font-semibold">
                Preset aktif: <span className="text-amber-200">{selectedPreset.label}</span>
              </div>
            )}
          </div>

          {/* 3 Tingkat Kesulitan */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Gauge className="h-4 w-4 text-amber-200" />
              <span>Tingkat Kesulitan</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CAT_CHASE_DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty.id === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    data-testid={`cat-diff-${diff.id}`}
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
                        Maks {diff.maxBalls} Bola
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-snug ${
                        active ? 'text-slate-800' : 'text-emerald-50/90'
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
            <div className="text-xs text-emerald-50 font-medium">
              Salah tekan hanya membuat kucing tersandung; jaga agar bola tidak kabur!
            </div>
            <button
              type="button"
              data-testid="cat-start-btn"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Mulai Kejar Bola (Enter)</span>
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

      {/* Urgency & Status Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/75 dark:bg-emerald-950/35 px-4 py-1.5 text-xs">
        <div className="flex items-center gap-3 min-w-[210px] flex-1">
          <span className="font-bold text-emerald-800 dark:text-emerald-200 whitespace-nowrap">
            Waktu Tangkap ({urgentChar.toUpperCase()}):
          </span>
          <div className="h-2.5 flex-1 max-w-52 rounded-full bg-black/15 overflow-hidden">
            <div
              className={`h-full transition-all duration-75 ${
                ballReactPct > 50 ? 'bg-emerald-500' : ballReactPct > 25 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${ballReactPct}%` }}
            />
          </div>
        </div>
        <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
          {statusToast ?? `${selectedPreset.label} · ${selectedDifficulty.label}`}
        </div>
      </div>

      {/* 3D Meadow Chase Arena + Floating Catch Score Popups */}
      <div className="relative flex-1 min-h-0 w-full rounded-2xl border border-emerald-500/35 bg-card shadow-lg overflow-hidden">
        <CatChaseThreeArena
          ref={threeRef}
          bounceFreq={selectedDifficulty.bounceFreq}
          isPaused={isPaused}
          onBallBounce={triggerCatBallBounceSound}
        />

        {/* Projected Floating Popups */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {floatingPopups.map((p) => (
            <div
              key={p.id}
              style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-slate-950 shadow-md transition-all duration-500"
            >
              {p.label}
            </div>
          ))}
        </div>

        {isPaused && (
          <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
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
        targetChar={urgentChar}
        lastHit={lastHit}
        caption="Bola Terdekat untuk Ditangkap:"
      />
    </div>
  );
};
