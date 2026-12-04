import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Keyboard,
  Compass,
  Hand,
  Check,
  ArrowUp,
  ArrowUpLeft,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface QYIntroGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const QYIntroGuide: React.FC<QYIntroGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Step 0: Reach Q with left pinky finger (from anchor A)
  // Step 1: Reach Y with right index finger (from anchor J)
  // Step 2: Rhythmic alternating pattern: ['q', ' ', 'y', ' ', 'q', 'y', ' ']
  // Step 3: Completed
  const [warmupStep, setWarmupStep] = useState<number>(0);
  const [subStepIndex, setSubStepIndex] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Langkah 1: Naikkan kelingking kiri dari tuts jangkar A ke atas untuk menekan tuts Q.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWarmupStep(0);
    setSubStepIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Langkah 1: Naikkan kelingking kiri dari tuts jangkar A ke atas untuk menekan tuts Q.'
    );
  }, []);

  // Keyboard listener specifically for the interactive Q & Y warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      // Step 0: Expect 'q' (left pinky upward reach)
      if (warmupStep === 0) {
        if (key === 'q') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(1);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Sempurna! Kelingking kiri telah merasakan tuts Q di sudut atas dan segera kembali ke jangkar A. Langkah 2: Rentangkan telunjuk kanan dari tuts jangkar J serong ke arah kiri atas untuk menekan tuts Y.'
          );
        } else if (key === 'a') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar A di baris beranda. Dorong kelingking kiri Anda satu baris lurus ke atas untuk menekan tuts Q.'
          );
        } else if (['s', 'd', 'f', 'w', 'e', 'r'].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan jari manis (S), tengah (D), dan telunjuk (F) di Home Row. Hanya kelingking kiri yang naik dari A ke tombol Q.'
          );
        }
      }
      // Step 1: Expect 'y' (right index inner-upward reach)
      else if (warmupStep === 1) {
        if (key === 'y') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(2);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Luar biasa! Telunjuk kanan sukses menjangkau tuts Y di tengah atas. Langkah 3: Latih ritme jangkau & kembali dengan pola "q [spasi] y [spasi] q y [spasi]". Mulai dengan menekan tuts Q.'
          );
        } else if (key === 'j') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar J di baris beranda. Rentangkan telunjuk kanan Anda serong ke arah kiri atas untuk menekan tuts Y.'
          );
        } else if (key === 'u') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts U (lurus ke atas dari J). Untuk tuts Y, geser telunjuk kanan serong ke arah kiri atas (ke kolom tengah).'
          );
        } else if (['k', 'l', ';', 'i', 'o'].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan jari tengah (K), manis (L), dan kelingking (;) di Home Row. Hanya telunjuk kanan yang melangkah serong ke tombol Y.'
          );
        }
      }
      // Step 2: Rhythmic reach & return combination: ['q', ' ', 'y', ' ', 'q', 'y', ' ']
      else if (warmupStep === 2) {
        const targetSequence = ['q', ' ', 'y', ' ', 'q', 'y', ' '];
        const currentExpected = targetSequence[subStepIndex];

        const isSpaceExpected = currentExpected === ' ';
        const isSpacePressed = key === ' ' || key === 'spacebar';
        const isMatch = isSpaceExpected ? isSpacePressed : key === currentExpected;

        if (isMatch) {
          e.preventDefault();
          triggerKeySound();
          const next = subStepIndex + 1;
          if (next >= targetSequence.length) {
            triggerSuccessSound();
            setWarmupStep(3);
            setIsCompleted(true);
            setFeedbackMsg(
              'Hebat sekali! Memori otot untuk tuts Q dan Y beserta refleks kembali ke jangkar A & J telah terbentuk mantap. Anda siap mengetik teks latihan utama!'
            );

            try {
              confetti({
                particleCount: 75,
                spread: 70,
                origin: { y: 0.6 },
              });
            } catch {
              // Ignore if canvas is unavailable
            }

            if (onWarmupComplete) {
              onWarmupComplete();
            }
          } else {
            setSubStepIndex(next);
            const nextKey = targetSequence[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const fingerHint =
              nextKey === 'q'
                ? 'kelingking kiri (naik lurus ke atas dari A)'
                : nextKey === 'y'
                ? 'telunjuk kanan (serong kiri atas dari J)'
                : 'ibu jari (pastikan jari segera kembali ke jangkar A dan J)';
            setFeedbackMsg(`Bagus! Lanjut ketuk [${nextDisplay}] menggunakan ${fingerHint}.`);
          }
        } else {
          triggerErrorSound();
          const expectedDisplay = currentExpected === ' ' ? 'Spasi' : currentExpected!.toUpperCase();
          setFeedbackMsg(
            `Ketukan berikutnya adalah [${expectedDisplay}]. Perhatikan koordinasi jari kelingking/telunjuk dan kembalikan ke posisi jangkar.`
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, warmupStep, subStepIndex, isCompleted, triggerKeySound, triggerErrorSound, triggerSuccessSound, onWarmupComplete]);

  return (
    <div className="rounded-3xl border border-primary/30 bg-gradient-to-b from-card via-card/95 to-primary/5 shadow-card overflow-hidden transition-all duration-300">
      {/* Header Bar with Accordion Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/30 px-2 py-0.2 text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                Pengenalan Tuts Baru · Top Row
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Alur Perkenalan Tombol Q & Y (Kelingking Kiri & Telunjuk Kanan — Jangkau Atas & Kembali)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Q & Y' : 'Buka Panduan Q & Y'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Main Key Cards: Left Pinky (Q) and Right Index (Y) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Pinky - Key Q */}
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-rose-700 dark:text-rose-300 uppercase">
                Tangan Kiri · Jari 0
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap Q with Pillar and Upward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-10 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-0)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      A <ArrowUp className="h-3 w-3 inline mx-0.5 text-primary" />
                    </span>
                    <div
                      data-active={warmupStep === 0 || (warmupStep === 2 && ['q', ' ', 'y', ' ', 'q', 'y', ' '][subStepIndex] === 'q') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                      style={{ ['--finger' as string]: 'var(--finger-0)' }}
                    >
                      <span>Q</span>
                      {warmupStep > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                    Kelingking Kiri
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-rose-500" />
                    <span>Jari Kelingking Kiri (Sudut Kiri Atas)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf Q
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak tepat satu baris di atas tuts jangkar <b>A</b> pada sudut terluar kiri baris atas. Gerakkan kelingking kiri naik untuk mengetuk tuts Q, lalu <b>segera kembalikan</b> bantalan jari berlabuh ke tuts <b>A</b> di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-rose-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Kelingking adalah jari terkecil. Jangan memutar pergelangan tangan keluar saat mengetuk Q. Jaga posisi tangan lurus dan biarkan kelingking melangkah naik dengan rileks.
                </span>
              </div>
            </div>

            {/* Right Index - Key Y */}
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-rose-700 dark:text-rose-300 uppercase">
                Tangan Kanan · Jari 5
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap Y with Pillar and Diagonal Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <div
                      data-active={warmupStep === 1 || (warmupStep === 2 && ['q', ' ', 'y', ' ', 'q', 'y', ' '][subStepIndex] === 'y') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                      style={{ ['--finger' as string]: 'var(--finger-5)' }}
                    >
                      <span>Y</span>
                      {warmupStep > 1 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      <ArrowUpLeft className="h-3 w-3 inline mx-0.5 text-primary" /> J
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                    Telunjuk Kanan
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-rose-500" />
                    <span>Jari Telunjuk Kanan (Serong Kiri Atas)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf Y
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak di baris atas kolom tengah-kanan. Dari tuts jangkar bertonjolan <b>J</b>, rentangkan telunjuk kanan serong ke arah kiri atas untuk mengetuk tuts Y, lalu <b>segera kembalikan</b> jari ke jangkar <b>J</b>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-rose-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Jaga tiga jari lainnya (K, L, ;) tetap tenang bersandar di Home Row agar telunjuk tidak kehilangan posisi jangkar saat kembali dari kolom tengah.
                </span>
              </div>
            </div>
          </div>

          {/* Range & Reach Dynamic Banner */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3 text-left">
            <Compass className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                Dua Spektrum Jangkauan: Sudut Luar (Q) & Kolom Tengah (Y)
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tombol <b>Q</b> melatih kelenturan kelingking kiri di sudut terjauh, sedangkan tombol <b>Y</b> melatih jangkauan serong dalam telunjuk kanan ke kolom tengah. Kunci kecepatan dan akurasi tinggi adalah disiplin <i>reach & return</i>: segera sentuh kembali tonjolan jangkar <b>A</b> dan <b>J</b> begitu tuts atas selesai diketuk.
              </p>
            </div>
          </div>

          {/* Interactive Guided Warmup Component */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Keyboard className="h-4 w-4" />
                  <span>Uji Coba Sentuhan Interaktif: Jangkau Atas & Kembali (Reach & Return)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 langkah berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Pemanasan Q & Y Selesai!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Langkah {warmupStep + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Key Q */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  warmupStep > 0
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : warmupStep === 0
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Langkah 1</span>
                  {warmupStep > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : warmupStep === 0 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">Q</kbd>
                  <span className="text-xs font-sans font-semibold">Kelingking Kiri (A ⬆ Q)</span>
                </div>
              </div>

              {/* Step 2: Key Y */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  warmupStep > 1
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : warmupStep === 1
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Langkah 2</span>
                  {warmupStep > 1 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : warmupStep === 1 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">Y</kbd>
                  <span className="text-xs font-sans font-semibold">Telunjuk Kanan (J ↖ Y)</span>
                </div>
              </div>

              {/* Step 3: Combination Reach & Return */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  warmupStep === 3
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : warmupStep === 2
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Langkah 3</span>
                  {warmupStep === 3 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : warmupStep === 2 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['q', ' ', 'y', ' ', 'q', 'y', ' '].map((char, idx) => {
                    const isPassed = warmupStep === 3 || (warmupStep === 2 && idx < subStepIndex);
                    const isCurrent = warmupStep === 2 && idx === subStepIndex;
                    return (
                      <span
                        key={idx}
                        className={`px-1 py-0.5 rounded text-[11px] font-mono transition-all ${
                          isPassed
                            ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                            : isCurrent
                            ? 'bg-primary text-primary-foreground font-black animate-pulse'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {char === ' ' ? '␣' : char.toUpperCase()}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Instruction Feedback Box */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-xs font-bold text-foreground">
                    Petunjuk Langkah Aktif:
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-foreground/90 font-medium leading-relaxed">
                  {feedbackMsg}
                </p>
              </div>

              {/* Action Buttons: Reset or Start Practice */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {lastKeyPressed && (
                  <span className="text-[11px] font-mono text-muted-foreground mr-1 hidden sm:inline">
                    Tertekan: <kbd className="px-1.5 py-0.5 bg-muted rounded border">{lastKeyPressed === ' ' ? 'Spasi' : lastKeyPressed.toUpperCase()}</kbd>
                  </span>
                )}
                <button
                  onClick={handleResetWarmup}
                  title="Ulangi Pemanasan Sentuhan"
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shadow-2xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                {isCompleted && onWarmupComplete && (
                  <button
                    onClick={onWarmupComplete}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700 transition-colors shadow-xs"
                  >
                    <span>Mulai Mengetik Teks</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
