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
  ArrowDown,
  Layers,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface XDotIntroGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const XDotIntroGuide: React.FC<XDotIntroGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Step 0: Reach X with left ring finger (downward from anchor S)
  // Step 1: Reach period (.) with right ring finger (downward from anchor L)
  // Step 2: Rhythmic alternating pattern: ['x', ' ', '.', ' ', 'x', '.', ' ']
  // Step 3: Completed
  const [warmupStep, setWarmupStep] = useState<number>(0);
  const [subStepIndex, setSubStepIndex] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Langkah 1: Turunkan jari manis kiri dari tuts jangkar S ke baris bawah untuk menekan tuts X.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWarmupStep(0);
    setSubStepIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Langkah 1: Turunkan jari manis kiri dari tuts jangkar S ke baris bawah untuk menekan tuts X.'
    );
  }, []);

  // Keyboard listener specifically for the interactive X & Dot warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      // Step 0: Expect 'x' (left ring finger downward reach from S)
      if (warmupStep === 0) {
        if (key === 'x') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(1);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Sempurna! Jari manis kiri telah merasakan tuts X di baris bawah dan segera kembali ke jangkar S. Langkah 2: Turunkan jari manis kanan dari tuts jangkar L ke baris bawah untuk menekan tuts titik (.).'
          );
        } else if (key === 's') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar S di baris beranda. Tekuk jari manis kiri Anda turun satu baris ke bawah untuk menekan tuts X.'
          );
        } else if (key === 'w') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts W (baris atas dari S). Untuk tuts X, tekuk jari manis kiri turun satu baris ke baris bawah.'
          );
        } else if (['a', 'd', 'f', 'c', 'e'].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan kelingking (A), tengah (D), dan telunjuk (F) di Home Row. Hanya jari manis kiri yang melangkah ke tuts X.'
          );
        }
      }
      // Step 1: Expect '.' (right ring finger downward reach from L)
      else if (warmupStep === 1) {
        if (key === '.') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(2);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Luar biasa! Jari manis kanan sukses mengunci tuts titik (.) di baris bawah. Langkah 3: Latih ritme jangkau & kembali dengan pola "x [spasi] . [spasi] x . [spasi]". Mulai dengan menekan tuts X.'
          );
        } else if (key === 'l') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar L di baris beranda. Tekuk jari manis kanan Anda turun satu baris ke bawah untuk menekan tuts titik (.).'
          );
        } else if (key === 'o') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts O (baris atas dari L). Untuk tuts titik (.), tekuk jari manis kanan turun satu baris ke baris bawah.'
          );
        } else if (['j', 'k', ';', ',', 'i', 'p'].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan telunjuk (J), tengah (K), dan kelingking (;) di Home Row. Hanya jari manis kanan yang turun menekan tuts titik (.).'
          );
        }
      }
      // Step 2: Rhythmic reach & return combination: ['x', ' ', '.', ' ', 'x', '.', ' ']
      else if (warmupStep === 2) {
        const targetSequence = ['x', ' ', '.', ' ', 'x', '.', ' '];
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
              'Hebat sekali! Memori otot untuk tuts X dan tanda titik (.) di baris bawah beserta refleks kembali ke jangkar S & L telah terbentuk kokoh. Anda siap mengetik teks latihan utama!'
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
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === '.' ? 'Titik (.)' : nextKey!.toUpperCase();
            const fingerHint =
              nextKey === 'x'
                ? 'jari manis kiri (turun ke bawah dari S)'
                : nextKey === '.'
                ? 'jari manis kanan (turun ke bawah dari L)'
                : 'ibu jari (pastikan jari manis kembali ke jangkar S dan L)';
            setFeedbackMsg(`Bagus! Lanjut ketuk [${nextDisplay}] menggunakan ${fingerHint}.`);
          }
        } else {
          triggerErrorSound();
          const expectedDisplay = currentExpected === ' ' ? 'Spasi' : currentExpected === '.' ? 'Titik (.)' : currentExpected!.toUpperCase();
          setFeedbackMsg(
            `Ketukan berikutnya adalah [${expectedDisplay}]. Perhatikan koordinasi jari manis kiri/kanan dan kembalikan ke posisi jangkar S dan L.`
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
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.2 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                Level 3 · Bottom Row Intro
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Alur Perkenalan Tombol X & Titik (Jari Manis Kiri & Kanan — Jangkau Bawah & Kembali)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan X & .' : 'Buka Panduan X & .'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Level 3 Bottom Row Concept Banner */}
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 sm:p-5 flex items-start gap-3.5 text-left shadow-xs">
            <Layers className="h-6 w-6 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Langkah Berikutnya di Baris Bawah: Jari Manis Kiri (X) & Kanan (.)
              </h4>
              <p className="text-xs text-indigo-950/80 dark:text-indigo-200/90 leading-relaxed">
                Setelah telunjuk (V, M) dan jari tengah (C, ,) dikuasai, kini saatnya melatih <b>jari manis</b> Anda. Tombol <b>X</b> dijangkau oleh jari manis kiri turun dari jangkar <b>S</b>, dan tanda baca penutup <b>titik (.)</b> dijangkau oleh jari manis kanan turun dari jangkar <b>L</b>.
              </p>
            </div>
          </div>

          {/* Main Key Cards: Left Ring (X) and Right Ring (.) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Ring - Key X */}
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-300 uppercase">
                Tangan Kiri · Jari 1 (Manis)
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap X with Pillar and Downward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-1)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      S <ArrowDown className="h-3 w-3 inline mx-0.5 text-primary" />
                    </span>
                    <div
                      data-active={warmupStep === 0 || (warmupStep === 2 && ['x', ' ', '.', ' ', 'x', '.', ' '][subStepIndex] === 'x') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                      style={{ ['--finger' as string]: 'var(--finger-1)' }}
                    >
                      <span>X</span>
                      {warmupStep > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    Manis Kiri
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Jari Manis Kiri (Turun ke Bawah)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf X
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak tepat satu baris di bawah tuts jangkar <b>S</b>. Tekuk jari manis kiri turun untuk mengetuk tuts <b>X</b>, lalu <b>segera kembalikan</b> bantalan jari berlabuh ke tuts <b>S</b> di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-indigo-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Jari manis secara alami terhubung dengan jari tengah. Jangan memaksakan pergelangan tangan berbelok; gerakkan hanya jari manis secara independen.
                </span>
              </div>
            </div>

            {/* Right Ring - Key Period (.) */}
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-300 uppercase">
                Tangan Kanan · Jari 7 (Manis)
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap Period with Pillar and Downward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-7)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <div
                      data-active={warmupStep === 1 || (warmupStep === 2 && ['x', ' ', '.', ' ', 'x', '.', ' '][subStepIndex] === '.') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                      style={{ ['--finger' as string]: 'var(--finger-7)' }}
                    >
                      <span>.</span>
                      {warmupStep > 1 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      <ArrowDown className="h-3 w-3 inline mx-0.5 text-primary" /> L
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    Manis Kanan
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Jari Manis Kanan (Turun ke Bawah)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Tanda Titik (.)
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak tepat satu baris di bawah tuts jangkar <b>L</b>. Tekuk jari manis kanan turun untuk mengetuk tanda titik <b>.</b>, lalu <b>segera kembalikan</b> bantalan jari ke posisi berlabuh di tuts <b>L</b>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-indigo-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Jaga agar jari telunjuk kanan tetap merasakan tonjolan tuts J agar tangan kanan tidak kehilangan jangkar saat jari manis turun ke tanda titik.
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Guided Warmup Component */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Keyboard className="h-4 w-4" />
                  <span>Uji Coba Sentuhan Interaktif: Jangkau Bawah & Kembali (Reach & Return)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 langkah berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Pemanasan X & Titik Selesai!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Langkah {warmupStep + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Key X */}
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">X</kbd>
                  <span className="text-xs font-sans font-semibold">Manis Kiri (S ⬇ X)</span>
                </div>
              </div>

              {/* Step 2: Key Period (.) */}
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">.</kbd>
                  <span className="text-xs font-sans font-semibold">Manis Kanan (L ⬇ .)</span>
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
                  {['x', ' ', '.', ' ', 'x', '.', ' '].map((char, idx) => {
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
                        {char === ' ' ? '␣' : char}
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
                    Tertekan: <kbd className="px-1.5 py-0.5 bg-muted rounded border">{lastKeyPressed === ' ' ? 'Spasi' : lastKeyPressed}</kbd>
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
