import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Music,
  Play,
  ArrowLeft,
  Sparkles,
  Trophy,
  SlidersHorizontal,
  Gauge,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { fingerMap } from '@/core/constants/curriculum';
import {
  BUBBLES_MAX_HP,
  RHYTHM_DIFFICULTIES,
  RHYTHM_DURATION_SECONDS,
  RHYTHM_KEY_PRESETS,
  type RhythmDifficultyConfig,
  type RhythmKeyPreset,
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
  RhythmThreeArena,
  type RhythmRenderNote,
  type RhythmThreeArenaHandle,
} from './RhythmThreeArena';

interface FloatingJudgment {
  id: number;
  xPct: number;
  yPct: number;
  text: 'PERFECT!' | 'GOOD!' | 'MISS!';
  createdAt: number;
}

const FINGER_NEON_HEX: Record<number, number> = {
  0: 0xf43f5e, // Rose
  1: 0xf97316, // Orange
  2: 0xfacc15, // Amber
  3: 0x10b981, // Emerald
  4: 0x38bdf8, // Thumb
  5: 0x06b6d4, // Cyan
  6: 0x3b82f6, // Blue
  7: 0x8b5cf6, // Violet
  8: 0xe879f9, // Fuchsia
};

const EIGHT_FINGER_ORDER = [0, 1, 2, 3, 5, 6, 7, 8];
const EIGHT_FINGER_LABELS = ['QAZ', 'WSX', 'EDC', 'RFV', 'JHN', 'IK', 'OL', 'P'];

function computeRhythmMultiplier(combo: number): number {
  if (combo >= 15) return 5;
  if (combo >= 10) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export const RhythmKeysGame: React.FC<CommonArcadeGameProps> = ({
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
    triggerRhythmBeatPulseSound,
    triggerRhythmMelodyHitSound,
    triggerRhythmMissBuzzSound,
    triggerSuccessSound,
  } = useSound();

  const availablePresets = useMemo<RhythmKeyPreset[]>(() => {
    const cleanFocus = (focusKeys ?? [])
      .map((k) => k.toLowerCase())
      .filter((k) => k.length === 1 && k !== ' ');
    if (cleanFocus.length === 0) return RHYTHM_KEY_PRESETS;

    const adaptivePreset: RhythmKeyPreset = {
      id: 'default-fjdk',
      label: lockFocusKeys
        ? `Latihan 08: [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`
        : `Fokus Weak Keys [${cleanFocus.map((k) => k.toUpperCase()).join(', ')}]`,
      desc: lockFocusKeys
        ? 'Fokus terkunci pada tombol Latihan 08.'
        : 'Jalur khusus tombol yang paling membutuhkan ritme ketepatan.',
      keys: cleanFocus,
    };
    return lockFocusKeys ? [adaptivePreset] : [adaptivePreset, ...RHYTHM_KEY_PRESETS];
  }, [focusKeys, lockFocusKeys]);

  const [selectedPreset, setSelectedPreset] = useState<RhythmKeyPreset>(
    () => availablePresets[0]!
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<RhythmDifficultyConfig>(
    () => RHYTHM_DIFFICULTIES[0]!
  );
  const [showKeySelector, setShowKeySelector] = useState(true);

  const laneLayout = useMemo(() => {
    const keys = selectedPreset.keys;
    if (keys.length <= 10) {
      return {
        laneLabels: keys,
        laneColorsHex: keys.map((k) => FINGER_NEON_HEX[fingerMap[k] ?? 3] ?? 0x22d3ee),
        charToLane: (ch: string) => Math.max(0, keys.indexOf(ch)),
      };
    }

    return {
      laneLabels: EIGHT_FINGER_LABELS,
      laneColorsHex: EIGHT_FINGER_ORDER.map((f) => FINGER_NEON_HEX[f] ?? 0x22d3ee),
      charToLane: (ch: string) => {
        const f = fingerMap[ch] ?? 3;
        const idx = EIGHT_FINGER_ORDER.indexOf(f);
        return idx >= 0 ? idx : 3;
      },
    };
  }, [selectedPreset]);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(RHYTHM_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [nextTargetChar, setNextTargetChar] = useState<string>(
    () => selectedPreset.keys[0] ?? 'd'
  );
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [judgments, setJudgments] = useState<FloatingJudgment[]>([]);
  const [perfectCount, setPerfectCount] = useState(0);
  const [goodCount, setGoodCount] = useState(0);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('rhythm-keys'));

  const threeRef = useRef<RhythmThreeArenaHandle | null>(null);
  const notesRef = useRef<RhythmRenderNote[]>([]);
  const presetRef = useRef<RhythmKeyPreset>(selectedPreset);
  const difficultyRef = useRef<RhythmDifficultyConfig>(selectedDifficulty);
  const laneLayoutRef = useRef(laneLayout);

  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const nextIdRef = useRef(1);
  const nextJudgeIdRef = useRef(1);
  const elapsedMsRef = useRef(0);
  const lastBeatAtRef = useRef(0);
  const beatStepRef = useRef(0);
  const patternCursorRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const isEndingRef = useRef(false);

  useEffect(() => {
    presetRef.current = selectedPreset;
    difficultyRef.current = selectedDifficulty;
    laneLayoutRef.current = laneLayout;
  }, [selectedPreset, selectedDifficulty, laneLayout]);

  const pushJudgment = useCallback(
    (xPct: number, yPct: number, text: 'PERFECT!' | 'GOOD!' | 'MISS!') => {
      const item: FloatingJudgment = {
        id: nextJudgeIdRef.current++,
        xPct,
        yPct,
        text,
        createdAt: Date.now(),
      };
      setJudgments((prev) => [...prev.slice(-6), item]);
    },
    []
  );

  const spawnNotePattern = useCallback((doubleAllowed: boolean) => {
    const keys = presetRef.current.keys;
    if (keys.length === 0) return;

    const existingTop = notesRef.current.filter((n) => n.y < 0.22).map((n) => n.char);
    const pickNextChar = (avoid: string[]): string => {
      const idx = patternCursorRef.current % keys.length;
      patternCursorRef.current += Math.random() < 0.65 ? 1 : 2;
      const candidate = keys[idx]!;
      if (!avoid.includes(candidate)) return candidate;
      const fallback = keys.filter((k) => !avoid.includes(k));
      if (fallback.length > 0) {
        return fallback[Math.floor(Math.random() * fallback.length)]!;
      }
      return keys[Math.floor(Math.random() * keys.length)]!;
    };

    const ch1 = pickNextChar(existingTop);
    const note1: RhythmRenderNote = {
      id: nextIdRef.current++,
      lane: laneLayoutRef.current.charToLane(ch1),
      char: ch1,
      y: 0.02,
    };
    notesRef.current.push(note1);

    if (
      doubleAllowed &&
      keys.length >= 2 &&
      notesRef.current.length < difficultyRef.current.maxActive &&
      Math.random() < difficultyRef.current.doubleChance
    ) {
      const ch2 = pickNextChar([...existingTop, ch1]);
      if (ch2 !== ch1) {
        notesRef.current.push({
          id: nextIdRef.current++,
          lane: laneLayoutRef.current.charToLane(ch2),
          char: ch2,
          y: -0.14, // Slight stagger rhythm
        });
      }
    }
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

      const { isNewBest, bestScore } = saveGameScore('rhythm-keys', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'rhythm-keys',
        xpEarned: Math.max(20, Math.round(scoreRef.current / 8) + 15),
        wpm: finalWpm,
        accuracy: finalAcc,
      });

      if (reason === 'timeup' && scoreRef.current > 0) {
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
        gameTitle: 'Rhythm Keys',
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
    notesRef.current = [];
    patternCursorRef.current = 0;
    beatStepRef.current = 0;
    spawnNotePattern(false);

    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    lastBeatAtRef.current = performance.now();
    lastFrameAtRef.current = performance.now();
    isEndingRef.current = false;

    setHp(BUBBLES_MAX_HP);
    setTimeLeft(RHYTHM_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setPerfectCount(0);
    setGoodCount(0);
    setNextTargetChar(notesRef.current[0]?.char ?? selectedPreset.keys[0] ?? 'd');
    setLastHit(null);
    setJudgments([]);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [spawnNotePattern, selectedPreset.keys]);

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

  // Main BPM Rhythm Loop + Three.js Sync
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    let rafId = 0;
    lastFrameAtRef.current = performance.now();
    lastBeatAtRef.current = performance.now();

    const beatIntervalMs = 60000 / difficultyRef.current.bpm;

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;

      const rem = Math.max(0, RHYTHM_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      // Trigger Beat Pulse & Music Synth on BPM clock
      if (now - lastBeatAtRef.current >= beatIntervalMs) {
        lastBeatAtRef.current += beatIntervalMs;
        const step = beatStepRef.current++;
        triggerRhythmBeatPulseSound(step);
        threeRef.current?.triggerBeatPulse(comboRef.current);

        if (
          step % difficultyRef.current.spawnEveryBeats === 0 &&
          notesRef.current.length < difficultyRef.current.maxActive
        ) {
          spawnNotePattern(true);
        }
      }

      const dtSec = dtMs / 1000;
      const progressStep = dtSec / difficultyRef.current.travelTimeSec;
      const surviving: RhythmRenderNote[] = [];
      let missed = 0;
      let lastMissedLane = 0;

      for (const n of notesRef.current) {
        const nextY = n.y + progressStep;
        if (nextY >= 1.15) {
          missed += 1;
          lastMissedLane = n.lane;
          totalKeysRef.current += 1;
          errorsRef.current += 1;
          recordKeyPress(n.char, false);
          weakKeysRef.current[n.char] = (weakKeysRef.current[n.char] ?? 0) + 1;
        } else {
          surviving.push({ ...n, y: nextY });
        }
      }

      notesRef.current = surviving;
      threeRef.current?.syncNotes(surviving);

      // Update Virtual Keyboard guide to closest approaching note
      const closest = [...surviving].sort((a, b) => b.y - a.y)[0];
      if (closest) {
        setNextTargetChar(closest.char);
      }

      if (missed > 0) {
        hpRef.current = Math.max(0, hpRef.current - missed);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerRhythmMissBuzzSound();
        const missPos = threeRef.current?.triggerMissEffect(lastMissedLane) ?? {
          xPct: 50,
          yPct: 76,
        };
        pushJudgment(missPos.xPct, missPos.yPct, 'MISS!');
        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      const nowEpoch = Date.now();
      setJudgments((prev) => prev.filter((j) => nowEpoch - j.createdAt < 700));

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    phase,
    isPaused,
    spawnNotePattern,
    finishSession,
    pushJudgment,
    triggerRhythmBeatPulseSound,
    triggerRhythmMissBuzzSound,
  ]);

  // KeyDown Timing Judge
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

      // Match active notes approaching or inside Hit Line (0.45 .. 1.15)
      const matching = [...notesRef.current]
        .filter((n) => n.char === pressed && n.y >= 0.45)
        .sort((a, b) => Math.abs(a.y - 1.0) - Math.abs(b.y - 1.0));

      const hit = matching[0];
      if (hit) {
        recordKeyPress(pressed, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);

        const dist = Math.abs(hit.y - 1.0);
        const isPerfect = dist <= 0.1;
        const base = isPerfect ? 40 : 22;
        const mult = computeRhythmMultiplier(nextCombo);
        scoreRef.current += base * mult;

        notesRef.current = notesRef.current.filter((n) => n.id !== hit.id);
        threeRef.current?.syncNotes(notesRef.current);

        setScore(scoreRef.current);
        setCombo(nextCombo);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        if (isPerfect) setPerfectCount((c) => c + 1);
        else setGoodCount((c) => c + 1);

        triggerRhythmMelodyHitSound(hit.lane, isPerfect, nextCombo);
        const pos = threeRef.current?.triggerHitEffect(
          hit.lane,
          isPerfect ? 'perfect' : 'good',
          nextCombo
        ) ?? { xPct: 50, yPct: 75 };
        pushJudgment(pos.xPct, pos.yPct, isPerfect ? 'PERFECT!' : 'GOOD!');

        const nextNote = [...notesRef.current].sort((a, b) => b.y - a.y)[0];
        if (nextNote) setNextTargetChar(nextNote.char);
      } else {
        const closest = [...notesRef.current].sort((a, b) => b.y - a.y)[0];
        if (closest) {
          recordKeyPress(closest.char, false);
          weakKeysRef.current[closest.char] = (weakKeysRef.current[closest.char] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        hpRef.current = Math.max(0, hpRef.current - 1);
        setCombo(0);
        setHp(hpRef.current);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        triggerRhythmMissBuzzSound();

        const lane = closest?.lane ?? laneLayoutRef.current.charToLane(pressed);
        const pos = threeRef.current?.triggerMissEffect(lane) ?? { xPct: 50, yPct: 75 };
        pushJudgment(pos.xPct, pos.yPct, 'MISS!');

        if (hpRef.current <= 0) {
          finishSession('gameover');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isPaused,
    finishSession,
    pushJudgment,
    triggerRhythmMelodyHitSound,
    triggerRhythmMissBuzzSound,
  ]);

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

        <div className="rounded-3xl border border-purple-500/35 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-900 p-6 sm:p-8 text-white shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-cyan-500/20 border border-cyan-400/40">
                <Music className="h-8 w-8 text-cyan-300" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Rhythm Keys 3D — Panggung Nada
                </h1>
                <p className="text-xs sm:text-sm text-indigo-100">
                  Ketuk kristal huruf tepat saat melintasi garis target neon mengikuti tempo musik!
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-cyan-400/20 border border-cyan-300/40 px-3 py-0.5 text-xs font-extrabold text-cyan-100">
                  <span>Tombol: {selectedPreset.keys.slice(0, 8).map((k) => k.toUpperCase()).join(', ')}{selectedPreset.keys.length > 8 ? ' ...' : ''}</span>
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
              <span>Fokus Tombol Lemah Aktif: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
            </div>
          )}

          {/* Preset Tombol ("Ganti Tombol") */}
          <div className="rounded-2xl bg-black/30 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <SlidersHorizontal className="h-4 w-4 text-cyan-300" />
                <span>Pilihan Tombol Jalur (Ganti Tombol)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowKeySelector((s) => !s)}
                data-testid="rhythm-toggle-keys-btn"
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
                      data-testid={`rhythm-preset-${preset.id}`}
                      onClick={() => setSelectedPreset(preset)}
                      className={`text-left rounded-xl p-3 border transition-all cursor-pointer ${
                        active
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-md scale-[1.01]'
                          : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{preset.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 line-clamp-2 ${
                          active ? 'text-slate-800' : 'text-indigo-100/80'
                        }`}
                      >
                        {preset.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-indigo-100 font-semibold">
                Preset aktif: <span className="text-cyan-300">{selectedPreset.label}</span> (
                {selectedPreset.keys.map((k) => k.toUpperCase()).join(' ')})
              </div>
            )}
          </div>

          {/* 3 Tingkat Kesulitan */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Gauge className="h-4 w-4 text-fuchsia-300" />
              <span>Tingkat Kesulitan & Tempo</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {RHYTHM_DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty.id === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    data-testid={`rhythm-diff-${diff.id}`}
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                      active
                        ? 'bg-fuchsia-400 text-slate-950 border-fuchsia-200 shadow-lg'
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
                        {diff.bpm} BPM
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
              Jalur Aktif: {laneLayout.laneLabels.length} Jalur · {selectedDifficulty.bpm} BPM
            </div>
            <button
              type="button"
              data-testid="rhythm-start-btn"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-fuchsia-400 px-7 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Mulai Konser (Enter)</span>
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

  return (
    <div className="space-y-3.5 max-w-4xl mx-auto select-none">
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

      {/* Tempo & Timing Breakdown Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-purple-500/25 bg-slate-950/90 text-white px-4 py-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-extrabold text-cyan-300">{selectedDifficulty.bpm} BPM</span>
          <span className="text-slate-500">|</span>
          <span className="font-bold text-amber-300">PERFECT: {perfectCount}</span>
          <span className="font-bold text-emerald-300">GOOD: {goodCount}</span>
        </div>
        <div className="text-[11px] font-semibold text-indigo-200">
          {selectedPreset.label} · {selectedDifficulty.label}
        </div>
      </div>

      {/* 3D Note Highway + Floating Timing Judgments */}
      <div className="relative rounded-3xl border border-purple-500/40 bg-slate-950 shadow-xl overflow-hidden">
        <RhythmThreeArena
          ref={threeRef}
          laneLabels={laneLayout.laneLabels}
          laneColorsHex={laneLayout.laneColorsHex}
          bpm={selectedDifficulty.bpm}
          isPaused={isPaused}
        />

        {/* Projected Timing Labels */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {judgments.map((j) => (
            <div
              key={j.id}
              style={{ left: `${j.xPct}%`, top: `${j.yPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-black tracking-wider shadow-lg transition-all duration-500 ${
                j.text === 'PERFECT!'
                  ? 'bg-amber-400 text-slate-950 scale-115'
                  : j.text === 'GOOD!'
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-rose-600 text-white'
              }`}
            >
              {j.text}
            </div>
          ))}
        </div>

        {isPaused && (
          <div className="absolute inset-0 z-30 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
            <h3 className="text-2xl font-extrabold">Konser Dijeda</h3>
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
        targetChar={nextTargetChar}
        lastHit={lastHit}
        caption="Not Terdekat ke Garis Target:"
      />
    </div>
  );
};
