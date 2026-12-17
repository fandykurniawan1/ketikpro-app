import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Hammer, Play, ArrowLeft, Sparkles, Trophy, SlidersHorizontal, Gauge } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_DURATION_SECONDS,
  BUBBLES_MAX_HP,
  WHACK_DIFFICULTIES,
  WHACK_KEY_PRESETS,
  type WhackDifficultyConfig,
  type WhackKeyPreset,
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
import { WhackThreeArena, type WhackThreeArenaHandle } from './WhackThreeArena';

interface MoleSlot {
  slotIndex: number;
  char: string | null;
  expiresAt: number;
}

interface WhackScorePopup {
  id: number;
  xPct: number;
  yPct: number;
  label: string;
  createdAt: number;
}

function computeWhackMultiplier(combo: number): number {
  if (combo >= 12) return 5;
  if (combo >= 9) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export const WhackAKeyGame: React.FC<CommonArcadeGameProps> = ({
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
    triggerWhackHitSound,
    triggerWhackPopUpSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const availablePresets = useMemo<WhackKeyPreset[]>(() => {
    const cleanFocus = (focusKeys ?? [])
      .map((k) => k.toLowerCase())
      .filter((k) => k.length === 1 && k !== ' ');
    if (cleanFocus.length === 0) return WHACK_KEY_PRESETS;

    const moduleLabel = moduleTitle ?? 'Latihan Terkunci';
    const adaptivePreset: WhackKeyPreset = {
      id: 'default-fjdk',
      label: lockFocusKeys
        ? `${moduleLabel}: [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`
        : `Fokus Weak Keys [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`,
      desc: lockFocusKeys
        ? `Fokus terkunci pada tombol ${moduleLabel}.`
        : 'Preset khusus tombol yang paling sering salah ditekan.',
      keys: cleanFocus,
    };
    return lockFocusKeys ? [adaptivePreset] : [adaptivePreset, ...WHACK_KEY_PRESETS];
  }, [focusKeys, lockFocusKeys, moduleTitle]);

  const [selectedPreset, setSelectedPreset] = useState<WhackKeyPreset>(() => availablePresets[0]!);
  const [selectedDifficulty, setSelectedDifficulty] = useState<WhackDifficultyConfig>(
    () => WHACK_DIFFICULTIES[0]!
  );
  const [showKeySelector, setShowKeySelector] = useState(true);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);
  const [slots, setSlots] = useState<MoleSlot[]>(() =>
    Array.from({ length: 9 }, (_, i) => ({ slotIndex: i, char: null, expiresAt: 0 }))
  );
  const [popups, setPopups] = useState<WhackScorePopup[]>([]);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('whack-a-key'));

  const threeRef = useRef<WhackThreeArenaHandle | null>(null);
  const slotsRef = useRef<MoleSlot[]>(slots);
  const popupsRef = useRef<WhackScorePopup[]>([]);
  const presetRef = useRef<WhackKeyPreset>(selectedPreset);
  const difficultyRef = useRef<WhackDifficultyConfig>(selectedDifficulty);
  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const nextPopupIdRef = useRef(1);
  const elapsedMsRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const isEndingRef = useRef(false);

  useEffect(() => {
    presetRef.current = selectedPreset;
    difficultyRef.current = selectedDifficulty;
  }, [selectedPreset, selectedDifficulty]);

  const triggerBriefShake = useCallback(() => {
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 220);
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

      const { isNewBest, bestScore } = saveGameScore('whack-a-key', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'whack-a-key',
        xpEarned: Math.max(20, Math.round(scoreRef.current / 8) + 15),
        wpm: finalWpm,
        accuracy: finalAcc,
      });

      if (reason === 'timeup' && scoreRef.current > 0) {
        triggerSuccessSound();
        try {
          confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
        } catch {
          // Ignore headless canvas
        }
      }

      const topWeakKeys = Object.entries(weakKeysRef.current)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      setSummary({
        gameTitle: 'Whack-a-Key',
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
    presetRef.current = selectedPreset;
    difficultyRef.current = selectedDifficulty;
    const pool = selectedPreset.keys;
    const diff = selectedDifficulty;

    const initial: MoleSlot[] = Array.from({ length: 9 }, (_, i) => ({
      slotIndex: i,
      char: null,
      expiresAt: 0,
    }));
    const firstChar = pool[Math.floor(Math.random() * pool.length)]!;
    initial[4]!.char = firstChar;
    initial[4]!.expiresAt = performance.now() + diff.stayDurationMs;

    slotsRef.current = initial;
    popupsRef.current = [];
    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    lastSpawnAtRef.current = performance.now();
    isEndingRef.current = false;

    setSlots([...initial]);
    setPopups([]);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(BUBBLES_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setLastHit(null);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [selectedPreset, selectedDifficulty]);

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startGame();
    }
  }, [autoStart, startGame]);

  // Enter quick-start on Ready screen
  useEffect(() => {
    if (phase !== 'ready') return;
    const onReadyKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onReadyKey);
    return () => window.removeEventListener('keydown', onReadyKey);
  }, [phase, startGame]);

  // Trigger 3D pop-up for initial mole right after WhackThreeArena mounts
  useEffect(() => {
    if (phase !== 'playing') return;
    const raf = window.requestAnimationFrame(() => {
      const centerSlot = slotsRef.current[4];
      if (centerSlot?.char) {
        threeRef.current?.triggerPopUp(4, centerSlot.char);
        triggerWhackPopUpSound();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [phase, triggerWhackPopUpSound]);

  // Game tick loop: handle timeouts, spawning across 3x3 grid, and metrics
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    const interval = window.setInterval(() => {
      if (isEndingRef.current) return;
      const now = performance.now();
      elapsedMsRef.current += 100;

      const rem = Math.max(0, BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      // Check expired moles
      let missed = 0;
      const nextSlots: MoleSlot[] = slotsRef.current.map((s) => {
        if (s.char && now >= s.expiresAt) {
          missed += 1;
          threeRef.current?.triggerHide(s.slotIndex);
          recordKeyPress(s.char, false);
          weakKeysRef.current[s.char] = (weakKeysRef.current[s.char] ?? 0) + 1;
          return { ...s, char: null, expiresAt: 0 };
        }
        return s;
      });

      if (missed > 0) {
        hpRef.current = Math.max(0, hpRef.current - missed);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerErrorSound();
        triggerBriefShake();
        threeRef.current?.triggerMissShake();
        if (hpRef.current <= 0) {
          slotsRef.current = nextSlots;
          setSlots(nextSlots);
          finishSession('gameover');
          return;
        }
      }

      // Spawn new moles according to difficulty config
      const diff = difficultyRef.current;
      const pool = presetRef.current.keys;
      const activeCount = nextSlots.filter((s) => s.char !== null).length;

      if (
        activeCount < diff.maxConcurrent &&
        (activeCount === 0 || now - lastSpawnAtRef.current >= diff.spawnIntervalMs)
      ) {
        const emptyIndices = nextSlots.filter((s) => s.char === null).map((s) => s.slotIndex);
        if (emptyIndices.length > 0) {
          const pickIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)]!;
          const usedChars = new Set(nextSlots.map((s) => s.char).filter(Boolean));
          const candidates = pool.filter((c) => !usedChars.has(c));
          const src = candidates.length > 0 ? candidates : pool;
          const chosenChar = src[Math.floor(Math.random() * src.length)]!;

          nextSlots[pickIdx] = {
            slotIndex: pickIdx,
            char: chosenChar,
            expiresAt: now + diff.stayDurationMs,
          };
          lastSpawnAtRef.current = now;
          threeRef.current?.triggerPopUp(pickIdx, chosenChar);
          triggerWhackPopUpSound();
        }
      }

      slotsRef.current = nextSlots;
      setSlots(nextSlots);

      // Clean old score popups
      if (popupsRef.current.length > 0) {
        popupsRef.current = popupsRef.current.filter((p) => now - p.createdAt < 700);
        setPopups([...popupsRef.current]);
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);
    }, 100);

    return () => window.clearInterval(interval);
  }, [phase, isPaused, finishSession, triggerWhackPopUpSound, triggerErrorSound, triggerBriefShake]);

  // Keyboard listener for whacking moles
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

      // Pick most urgent matching mole (earliest expiresAt)
      const matchingSlots = slotsRef.current
        .filter((s) => s.char === pressed)
        .sort((a, b) => a.expiresAt - b.expiresAt);
      const hitSlot = matchingSlots[0];

      if (hitSlot) {
        recordKeyPress(pressed, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);

        const mult = computeWhackMultiplier(nextCombo);
        const pts = difficultyRef.current.basePoints * mult;
        scoreRef.current += pts;

        setScore(scoreRef.current);
        setCombo(nextCombo);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        triggerWhackHitSound(nextCombo);

        const screenPos = threeRef.current?.triggerWhack(hitSlot.slotIndex) ?? {
          xPct: 50,
          yPct: 45,
        };
        popupsRef.current.push({
          id: nextPopupIdRef.current++,
          xPct: screenPos.xPct,
          yPct: screenPos.yPct,
          label: mult > 1 ? `+${pts} · Combo ×${mult}!` : `+${pts}`,
          createdAt: performance.now(),
        });
        setPopups([...popupsRef.current]);

        slotsRef.current = slotsRef.current.map((s) =>
          s.slotIndex === hitSlot.slotIndex ? { ...s, char: null, expiresAt: 0 } : s
        );
        setSlots([...slotsRef.current]);
      } else {
        const urgentSlot = slotsRef.current
          .filter((s) => s.char !== null)
          .sort((a, b) => a.expiresAt - b.expiresAt)[0];
        if (urgentSlot?.char) {
          recordKeyPress(urgentSlot.char, false);
          weakKeysRef.current[urgentSlot.char] = (weakKeysRef.current[urgentSlot.char] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        triggerErrorSound();
        triggerBriefShake();
        threeRef.current?.triggerMissShake();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, triggerWhackHitSound, triggerErrorSound, triggerBriefShake]);

  // Identify most urgent character for real-time Virtual Keyboard highlight
  const urgentSlot = slots
    .filter((s) => s.char !== null)
    .sort((a, b) => a.expiresAt - b.expiresAt)[0];
  const urgentChar = urgentSlot?.char ?? '';

  // ==========================================
  // RENDER 1: READY / CUSTOMIZE KEYS & DIFFICULTY
  // ==========================================
  if (phase === 'ready') {
    return (
      <div className="h-full w-full overflow-y-auto p-4 sm:p-6">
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

        {/* Hero Banner */}
        <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600 via-teal-600 to-green-700 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Hammer className="h-3.5 w-3.5" />
              <span>3D Reflex Meadow · Palu Kayu & Pop-Up</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Whack-a-Key — Ketuk Tuts Cepat 3D
            </h1>
            <p className="text-sm text-emerald-50 leading-relaxed">
              Rubah lucu memegang papan huruf bermunculan dari 9 lubang taman 3D! Ketik hurufnya secepat mungkin untuk mengayunkan palu kayu 3D sebelum mereka bersembunyi lagi.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 border border-white/30 px-3 py-1 text-xs font-extrabold text-white">
              <span>Tombol: {selectedPreset.keys.slice(0, 8).map((k) => k.toUpperCase()).join(', ')}{selectedPreset.keys.length > 8 ? ' ...' : ''}</span>
            </div>
            {focusKeys && focusKeys.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 border border-amber-200/50 px-3 py-1 text-xs font-bold text-amber-100">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Fokus Tombol Lemah: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
              </div>
            )}
          </div>
          <img
            src="/images/games/whack-a-key.jpg"
            alt="Whack-a-Key"
            className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl shrink-0"
          />
        </div>

        {/* Custom Keys Selector ("Ganti Tombol") */}
        <div className="rounded-3xl border border-border bg-card p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Pilihan Tombol Latihan: <span className="text-primary">{selectedPreset.label}</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowKeySelector((prev) => !prev)}
              data-testid="toggle-key-presets-btn"
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted cursor-pointer"
            >
              {showKeySelector ? 'Tutup Pilihan' : 'Ganti Tombol'}
            </button>
          </div>

          {showKeySelector && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {availablePresets.map((preset, idx) => {
                const isSelected = selectedPreset.label === preset.label;
                return (
                  <button
                    key={`${preset.id}-${idx}`}
                    type="button"
                    onClick={() => setSelectedPreset(preset)}
                    data-testid={`whack-preset-${preset.id}`}
                    className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-xs'
                        : 'border-border bg-background hover:border-primary/50'
                    }`}
                  >
                    <div className="font-bold text-sm text-foreground">{preset.label}</div>
                    <p className="text-xs text-muted-foreground mt-0.5">{preset.desc}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {preset.keys.slice(0, 10).map((k) => (
                        <span
                          key={k}
                          className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase"
                        >
                          {k}
                        </span>
                      ))}
                      {preset.keys.length > 10 && (
                        <span className="text-[10px] text-muted-foreground self-center">
                          +{preset.keys.length - 10}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3 Difficulty Tiers */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Gauge className="h-4 w-4 text-primary" />
            <span>Pilih Tingkat Kesulitan</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {WHACK_DIFFICULTIES.map((diff) => {
              const isSelected = selectedDifficulty.id === diff.id;
              return (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff)}
                  data-testid={`whack-diff-${diff.id}`}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-xs'
                      : 'border-border bg-card hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-foreground">{diff.label}</span>
                    <span className="font-mono text-[11px] font-bold text-primary">
                      +{diff.basePoints} pts
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{diff.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Start Action */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">
            Tips: Tekan tombol <kbd className="rounded border px-1.5 py-0.5 font-mono font-bold text-foreground">Enter</kbd> kapan saja untuk langsung mulai!
          </span>
          <button
            type="button"
            onClick={startGame}
            data-testid="start-whack-btn"
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg hover:brightness-105 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Mulai Main Whack-a-Key</span>
          </button>
        </div>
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
  // RENDER 3: 3D MEADOW ARENA + VIRTUAL KEYBOARD
  // ==========================================
  return (
    <div
      className={`h-full w-full flex flex-col gap-2 p-2 sm:p-3 overflow-hidden select-none transition-transform duration-150 ${
        isShaking ? 'translate-x-1 -translate-y-0.5' : ''
      }`}
    >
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

      {/* 3D Meadow Canvas Container */}
      <div
        className={`relative flex-1 min-h-0 w-full overflow-hidden rounded-2xl border shadow-xl transition-colors ${
          isShaking ? 'border-rose-500 ring-2 ring-rose-500/40' : 'border-emerald-500/35'
        } bg-sky-200`}
      >
        <WhackThreeArena ref={threeRef} isPaused={isPaused} />

        {/* Level & Preset Pill */}
        <div className="absolute top-3 left-4 z-10 rounded-full bg-slate-900/60 backdrop-blur-xs border border-white/20 px-3 py-1 text-[11px] font-bold text-white">
          {selectedDifficulty.label} · {selectedPreset.label}
        </div>

        {/* Floating Score Popups Projected Over Whacked 3D Holes */}
        {popups.map((p) => (
          <div
            key={p.id}
            style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-base sm:text-lg font-black text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] animate-bounce pointer-events-none z-20"
          >
            {p.label}
          </div>
        ))}

        {/* Pause Overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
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
                Ganti Tombol / Level
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Real-time Minimalist QWERTY Keyboard Below 3D Arena */}
      <MiniVirtualKeyboard
        targetChar={urgentChar}
        lastHit={lastHit}
        caption="Tombol Terdekat Menghilang:"
      />
    </div>
  );
};
