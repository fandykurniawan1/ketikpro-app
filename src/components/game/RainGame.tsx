import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CloudRain, Play, ArrowLeft, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_DURATION_SECONDS,
  BUBBLES_MAX_HP,
  buildFocusedWordPool,
} from '@/core/constants/games';
import { saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import { GameHudBar, GameSummaryCard, type ArcadeGameSummary } from './GameHudShell';

interface RainGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

interface RainDrop {
  id: number;
  word: string;
  typedCount: number;
  x: number;
  y: number;
  speed: number;
}

export const RainGame: React.FC<RainGameProps> = ({ focusKeys, onBackToMenu }) => {
  const { soundTheme, changeSoundTheme, triggerRainDropSound, triggerErrorSound, triggerSuccessSound } =
    useSound();

  const wordPool = buildFocusedWordPool(focusKeys);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);
  const [drops, setDrops] = useState<RainDrop[]>([]);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lockedId, setLockedId] = useState<number | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);

  const dropsRef = useRef<RainDrop[]>([]);
  const hpRef = useRef(BUBBLES_MAX_HP);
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
  const isEndingRef = useRef(false);

  const spawnDrop = useCallback((): RainDrop => {
    const word = wordPool[Math.floor(Math.random() * wordPool.length)]!;
    return {
      id: nextIdRef.current++,
      word,
      typedCount: 0,
      x: 15 + Math.random() * 70,
      y: 6,
      speed: 9.5 + Math.random() * 3.5,
    };
  }, [wordPool]);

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
      });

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
      setPhase('summary');
    },
    [triggerSuccessSound]
  );

  const startGame = useCallback(() => {
    const first = spawnDrop();
    dropsRef.current = [first];
    hpRef.current = BUBBLES_MAX_HP;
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
    lastSpawnAtRef.current = performance.now();
    lastFrameAtRef.current = performance.now();
    isEndingRef.current = false;

    setDrops([first]);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(BUBBLES_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setLockedId(null);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [spawnDrop]);

  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    let rafId = 0;
    lastFrameAtRef.current = performance.now();

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;

      const remaining = Math.max(0, BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(remaining));
      if (remaining <= 0) {
        finishSession('timeup');
        return;
      }

      if (now - lastSpawnAtRef.current >= 1950 && dropsRef.current.length < 5) {
        dropsRef.current.push(spawnDrop());
        lastSpawnAtRef.current = now;
      }

      const dtSec = dtMs / 1000;
      const surviving: RainDrop[] = [];
      let missed = 0;

      for (const d of dropsRef.current) {
        const nextY = d.y + d.speed * dtSec;
        if (nextY >= 88) {
          missed += 1;
          if (lockedIdRef.current === d.id) {
            lockedIdRef.current = null;
            setLockedId(null);
          }
          const ch = d.word[d.typedCount] ?? d.word[0];
          if (ch) {
            recordKeyPress(ch, false);
            weakKeysRef.current[ch] = (weakKeysRef.current[ch] ?? 0) + 1;
          }
        } else {
          surviving.push({ ...d, y: nextY });
        }
      }

      dropsRef.current = surviving;
      if (missed > 0) {
        hpRef.current = Math.max(0, hpRef.current - missed);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerErrorSound();
        setIsShaking(true);
        window.setTimeout(() => setIsShaking(false), 240);
        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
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
  }, [phase, isPaused, spawnDrop, finishSession, triggerErrorSound]);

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

      const active = dropsRef.current;
      if (active.length === 0) return;

      const sorted = [...active].sort((a, b) => b.y - a.y); // closest to water first
      let target = lockedIdRef.current !== null ? active.find((d) => d.id === lockedIdRef.current) : undefined;

      if (target) {
        const exp = target.word[target.typedCount]!;
        const ok = exp === pressed;
        recordKeyPress(exp, ok);
        if (ok) {
          correctCharsRef.current += 1;
          target.typedCount += 1;
          if (target.typedCount >= target.word.length) {
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
            const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
            scoreRef.current += 30 * mult;
            hitsRef.current += 1;
            dropsRef.current = active.filter((d) => d.id !== target!.id);
            lockedIdRef.current = null;
            setLockedId(null);
            setScore(scoreRef.current);
            setCombo(nextCombo);
            triggerRainDropSound(nextCombo);
          } else {
            triggerRainDropSound(Math.max(1, comboRef.current));
          }
          setDrops([...dropsRef.current]);
        } else {
          errorsRef.current += 1;
          comboRef.current = 0;
          setCombo(0);
          weakKeysRef.current[exp] = (weakKeysRef.current[exp] ?? 0) + 1;
          triggerErrorSound();
          setIsShaking(true);
          window.setTimeout(() => setIsShaking(false), 240);
        }
        return;
      }

      const matched = sorted.find((d) => d.word[0] === pressed);
      if (matched) {
        recordKeyPress(pressed, true);
        correctCharsRef.current += 1;
        matched.typedCount = 1;
        lockedIdRef.current = matched.id;
        setLockedId(matched.id);
        triggerRainDropSound(Math.max(1, comboRef.current));
        setDrops([...dropsRef.current]);
      } else {
        const exp = sorted[0]?.word[0];
        if (exp) {
          recordKeyPress(exp, false);
          weakKeysRef.current[exp] = (weakKeysRef.current[exp] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        triggerErrorSound();
        setIsShaking(true);
        window.setTimeout(() => setIsShaking(false), 240);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, triggerRainDropSound, triggerErrorSound]);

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

        <div className="rounded-3xl border border-blue-500/30 bg-gradient-to-br from-blue-900 via-sky-800 to-indigo-900 p-8 text-white shadow-xl space-y-5 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/15 border border-white/25">
            <CloudRain className="h-8 w-8 text-sky-200" />
          </div>
          <h1 className="text-3xl font-extrabold">Rain — Hujan Kata</h1>
          <p className="text-sm text-sky-100 max-w-lg mx-auto">
            Ketik kata-kata yang turun dari awan hujan sebelum menyentuh permukaan kolam air!
          </p>
          {focusKeys && focusKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3.5 py-1 text-xs font-bold text-amber-200">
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
              <span>Mulai Main Rain</span>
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
    <div className={`space-y-3 max-w-5xl mx-auto select-none ${isShaking ? 'translate-x-1' : ''}`}>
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

      <div className="relative h-[400px] w-full overflow-hidden rounded-3xl border border-sky-500/30 bg-gradient-to-b from-slate-900 via-blue-950 to-sky-900 shadow-lg">
        {drops.map((d) => {
          const isLocked = d.id === lockedId;
          return (
            <div
              key={d.id}
              style={{ left: `${d.x}%`, top: `${d.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 px-4 py-1.5 font-mono text-base font-black shadow-lg transition-transform ${
                isLocked
                  ? 'border-amber-300 bg-sky-500 text-white scale-110 ring-4 ring-amber-400/40'
                  : 'border-sky-200/70 bg-white/95 text-sky-900'
              }`}
            >
              <span className={isLocked ? 'text-amber-200 underline' : 'text-emerald-600 underline'}>
                {d.word.slice(0, d.typedCount)}
              </span>
              <span>{d.word.slice(d.typedCount)}</span>
            </div>
          );
        })}

        {/* Pond surface */}
        <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-sky-500/45 to-transparent border-t border-sky-300/40 flex items-center justify-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-sky-100/80">
            Permukaan Kolam — Jangan Biarkan Kata Jatuh!
          </span>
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
    </div>
  );
};
