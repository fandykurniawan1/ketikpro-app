import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Flower2,
  Play,
  ArrowLeft,
  Sparkles,
  Trophy,
  SlidersHorizontal,
  Gauge,
  CheckCircle2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_MAX_HP,
  LETTER_GARDEN_DIFFICULTIES,
  LETTER_GARDEN_DURATION_SECONDS,
  LETTER_GARDEN_KEY_PRESETS,
  type LetterGardenDifficultyConfig,
  type LetterGardenKeyPreset,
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
import { GardenThreeArena, type GardenThreeArenaHandle } from './GardenThreeArena';

interface FlowerPotState {
  potIndex: number;
  targetChar: string;
  growthStep: number;
}

interface FloatingGardenNote {
  id: number;
  xPct: number;
  yPct: number;
  label: string;
  tone: 'water' | 'bloom';
  createdAt: number;
}

function computeAccuracyMultiplier(streak: number): number {
  if (streak >= 16) return 4;
  if (streak >= 10) return 3;
  if (streak >= 5) return 2;
  return 1;
}

export const LetterGardenGame: React.FC<CommonArcadeGameProps> = ({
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
    triggerGardenWaterChimeSound,
    triggerGardenBloomArpeggioSound,
    triggerGardenWoodTapSound,
    triggerSuccessSound,
  } = useSound();

  const availablePresets = useMemo<LetterGardenKeyPreset[]>(() => {
    const cleanFocus = (focusKeys ?? [])
      .map((k) => k.toLowerCase())
      .filter((k) => k.length === 1 && k !== ' ');
    if (cleanFocus.length === 0) return LETTER_GARDEN_KEY_PRESETS;

    const adaptivePreset: LetterGardenKeyPreset = {
      id: 'default-fj',
      label: lockFocusKeys
        ? `Latihan 08: [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`
        : `Fokus Weak Keys [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`,
      desc: lockFocusKeys
        ? 'Fokus terkunci pada tombol Latihan 08.'
        : 'Preset khusus tombol lemah yang paling butuh latihan ketepatan.',
      keys: cleanFocus,
    };
    return lockFocusKeys ? [adaptivePreset] : [adaptivePreset, ...LETTER_GARDEN_KEY_PRESETS];
  }, [focusKeys, lockFocusKeys]);

  const [selectedPreset, setSelectedPreset] = useState<LetterGardenKeyPreset>(
    () => availablePresets[0]!
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<LetterGardenDifficultyConfig>(
    () => LETTER_GARDEN_DIFFICULTIES[0]!
  );
  const [showKeySelector, setShowKeySelector] = useState(true);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);
  const [pots, setPots] = useState<FlowerPotState[]>([
    { potIndex: 0, targetChar: 'f', growthStep: 0 },
    { potIndex: 1, targetChar: 'j', growthStep: 0 },
    { potIndex: 2, targetChar: 'f', growthStep: 0 },
  ]);
  const [focusedPotIndex, setFocusedPotIndex] = useState(0);
  const [bloomsCount, setBloomsCount] = useState(0);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(LETTER_GARDEN_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [floatingNotes, setFloatingNotes] = useState<FloatingGardenNote[]>([]);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('letter-garden'));

  const threeRef = useRef<GardenThreeArenaHandle | null>(null);
  const potsRef = useRef<FlowerPotState[]>(pots);
  const focusedPotRef = useRef(0);
  const presetRef = useRef<LetterGardenKeyPreset>(selectedPreset);
  const difficultyRef = useRef<LetterGardenDifficultyConfig>(selectedDifficulty);
  const bloomsRef = useRef(0);
  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const maxStreakRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const nextNoteIdRef = useRef(1);
  const elapsedMsRef = useRef(0);
  const isEndingRef = useRef(false);

  useEffect(() => {
    presetRef.current = selectedPreset;
    difficultyRef.current = selectedDifficulty;
  }, [selectedPreset, selectedDifficulty]);

  const pickChar = useCallback((exclude: string[]): string => {
    const pool = presetRef.current.keys;
    const candidates = pool.filter((c) => !exclude.includes(c));
    const src = candidates.length > 0 ? candidates : pool;
    return src[Math.floor(Math.random() * src.length)] ?? 'f';
  }, []);

  const pushFloatingNote = useCallback(
    (xPct: number, yPct: number, label: string, tone: 'water' | 'bloom') => {
      const note: FloatingGardenNote = {
        id: nextNoteIdRef.current++,
        xPct,
        yPct,
        label,
        tone,
        createdAt: Date.now(),
      };
      setFloatingNotes((prev) => [...prev.slice(-6), note]);
    },
    []
  );

  const syncPotsToThree = useCallback(
    (list: FlowerPotState[], focusedIdx: number) => {
      const steps = difficultyRef.current.stepsToBloom;
      threeRef.current?.syncPots(
        list.map((p) => ({
          potIndex: p.potIndex,
          targetChar: p.targetChar,
          normalizedStage: Math.min(1, p.growthStep / steps),
          isFocused: p.potIndex === focusedIdx,
        }))
      );
    },
    []
  );

  const finishSession = useCallback(
    (reason: 'timeup' | 'gameover') => {
      if (isEndingRef.current) return;
      isEndingRef.current = true;

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      const finalWpm = Math.round(hitsRef.current / 5 / (sec / 60));
      const tot = totalKeysRef.current;
      const finalAcc =
        tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100;

      // Accuracy perfection bonus
      const accuracyBonus = finalAcc >= 95 ? 50 : finalAcc >= 90 ? 25 : 0;
      const finalScore = scoreRef.current + accuracyBonus;
      scoreRef.current = finalScore;

      const { isNewBest, bestScore } = saveGameScore('letter-garden', finalScore, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'letter-garden',
        xpEarned: Math.max(20, Math.round(finalScore / 8) + bloomsRef.current * 4),
        wpm: finalWpm,
        accuracy: finalAcc,
      });

      if (finalScore > 0) {
        triggerSuccessSound();
        try {
          confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
        } catch {
          // Ignore canvas
        }
      }

      const topWeakKeys = Object.entries(weakKeysRef.current)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      setSummary({
        gameTitle: 'Letter Garden',
        score: finalScore,
        bestScore,
        isNewBest,
        wpm: finalWpm,
        accuracy: finalAcc,
        hitsCount: hitsRef.current,
        maxCombo: maxStreakRef.current,
        topWeakKeys,
        reason,
      });
      onSessionComplete?.({
        score: finalScore,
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
    const count = difficultyRef.current.potCount;
    const picked: string[] = [];
    const initial: FlowerPotState[] = [];
    for (let i = 0; i < count; i++) {
      const ch = pickChar(picked);
      picked.push(ch);
      initial.push({ potIndex: i, targetChar: ch, growthStep: 0 });
    }

    potsRef.current = initial;
    focusedPotRef.current = 0;
    bloomsRef.current = 0;
    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    streakRef.current = 0;
    maxStreakRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    isEndingRef.current = false;

    setPots(initial);
    setFocusedPotIndex(0);
    setBloomsCount(0);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(LETTER_GARDEN_DURATION_SECONDS);
    setScore(0);
    setStreak(0);
    setWpm(0);
    setAccuracy(100);
    setLastHit(null);
    setFloatingNotes([]);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [pickChar]);

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startGame();
    }
  }, [autoStart, startGame]);

  // Sync Three.js pots once playing phase mounts
  useEffect(() => {
    if (phase === 'playing') {
      syncPotsToThree(pots, focusedPotIndex);
    }
  }, [phase, pots, focusedPotIndex, syncPotsToThree]);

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

  // Calm timer + floating note cleanup
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    const timer = window.setInterval(() => {
      if (isEndingRef.current) return;
      elapsedMsRef.current += 250;
      const rem = Math.max(0, LETTER_GARDEN_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      const now = Date.now();
      setFloatingNotes((prev) => prev.filter((n) => now - n.createdAt < 900));
    }, 250);

    return () => window.clearInterval(timer);
  }, [phase, isPaused, finishSession]);

  // Core typing handler (Accuracy > Speed)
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

      const diff = difficultyRef.current;
      const currentPots = potsRef.current;
      const activeFocused = currentPots[focusedPotRef.current] ?? currentPots[0];

      let matchedPot: FlowerPotState | undefined;
      if (diff.guidedSequential) {
        if (activeFocused && activeFocused.targetChar === pressed) {
          matchedPot = activeFocused;
        }
      } else {
        if (activeFocused && activeFocused.targetChar === pressed) {
          matchedPot = activeFocused;
        } else {
          const allMatches = currentPots.filter((p) => p.targetChar === pressed);
          if (allMatches.length > 0) {
            matchedPot = allMatches.sort((a, b) => b.growthStep - a.growthStep)[0];
          }
        }
      }

      totalKeysRef.current += 1;

      if (matchedPot) {
        recordKeyPress(pressed, true);
        hitsRef.current += 1;
        const nextStreak = streakRef.current + 1;
        streakRef.current = nextStreak;
        maxStreakRef.current = Math.max(maxStreakRef.current, nextStreak);
        setStreak(nextStreak);
        setLastHit({ key: pressed, ok: true, at: Date.now() });

        const nextStep = matchedPot.growthStep + 1;
        const didBloom = nextStep >= diff.stepsToBloom;
        const mult = computeAccuracyMultiplier(nextStreak);
        const gained = (didBloom ? diff.bloomBonusPoints : diff.stepPoints) * mult;
        scoreRef.current += gained;
        setScore(scoreRef.current);

        if (didBloom) {
          bloomsRef.current += 1;
          setBloomsCount(bloomsRef.current);
          hpRef.current = Math.min(BUBBLES_MAX_HP, hpRef.current + 1);
          setHp(hpRef.current);
          triggerGardenBloomArpeggioSound();
        } else {
          triggerGardenWaterChimeSound(nextStep, nextStreak);
        }

        const otherChars = currentPots
          .filter((p) => p.potIndex !== matchedPot.potIndex)
          .map((p) => p.targetChar);
        const nextChar = pickChar(otherChars);
        const nextNormalized = didBloom ? 0 : nextStep / diff.stepsToBloom;

        const pos = threeRef.current?.triggerWaterAndGrow(
          matchedPot.potIndex,
          nextChar,
          nextNormalized,
          didBloom
        ) ?? { xPct: 50, yPct: 45 };

        pushFloatingNote(
          pos.xPct,
          pos.yPct,
          didBloom ? `🌸 Mekar! +${gained}` : `💧 +${gained}`,
          didBloom ? 'bloom' : 'water'
        );

        const updatedPots = currentPots.map((p) =>
          p.potIndex === matchedPot.potIndex
            ? {
                ...p,
                targetChar: nextChar,
                growthStep: didBloom ? 0 : nextStep,
              }
            : p
        );
        potsRef.current = updatedPots;
        setPots(updatedPots);

        // Determine next focused pot
        let nextFocusIdx = matchedPot.potIndex;
        if (diff.guidedSequential && didBloom) {
          nextFocusIdx = (matchedPot.potIndex + 1) % updatedPots.length;
        } else if (!diff.guidedSequential) {
          const highestPot = [...updatedPots].sort((a, b) => b.growthStep - a.growthStep)[0];
          if (highestPot) nextFocusIdx = highestPot.potIndex;
        }
        focusedPotRef.current = nextFocusIdx;
        setFocusedPotIndex(nextFocusIdx);
      } else {
        // Gentle typo feedback: NEVER force an abrupt Game Over on typos
        const expChar = activeFocused?.targetChar ?? currentPots[0]?.targetChar;
        if (expChar) {
          recordKeyPress(expChar, false);
          weakKeysRef.current[expChar] = (weakKeysRef.current[expChar] ?? 0) + 1;
        }
        errorsRef.current += 1;
        streakRef.current = 0;
        setStreak(0);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        triggerGardenWoodTapSound();

        const targetPotIdx = activeFocused?.potIndex ?? 0;
        threeRef.current?.triggerTypoWilt(targetPotIdx);

        if (diff.wiltOnTypo) {
          // Mild petal health dip (stays >= 1 so player can calmly keep practicing)
          hpRef.current = Math.max(1, hpRef.current - 1);
          setHp(hpRef.current);
          const updatedPots = currentPots.map((p) =>
            p.potIndex === targetPotIdx && p.growthStep > 0
              ? { ...p, growthStep: Math.max(0, p.growthStep - 1) }
              : p
          );
          potsRef.current = updatedPots;
          setPots(updatedPots);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isPaused,
    pickChar,
    pushFloatingNote,
    triggerGardenWaterChimeSound,
    triggerGardenBloomArpeggioSound,
    triggerGardenWoodTapSound,
  ]);

  const activeTargetChar =
    (pots[focusedPotIndex] ?? pots[0])?.targetChar ?? selectedPreset.keys[0] ?? 'f';

  if (phase === 'ready') {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </button>

        <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500 via-teal-600 to-lime-600 p-6 sm:p-8 text-white shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 border border-white/25">
                <Flower2 className="h-8 w-8 text-pink-200" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Letter Garden 3D — Kebun Huruf
                </h1>
                <p className="text-xs sm:text-sm text-emerald-50">
                  Latihan ketepatan tenang (Accuracy &gt; Speed). Siram pot huruf secara akurat hingga bunga bermekaran!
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
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/20 border border-amber-200/40 px-3.5 py-1 text-xs font-bold text-amber-50">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fokus Tombol Lemah Aktif: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
            </div>
          )}

          {/* Preset Tombol ("Ganti Tombol") */}
          <div className="rounded-2xl bg-slate-950/25 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <SlidersHorizontal className="h-4 w-4 text-amber-200" />
                <span>Pilihan Tombol Latihan (Ganti Tombol)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowKeySelector((s) => !s)}
                data-testid="garden-toggle-keys-btn"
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
                      data-testid={`garden-preset-${preset.id}`}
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
                Preset aktif: <span className="text-amber-200">{selectedPreset.label}</span> (
                {selectedPreset.keys.map((k) => k.toUpperCase()).join(' ')})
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
              {LETTER_GARDEN_DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty.id === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    data-testid={`garden-diff-${diff.id}`}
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
                        {diff.potCount} Pot · {diff.stepsToBloom}x Siram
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
            <div className="flex items-center gap-2 text-xs text-emerald-50 font-medium">
              <CheckCircle2 className="h-4 w-4 text-amber-200" />
              <span>Salah tekan tidak membuat kalah — fokus pada ketepatan jari!</span>
            </div>
            <button
              type="button"
              data-testid="garden-start-btn"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Mulai Berkebun (Enter)</span>
            </button>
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

  const mult = computeAccuracyMultiplier(streak);

  return (
    <div className="space-y-3.5 max-w-4xl mx-auto select-none">
      <GameHudBar
        hp={hp}
        maxHp={BUBBLES_MAX_HP}
        timeLeft={timeLeft}
        wpm={wpm}
        accuracy={accuracy}
        score={score}
        combo={streak}
        isPaused={isPaused}
        isMuted={soundTheme === 'off'}
        onToggleMute={() => changeSoundTheme(soundTheme === 'off' ? 'mechanical' : 'off')}
        onTogglePause={() => setIsPaused((p) => !p)}
        onFinishEarly={() => finishSession('timeup')}
        onBackToMenu={onBackToMenu}
        backLabel={backLabel}
      />

      {/* Accuracy-first Garden Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-700 dark:text-emerald-300">
            <Flower2 className="h-4 w-4 text-pink-500" />
            <span data-testid="garden-bloom-count">{bloomsCount} Bunga Mekar</span>
          </span>
          <span className="text-muted-foreground">|</span>
          <span className="font-bold text-amber-600 dark:text-amber-300">
            Streak Akurasi: {streak} (×{mult})
          </span>
        </div>
        <div className="text-[11px] font-semibold text-muted-foreground">
          {selectedPreset.label} · {selectedDifficulty.label}
        </div>
      </div>

      {/* 3D Sunny Garden Arena + Projected Floating Praise */}
      <div className="relative rounded-3xl border border-emerald-500/30 bg-card shadow-lg overflow-hidden">
        <GardenThreeArena
          ref={threeRef}
          potCount={selectedDifficulty.potCount}
          isPaused={isPaused}
        />

        {/* Floating Water & Bloom Praise Popups */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {floatingNotes.map((note) => (
            <div
              key={note.id}
              style={{ left: `${note.xPct}%`, top: `${note.yPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-black shadow-md transition-all duration-700 ${
                note.tone === 'bloom'
                  ? 'bg-pink-500 text-white scale-110'
                  : 'bg-sky-500 text-white'
              }`}
            >
              {note.label}
            </div>
          ))}
        </div>

        {/* Pot Stage Chips Summary */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
          {pots.map((pot) => {
            const isFoc = pot.potIndex === focusedPotIndex;
            return (
              <div
                key={pot.potIndex}
                className={`rounded-xl px-2.5 py-1 text-[11px] font-bold backdrop-blur-xs border ${
                  isFoc
                    ? 'bg-amber-400/90 text-slate-950 border-amber-200 shadow-xs'
                    : 'bg-white/80 text-slate-800 border-emerald-200/70'
                }`}
              >
                <span className="font-mono uppercase">{pot.targetChar}</span>{' '}
                <span className="opacity-80">
                  ({pot.growthStep}/{selectedDifficulty.stepsToBloom})
                </span>
              </div>
            );
          })}
        </div>

        {isPaused && (
          <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
            <h3 className="text-2xl font-extrabold">Permainan Dijeda</h3>
            <p className="text-xs text-slate-300">Tekan Esc atau klik tombol di bawah untuk melanjutkan.</p>
            <button
              type="button"
              onClick={() => setIsPaused(false)}
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-400 cursor-pointer"
            >
              Lanjutkan
            </button>
          </div>
        )}
      </div>

      {/* Real-time 10-finger Virtual Keyboard */}
      <MiniVirtualKeyboard
        targetChar={activeTargetChar}
        lastHit={lastHit}
        caption={
          selectedDifficulty.guidedSequential
            ? 'Siram Pot Sorotan:'
            : 'Pot Prioritas:'
        }
      />
    </div>
  );
};
