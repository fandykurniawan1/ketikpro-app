import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Clock,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { fingerMap, fingerNames } from '@/core/constants/curriculum';

export interface GameCompletionPayload {
  score: number;
  wpm: number;
  accuracy: number;
  hitsCount: number;
  elapsedSeconds: number;
  weakKeys: Record<string, number>;
}

export interface CommonArcadeGameProps {
  focusKeys?: string[];
  lockFocusKeys?: boolean;
  autoStart?: boolean;
  moduleTitle?: string;
  backLabel?: string;
  onSessionComplete?: (payload: GameCompletionPayload) => void;
  onBackToMenu: () => void;
}

export interface ArcadeGameSummary {
  gameTitle: string;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  wpm: number;
  accuracy: number;
  hitsCount: number;
  maxCombo: number;
  topWeakKeys: Array<{ key: string; count: number }>;
  reason: 'timeup' | 'gameover';
}

interface GameHudBarProps {
  hp: number;
  maxHp: number;
  timeLeft?: number;
  wpm: number;
  accuracy: number;
  score: number;
  combo: number;
  isPaused: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onFinishEarly: () => void;
  onBackToMenu: () => void;
  backLabel?: string;
  extraInfo?: React.ReactNode;
}

export const GameHudBar: React.FC<GameHudBarProps> = ({
  hp,
  maxHp,
  timeLeft,
  wpm,
  accuracy,
  score,
  combo,
  isPaused,
  isMuted,
  onToggleMute,
  onTogglePause,
  onFinishEarly,
  onBackToMenu,
  backLabel = 'Kembali ke Menu Game',
  extraInfo,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFullscreen = () => {
      if (typeof document !== 'undefined') {
        setIsFullscreen(Boolean(document.fullscreenElement));
      }
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Abaikan jika kebijakan browser memblokir fullscreen di iframe/headless
    }
  }, []);

  const mult = combo >= 12 ? 5 : combo >= 9 ? 4 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1;

  return (
    <div
      data-testid="floating-game-hud"
      className="shrink-0 rounded-2xl border border-border/80 bg-card/90 backdrop-blur-md px-2.5 py-1.5 sm:px-4 sm:py-2 shadow-sm flex flex-wrap items-center justify-between gap-2"
    >
      {/* Left: Back + HP + Timer */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <button
          type="button"
          onClick={onBackToMenu}
          data-testid="game-back-btn"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background/90 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title={backLabel}
          aria-label={backLabel}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{backLabel}</span>
        </button>

        <div className="flex flex-col gap-0.5" title={`Nyawa: ${hp}/${maxHp}`}>
          <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
            <Heart className="h-2.5 w-2.5 text-rose-500 fill-rose-500" />
            <span>Nyawa</span>
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: maxHp }).map((_, i) => {
              const filled = i < hp;
              const barColor =
                hp <= 1 ? 'bg-rose-500' : hp <= 3 ? 'bg-amber-500' : 'bg-emerald-500';
              return (
                <span
                  key={i}
                  className={`h-2 w-4 sm:w-4.5 rounded-full transition-all duration-200 ${
                    filled ? barColor : 'bg-muted'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {typeof timeLeft === 'number' && (
          <div className="flex items-center gap-1.5">
            <Clock
              className={`h-3.5 w-3.5 ${timeLeft <= 15 ? 'text-rose-500 animate-pulse' : 'text-primary'}`}
            />
            <div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground leading-none">
                Waktu
              </div>
              <div
                className={`font-mono text-xs sm:text-sm font-black leading-tight ${
                  timeLeft <= 15 ? 'text-rose-500' : 'text-foreground'
                }`}
              >
                {timeLeft}s
              </div>
            </div>
          </div>
        )}

        {extraInfo}
      </div>

      {/* Center: WPM, Accuracy, Score, Combo */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        <div className="text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
            <Zap className="h-2.5 w-2.5 text-amber-500" />
            <span>WPM</span>
          </div>
          <div className="font-mono text-sm sm:text-base font-black text-foreground leading-tight">{wpm}</div>
        </div>

        <div className="text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
            <Target className="h-2.5 w-2.5 text-emerald-500" />
            <span>Akurasi</span>
          </div>
          <div className="font-mono text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 leading-tight">
            {accuracy}%
          </div>
        </div>

        <div className="text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground leading-none">
            Skor
          </div>
          <div className="font-mono text-base sm:text-lg font-black text-primary leading-tight">{score}</div>
        </div>

        <div
          className={`rounded-xl border px-2 py-0.5 text-center transition-all ${
            mult > 1
              ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 scale-105'
              : 'border-border bg-muted/40 text-muted-foreground'
          }`}
        >
          <div className="text-[9px] font-bold uppercase tracking-wider leading-none">Combo</div>
          <div className="font-mono text-xs sm:text-sm font-black leading-tight">
            ×{mult} <span className="text-[10px] opacity-80">({combo})</span>
          </div>
        </div>
      </div>

      {/* Right: Mute, Pause (Esc), Fullscreen, Selesai */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleMute}
          data-testid="game-mute-btn"
          className="rounded-xl border border-border bg-background/90 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title={isMuted ? 'Nyalakan Audio' : 'Bisukan Audio'}
          aria-label={isMuted ? 'Nyalakan Audio' : 'Bisukan Audio'}
        >
          {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          data-testid="game-pause-btn"
          className="rounded-xl border border-border bg-background/90 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title={isPaused ? 'Lanjutkan (Esc)' : 'Jeda (Esc)'}
          aria-label={isPaused ? 'Lanjutkan' : 'Jeda'}
        >
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          data-testid="game-fullscreen-btn"
          className="rounded-xl border border-border bg-background/90 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh Browser'}
          aria-label={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh Browser'}
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onFinishEarly}
          data-testid="game-finish-btn"
          className="rounded-xl border border-border bg-background/90 px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          Selesai
        </button>
      </div>
    </div>
  );
};

interface GameSummaryCardProps {
  summary: ArcadeGameSummary;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
  backLabel?: string;
}

export const GameSummaryCard: React.FC<GameSummaryCardProps> = ({
  summary,
  onPlayAgain,
  onBackToMenu,
  backLabel = 'Kembali ke Menu Game',
}) => {
  return (
    <div className="h-full w-full overflow-y-auto flex items-center justify-center p-4">
      <div className="max-w-2xl w-full rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xl space-y-6 text-center">
        <div className="space-y-2">
          {summary.isNewBest && summary.score > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 px-3.5 py-1 text-xs font-extrabold text-amber-600 dark:text-amber-400">
              <Trophy className="h-3.5 w-3.5" />
              Rekor Baru Terpecahkan!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 px-3.5 py-1 text-xs font-bold text-primary">
              {summary.reason === 'timeup' ? 'Sesi Permainan Tuntas!' : 'Nyawa Habis (Game Over)'}
            </span>
          )}

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Hasil {summary.gameTitle}
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Skor Akhir
            </div>
            <div className="mt-1 text-2xl font-black text-primary font-mono">{summary.score}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Best: {summary.bestScore}</div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Kecepatan
            </div>
            <div className="mt-1 text-2xl font-black text-foreground font-mono">
              {summary.wpm} <span className="text-xs font-semibold">WPM</span>
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              {summary.hitsCount} target
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Akurasi
            </div>
            <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {summary.accuracy}%
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Ketepatan tombol</div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Max Combo
            </div>
            <div className="mt-1 text-2xl font-black text-amber-500 font-mono">
              {summary.maxCombo}
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Beruntun</div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-muted/25 p-4 sm:p-5 text-left space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span>3 Tombol Paling Sering Salah (Weak Keys)</span>
          </div>

          {summary.topWeakKeys.length === 0 ? (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              Mantap! Tidak ada tombol yang meleset selama sesi ini.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {summary.topWeakKeys.map((wk, idx) => {
                const fIdx = fingerMap[wk.key.toLowerCase()] ?? -1;
                const fName = fIdx >= 0 ? fingerNames[fIdx] : 'Jari terkait';
                return (
                  <div
                    key={wk.key}
                    className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-muted-foreground">#{idx + 1}</span>
                      <span
                        className="grid h-8 w-8 place-items-center rounded-lg font-mono text-sm font-black uppercase border"
                        style={{
                          borderColor: fIdx >= 0 ? `var(--finger-${fIdx})` : undefined,
                          backgroundColor:
                            fIdx >= 0
                              ? `color-mix(in oklab, var(--finger-${fIdx}) 18%, transparent)`
                              : undefined,
                        }}
                      >
                        {wk.key}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{fName}</span>
                    </div>
                    <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      {wk.count}×
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-md hover:brightness-105 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Main Lagi</span>
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            data-testid="summary-back-btn"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-5 py-3 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
