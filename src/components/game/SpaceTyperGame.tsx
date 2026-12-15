import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, ArrowLeft, Rocket, Sparkles, Trophy } from 'lucide-react';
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

interface SpaceTyperGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

type SpaceTier = 'beginner' | 'medium' | 'advanced';

interface AsteroidItem {
  id: number;
  word: string;
  typedCount: number;
  x: number; // % 12..88
  y: number; // % 4..90
  speed: number;
}

interface ExplosionEffect {
  id: number;
  x: number;
  y: number;
  label: string;
  createdAt: number;
}

export const SpaceTyperGame: React.FC<SpaceTyperGameProps> = ({ focusKeys, onBackToMenu }) => {
  const {
    soundTheme,
    changeSoundTheme,
    triggerLaserShotSound,
    triggerAsteroidBoomSound,
    triggerErrorSound,
    triggerSuccessSound,
  } = useSound();

  const [tier, setTier] = useState<SpaceTier>('beginner');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);

  const [asteroids, setAsteroids] = useState<AsteroidItem[]>([]);
  const [explosions, setExplosions] = useState<ExplosionEffect[]>([]);
  const [laserTarget, setLaserTarget] = useState<{ x: number; y: number } | null>(null);
  const [lockedId, setLockedId] = useState<number | null>(null);
  const [wave, setWave] = useState(1);

  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [lastHit, setLastHit] = useState<{ key: string; ok: boolean; at: number } | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);
  const [savedBest, setSavedBest] = useState<number | null>(() => getGameBestScore('space-typer'));

  const wordPool = React.useMemo(() => {
    const all = [...GAME_WORDS_EN_SHORT, ...GAME_WORDS_ID_SHORT];
    const filtered =
      tier === 'beginner'
        ? all.filter((w) => w.length <= 4)
        : tier === 'medium'
        ? all.filter((w) => w.length === 4 || w.length === 5)
        : all;

    const cleanFocus = (focusKeys ?? []).map((k) => k.toLowerCase()).filter((k) => k.length === 1);
    if (cleanFocus.length === 0) return filtered;
    const focused = filtered.filter((w) => cleanFocus.some((k) => w.includes(k)));
    return focused.length >= 4 ? focused : filtered;
  }, [tier, focusKeys]);

  const asteroidsRef = useRef<AsteroidItem[]>([]);
  const explosionsRef = useRef<ExplosionEffect[]>([]);
  const lockedIdRef = useRef<number | null>(null);
  const waveRef = useRef(1);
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

  const spawnAsteroid = useCallback(
    (waveNum: number): AsteroidItem => {
      const word = wordPool[Math.floor(Math.random() * wordPool.length)]!;
      const baseSpd = tier === 'beginner' ? 7.2 : tier === 'medium' ? 8.6 : 9.8;
      return {
        id: nextIdRef.current++,
        word,
        typedCount: 0,
        x: 16 + Math.random() * 68,
        y: 6,
        speed: baseSpd + (waveNum - 1) * 1.1,
      };
    },
    [wordPool, tier]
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

      const { isNewBest, bestScore } = saveGameScore('space-typer', scoreRef.current, {
        wpm: finalWpm,
        accuracy: finalAcc,
      });
      setSavedBest(bestScore);

      recordActivityProgress({
        source: 'game',
        gameId: 'space-typer',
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
        gameTitle: 'Space Typer',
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
    const first = spawnAsteroid(1);
    asteroidsRef.current = [first];
    explosionsRef.current = [];
    lockedIdRef.current = null;
    waveRef.current = 1;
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
    lastSpawnAtRef.current = performance.now();
    lastFrameAtRef.current = performance.now();
    isEndingRef.current = false;

    setAsteroids([first]);
    setExplosions([]);
    setLaserTarget(null);
    setLockedId(null);
    setWave(1);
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
  }, [spawnAsteroid]);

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

      const intervalMs = Math.max(1150, 2100 - (waveRef.current - 1) * 180);
      if (now - lastSpawnAtRef.current >= intervalMs && asteroidsRef.current.length < 5) {
        asteroidsRef.current.push(spawnAsteroid(waveRef.current));
        lastSpawnAtRef.current = now;
      }

      const dtSec = dtMs / 1000;
      const surviving: AsteroidItem[] = [];
      let impacts = 0;

      for (const a of asteroidsRef.current) {
        const nextY = a.y + a.speed * dtSec;
        if (nextY >= 86) {
          impacts += 1;
          if (lockedIdRef.current === a.id) {
            lockedIdRef.current = null;
            setLockedId(null);
          }
          const ch = a.word[a.typedCount] ?? a.word[0];
          if (ch) {
            recordKeyPress(ch, false);
            weakKeysRef.current[ch] = (weakKeysRef.current[ch] ?? 0) + 1;
          }
        } else {
          surviving.push({ ...a, y: nextY });
        }
      }

      asteroidsRef.current = surviving;
      if (impacts > 0) {
        hpRef.current = Math.max(0, hpRef.current - impacts);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        triggerAsteroidBoomSound();
        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
      }

      if (explosionsRef.current.length > 0) {
        explosionsRef.current = explosionsRef.current.filter((ex) => now - ex.createdAt < 650);
        setExplosions([...explosionsRef.current]);
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(correctCharsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      setAsteroids([...asteroidsRef.current]);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnAsteroid, finishSession, triggerAsteroidBoomSound]);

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

      const active = asteroidsRef.current;
      if (active.length === 0) return;

      const sorted = [...active].sort((a, b) => b.y - a.y); // closest to rocket first
      let target = lockedIdRef.current !== null ? active.find((a) => a.id === lockedIdRef.current) : undefined;

      if (target) {
        const expected = target.word[target.typedCount]!;
        if (pressed === expected) {
          recordKeyPress(expected, true);
          correctCharsRef.current += 1;
          target.typedCount += 1;
          setLastHit({ key: pressed, ok: true, at: Date.now() });
          setLaserTarget({ x: target.x, y: target.y });
          window.setTimeout(() => setLaserTarget(null), 130);

          if (target.typedCount >= target.word.length) {
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
            hitsRef.current += 1;

            const nextWave = 1 + Math.floor(hitsRef.current / 6);
            if (nextWave > waveRef.current) {
              waveRef.current = nextWave;
              setWave(nextWave);
            }

            const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
            const pts = target.word.length * 12 * mult;
            scoreRef.current += pts;

            explosionsRef.current.push({
              id: nextIdRef.current++,
              x: target.x,
              y: target.y,
              label: `💥 +${pts}`,
              createdAt: performance.now(),
            });

            asteroidsRef.current = active.filter((a) => a.id !== target!.id);
            lockedIdRef.current = null;
            setLockedId(null);
            setScore(scoreRef.current);
            setCombo(nextCombo);
            setExplosions([...explosionsRef.current]);
            triggerAsteroidBoomSound();
          } else {
            triggerLaserShotSound();
          }
          setAsteroids([...asteroidsRef.current]);
        } else {
          recordKeyPress(expected, false);
          weakKeysRef.current[expected] = (weakKeysRef.current[expected] ?? 0) + 1;
          errorsRef.current += 1;
          comboRef.current = 0;
          setCombo(0);
          setLastHit({ key: pressed, ok: false, at: Date.now() });
          triggerErrorSound();
        }
        return;
      }

      const matched = sorted.find((a) => a.word[0] === pressed);
      if (matched) {
        recordKeyPress(pressed, true);
        correctCharsRef.current += 1;
        matched.typedCount = 1;
        lockedIdRef.current = matched.id;
        setLockedId(matched.id);
        setLastHit({ key: pressed, ok: true, at: Date.now() });
        setLaserTarget({ x: matched.x, y: matched.y });
        window.setTimeout(() => setLaserTarget(null), 130);
        triggerLaserShotSound();
        setAsteroids([...asteroidsRef.current]);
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
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, triggerLaserShotSound, triggerAsteroidBoomSound, triggerErrorSound]);

  const prioritized =
    (lockedId !== null ? asteroids.find((a) => a.id === lockedId) : null) ??
    [...asteroids].sort((a, b) => b.y - a.y)[0] ??
    null;
  const targetChar = prioritized ? (prioritized.word[prioritized.typedCount] ?? prioritized.word[0] ?? '') : '';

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

        <div className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-slate-900 via-indigo-900 to-purple-900 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Rocket className="h-3.5 w-3.5" />
              <span>Blast the Asteroids</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold">Space Typer</h1>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Pertahankan pesawat roketmu dari hujan asteroid bertuliskan kata! Ketik huruf awal untuk mengunci target otomatis dan tembakkan laser hingga asteroid meledak di angkasa.
            </p>
            {focusKeys && focusKeys.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-bold text-amber-200">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Fokus Tombol Lemah: {focusKeys.map((k) => k.toUpperCase()).join(', ')}</span>
              </div>
            )}
          </div>
          <img
            src="/images/games/space-typer.jpg"
            alt="Space Typer"
            className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl shrink-0"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {([
            { id: 'beginner' as SpaceTier, title: 'Level 1: Kadet (3–4 Huruf)', desc: 'Kata pendek seperti cat, sit, jam, buku.' },
            { id: 'medium' as SpaceTier, title: 'Level 2: Pilot (4–5 Huruf)', desc: 'Asteroid meluncur lebih cepat dengan kata menengah.' },
            { id: 'advanced' as SpaceTier, title: 'Level 3: Komandan (Campuran)', desc: 'Semua kata ID & EN 3–6 huruf dengan gelombang cepat.' },
          ]).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTier(opt.id)}
              className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                tier === opt.id
                  ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-sm'
                  : 'border-border bg-card hover:border-primary/50'
              }`}
            >
              <div className="font-bold text-sm text-foreground">{opt.title}</div>
              <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
            </button>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg hover:brightness-105 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Luncurkan Roket!</span>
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

      <div className="relative h-[350px] w-full overflow-hidden rounded-3xl border border-indigo-500/40 bg-gradient-to-b from-slate-950 via-indigo-950 to-purple-950 shadow-lg">
        {/* Wave Indicator */}
        <div className="absolute top-3 left-4 z-10 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-xs font-extrabold text-cyan-200">
          Gelombang (Wave) {wave}
        </div>

        {/* SVG Laser Beam from Rocket (50%, 88%) to target asteroid */}
        {laserTarget && (
          <svg className="absolute inset-0 h-full w-full pointer-events-none z-20">
            <line
              x1="50%"
              y1="88%"
              x2={`${laserTarget.x}%`}
              y2={`${laserTarget.y}%`}
              stroke="#22d3ee"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* Incoming Word Asteroids */}
        {asteroids.map((a) => {
          const isLocked = a.id === lockedId;
          const typedPart = a.word.slice(0, a.typedCount);
          const nextChar = a.word[a.typedCount] ?? '';
          const restPart = a.word.slice(a.typedCount + 1);

          return (
            <div
              key={a.id}
              style={{ left: `${a.x}%`, top: `${a.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 px-3.5 py-2 shadow-xl flex items-center gap-2 transition-transform ${
                isLocked
                  ? 'border-cyan-300 bg-slate-800/95 ring-4 ring-cyan-400/40 scale-110 z-20'
                  : 'border-amber-500/60 bg-stone-800/90 z-10'
              }`}
            >
              <span className="text-lg">☄️</span>
              <div className="font-mono text-sm sm:text-base font-black tracking-wide">
                {typedPart && (
                  <span className="text-cyan-300 underline decoration-2 underline-offset-4">
                    {typedPart}
                  </span>
                )}
                {nextChar && (
                  <span className={isLocked ? 'rounded bg-amber-300 px-1 text-slate-950 mx-0.5' : 'text-white'}>
                    {nextChar}
                  </span>
                )}
                <span className="text-stone-200">{restPart}</span>
              </div>
            </div>
          );
        })}

        {/* Explosion Bursts */}
        {explosions.map((ex) => (
          <div
            key={ex.id}
            style={{ left: `${ex.x}%`, top: `${ex.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-sm sm:text-base font-black text-amber-300 animate-bounce pointer-events-none z-30"
          >
            {ex.label}
          </div>
        ))}

        {/* Rocket Ship at Bottom Center */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center">
          <div className="text-4xl sm:text-5xl drop-shadow-[0_0_12px_rgba(34,211,238,0.8)] -rotate-45">
            🚀
          </div>
        </div>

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
