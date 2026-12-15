import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, ArrowLeft, Sparkles, Trophy } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BUBBLES_DURATION_SECONDS,
  BUBBLES_MAX_HP,
  GAME_WORDS_EN_SHORT,
  GAME_WORDS_ID_SHORT,
} from '@/core/constants/games';
import { getGameBestScore, saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import { GameHudBar, GameSummaryCard, type ArcadeGameSummary } from './GameHudShell';
import { MiniVirtualKeyboard } from './MiniVirtualKeyboard';

interface WordBubblesGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

type LangMode = 'mix' | 'id' | 'en';
type SpeedTier = 'slow' | 'normal' | 'fast';

interface WordBubbleItem {
  id: number;
  word: string;
  typedCount: number;
  baseX: number;
  x: number;
  y: number;
  speed: number;
  amp: number;
  freq: number;
  phase: number;
  bornAt: number;
  paletteIndex: number;
}

interface PopBurst {
  id: number;
  x: number;
  y: number;
  label: string;
  createdAt: number;
}

const WORD_BUBBLE_PALETTES = [
  'from-cyan-300/85 via-sky-400/65 to-blue-600/80 border-sky-100',
  'from-violet-300/85 via-purple-400/65 to-indigo-600/80 border-violet-100',
  'from-pink-300/85 via-rose-400/65 to-pink-600/80 border-rose-100',
  'from-emerald-300/85 via-teal-400/65 to-cyan-600/80 border-emerald-100',
];

export const WordBubblesGame: React.FC<WordBubblesGameProps> = ({ focusKeys, onBackToMenu }) => {
  const {
    soundTheme,
    changeSoundTheme,
    triggerBubblePopSound,
    triggerBubbleEscapeSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const [langMode, setLangMode] = useState<LangMode>('mix');
  const [speedTier, setSpeedTier] = useState<SpeedTier>('normal');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [bubbles, setBubbles] = useState<WordBubbleItem[]>([]);
  const [bursts, setBursts] = useState<PopBurst[]>([]);
  const [lockedId, setLockedId] = useState<number | null>(null);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('word-bubbles'));

  const wordPool = React.useMemo(() => {
    const base =
      langMode === 'id'
        ? GAME_WORDS_ID_SHORT
        : langMode === 'en'
        ? GAME_WORDS_EN_SHORT
        : [...GAME_WORDS_ID_SHORT, ...GAME_WORDS_EN_SHORT];
    const cleanFocus = (focusKeys ?? []).map((k) => k.toLowerCase()).filter((k) => k.length === 1);
    if (cleanFocus.length === 0) return base;
    const focused = base.filter((w) => cleanFocus.some((k) => w.includes(k)));
    return focused.length >= 4 ? focused : base;
  }, [langMode, focusKeys]);

  const bubblesRef = useRef<WordBubbleItem[]>([]);
  const burstsRef = useRef<PopBurst[]>([]);
  const lockedIdRef = useRef<number | null>(null);
  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const correctCharsRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const nextIdRef = useRef(1);
  const elapsedMsRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const isEndingRef = useRef(false);

  const baseSpeed = speedTier === 'slow' ? 6.5 : speedTier === 'fast' ? 10.5 : 8.2;
  const spawnInterval = speedTier === 'slow' ? 2400 : speedTier === 'fast' ? 1650 : 2000;

  const spawnBubble = useCallback(
    (now: number): WordBubbleItem => {
      const word = wordPool[Math.floor(Math.random() * wordPool.length)]!;
      const baseX = 14 + Math.random() * 72;
      const id = nextIdRef.current++;
      return {
        id,
        word,
        typedCount: 0,
        baseX,
        x: baseX,
        y: 95,
        speed: baseSpeed * (0.9 + Math.random() * 0.22),
        amp: 3.5 + Math.random() * 3,
        freq: 1.3 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        bornAt: now,
        paletteIndex: id % WORD_BUBBLE_PALETTES.length,
      };
    },
    [wordPool, baseSpeed]
  );

  const finishSession = useCallback(
    (reason: 'timeup' | 'gameover') => {
      if (isEndingRef.current) return;
      isEndingRef.current = true;

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      const finalWpm = Math.round(correctCharsRef.current / 5 / (sec / 60));
      const tot = totalKeysRef.current;
      const finalAcc =
        tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100;

      const { isNewBest, bestScore } = saveGameScore('word-bubbles', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'word-bubbles',
        xpEarned: Math.max(20, Math.round(scoreRef.current / 8) + 15),
        wpm: finalWpm,
        accuracy: finalAcc,
      });

      if (reason === 'timeup' && scoreRef.current > 0) {
        triggerSuccessSound();
        try {
          confetti({ particleCount: 80, spread: 75, origin: { y: 0.6 } });
        } catch {
          // Ignore canvas
        }
      }

      const topWeakKeys = Object.entries(weakKeysRef.current)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      setSummary({
        gameTitle: 'Word Bubbles',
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
    const now = performance.now();
    const first = spawnBubble(now);

    bubblesRef.current = [first];
    burstsRef.current = [];
    lockedIdRef.current = null;
    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    correctCharsRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    lastSpawnAtRef.current = now;
    lastFrameAtRef.current = now;
    isEndingRef.current = false;

    setBubbles([first]);
    setBursts([]);
    setLockedId(null);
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
  }, [spawnBubble]);

  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    let rafId = 0;
    lastFrameAtRef.current = performance.now();

    const tick = (now: number) => {
      if (isEndingRef.current) return;
      const dtMs = Math.min(64, Math.max(0, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      elapsedMsRef.current += dtMs;

      const rem = Math.max(0, BUBBLES_DURATION_SECONDS - elapsedMsRef.current / 1000);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0) {
        finishSession('timeup');
        return;
      }

      if (now - lastSpawnAtRef.current >= spawnInterval && bubblesRef.current.length < 5) {
        bubblesRef.current.push(spawnBubble(now));
        lastSpawnAtRef.current = now;
      }

      const dtSec = dtMs / 1000;
      const surviving: WordBubbleItem[] = [];
      let escaped = 0;

      for (const b of bubblesRef.current) {
        const nextY = b.y - b.speed * dtSec;
        const ageSec = (now - b.bornAt) / 1000;
        const swayX = Math.max(10, Math.min(90, b.baseX + Math.sin(ageSec * b.freq + b.phase) * b.amp));

        if (nextY <= 5) {
          escaped += 1;
          if (lockedIdRef.current === b.id) {
            lockedIdRef.current = null;
            setLockedId(null);
          }
          const ch = b.word[b.typedCount] ?? b.word[0];
          if (ch) {
            recordKeyPress(ch, false);
            weakKeysRef.current[ch] = (weakKeysRef.current[ch] ?? 0) + 1;
          }
        } else {
          surviving.push({ ...b, x: swayX, y: nextY });
        }
      }

      bubblesRef.current = surviving;
      if (escaped > 0) {
        hpRef.current = Math.max(0, hpRef.current - escaped);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerBubbleEscapeSound();
        setIsShaking(true);
        window.setTimeout(() => setIsShaking(false), 240);
        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
      }

      if (burstsRef.current.length > 0) {
        burstsRef.current = burstsRef.current.filter((p) => now - p.createdAt < 650);
        setBursts([...burstsRef.current]);
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(correctCharsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      setBubbles([...bubblesRef.current]);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnInterval, spawnBubble, finishSession, triggerBubbleEscapeSound]);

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

      const active = bubblesRef.current;
      if (active.length === 0) return;

      const sorted = [...active].sort((a, b) => a.y - b.y);
      let target = lockedIdRef.current !== null ? active.find((b) => b.id === lockedIdRef.current) : undefined;

      if (target) {
        const expected = target.word[target.typedCount]!;
        if (pressed === expected) {
          recordKeyPress(expected, true);
          correctCharsRef.current += 1;
          target.typedCount += 1;
          setLastHit({ key: pressed, ok: true, at: Date.now() });

          if (target.typedCount >= target.word.length) {
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
            const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
            const pts = target.word.length * 10 * mult;
            scoreRef.current += pts;
            hitsRef.current += 1;

            burstsRef.current.push({
              id: nextIdRef.current++,
              x: target.x,
              y: target.y,
              label: mult > 1 ? `✨ +${pts} ×${mult}` : `✨ +${pts}`,
              createdAt: performance.now(),
            });

            bubblesRef.current = active.filter((b) => b.id !== target!.id);
            lockedIdRef.current = null;
            setLockedId(null);
            setScore(scoreRef.current);
            setCombo(nextCombo);
            setBursts([...burstsRef.current]);
            triggerBubblePopSound(nextCombo);
          } else {
            triggerBubblePopSound(Math.max(1, comboRef.current));
          }
          setBubbles([...bubblesRef.current]);
        } else {
          recordKeyPress(expected, false);
          weakKeysRef.current[expected] = (weakKeysRef.current[expected] ?? 0) + 1;
          errorsRef.current += 1;
          comboRef.current = 0;
          setCombo(0);
          setLastHit({ key: pressed, ok: false, at: Date.now() });
          triggerErrorSound();
          setIsShaking(true);
          window.setTimeout(() => setIsShaking(false), 220);
        }
        return;
      }

      const matched = sorted.find((b) => b.word[0] === pressed);
      if (matched) {
        recordKeyPress(pressed, true);
        correctCharsRef.current += 1;
        matched.typedCount = 1;
        lockedIdRef.current = matched.id;
        setLockedId(matched.id);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        triggerBubblePopSound(Math.max(1, comboRef.current));
        setBubbles([...bubblesRef.current]);
      } else {
        const exp = sorted[0]?.word[0];
        if (exp) {
          recordKeyPress(exp, false);
          weakKeysRef.current[exp] = (weakKeysRef.current[exp] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        setLastHit({ key: pressed, ok: false, at: Date.now() });
        triggerErrorSound();
        setIsShaking(true);
        window.setTimeout(() => setIsShaking(false), 220);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, triggerBubblePopSound, triggerErrorSound]);

  const prioritizedBubble =
    (lockedId !== null ? bubbles.find((b) => b.id === lockedId) : null) ??
    [...bubbles].sort((a, b) => a.y - b.y)[0] ??
    null;
  const targetChar = prioritizedBubble
    ? (prioritizedBubble.word[prioritizedBubble.typedCount] ?? prioritizedBubble.word[0] ?? '')
    : '';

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

        <div className="rounded-3xl border border-violet-500/30 bg-gradient-to-br from-sky-600 via-indigo-600 to-purple-700 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Words · Target Lock & Combo Pop</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold">Word Bubbles</h1>
            <p className="text-sm text-sky-50 leading-relaxed">
              Pecahkan gelembung kata utuh yang melayang naik! Ketik huruf pertama untuk mengunci target kata, ikuti sorotan huruf berikutnya, dan ledakkan dengan suara pop bernada naik sesuai Combo.
            </p>
          </div>
          <img
            src="/images/games/word-bubbles.jpg"
            alt="Word Bubbles"
            className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl shrink-0"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-primary">
              Pilih Kosakata (3–6 Huruf)
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'mix' as LangMode, label: 'Campuran (ID & EN)' },
                { id: 'id' as LangMode, label: 'Bahasa Indonesia' },
                { id: 'en' as LangMode, label: 'Bahasa Inggris' },
              ]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLangMode(opt.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer transition-all ${
                    langMode === opt.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-border hover:bg-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-primary">
              Tingkat Kecepatan
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'slow' as SpeedTier, label: 'Santai' },
                { id: 'normal' as SpeedTier, label: 'Normal' },
                { id: 'fast' as SpeedTier, label: 'Cepat' },
              ]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSpeedTier(opt.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer transition-all ${
                    speedTier === opt.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-border hover:bg-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg hover:brightness-105 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Mulai Main Word Bubbles</span>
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

      <div className="relative h-[350px] w-full overflow-hidden rounded-3xl border border-indigo-400/40 bg-gradient-to-b from-indigo-900 via-blue-700 to-purple-800 shadow-lg">
        <div className="absolute top-0 inset-x-0 h-5 bg-gradient-to-b from-rose-500/35 to-transparent border-b border-dashed border-rose-200/60 flex items-center justify-center pointer-events-none z-10">
          <span className="text-[9px] font-bold uppercase tracking-widest text-rose-100">
            Batas Atas — Pecahkan Sebelum Lolos!
          </span>
        </div>

        {bubbles.map((b) => {
          const isLocked = b.id === lockedId;
          const palette = WORD_BUBBLE_PALETTES[b.paletteIndex] ?? WORD_BUBBLE_PALETTES[0]!;
          const typedPart = b.word.slice(0, b.typedCount);
          const nextChar = b.word[b.typedCount] ?? '';
          const restPart = b.word.slice(b.typedCount + 1);

          return (
            <div
              key={b.id}
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                minWidth: `${Math.max(88, 36 + b.word.length * 14)}px`,
                height: '66px',
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br ${palette} border-2 px-4 flex items-center justify-center shadow-lg transition-transform duration-75 ${
                isLocked ? 'ring-4 ring-amber-300 scale-115 z-20' : 'z-10'
              }`}
            >
              <span className="absolute top-2 left-3 h-2.5 w-3.5 rounded-full bg-white/60 rotate-[-25deg] pointer-events-none" />
              <div className="font-mono text-base sm:text-lg font-black tracking-wide">
                {typedPart && (
                  <span className="text-emerald-200 underline decoration-2 underline-offset-4">
                    {typedPart}
                  </span>
                )}
                {nextChar && (
                  <span
                    className={
                      isLocked
                        ? 'rounded bg-amber-300 px-1 text-slate-950 mx-0.5'
                        : 'text-white'
                    }
                  >
                    {nextChar}
                  </span>
                )}
                <span className="text-white/95">{restPart}</span>
              </div>
            </div>
          );
        })}

        {bursts.map((ef) => (
          <div
            key={ef.id}
            style={{ left: `${ef.x}%`, top: `${ef.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-sm sm:text-base font-black text-amber-200 animate-bounce pointer-events-none z-30 drop-shadow"
          >
            {ef.label}
          </div>
        ))}

        {isPaused && (
          <div className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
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
