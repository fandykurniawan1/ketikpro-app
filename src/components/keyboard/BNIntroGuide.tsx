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
  ArrowDownRight,
  ArrowDownLeft,
  Layers,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface BNIntroGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const BNIntroGuide: React.FC<BNIntroGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Step 0: Reach B with left index finger (diagonal downward-right from anchor F)
  // Step 1: Reach N with right index finger (diagonal downward-left from anchor J)
  // Step 2: Rhythmic alternating pattern: ['b', ' ', 'n', ' ', 'b', 'n', ' ']
  // Step 3: Completed
  const [warmupStep, setWarmupStep] = useState<number>(0);
  const [subStepIndex, setSubStepIndex] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Langkah 1: Jangkau tuts B dengan jari telunjuk kiri (turun serong ke kanan bawah dari tuts jangkar F).'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWarmupStep(0);
    setSubStepIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Langkah 1: Jangkau tuts B dengan jari telunjuk kiri (turun serong ke kanan bawah dari tuts jangkar F).'
    );
  }, []);

  // Keyboard listener specifically for the interactive B & N warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      // Step 0: Expect 'b' (left index finger diagonal downward reach from F)
      if (warmupStep === 0) {
        if (key === 'b') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(1);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Sempurna! Jari telunjuk kiri telah merasakan tuts B di baris bawah tengah dan segera kembali ke jangkar F. Langkah 2: Jangkau tuts N dengan jari telunjuk kanan (turun serong ke kiri bawah dari tuts jangkar J).'
          );
        } else if (key === 'f') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar F di baris beranda. Rentangkan jari telunjuk kiri turun serong ke kanan bawah untuk menekan tuts B.'
          );
        } else if (key === 'v') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts V (tepat di bawah F). Untuk tuts B, rentangkan telunjuk kiri serong lebih ke dalam (ke kanan bawah).'
          );
        } else if (key === 'g') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts G (geser ke kanan di baris beranda). Untuk tuts B, jangkau turun ke baris bawah tengah.'
          );
        } else if (['a', 's', 'd'].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan kelingking (A), manis (S), dan tengah (D) tetap berlabuh di Home Row. Hanya jari telunjuk kiri yang melangkah ke tuts B.'
          );
        }
      }
      // Step 1: Expect 'n' (right index finger diagonal downward reach from J)
      else if (warmupStep === 1) {
        if (key === 'n') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(2);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Luar biasa! Jari telunjuk kanan sukses mengunci tuts N di baris bawah tengah. Langkah 3: Latih ritme jangkau & kembali dengan pola "b [spasi] n [spasi] b n [spasi]". Mulai dengan menekan tuts B.'
          );
        } else if (key === 'j') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar J di baris beranda. Rentangkan jari telunjuk kanan turun serong ke kiri bawah untuk menekan tuts N.'
          );
        } else if (key === 'm') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts M (tepat di bawah J). Untuk tuts N, rentangkan telunjuk kanan serong lebih ke dalam (ke kiri bawah).'
          );
        } else if (key === 'h') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts H (geser ke kiri di baris beranda). Untuk tuts N, jangkau turun ke baris bawah tengah.'
          );
        } else if (['k', 'l', ';'].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan jari tengah (K), manis (L), dan kelingking (;) di Home Row. Hanya jari telunjuk kanan yang turun menekan tuts N.'
          );
        }
      }
      // Step 2: Rhythmic reach & return combination: ['b', ' ', 'n', ' ', 'b', 'n', ' ']
      else if (warmupStep === 2) {
        const targetSequence = ['b', ' ', 'n', ' ', 'b', 'n', ' '];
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
              'Hebat sekali! Memori otot untuk dua tuts bawah tengah B dan N beserta refleks kembali ke jangkar F & J telah terbentuk kokoh. Anda siap mengetik teks latihan utama!'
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
              nextKey === 'b'
                ? 'jari telunjuk kiri (turun serong kanan dari F)'
                : nextKey === 'n'
                ? 'jari telunjuk kanan (turun serong kiri dari J)'
                : 'ibu jari (pastikan telunjuk kembali ke jangkar F dan J)';
            setFeedbackMsg(`Bagus! Lanjut ketuk [${nextDisplay}] menggunakan ${fingerHint}.`);
          }
        } else {
          triggerErrorSound();
          const expectedDisplay = currentExpected === ' ' ? 'Spasi' : currentExpected!.toUpperCase();
          setFeedbackMsg(
            `Ketukan berikutnya adalah [${expectedDisplay}]. Perhatikan koordinasi telunjuk kiri/kanan dan kembalikan ke posisi jangkar F dan J.`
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
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.2 text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                Level 3 · Bottom Row Intro
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Alur Perkenalan Tombol B & N (Jari Telunjuk Kiri & Kanan — Jangkau Bawah Tengah & Kembali)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan B & N' : 'Buka Panduan B & N'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Level 3 Bottom Row Concept Banner */}
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 sm:p-5 flex items-start gap-3.5 text-left shadow-xs">
            <Layers className="h-6 w-6 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                Dua Tombol Tengah Baris Bawah: Jari Telunjuk Kiri (B) & Kanan (N)
              </h4>
              <p className="text-xs text-cyan-950/80 dark:text-cyan-200/90 leading-relaxed">
                Tuts <b>B</b> dan <b>N</b> berada di area tengah baris bawah. Tombol <b>B</b> dijangkau oleh jari telunjuk kiri dengan gerakan turun serong ke kanan dari jangkar <b>F</b>, dan tombol <b>N</b> dijangkau oleh jari telunjuk kanan dengan gerakan turun serong ke kiri dari jangkar <b>J</b>.
              </p>
            </div>
          </div>

          {/* Main Key Cards: Left Index (B) and Right Index (N) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Index - Key B */}
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-300 uppercase">
                Tangan Kiri · Jari 3 (Telunjuk)
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap B with Pillar and Diagonal Downward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      F <ArrowDownRight className="h-3 w-3 inline mx-0.5 text-primary" />
                    </span>
                    <div
                      data-active={warmupStep === 0 || (warmupStep === 2 && ['b', ' ', 'n', ' ', 'b', 'n', ' '][subStepIndex] === 'b') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-cyan-500/60 bg-card text-cyan-600 dark:text-cyan-400"
                      style={{ ['--finger' as string]: 'var(--finger-3)' }}
                    >
                      <span>B</span>
                      {warmupStep > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                    Telunjuk Kiri
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-cyan-500" />
                    <span>Jari Telunjuk Kiri (Turun Serong Kanan)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf B
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak di baris bawah sebelah kanan tuts V. Rentangkan telunjuk kiri turun serong ke kanan untuk mengetuk tuts <b>B</b>, lalu <b>segera kembalikan</b> bantalan jari berlabuh ke tuts bertonjolan <b>F</b> di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-cyan-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Jaga agar pergelangan tangan tidak bergeser jauh ke kanan; gerakkan jari telunjuk secara luwes sementara kelingking (A), manis (S), dan tengah (D) tetap menjaga jangkar.
                </span>
              </div>
            </div>

            {/* Right Index - Key N */}
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-300 uppercase">
                Tangan Kanan · Jari 5 (Telunjuk)
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap N with Pillar and Diagonal Downward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <div
                      data-active={warmupStep === 1 || (warmupStep === 2 && ['b', ' ', 'n', ' ', 'b', 'n', ' '][subStepIndex] === 'n') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-cyan-500/60 bg-card text-cyan-600 dark:text-cyan-400"
                      style={{ ['--finger' as string]: 'var(--finger-5)' }}
                    >
                      <span>N</span>
                      {warmupStep > 1 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      <ArrowDownLeft className="h-3 w-3 inline mx-0.5 text-primary" /> J
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                    Telunjuk Kanan
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-cyan-500" />
                    <span>Jari Telunjuk Kanan (Turun Serong Kiri)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf N
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak di baris bawah sebelah kiri tuts M. Rentangkan telunjuk kanan turun serong ke kiri untuk mengetuk tuts <b>N</b>, lalu <b>segera kembalikan</b> bantalan jari ke tuts bertonjolan <b>J</b> di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-cyan-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Tonjolan taktil tuts J adalah kompas Anda. Setelah mengetuk N, pastikan jari telunjuk kanan kembali merasakan tonjolan J seketika.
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
                  <span>Pemanasan Interaktif: Rentang Jangkau Bawah Tengah (B & N)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan bertahap langsung di keyboard fisik Anda untuk mengunci memori motorik telunjuk:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Memori Otot B & N Terbentuk!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Langkah {warmupStep + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Reach B */}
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
                <div className="mt-1 font-mono font-bold text-sm">
                  Tekan Tuts [B]
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  Telunjuk Kiri (F ↘ B)
                </span>
              </div>

              {/* Step 2: Reach N */}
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
                <div className="mt-1 font-mono font-bold text-sm">
                  Tekan Tuts [N]
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  Telunjuk Kanan (J ↙ N)
                </span>
              </div>

              {/* Step 3: Rhythmic Combination */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  warmupStep > 2
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : warmupStep === 2
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Langkah 3</span>
                  {warmupStep > 2 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : warmupStep === 2 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['b', ' ', 'n', ' ', 'b', 'n', ' '].map((char, idx) => {
                    const isPassed = warmupStep > 2 || (warmupStep === 2 && idx < subStepIndex);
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
                <span className="text-[11px] font-medium text-muted-foreground mt-1 block">
                  Ritme Alternasi B & N
                </span>
              </div>
            </div>

            {/* Live Interactive Feedback Display */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs font-bold text-foreground">Instruksi Langsung:</span>
                  {lastKeyPressed && (
                    <span className="font-mono text-[11px] text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                      Tombol terdeteksi: [
                      {lastKeyPressed === ' ' ? 'Spasi' : lastKeyPressed.toUpperCase()}
                      ]
                    </span>
                  )}
                </div>
                <p className="text-xs text-foreground/90 font-medium leading-relaxed">
                  {feedbackMsg}
                </p>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  onClick={handleResetWarmup}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shadow-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Ulangi Pemanasan</span>
                </button>
              </div>
            </div>
          </div>

          {/* Golden Reach Rule for Index Keys */}
          <div className="rounded-2xl border border-border/80 bg-muted/10 p-4 sm:p-5 text-left space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <Compass className="h-4 w-4 text-primary" />
              <span>Prinsip Utama: Jangkau Serong & Kembali (*Diagonal Reach and Return*)</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Jari telunjuk memikul 6 tuts per tangan (pada tangan kiri: R, T, F, G, V, B; pada tangan kanan: U, Y, J, H, M, N). Karena itu, disiplin <b>segera kembali berlabuh ke tonjolan jangkar F dan J</b> adalah kunci terpenting agar tangan Anda tidak tersesat di papan ketik.
            </p>
          </div>

          {/* Quick Start Tip Button when warmup completed */}
          {isCompleted && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-left animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                <div>
                  <h5 className="text-xs font-bold text-foreground">
                    Pemanasan Selesai! Tuts B & N Telah Dikuasai.
                  </h5>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lanjutkan ke latihan pengetikan utama di bawah untuk melatih variasi ritme tuts B dan N.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (onWarmupComplete) onWarmupComplete();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:opacity-90 transition-opacity shrink-0"
              >
                <span>Mulai Mengetik Teks Modul</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
