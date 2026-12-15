import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Hammer, Play, ArrowLeft, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { BUBBLES_DURATION_SECONDS, BUBBLES_MAX_HP } from '@/core/constants/games';
import { saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import { GameHudBar, GameSummaryCard, type ArcadeGameSummary } from './GameHudShell';

interface WhackAKeyGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

interface MoleSlot {
  slotIndex: number;
  char: string | null;
  expiresAt: number;
  justWhacked?: boolean;
}

const DEFAULT_KEYS = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', 'e', 'r', 'i', 'o'];

export const WhackAKeyGame: React.FC<WhackAKeyGameProps> = ({ focusKeys, onBackToMenu }) => {
  const { soundTheme, changeSoundTheme, triggerWhackHitSound, triggerErrorSound, triggerSuccessSound } =
    useSound();

  const pool =
    focusKeys && focusKeys.length > 0
      ? focusKeys.map((k) => k.toLowerCase())
      : DEFAULT_KEYS;

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);
  const [slots, setSlots] = useState<MoleSlot[]>(() =>
    Array.from({ length: 6 }, (_, i) => ({ slotIndex: i, char: null, expiresAt: 0 }))
  );
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);

  const slotsRef = useRef<MoleSlot[]>(slots);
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
          // Ignore canvas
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
      setPhase('summary');
    },
    [triggerSuccessSound]
  );

  const startGame = useCallback(() => {
    const empty = Array.from({ length: 6 }, (_, i) => ({
      slotIndex: i,
      char: null as string | null,
      expiresAt: 0,
    }));
    empty[1]!.char = pool[0]!;
    empty[1]!.expiresAt = performance.now() + 2600;

    slotsRef.current = empty;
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

    setSlots([...empty]);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(BUBBLES_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [pool]);

  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    const interval = window.setInterval(() => {
      if (isEndingRef.current) return;
      const now = performance.now();
      elapsedMsRef.current += 200;

      const rem = Math.max(0, BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      let missed = 0;
      const nextSlots: MoleSlot[] = slotsRef.current.map((s) => {
        if (s.char && now >= s.expiresAt) {
          missed += 1;
          recordKeyPress(s.char, false);
          weakKeysRef.current[s.char] = (weakKeysRef.current[s.char] ?? 0) + 1;
          return { ...s, char: null, expiresAt: 0 };
        }
        return { ...s, justWhacked: false };
      });

      if (missed > 0) {
        hpRef.current = Math.max(0, hpRef.current - missed);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerErrorSound();
        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
      }

      const activeCount = nextSlots.filter((s) => s.char !== null).length;
      if (activeCount < 2) {
        const emptyIndices = nextSlots.filter((s) => s.char === null).map((s) => s.slotIndex);
        if (emptyIndices.length > 0) {
          const pickIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)]!;
          const usedChars = new Set(nextSlots.map((s) => s.char).filter(Boolean));
          const candidates = pool.filter((c) => !usedChars.has(c));
          const chosenChar = (candidates.length > 0 ? candidates : pool)[
            Math.floor(Math.random() * (candidates.length > 0 ? candidates.length : pool.length))
          ]!;
          nextSlots[pickIdx] = {
            slotIndex: pickIdx,
            char: chosenChar,
            expiresAt: now + 2600,
          };
        }
      }

      slotsRef.current = nextSlots;
      setSlots(nextSlots);

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);
    }, 200);

    return () => window.clearInterval(interval);
  }, [phase, isPaused, pool, finishSession, triggerErrorSound]);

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

      const hitSlot = slotsRef.current.find((s) => s.char === pressed);
      if (hitSlot) {
        recordKeyPress(pressed, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
        const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
        scoreRef.current += 20 * mult;
        setScore(scoreRef.current);
        setCombo(nextCombo);
        triggerWhackHitSound();

        slotsRef.current = slotsRef.current.map((s) =>
          s.slotIndex === hitSlot.slotIndex ? { ...s, char: null, expiresAt: 0, justWhacked: true } : s
        );
        setSlots([...slotsRef.current]);
      } else {
        const exp = slotsRef.current.find((s) => s.char !== null)?.char;
        if (exp) {
          recordKeyPress(exp, false);
          weakKeysRef.current[exp] = (weakKeysRef.current[exp] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        triggerErrorSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, triggerWhackHitSound, triggerErrorSound]);

  if (phase === 'ready') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Menu Game</span>
        </button>

        <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600 via-teal-600 to-green-700 p-8 text-white shadow-xl space-y-5 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/15 border border-white/25">
            <Hammer className="h-8 w-8 text-amber-200" />
          </div>
          <h1 className="text-3xl font-extrabold">Whack-a-Key — Ketuk Tuts Cepat</h1>
          <p className="text-sm text-emerald-50 max-w-lg mx-auto">
            Tupai dan kelinci membawa papan huruf muncul dari lubang! Ketik hurufnya secepat kilat sebelum mereka bersembunyi lagi.
          </p>
          {focusKeys && focusKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3.5 py-1 text-xs font-bold text-amber-100">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fokus Tombol Lemah: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
            </div>
          )}
          <div>
            <button
              type="button"
              onClick={startGame}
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
    <div className="space-y-4 max-w-4xl mx-auto select-none">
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

      <div className="relative rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-sky-200/70 via-emerald-100 to-emerald-300 dark:from-emerald-950 dark:via-teal-950 dark:to-emerald-900 p-6 sm:p-10 shadow-lg">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
          {slots.map((slot) => (
            <div
              key={slot.slotIndex}
              className="relative h-36 rounded-2xl border border-amber-900/20 bg-amber-950/20 flex items-end justify-center pb-3 overflow-hidden"
            >
              {/* Dirt Hole */}
              <div className="h-7 w-4/5 rounded-full bg-amber-950/80 border-2 border-amber-800/70 shadow-inner" />

              {slot.char && (
                <div className="absolute bottom-5 flex flex-col items-center animate-in slide-in-from-bottom-4 duration-150">
                  <div className="text-3xl leading-none mb-1">🐿️</div>
                  <div className="grid h-14 w-14 place-items-center rounded-xl border-2 border-amber-500 bg-white text-slate-900 font-mono text-2xl font-black uppercase shadow-lg">
                    {slot.char}
                  </div>
                </div>
              )}
            </div>
          ))}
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
    </div>
  );
};
