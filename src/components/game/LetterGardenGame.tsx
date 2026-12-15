import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Flower2, Play, ArrowLeft, Sparkles, Droplets } from 'lucide-react';
import confetti from 'canvas-confetti';
import { BUBBLES_DURATION_SECONDS, BUBBLES_MAX_HP } from '@/core/constants/games';
import { saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import { GameHudBar, GameSummaryCard, type ArcadeGameSummary } from './GameHudShell';

interface LetterGardenGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

interface FlowerPot {
  potIndex: number;
  targetChar: string;
  growthStage: number; // 0: seed, 1: sprout, 2: bud, 3: bloomed!
}

const GARDEN_CHARS = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', 'q', 'w', 'e', 'r', 'u', 'i', 'o', 'p', 'z', 'x', 'c', 'v', 'b', 'n', 'm'];

export const LetterGardenGame: React.FC<LetterGardenGameProps> = ({ focusKeys, onBackToMenu }) => {
  const { soundTheme, changeSoundTheme, triggerGardenBloomSound, triggerErrorSound, triggerSuccessSound } =
    useSound();

  const pool =
    focusKeys && focusKeys.length > 0
      ? focusKeys.map((k) => k.toLowerCase())
      : GARDEN_CHARS;

  const pickChar = useCallback(
    (exclude: string[]): string => {
      const candidates = pool.filter((c) => !exclude.includes(c));
      const src = candidates.length > 0 ? candidates : pool;
      return src[Math.floor(Math.random() * src.length)]!;
    },
    [pool]
  );

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);
  const [pots, setPots] = useState<FlowerPot[]>([
    { potIndex: 0, targetChar: 'f', growthStage: 0 },
    { potIndex: 1, targetChar: 'j', growthStage: 0 },
    { potIndex: 2, targetChar: 'k', growthStage: 0 },
  ]);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [wateringPot, setWateringPot] = useState<number | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);

  const potsRef = useRef<FlowerPot[]>(pots);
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

      const { isNewBest, bestScore } = saveGameScore('letter-garden', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });

      recordActivityProgress({
        source: 'game',
        gameId: 'letter-garden',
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
        gameTitle: 'Letter Garden',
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
    const c0 = pickChar([]);
    const c1 = pickChar([c0]);
    const c2 = pickChar([c0, c1]);
    const initial: FlowerPot[] = [
      { potIndex: 0, targetChar: c0, growthStage: 0 },
      { potIndex: 1, targetChar: c1, growthStage: 0 },
      { potIndex: 2, targetChar: c2, growthStage: 0 },
    ];

    potsRef.current = initial;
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

    setPots(initial);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(BUBBLES_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setWateringPot(null);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [pickChar]);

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

      const matchedPot = potsRef.current.find((p) => p.targetChar === pressed);
      if (matchedPot) {
        recordKeyPress(pressed, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);

        const nextStage = matchedPot.growthStage + 1;
        const bloomBonus = nextStage >= 3 ? 40 : 15;
        const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
        scoreRef.current += bloomBonus * mult;
        setScore(scoreRef.current);
        setCombo(nextCombo);
        setWateringPot(matchedPot.potIndex);
        window.setTimeout(() => setWateringPot(null), 260);
        triggerGardenBloomSound(nextCombo);

        const otherChars = potsRef.current
          .filter((p) => p.potIndex !== matchedPot.potIndex)
          .map((p) => p.targetChar);

        potsRef.current = potsRef.current.map((p) =>
          p.potIndex === matchedPot.potIndex
            ? {
                ...p,
                targetChar: pickChar(otherChars),
                growthStage: nextStage >= 3 ? 0 : nextStage,
              }
            : p
        );
        setPots([...potsRef.current]);
      } else {
        const exp = potsRef.current[0]?.targetChar;
        if (exp) {
          recordKeyPress(exp, false);
          weakKeysRef.current[exp] = (weakKeysRef.current[exp] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        hpRef.current = Math.max(0, hpRef.current - 1);
        setCombo(0);
        setHp(hpRef.current);
        triggerErrorSound();
        if (hpRef.current <= 0) {
          finishSession('gameover');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, pickChar, finishSession, triggerGardenBloomSound, triggerErrorSound]);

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

        <div className="rounded-3xl border border-pink-500/30 bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700 p-8 text-white shadow-xl space-y-5 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/15 border border-white/25">
            <Flower2 className="h-8 w-8 text-pink-200" />
          </div>
          <h1 className="text-3xl font-extrabold">Letter Garden — Kebun Huruf</h1>
          <p className="text-sm text-emerald-50 max-w-lg mx-auto">
            Siram tiga pot tanaman dengan mengetik huruf pada pot secara akurat! Hindari salah ketik agar kelopak bunga mekar sempurna.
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
              <span>Mulai Main Letter Garden</span>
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

  const stageEmojis = ['🌱', '🌿', '🌷', '🌸'];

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

      <div className="relative rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-sky-100 via-lime-50 to-amber-100 dark:from-slate-900 dark:via-emerald-950/60 dark:to-amber-950/40 p-8 sm:p-12 shadow-lg">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {pots.map((pot) => {
            const isWatered = wateringPot === pot.potIndex;
            return (
              <div
                key={pot.potIndex}
                className="relative flex flex-col items-center justify-end pt-8 pb-4 rounded-2xl bg-card/70 border border-border/70 shadow-sm"
              >
                {isWatered && (
                  <div className="absolute top-3 text-sky-500 animate-bounce flex items-center gap-1 text-xs font-bold">
                    <Droplets className="h-4 w-4" />
                    <span>+Siram!</span>
                  </div>
                )}

                <div className="text-5xl mb-3 transition-transform duration-200">
                  {stageEmojis[pot.growthStage] ?? '🌱'}
                </div>

                {/* Terracotta Pot */}
                <div className="w-28 h-24 rounded-b-2xl rounded-t-md bg-gradient-to-b from-orange-500 to-amber-700 border-t-4 border-orange-400 shadow-md flex items-center justify-center">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-amber-50 text-amber-950 font-mono text-2xl font-black uppercase shadow-inner">
                    {pot.targetChar}
                  </span>
                </div>

                <div className="mt-2 text-[11px] font-semibold text-muted-foreground">
                  Tahap {pot.growthStage + 1}/3
                </div>
              </div>
            );
          })}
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
