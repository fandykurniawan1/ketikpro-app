import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  ArrowLeft,
  Sparkles,
  Trophy,
  Brain,
  SlidersHorizontal,
  Gauge,
  RotateCcw,
  Eye,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  PARROT_DIFFICULTIES,
  PARROT_DURATION_SECONDS,
  PARROT_KEY_PRESETS,
  PARROT_MAX_HP,
  type ParrotDifficultyConfig,
  type ParrotKeyPreset,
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
import { ParrotThreeArena, type ParrotThreeArenaHandle } from './ParrotThreeArena';

function computeParrotMultiplier(combo: number): number {
  if (combo >= 12) return 5;
  if (combo >= 9) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export const PatternParrotGame: React.FC<CommonArcadeGameProps> = ({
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
    triggerParrotToneSound,
    triggerParrotRoundClearSound,
    triggerParrotGentleMissSound,
    triggerSuccessSound,
  } = useSound();

  const availablePresets = useMemo<ParrotKeyPreset[]>(() => {
    const cleanFocus = (focusKeys ?? [])
      .map((k) => k.toLowerCase())
      .filter((k) => k.length === 1 && k !== ' ');
    if (cleanFocus.length === 0) return PARROT_KEY_PRESETS;

    const moduleLabel = moduleTitle ?? 'Latihan Terkunci';
    const adaptivePreset: ParrotKeyPreset = {
      id: 'default-fj',
      label: lockFocusKeys
        ? `${moduleLabel}: [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`
        : `Fokus Weak Keys [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`,
      desc: lockFocusKeys
        ? `Fokus terkunci pada tombol ${moduleLabel}.`
        : 'Latihan memori pola untuk tombol yang paling sering keliru.',
      keys: cleanFocus,
    };
    return lockFocusKeys ? [adaptivePreset] : [adaptivePreset, ...PARROT_KEY_PRESETS];
  }, [focusKeys, lockFocusKeys, moduleTitle]);

  const [selectedPreset, setSelectedPreset] = useState<ParrotKeyPreset>(
    () => availablePresets[0]!
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<ParrotDifficultyConfig>(
    () => PARROT_DIFFICULTIES[0]!
  );
  const [showKeySelector, setShowKeySelector] = useState(true);
  const [easyHintEnabled, setEasyHintEnabled] = useState(false);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [round, setRound] = useState(1);
  const [pattern, setPattern] = useState<string[]>(['f', 'j']);
  const [subPhase, setSubPhase] = useState<'showing' | 'recall'>('showing');
  const [revealIndex, setRevealIndex] = useState(0);
  const [typedSeq, setTypedSeq] = useState<string[]>([]);
  const [recallPct, setRecallPct] = useState(100);
  const [statusNote, setStatusNote] = useState('Perhatikan dan dengarkan pola huruf dari Beo!');

  const [hp, setHp] = useState(PARROT_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(PARROT_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() =>
    getGameBestScore('pattern-parrot')
  );

  const threeRef = useRef<ParrotThreeArenaHandle | null>(null);
  const presetRef = useRef<ParrotKeyPreset>(selectedPreset);
  const difficultyRef = useRef<ParrotDifficultyConfig>(selectedDifficulty);

  const patternRef = useRef<string[]>(['f', 'j']);
  const typedLenRef = useRef(0);
  const subPhaseRef = useRef<'showing' | 'recall'>('showing');
  const roundRef = useRef(1);
  const replayPenaltyRef = useRef(0);
  const recallElapsedMsRef = useRef(0);
  const hpRef = useRef(PARROT_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const elapsedMsRef = useRef(0);
  const roundAdvanceTimerRef = useRef<number | null>(null);
  const isEndingRef = useRef(false);

  useEffect(() => {
    presetRef.current = selectedPreset;
    difficultyRef.current = selectedDifficulty;
  }, [selectedPreset, selectedDifficulty]);

  const buildRoundPattern = useCallback((roundNum: number): string[] => {
    const pool = presetRef.current.keys;
    const diff = difficultyRef.current;
    const length = Math.min(diff.maxLength, diff.startLength + (roundNum - 1));
    const seq: string[] = [];
    for (let i = 0; i < length; i++) {
      seq.push(pool[Math.floor(Math.random() * pool.length)] ?? 'f');
    }
    return seq;
  }, []);

  const startRound = useCallback(
    (roundNum: number) => {
      const nextPattern = buildRoundPattern(roundNum);
      patternRef.current = nextPattern;
      typedLenRef.current = 0;
      replayPenaltyRef.current = 0;
      recallElapsedMsRef.current = 0;
      subPhaseRef.current = 'showing';
      roundRef.current = roundNum;

      threeRef.current?.setMood('showing');
      setRound(roundNum);
      setPattern(nextPattern);
      setSubPhase('showing');
      setRevealIndex(0);
      setTypedSeq([]);
      setRecallPct(100);
      setStatusNote(`Ronde ${roundNum}: Perhatikan & dengarkan urutan ${nextPattern.length} huruf!`);
    },
    [buildRoundPattern]
  );

  const finishSession = useCallback(
    (reason: 'timeup' | 'gameover') => {
      if (isEndingRef.current) return;
      isEndingRef.current = true;
      if (roundAdvanceTimerRef.current !== null) {
        window.clearTimeout(roundAdvanceTimerRef.current);
        roundAdvanceTimerRef.current = null;
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      const finalWpm = Math.round(hitsRef.current / 5 / (sec / 60));
      const tot = totalKeysRef.current;
      const finalAcc =
        tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100;

      const { isNewBest, bestScore } = saveGameScore('pattern-parrot', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'pattern-parrot',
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
        gameTitle: 'Pattern Parrot',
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
    if (roundAdvanceTimerRef.current !== null) {
      window.clearTimeout(roundAdvanceTimerRef.current);
      roundAdvanceTimerRef.current = null;
    }

    hpRef.current = PARROT_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    isEndingRef.current = false;

    setHp(PARROT_MAX_HP);
    setTimeLeft(PARROT_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setLastHit(null);
    setIsPaused(false);
    setSummary(null);
    startRound(1);
    setPhase('playing');
  }, [startRound]);

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startGame();
    }
  }, [autoStart, startGame]);

  const handleReplayPattern = useCallback(() => {
    if (phase !== 'playing' || isPaused || subPhaseRef.current !== 'recall') return;
    replayPenaltyRef.current += 10;
    typedLenRef.current = 0;
    recallElapsedMsRef.current = 0;
    subPhaseRef.current = 'showing';
    threeRef.current?.setMood('showing');
    setTypedSeq([]);
    setRecallPct(100);
    setSubPhase('showing');
    setRevealIndex(0);
    setStatusNote('Mengulang pola... Perhatikan baik-baik! (-10 poin bonus ronde)');
  }, [phase, isPaused]);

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

  // Cleanup any pending round timer on unmount
  useEffect(() => {
    return () => {
      if (roundAdvanceTimerRef.current !== null) {
        window.clearTimeout(roundAdvanceTimerRef.current);
      }
    };
  }, []);

  // Main session countdown + Hard recall think timer
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    const timer = window.setInterval(() => {
      if (isEndingRef.current) return;
      elapsedMsRef.current += 100;
      const rem = Math.max(0, PARROT_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      const limit = difficultyRef.current.recallTimeLimitMs;
      if (limit && subPhaseRef.current === 'recall') {
        recallElapsedMsRef.current += 100;
        const pct = Math.max(0, Math.round(100 - (recallElapsedMsRef.current / limit) * 100));
        setRecallPct(pct);
        if (recallElapsedMsRef.current >= limit) {
          // Timed out thinking in Hard mode
          errorsRef.current += 1;
          comboRef.current = 0;
          hpRef.current = Math.max(0, hpRef.current - 1);
          setCombo(0);
          setHp(hpRef.current);
          threeRef.current?.triggerMistake();
          triggerParrotGentleMissSound();

          if (hpRef.current <= 0) {
            finishSession('gameover');
            return;
          }
          typedLenRef.current = 0;
          recallElapsedMsRef.current = 0;
          setTypedSeq([]);
          setRecallPct(100);
          subPhaseRef.current = 'showing';
          setSubPhase('showing');
          setRevealIndex(0);
          setStatusNote('Waktu berpikir habis! Coba perhatikan pola sekali lagi.');
        }
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);
    }, 100);

    return () => window.clearInterval(timer);
  }, [phase, isPaused, finishSession, triggerParrotGentleMissSound]);

  // Sequential reveal step during 'showing' subPhase
  useEffect(() => {
    if (phase !== 'playing' || isPaused || subPhase !== 'showing') return;

    const currentChar = pattern[revealIndex];
    if (currentChar) {
      triggerParrotToneSound(currentChar);
      threeRef.current?.setMood('showing');
      threeRef.current?.triggerSpeakNote();
    }

    const stepTimer = window.setTimeout(() => {
      if (revealIndex + 1 < pattern.length) {
        setRevealIndex((idx) => idx + 1);
      } else {
        subPhaseRef.current = 'recall';
        recallElapsedMsRef.current = 0;
        threeRef.current?.setMood('recall');
        setSubPhase('recall');
        setRecallPct(100);
        setStatusNote('Giliranmu! Ketik ulang urutan tombol sesuai ingatanmu!');
      }
    }, selectedDifficulty.stepDelayMs);

    return () => window.clearTimeout(stepTimer);
  }, [phase, isPaused, subPhase, revealIndex, pattern, selectedDifficulty.stepDelayMs, triggerParrotToneSound]);

  // Keyboard listener for recall phase
  useEffect(() => {
    if (phase !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsPaused((p) => !p);
        return;
      }
      if (isPaused || subPhaseRef.current !== 'recall' || e.key.length !== 1) return;

      const pressed = e.key.toLowerCase();
      if (pressed === ' ' || pressed === '/') e.preventDefault();
      totalKeysRef.current += 1;

      const idx = typedLenRef.current;
      const expected = patternRef.current[idx];
      if (!expected) return;

      if (pressed === expected) {
        recordKeyPress(expected, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);

        typedLenRef.current = idx + 1;
        setTypedSeq((prev) => [...prev, pressed]);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        setCombo(nextCombo);

        if (idx + 1 >= patternRef.current.length) {
          // Completed entire pattern!
          const mult = computeParrotMultiplier(nextCombo);
          const rawBonus = patternRef.current.length * 25 * mult;
          const roundBonus = Math.max(15, rawBonus - replayPenaltyRef.current);
          scoreRef.current += roundBonus;
          setScore(scoreRef.current);
          setStatusNote(`Hebat! Ronde ${roundRef.current} tuntas (+${roundBonus} poin)!`);
          subPhaseRef.current = 'showing';
          threeRef.current?.triggerCelebrate();
          triggerParrotRoundClearSound();

          roundAdvanceTimerRef.current = window.setTimeout(() => {
            if (!isEndingRef.current) {
              startRound(roundRef.current + 1);
            }
          }, 760);
        } else {
          triggerParrotToneSound(pressed);
        }
      } else {
        recordKeyPress(expected, false);
        weakKeysRef.current[expected] = (weakKeysRef.current[expected] ?? 0) + 1;
        errorsRef.current += 1;
        comboRef.current = 0;
        hpRef.current = Math.max(0, hpRef.current - 1);
        setCombo(0);
        setHp(hpRef.current);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        setStatusNote(
          `Ups! Huruf ke-${idx + 1} adalah [${expected.toUpperCase()}]. Perhatikan lagi polanya!`
        );
        threeRef.current?.triggerMistake();
        triggerParrotGentleMissSound();

        if (hpRef.current <= 0) {
          finishSession('gameover');
        } else {
          typedLenRef.current = 0;
          recallElapsedMsRef.current = 0;
          setTypedSeq([]);
          setRecallPct(100);
          subPhaseRef.current = 'showing';
          setSubPhase('showing');
          setRevealIndex(0);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isPaused,
    startRound,
    finishSession,
    triggerParrotToneSound,
    triggerParrotRoundClearSound,
    triggerParrotGentleMissSound,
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

        <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 sm:p-8 text-white shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src="/images/games/pattern-parrot.jpg"
                alt="Pattern Parrot"
                className="h-16 w-16 rounded-2xl object-cover border-2 border-white/40 shadow-md shrink-0"
              />
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider mb-1">
                  <Brain className="h-3 w-3 text-amber-200" />
                  <span>Memory & Muscle Recall</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Pattern Parrot 3D — Memori Pola Beo
                </h1>
                <p className="text-xs sm:text-sm text-emerald-50">
                  Dengarkan nyanyian pola huruf dari Beo Tropis 3D, lalu ketik ulang urutannya dari ingatan!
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
                <span>Pilihan Tombol Pola (Ganti Tombol)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowKeySelector((s) => !s)}
                data-testid="parrot-toggle-keys-btn"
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
                      data-testid={`parrot-preset-${preset.id}`}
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
              {PARROT_DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty.id === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    data-testid={`parrot-diff-${diff.id}`}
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
                        {diff.startLength}–{diff.maxLength} Huruf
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
            {selectedDifficulty.allowEasyHint ? (
              <button
                type="button"
                onClick={() => setEasyHintEnabled((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold border cursor-pointer transition-colors ${
                  easyHintEnabled
                    ? 'bg-white text-emerald-900 border-white'
                    : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Hint Warna Jari Saat Menjawab: {easyHintEnabled ? 'Aktif' : 'Nonaktif'}</span>
              </button>
            ) : (
              <span className="text-xs text-emerald-50/90 font-medium">
                Mode memori murni — sorotan disembunyikan saat Giliranmu!
              </span>
            )}

            <button
              type="button"
              data-testid="parrot-start-btn"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Mulai Hafalkan Pola (Enter)</span>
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

  const keyboardTarget =
    subPhase === 'showing' ? (pattern[revealIndex] ?? '') : (pattern[typedSeq.length] ?? '');
  const hideKbHighlight =
    subPhase === 'recall' && !(selectedDifficulty.allowEasyHint && easyHintEnabled);

  return (
    <div className="h-full w-full flex flex-col gap-2 p-2 sm:p-3 overflow-hidden select-none">
      <GameHudBar
        hp={hp}
        maxHp={PARROT_MAX_HP}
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

      {/* 3D Tropical Jungle + Parrot + Sharp Pattern Speech Cards */}
      <div className="relative flex-1 min-h-0 w-full flex flex-col rounded-2xl border border-emerald-500/35 bg-gradient-to-b from-cyan-50 via-emerald-50 to-lime-100 dark:from-slate-950 dark:via-emerald-950 dark:to-teal-950 shadow-lg overflow-hidden">
        <div className="relative flex-1 min-h-0 w-full overflow-hidden">
          <ParrotThreeArena ref={threeRef} isPaused={isPaused} />

          {/* Phase & Round Pill + Replay Control */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-10">
            <div className="flex items-center gap-2 rounded-2xl bg-slate-950/75 backdrop-blur-xs px-3.5 py-1.5 text-white shadow-md">
              <span className="rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950">
                Ronde {round}
              </span>
              <span
                data-testid="parrot-subphase-label"
                className="text-xs font-bold text-emerald-200"
              >
                {subPhase === 'showing' ? 'Perhatikan!' : 'Giliranmu!'}
              </span>
            </div>

            {subPhase === 'recall' && (
              <button
                type="button"
                data-testid="parrot-replay-btn"
                onClick={handleReplayPattern}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-white border border-amber-300 px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-md cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
                <span>Putar Ulang Pola (-10 Poin)</span>
              </button>
            )}
          </div>
        </div>

        {/* Speech Bubble Pattern Tiles Panel below 3D Parrot */}
        <div className="shrink-0 px-3 py-2.5 sm:px-4 sm:py-3 space-y-2 text-center border-t border-emerald-500/20 bg-card/85 backdrop-blur-xs">
          <div className="text-xs sm:text-sm font-bold text-foreground">{statusNote}</div>

          {selectedDifficulty.recallTimeLimitMs && subPhase === 'recall' && (
            <div className="max-w-xs mx-auto space-y-1">
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    recallPct > 50 ? 'bg-emerald-500' : recallPct > 25 ? 'bg-amber-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${recallPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {pattern.map((ch, idx) => {
              const isRevealedInWatch = subPhase === 'showing' && idx <= revealIndex;
              const isCurrentPulse = subPhase === 'showing' && idx === revealIndex;
              const isTypedInRecall = subPhase === 'recall' && idx < typedSeq.length;
              const isNextSlot = subPhase === 'recall' && idx === typedSeq.length;

              return (
                <div
                  key={idx}
                  data-testid={`parrot-tile-${idx}`}
                  className={`grid h-12 w-12 sm:h-14 sm:w-14 place-items-center rounded-xl border-2 font-mono text-xl sm:text-2xl font-black uppercase transition-all ${
                    isCurrentPulse
                      ? 'border-primary bg-primary text-primary-foreground scale-115 shadow-lg'
                      : isTypedInRecall
                        ? 'border-emerald-500 bg-emerald-500 text-white scale-105 shadow-md'
                        : isRevealedInWatch
                          ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : isNextSlot
                            ? 'border-amber-500 bg-amber-500/15 text-amber-600 animate-pulse'
                            : 'border-border bg-muted text-muted-foreground'
                  }`}
                >
                  {subPhase === 'showing'
                    ? isRevealedInWatch
                      ? ch
                      : '·'
                    : isTypedInRecall
                      ? typedSeq[idx]
                      : '?'}
                </div>
              );
            })}
          </div>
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

      {/* Real-time Adaptive Virtual Keyboard */}
      <MiniVirtualKeyboard
        targetChar={keyboardTarget}
        lastHit={lastHit}
        hideTargetHighlight={hideKbHighlight}
        caption={
          subPhase === 'showing'
            ? 'Perhatikan Urutan Beo:'
            : hideKbHighlight
              ? 'Giliranmu — Ketik dari Ingatan:'
              : 'Hint Warna Jari (Mode Easy):'
        }
      />
    </div>
  );
};
