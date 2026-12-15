import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Music, Play, ArrowLeft, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { BUBBLES_DURATION_SECONDS, BUBBLES_MAX_HP } from '@/core/constants/games';
import { saveGameScore } from '@/core/storage/gameStorage';
import { recordKeyPress } from '@/core/storage/weakKeyStorage';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { useSound } from '@/hooks/useSound';
import { GameHudBar, GameSummaryCard, type ArcadeGameSummary } from './GameHudShell';

interface RhythmKeysGameProps {
  focusKeys?: string[];
  onBackToMenu: () => void;
}

interface RhythmNote {
  id: number;
  lane: number; // 0..4
  char: string;
  y: number; // 0..100 (target zone at 78..88)
}

const DEFAULT_LANE_CHARS = ['a', 's', 'f', 'j', 'k'];
const LANE_COLORS = [
  'bg-rose-500 border-rose-300 shadow-rose-500/40',
  'bg-amber-500 border-amber-300 shadow-amber-500/40',
  'bg-emerald-500 border-emerald-300 shadow-emerald-500/40',
  'bg-sky-500 border-sky-300 shadow-sky-500/40',
  'bg-fuchsia-500 border-fuchsia-300 shadow-fuchsia-500/40',
];

export const RhythmKeysGame: React.FC<RhythmKeysGameProps> = ({ focusKeys, onBackToMenu }) => {
  const { soundTheme, changeSoundTheme, triggerRhythmNoteSound, triggerErrorSound, triggerSuccessSound } =
    useSound();

  const laneChars = (() => {
    const base = [...DEFAULT_LANE_CHARS];
    if (focusKeys && focusKeys.length > 0) {
      focusKeys.slice(0, 5).forEach((k, idx) => {
        base[idx] = k.toLowerCase();
      });
    }
    return base;
  })();

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [isPaused, setIsPaused] = useState(false);
  const [notes, setNotes] = useState<RhythmNote[]>([]);
  const [hp, setHp] = useState(BUBBLES_MAX_HP);
  const [timeLeft, setTimeLeft] = useState(BUBBLES_DURATION_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [hitBanner, setHitBanner] = useState<string | null>(null);
  const [summary, setSummary] = useState<ArcadeGameSummary | null>(null);

  const notesRef = useRef<RhythmNote[]>([]);
  const hpRef = useRef(BUBBLES_MAX_HP);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const hitsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const errorsRef = useRef(0);
  const weakKeysRef = useRef<Record<string, number>>({});
  const nextIdRef = useRef(1);
  const elapsedMsRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const isEndingRef = useRef(false);

  const spawnNote = useCallback((): RhythmNote => {
    const lane = Math.floor(Math.random() * 5);
    return {
      id: nextIdRef.current++,
      lane,
      char: laneChars[lane]!,
      y: 4,
    };
  }, [laneChars]);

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
      setPhase('summary');
    },
    [triggerSuccessSound]
  );

  const startGame = useCallback(() => {
    const first = spawnNote();
    notesRef.current = [first];
    hpRef.current = BUBBLES_MAX_HP;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    totalKeysRef.current = 0;
    errorsRef.current = 0;
    weakKeysRef.current = {};
    elapsedMsRef.current = 0;
    lastSpawnAtRef.current = performance.now();
    lastFrameAtRef.current = performance.now();
    isEndingRef.current = false;

    setNotes([first]);
    setHp(BUBBLES_MAX_HP);
    setTimeLeft(BUBBLES_DURATION_SECONDS);
    setScore(0);
    setCombo(0);
    setWpm(0);
    setAccuracy(100);
    setHitBanner(null);
    setIsPaused(false);
    setSummary(null);
    setPhase('playing');
  }, [spawnNote]);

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

      if (now - lastSpawnAtRef.current >= 1050 && notesRef.current.length < 7) {
        notesRef.current.push(spawnNote());
        lastSpawnAtRef.current = now;
      }

      const dtSec = dtMs / 1000;
      const surviving: RhythmNote[] = [];
      let missed = 0;

      for (const n of notesRef.current) {
        const nextY = n.y + 24 * dtSec;
        if (nextY >= 96) {
          missed += 1;
          recordKeyPress(n.char, false);
          weakKeysRef.current[n.char] = (weakKeysRef.current[n.char] ?? 0) + 1;
        } else {
          surviving.push({ ...n, y: nextY });
        }
      }

      notesRef.current = surviving;
      if (missed > 0) {
        hpRef.current = Math.max(0, hpRef.current - missed);
        comboRef.current = 0;
        setHp(hpRef.current);
        setCombo(0);
        setHitBanner('Terlewat!');
        triggerErrorSound();
        if (hpRef.current <= 0) {
          finishSession('gameover');
          return;
        }
      }

      const sec = Math.max(1, elapsedMsRef.current / 1000);
      setWpm(Math.round(hitsRef.current / 5 / (sec / 60)));
      const tot = totalKeysRef.current;
      setAccuracy(tot > 0 ? Math.max(0, Math.round(((tot - errorsRef.current) / tot) * 100)) : 100);

      setNotes([...notesRef.current]);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isPaused, spawnNote, finishSession, triggerErrorSound]);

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

      const matching = [...notesRef.current]
        .filter((n) => n.char === pressed && n.y >= 40)
        .sort((a, b) => b.y - a.y);

      const hit = matching[0];
      if (hit) {
        recordKeyPress(pressed, true);
        hitsRef.current += 1;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);

        const isPerfect = hit.y >= 72 && hit.y <= 90;
        const base = isPerfect ? 35 : 20;
        const mult = nextCombo >= 12 ? 5 : nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
        scoreRef.current += base * mult;

        notesRef.current = notesRef.current.filter((n) => n.id !== hit.id);
        setNotes([...notesRef.current]);
        setScore(scoreRef.current);
        setCombo(nextCombo);
        setHitBanner(isPerfect ? 'PERFECT!' : 'GOOD!');
        triggerRhythmNoteSound(hit.lane);
      } else {
        const closest = [...notesRef.current].sort((a, b) => b.y - a.y)[0];
        if (closest) {
          recordKeyPress(closest.char, false);
          weakKeysRef.current[closest.char] = (weakKeysRef.current[closest.char] ?? 0) + 1;
        }
        errorsRef.current += 1;
        comboRef.current = 0;
        setCombo(0);
        setHitBanner('Meleset!');
        triggerErrorSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isPaused, triggerRhythmNoteSound, triggerErrorSound]);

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

        <div className="rounded-3xl border border-purple-500/30 bg-gradient-to-br from-indigo-900 via-purple-900 to-fuchsia-900 p-8 text-white shadow-xl space-y-5 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/15 border border-white/25">
            <Music className="h-8 w-8 text-cyan-300" />
          </div>
          <h1 className="text-3xl font-extrabold">Rhythm Keys — Nada Ritme 10 Jari</h1>
          <p className="text-sm text-purple-100 max-w-lg mx-auto">
            Ketuk ubin huruf berwarna tepat saat melewati garis neon bersinar di bagian bawah jalur!
          </p>
          {focusKeys && focusKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3.5 py-1 text-xs font-bold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Jalur Fokus: {laneChars.map((k) => k.toUpperCase()).join(' · ')}</span>
            </div>
          )}
          <div>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg hover:brightness-105 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Mulai Main Rhythm Keys</span>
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

      <div className="relative h-[400px] w-full overflow-hidden rounded-3xl border border-purple-500/40 bg-gradient-to-b from-slate-950 via-indigo-950 to-purple-950 shadow-lg">
        {/* 5 Vertical Neon Lanes */}
        <div className="grid grid-cols-5 h-full">
          {laneChars.map((ch, idx) => (
            <div
              key={idx}
              className="relative border-r border-white/10 last:border-r-0 flex flex-col justify-end items-center pb-4"
            >
              {/* Falling Notes in this lane */}
              {notes
                .filter((n) => n.lane === idx)
                .map((n) => (
                  <div
                    key={n.id}
                    style={{ top: `${n.y}%` }}
                    className={`absolute -translate-y-1/2 grid h-12 w-12 place-items-center rounded-xl border-2 font-mono text-xl font-black uppercase text-white shadow-lg ${LANE_COLORS[idx]}`}
                  >
                    {n.char}
                  </div>
                ))}

              {/* Target Pad */}
              <div className="z-10 grid h-12 w-14 place-items-center rounded-xl border-2 border-white/40 bg-white/15 backdrop-blur-xs font-mono text-lg font-black uppercase text-white">
                {ch}
              </div>
            </div>
          ))}
        </div>

        {/* Hit Line */}
        <div className="absolute bottom-16 inset-x-0 h-1 bg-gradient-to-r from-rose-400 via-emerald-400 to-fuchsia-400 opacity-80 pointer-events-none" />

        {hitBanner && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-white/15 backdrop-blur-xs px-4 py-1 text-xs font-black uppercase tracking-widest text-cyan-200 pointer-events-none">
            {hitBanner}
          </div>
        )}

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
