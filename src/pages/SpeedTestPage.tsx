import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Timer, RotateCcw, Zap, Flame, CheckCircle2, XCircle, BookOpen } from 'lucide-react';
import { testTexts } from '@/core/constants/curriculum';
import { useUserProgress } from '@/hooks/useUserProgress';
import { useTypingSession } from '@/hooks/useTypingSession';
import { useSound } from '@/hooks/useSound';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import { MetricsBar } from '@/components/typing/MetricsBar';
import { TypingDisplay } from '@/components/typing/TypingDisplay';
import { VirtualKeyboard, type HeatmapStatsMap } from '@/components/keyboard/VirtualKeyboard';
import { MiniCertificateCard } from '@/components/typing/MiniCertificateCard';
import { MobileKeyboardGuard } from '@/components/layout/MobileKeyboardGuard';
import type { Stats } from '@/types/typing';

type DurationOption = 60 | 120 | 180;

interface SpeedTestEvaluation {
  stats: Stats;
  netWpm: number;
  grossWpm: number;
  incorrectChars: number;
  heatmap: HeatmapStatsMap;
}

export const SpeedTestPage: React.FC = () => {
  const navigate = useNavigate();
  const [durationSeconds, setDurationSeconds] = useState<DurationOption>(60);
  const [textIndex, setTextIndex] = useState(0);
  const [sessionRound, setSessionRound] = useState(0);
  const [testEval, setTestEval] = useState<SpeedTestEvaluation | null>(null);
  const [showKeyboard, setShowKeyboard] = useState(true);

  const { saveSessionResult } = useUserProgress();
  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  // Gabungkan beberapa paragraf terkurasi agar teks selalu cukup untuk durasi 1–3 menit
  const currentText = useMemo(() => {
    const start = textIndex % testTexts.length;
    const paragraphs: string[] = [];
    const count = durationSeconds === 60 ? 2 : durationSeconds === 120 ? 4 : 6;
    for (let i = 0; i < count; i++) {
      paragraphs.push(testTexts[(start + i) % testTexts.length]!);
    }
    return paragraphs.join(' ');
  }, [textIndex, durationSeconds]);

  const handleDurationChange = (nextDur: DurationOption) => {
    setDurationSeconds(nextDur);
    setTestEval(null);
    setSessionRound((prev) => prev + 1);
  };

  const {
    typed,
    firstWrong,
    wpm,
    cpm,
    accuracy,
    errors,
    correctCount,
    elapsedSeconds,
    progress,
    nextRequiredKey,
    hit,
    isStarted,
    isPaused,
    isDone,
    correction,
    sessionKeyStats,
    inputRef,
    resetSession,
    togglePause,
    toggleCorrection,
  } = useTypingSession({
    text: currentText,
    timeLimit: durationSeconds,
    requireCompleteText: false,
    onFinish: (stats: Stats, weakKeys: Record<string, number>) => {
      const minutes = Math.max(1 / 60, stats.seconds / 60);
      const grossWpm = Math.max(stats.wpm, Math.round(stats.keystrokes / 5 / minutes));
      const netWpm = stats.wpm;

      setTestEval({
        stats,
        netWpm,
        grossWpm,
        incorrectChars: stats.errors,
        heatmap: { ...sessionKeyStats },
      });

      saveSessionResult({
        lessonId: `tes-${durationSeconds}s`,
        wpm: netWpm,
        cpm: stats.cpm,
        accuracy: stats.accuracy,
        errors: stats.errors,
        correctChars: stats.correctChars,
        keystrokes: stats.keystrokes,
        seconds: stats.seconds,
        date: Date.now(),
        weakKeys,
      });

      recordActivityProgress({
        source: 'speedtest',
        xpEarned: Math.max(30, Math.round(durationSeconds / 2)),
        wpm: netWpm,
        accuracy: stats.accuracy,
      });
    },
    triggerKeySound,
    triggerErrorSound,
    triggerSuccessSound,
  });

  const handleRestart = () => {
    setTestEval(null);
    setTextIndex((prev) => prev + 1);
    setSessionRound((prev) => prev + 1);
  };

  const getSpeedTier = (speedWpm: number) => {
    if (speedWpm >= 70) {
      return {
        title: 'Kecepatan Master / Pro 🚀',
        desc: 'Kecepatan mengetik luar biasa, jauh di atas rata-rata profesional digital.',
      };
    }
    if (speedWpm >= 45) {
      return {
        title: 'Cepat & Fasih ⚡',
        desc: 'Ritme mengetik Anda sangat produktif, lincah, dan terkontrol.',
      };
    }
    if (speedWpm >= 25) {
      return {
        title: 'Kecepatan Mantap 💡',
        desc: 'Kemampuan mengetik yang solid untuk kebutuhan belajar dan tugas sehari-hari.',
      };
    }
    return {
      title: 'Tahap Membangun Akurasi 🌱',
      desc: 'Fokus pada akurasi sepuluh jari terlebih dahulu, kecepatan akan mengikuti!',
    };
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-in fade-in duration-300">
      <MobileKeyboardGuard />

      {/* Page Header & Duration Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
            <Timer className="h-4 w-4" />
            <span>Evaluasi Kecepatan, Keyboard Heatmap & Sertifikat</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mt-1">
            Tes Kecepatan Mengetik
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Pilih durasi 1–3 menit, ketik paragraf Bahasa Indonesia seakurat mungkin, dan dapatkan evaluasi heatmap tombol.
          </p>
        </div>

        {/* Duration Selector Pills */}
        {!testEval && (
          <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-2xs self-start">
            {([
              { sec: 60 as DurationOption, label: '1 Menit' },
              { sec: 120 as DurationOption, label: '2 Menit' },
              { sec: 180 as DurationOption, label: '3 Menit' },
            ]).map((opt) => (
              <button
                key={opt.sec}
                type="button"
                disabled={isStarted && !isDone}
                onClick={() => handleDurationChange(opt.sec)}
                data-testid={`duration-${opt.sec}`}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  durationSeconds === opt.sec
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {testEval ? (
        /* Evaluation Result Screen: Net/Gross WPM + Keyboard Heatmap + PNG Certificate */
        <div className="space-y-6 animate-in zoom-in-95 duration-200" data-testid="speedtest-results">
          <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-card space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary">
                  <Zap className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-primary">
                    Hasil Evaluasi Tes {Math.round(durationSeconds / 60)} Menit
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                    {getSpeedTier(testEval.netWpm).title}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {getSpeedTier(testEval.netWpm).desc}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-sm hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Tes Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/belajar')}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Ke Belajar</span>
                </button>
              </div>
            </div>

            {/* 4 Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Net WPM
                </div>
                <div className="mt-1 font-mono text-3xl sm:text-4xl font-black text-primary" data-testid="result-net-wpm">
                  {testEval.netWpm}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Kecepatan bersih</div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/40 p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Gross WPM
                </div>
                <div className="mt-1 font-mono text-3xl sm:text-4xl font-black text-foreground" data-testid="result-gross-wpm">
                  {testEval.grossWpm}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Total ketukan/5</div>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Akurasi
                </div>
                <div className="mt-1 font-mono text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-400">
                  {testEval.stats.accuracy}%
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Durasi: {testEval.stats.seconds}d
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/40 p-4 text-center flex flex-col justify-center gap-1">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{testEval.stats.correctChars} Benar</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                  <XCircle className="h-4 w-4" />
                  <span>{testEval.incorrectChars} Salah</span>
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Total {testEval.stats.keystrokes} ketukan
                </div>
              </div>
            </div>

            {/* Keyboard Heatmap Visualization */}
            <div className="space-y-3 pt-2" data-testid="speedtest-heatmap">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Flame className="h-4 w-4 text-orange-500" />
                <span>Visualisasi Keyboard Heatmap (Performa Per Tombol)</span>
              </div>
              <VirtualKeyboard
                nextChar=""
                hit={null}
                initialMode="keyboard-only"
                heatmap={testEval.heatmap}
              />
            </div>
          </div>

          {/* Mini Shareable Certificate PNG */}
          <MiniCertificateCard
            netWpm={testEval.netWpm}
            grossWpm={testEval.grossWpm}
            accuracy={testEval.stats.accuracy}
            durationSeconds={durationSeconds}
          />
        </div>
      ) : (
        /* Active Test Session */
        <div key={`${sessionRound}-${durationSeconds}`} className="space-y-6">
          <MetricsBar
            wpm={wpm}
            cpm={cpm}
            accuracy={accuracy}
            errors={errors}
            correctCount={correctCount}
            totalChars={currentText.length}
            elapsedSeconds={elapsedSeconds}
            timeLimit={durationSeconds}
            progress={progress}
            isPaused={isPaused}
          />

          <TypingDisplay
            text={currentText}
            typed={typed}
            firstWrong={firstWrong}
            isStarted={isStarted}
            isPaused={isPaused}
            isDone={isDone}
            correction={correction}
            showHints={showKeyboard}
            inputRef={inputRef}
            onToggleHints={() => setShowKeyboard((prev) => !prev)}
            onReset={resetSession}
            onTogglePause={togglePause}
            onToggleCorrection={toggleCorrection}
            onExit={() => navigate('/belajar')}
          />

          {showKeyboard && (
            <VirtualKeyboard nextChar={nextRequiredKey} hit={hit} />
          )}
        </div>
      )}
    </div>
  );
};
