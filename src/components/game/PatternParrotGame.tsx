import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, ArrowLeft, Sparkles, Trophy, Brain } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_DURATION_SECONDS,
  BUBBLES_MAX_HP,
  KEY_ROW_LEVEL_PRESETS,
  type KeyRowDifficultyPreset,
} from '@/core/constants/games';
import { getGameBestScore, saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import { GameHudBar, GameSummaryCard, type ArcadeGameSummary } from './GameHudShell';
import { MiniVirtualKeyboard } from './MiniVirtualKeyboard';

interface PatternParrotGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

export const PatternParrotGame: React.FC<PatternParrotGameProps> = ({
  focusKeys,
  onBackToMenu,
}) => {
  const {
    soundTheme,
    changeSoundTheme,
    triggerParrotToneSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const [selectedPreset, setSelectedPreset] = useState<KeyRowDifficultyPreset>(
    KEY_ROW_LEVEL_PRESETS[0]!
  );
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [round, setRound] = useState(1);
  const [pattern, setPattern] = useState<string[]>(['f', 'j', 'f']);
  const [subPhase, setSubPhase] = useState<'showing' | 'recall'>('showing');
  const [revealIndex, setRevealIndex] = useState(0);
  const [typedSeq, setTypedSeq] = useState<string[]>([]);
  const [statusNote, setStatusNote] = useState('Perhatikan dan dengarkan pola huruf dari Beo!');

  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() =>
    getGameBestScore('pattern-parrot')
  );

  const pool =
    focusKeys && focusKeys.length > 0
      ? focusKeys.map((k) => k.toLowerCase())
      : selectedPreset.keys;

  const patternRef = useRef<string[]>(['f', 'j', 'f']);
  const typedLenRef = useRef(0);
  const subPhaseRef = useRef<'showing' | 'recall'>('showing');
  const roundRef = useRef(1);
  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const elapsedMsRef = useRef(0);
  const isEndingRef = useRef(false);

  const buildRoundPattern = useCallback(
    (roundNum: number): string[] => {
      const length = Math.min(7, 3 + Math.floor((roundNum - 1) / 2));
      const seq: string[] = [];
      for (let i = 0; i < length; i++) {
        seq.push(pool[Math.floor(Math.random() * pool.length)]!);
      }
      return seq;
    },
    [pool]
  );

  const startRound = useCallback(
    (roundNum: number) => {
      const nextPattern = buildRoundPattern(roundNum);
      patternRef.current = nextPattern;
      typedLenRef.current = 0;
      subPhaseRef.current = 'showing';
      roundRef.current = roundNum;

      setRound(roundNum);
      setPattern(nextPattern);
      setSubPhase('showing');
      setRevealIndex(0);
      setTypedSeq([]);
      setStatusNote(`Ronde ${roundNum}: Dengarkan & hafalkan urutan ${nextPattern.length} huruf!`);
    },
    [buildRoundPattern]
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
      setPhase('summary');
    },
    [triggerSuccessSound]
  );

  const startGame = useCallback(() => {
    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    isEndingRef.current = false;

    setHp(BUBBLES_MAX_HP);
    setTimeLeft(BUBBLES_DURATION_SECONDS);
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

  // Countdown timer
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    const timer = window.setInterval(() => {
      if (isEndingRef.current) return;
      elapsedMsRef.current += 250;
      const rem = Math.max(0, BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }
      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);
    }, 250);

    return () => window.clearInterval(timer);
  }, [phase, isPaused, finishSession]);

  // Sequential reveal step during 'showing' subPhase
  useEffect(() => {
    if (phase !== 'playing' || isPaused || subPhase !== 'showing') return;

    const currentChar = pattern[revealIndex];
    if (currentChar) {
      triggerParrotToneSound(currentChar);
    }

    const stepTimer = window.setTimeout(() => {
      if (revealIndex + 1 < pattern.length) {
        setRevealIndex((idx) => idx + 1);
      } else {
        subPhaseRef.current = 'recall';
        setSubPhase('recall');
        setStatusNote('Giliranmu! Ketik ulang urutan tombol sesuai ingatanmu!');
      }
    }, 620);

    return () => window.clearTimeout(stepTimer);
  }, [phase, isPaused, subPhase, revealIndex, pattern, triggerParrotToneSound]);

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
        triggerParrotToneSound(pressed);

        if (idx + 1 >= patternRef.current.length) {
          // Completed entire pattern!
          const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
          const roundBonus = patternRef.current.length * 25 * mult;
          scoreRef.current += roundBonus;
          setScore(scoreRef.current);
          setStatusNote(`Hebat! Pola tuntas (+${roundBonus} poin)!`);
          subPhaseRef.current = 'showing';

          window.setTimeout(() => {
            if (!isEndingRef.current) {
              startRound(roundRef.current + 1);
            }
          }, 650);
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
        setStatusNote(`Meleset! Tombol ke-${idx + 1} adalah [${expected.toUpperCase()}]. Coba ulangi pola ini!`);
        triggerErrorSound();

        if (hpRef.current <= 0) {
          finishSession('gameover');
        } else {
          // Re-show current pattern briefly so player learns cleanly
          typedLenRef.current = 0;
          setTypedSeq([]);
          subPhaseRef.current = 'showing';
          setSubPhase('showing');
          setRevealIndex(0);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, startRound, finishSession, triggerParrotToneSound, triggerErrorSound]);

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
            <span>Kembali ke Menu Game</span>
          </button>

          {savedBest !== null && (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>Rekor Terbaik: {savedBest} poin</span>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Brain className="h-3.5 w-3.5" />
              <span>Memory & Muscle Recall</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold">Pattern Parrot</h1>
            <p className="text-sm text-emerald-50 leading-relaxed">
              Latih memori otot jari! Burung Beo akan membacakan dan membunyikan urutan huruf, lalu menyembunyikannya dengan tanda tanya (?). Ketik ulang urutannya dari ingatanmu!
            </p>
            {focusKeys && focusKeys.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 border border-amber-200/50 px-3 py-1 text-xs font-bold text-amber-100">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Fokus Tombol Lemah: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
              </div>
            )}
          </div>
          <img
            src="/images/games/pattern-parrot.jpg"
            alt="Pattern Parrot"
            className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl shrink-0"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {KEY_ROW_LEVEL_PRESETS.map((preset) => {
            const active = selectedPreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPreset(preset)}
                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                  active
                    ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-sm'
                    : 'border-border bg-card hover:border-primary/50'
                }`}
              >
                <div className="font-bold text-sm text-foreground">{preset.title}</div>
                <p className="text-xs text-muted-foreground mt-1">{preset.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg hover:brightness-105 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Mulai Main Pattern Parrot</span>
          </button>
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
      />
    );
  }

  return (
    <div className="space-y-3 max-w-5xl mx-auto select-none">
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
      />

      <div className="relative rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-sky-100 via-emerald-50 to-lime-100 dark:from-slate-900 dark:via-emerald-950 dark:to-teal-950 p-6 sm:p-8 shadow-lg space-y-6 text-center">
        <div className="flex items-center justify-center gap-3">
          <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-extrabold text-primary">
            Ronde {round}
          </span>
          <span className="text-xs sm:text-sm font-bold text-foreground">{statusNote}</span>
        </div>

        {/* Parrot & Speech Bubble */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
          <div className="text-6xl drop-shadow-md">🦜</div>

          {/* Pattern Tiles */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-400/50 bg-card/90 px-5 py-4 shadow-md">
            {pattern.map((ch, idx) => {
              const isRevealedInWatch = subPhase === 'showing' && idx <= revealIndex;
              const isCurrentPulse = subPhase === 'showing' && idx === revealIndex;
              const isTypedInRecall = subPhase === 'recall' && idx < typedSeq.length;
              const isNextSlot = subPhase === 'recall' && idx === typedSeq.length;

              return (
                <div
                  key={idx}
                  className={`grid h-14 w-14 place-items-center rounded-xl border-2 font-mono text-2xl font-black uppercase transition-all ${
                    isCurrentPulse
                      ? 'border-primary bg-primary text-primary-foreground scale-110 shadow-lg'
                      : isRevealedInWatch || isTypedInRecall
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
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
          <div className="absolute inset-0 z-30 rounded-3xl bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
            <h3 className="text-2xl font-extrabold">Permainan Dijeda</h3>
            <button
              type="button"
              onClick={() => setIsPaused(false)}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground cursor-pointer"
            >
              Lanjutkan
            </button>
          </div>
        )}
      </div>

      <MiniVirtualKeyboard
        targetChar={pattern[typedSeq.length] ?? ''}
        lastHit={lastHit}
        hideTargetHighlight={true}
        caption="Panduan Warna Jari:"
      />
    </div>
  );
};
