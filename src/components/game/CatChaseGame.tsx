import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, ArrowLeft, Sparkles, Trophy, Zap } from 'lucide-react';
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

interface CatChaseGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

const BALL_COLORS = [
  'from-amber-300 to-orange-500 border-amber-100',
  'from-sky-300 to-blue-500 border-sky-100',
  'from-rose-300 to-pink-500 border-rose-100',
  'from-emerald-300 to-teal-500 border-emerald-100',
];

export const CatChaseGame: React.FC<CatChaseGameProps> = ({ focusKeys, onBackToMenu }) => {
  const {
    soundTheme,
    changeSoundTheme,
    triggerCatBoostSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const [selectedPreset, setSelectedPreset] = useState<KeyRowDifficultyPreset>(
    KEY_ROW_LEVEL_PRESETS[0]!
  );
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [targetChar, setTargetChar] = useState('f');
  const [ballColorIdx, setBallColorIdx] = useState(0);
  const [catX, setCatX] = useState(18);
  const [ballX, setBallX] = useState(74);
  const [ballReactPct, setBallReactPct] = useState(100);
  const [isBoosting, setIsBoosting] = useState(false);
  const [speedPopup, setSpeedPopup] = useState<string | null>(null);

  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('cat-chase'));

  const pool =
    focusKeys && focusKeys.length > 0
      ? focusKeys.map((k) => k.toLowerCase())
      : selectedPreset.keys;

  const targetCharRef = useRef('f');
  const ballBornAtRef = useRef(0);
  const ballLimitMsRef = useRef(3200);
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

  const spawnNextBall = useCallback(
    (avoid?: string) => {
      const candidates = pool.filter((k) => k !== avoid);
      const src = candidates.length > 0 ? candidates : pool;
      const next = src[Math.floor(Math.random() * src.length)]!;
      targetCharRef.current = next;
      ballBornAtRef.current = performance.now();
      const adaptiveLimit = Math.max(1500, 3300 - comboRef.current * 55);
      ballLimitMsRef.current = adaptiveLimit;

      setTargetChar(next);
      setBallColorIdx((prev) => (prev + 1) % BALL_COLORS.length);
      setBallReactPct(100);
      setBallX(68 + Math.round(Math.random() * 14));
      setCatX(18);
    },
    [pool]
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
    setIsBoosting(false);
    setSpeedPopup(null);
    setIsPaused(false);
    setSummary(null);
    spawnNextBall();
    setPhase('playing');
  }, [spawnNextBall]);

  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;

    const timer = window.setInterval(() => {
      if (isEndingRef.current) return;
      const now = performance.now();
      elapsedMsRef.current += 80;

      const remSec = Math.max(0, BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(remSec));
      if (remSec <= 0) {
        finishSession('timeup');
        return;
      }

      const ballAge = now - ballBornAtRef.current;
      const pctLeft = Math.max(0, Math.round(100 - (ballAge / ballLimitMsRef.current) * 100));
      setBallReactPct(pctLeft);

      if (ballAge >= ballLimitMsRef.current) {
        // Ball got away!
        const missed = targetCharRef.current;
        recordKeyPress(missed, false);
        weakKeysRef.current[missed] = (weakKeysRef.current[missed] ?? 0) + 1;
        hpRef.current = Math.max(0, hpRef.current - 1);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        setBallX(88);
        setSpeedPopup('Terlambat! -1 Nyawa');
        triggerErrorSound();

        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
        spawnNextBall(missed);
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);
    }, 80);

    return () => window.clearInterval(timer);
  }, [phase, isPaused, finishSession, spawnNextBall, triggerErrorSound]);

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

      const expected = targetCharRef.current;
      if (pressed === expected) {
        recordKeyPress(expected, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);

        const reactionMs = performance.now() - ballBornAtRef.current;
        const speedRatio = Math.max(0, 1 - reactionMs / ballLimitMsRef.current);
        const speedBonus = Math.round(speedRatio * 20);
        const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
        const pts = (15 + speedBonus) * mult;

        scoreRef.current += pts;
        setScore(scoreRef.current);
        setCombo(nextCombo);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        setCatX(70);
        setIsBoosting(true);
        setSpeedPopup(speedBonus >= 12 ? `BOOST KILAT! +${pts}` : `+${pts}`);
        triggerCatBoostSound(nextCombo);

        window.setTimeout(() => {
          setIsBoosting(false);
          spawnNextBall(expected);
        }, 160);
      } else {
        recordKeyPress(expected, false);
        weakKeysRef.current[expected] = (weakKeysRef.current[expected] ?? 0) + 1;
        errorsRef.current += 1;
        comboRef.current = 0;
        hpRef.current = Math.max(0, hpRef.current - 1);
        setCombo(0);
        setHp(hpRef.current);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        setBallX((prev) => Math.min(88, prev + 8));
        setSpeedPopup('Ups! Salah tekan');
        triggerErrorSound();

        if (hpRef.current <= 0) {
          finishSession('gameover');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, spawnNextBall, finishSession, triggerCatBoostSound, triggerErrorSound]);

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

        <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Zap className="h-3.5 w-3.5" />
              <span>Speed-Based Key Matching</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold">Cat Chase</h1>
            <p className="text-sm text-emerald-50 leading-relaxed">
              Bantu si kucing oranye lincah menangkap bola huruf bercahaya! Semakin cepat reaksimu menekan tombol, semakin kencang lari si kucing dan makin besar bonus kecepatannya.
            </p>
            {focusKeys && focusKeys.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 border border-amber-200/50 px-3 py-1 text-xs font-bold text-amber-100">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Fokus Tombol Lemah: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
              </div>
            )}
          </div>
          <img
            src="/images/games/cat-chase.jpg"
            alt="Cat Chase"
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
            <span>Mulai Main Cat Chase</span>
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

      {/* Garden Race Track */}
      <div className="relative h-[280px] w-full overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-sky-200 via-emerald-100 to-green-300 dark:from-slate-900 dark:via-emerald-950 dark:to-green-950 shadow-lg">
        {/* Sun & clouds */}
        <div className="absolute top-5 right-8 h-12 w-12 rounded-full bg-amber-300/90 blur-[1px] shadow-lg" />

        {/* Speed Popup */}
        {speedPopup && (
          <div className="absolute top-5 left-1/2 -translate-x-1/2 rounded-full bg-card/90 border border-primary/40 px-4 py-1 text-xs font-extrabold text-primary shadow-sm animate-bounce z-20">
            {speedPopup}
          </div>
        )}

        {/* Reaction Progress Bar for Current Ball */}
        <div className="absolute top-4 left-5 right-5 sm:right-auto sm:w-56 space-y-1 z-10">
          <div className="text-[10px] font-bold uppercase tracking-wider text-foreground/80">
            Waktu Tangkap Bola
          </div>
          <div className="h-2.5 w-full rounded-full bg-black/15 overflow-hidden">
            <div
              className={`h-full transition-all duration-75 ${
                ballReactPct > 50 ? 'bg-emerald-500' : ballReactPct > 25 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${ballReactPct}%` }}
            />
          </div>
        </div>

        {/* Grass Path */}
        <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-green-600/80 to-emerald-500/50 border-t-2 border-emerald-400/60" />

        {/* Orange Kitten Sprite */}
        <div
          style={{ left: `${catX}%` }}
          className={`absolute bottom-10 -translate-x-1/2 transition-all duration-150 flex flex-col items-center z-10 ${
            isBoosting ? 'scale-110 -translate-y-2' : ''
          }`}
        >
          {isBoosting && (
            <span className="mb-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-amber-950 shadow-xs">
              BOOST!
            </span>
          )}
          <div className="text-5xl sm:text-6xl leading-none drop-shadow-md">🐈</div>
        </div>

        {/* Bouncy Glowing Letter Ball */}
        <div
          style={{ left: `${ballX}%` }}
          className="absolute bottom-12 -translate-x-1/2 transition-all duration-150 z-10"
        >
          <div
            className={`grid h-16 w-16 sm:h-20 sm:w-20 place-items-center rounded-full bg-gradient-to-br ${
              BALL_COLORS[ballColorIdx]
            } border-2 shadow-xl animate-bounce`}
          >
            <span className="font-mono text-2xl sm:text-3xl font-black uppercase text-white drop-shadow">
              {targetChar}
            </span>
          </div>
        </div>

        {isPaused && (
          <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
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

      <MiniVirtualKeyboard targetChar={targetChar} lastHit={lastHit} />
    </div>
  );
};
