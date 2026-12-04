import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Keyboard,
  Hand,
  ArrowDownRight,
  ArrowDownLeft,
  Check,
  BookOpen,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface BNReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const BNReviewGuide: React.FC<BNReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand diagonal bounce ['f', 'b', 'f', 'b', ' ']
  // Phase 1: Right hand diagonal bounce ['j', 'n', 'j', 'n', ' ']
  // Phase 2: Cross-hand 4-key roll ['f', 'b', 'n', 'j', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur jangkauan telunjuk kiri (F ↘ B). Mulai dengan menekan tuts jangkar bertonjolan F.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur jangkauan telunjuk kiri (F ↘ B). Mulai dengan menekan tuts jangkar bertonjolan F.'
    );
  }, []);

  // Keyboard listener for interactive review warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      // Phase 0: Left hand diagonal bounce ['f', 'b', 'f', 'b', ' ']
      if (phase === 0) {
        const targetSeq = ['f', 'b', 'f', 'b', ' '];
        const currentTarget = targetSeq[subStep];
        const isSpaceExpected = currentTarget === ' ';
        const isSpacePressed = key === ' ' || key === 'spacebar';
        const isMatch = isSpaceExpected ? isSpacePressed : key === currentTarget;

        if (isMatch) {
          e.preventDefault();
          triggerKeySound();
          const next = subStep + 1;
          if (next >= targetSeq.length) {
            setPhase(1);
            setSubStep(0);
            setFeedbackMsg(
              'Bagus sekali! Jalur telunjuk kiri (F ↘ B) terbiasa turun serong dan berlabuh kembali ke F. Tahap 2: Latih jalur telunjuk kanan (J ↙ N). Tekan tuts jangkar bertonjolan J.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'b'
                ? 'rentangkan telunjuk kiri turun serong kanan menekan B'
                : nextKey === 'f'
                ? 'kembalikan telunjuk kiri ke jangkar bertonjolan F'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['a', 's', 'd'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan kelingking (A), manis (S), dan tengah (D) tetap tenang di Home Row. Hanya telunjuk kiri yang bertransisi antara F dan B.'
            );
          } else if (['j', 'k', 'l', ';', 'n', 'm'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar F dan tuts bawah tengah B.'
            );
          } else if (key === 'v') {
            setFeedbackMsg(
              'Itu tuts V (lurus ke bawah dari F). Untuk tuts B, rentangkan serong lebih ke dalam (kanan bawah).'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur F ↘ B.`);
          }
        }
      }
      // Phase 1: Right hand diagonal bounce ['j', 'n', 'j', 'n', ' ']
      else if (phase === 1) {
        const targetSeq = ['j', 'n', 'j', 'n', ' '];
        const currentTarget = targetSeq[subStep];
        const isSpaceExpected = currentTarget === ' ';
        const isSpacePressed = key === ' ' || key === 'spacebar';
        const isMatch = isSpaceExpected ? isSpacePressed : key === currentTarget;

        if (isMatch) {
          e.preventDefault();
          triggerKeySound();
          const next = subStep + 1;
          if (next >= targetSeq.length) {
            setPhase(2);
            setSubStep(0);
            setFeedbackMsg(
              'Hebat! Jalur telunjuk kanan (J ↙ N) kini mantap. Tahap 3: Uji ritme 4 tuts silang kedua tangan: F ➔ B ➔ N ➔ J. Mulai dengan menekan tuts F.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'n'
                ? 'rentangkan telunjuk kanan turun serong kiri menekan N'
                : nextKey === 'j'
                ? 'kembalikan telunjuk kanan ke jangkar bertonjolan J'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Mantap! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['k', 'l', ';'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan tengah (K), manis (L), dan kelingking (;) tetap tenang di Home Row. Hanya telunjuk kanan yang bertransisi antara J dan N.'
            );
          } else if (['f', 'b', 'v', 'a', 's', 'd'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar J dan tuts bawah tengah N.'
            );
          } else if (key === 'm') {
            setFeedbackMsg(
              'Itu tuts M (lurus ke bawah dari J). Untuk tuts N, rentangkan serong lebih ke dalam (kiri bawah).'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur J ↙ N.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['f', 'b', 'n', 'j', ' ']
      else if (phase === 2) {
        const targetSeq = ['f', 'b', 'n', 'j', ' '];
        const currentTarget = targetSeq[subStep];
        const isSpaceExpected = currentTarget === ' ';
        const isSpacePressed = key === ' ' || key === 'spacebar';
        const isMatch = isSpaceExpected ? isSpacePressed : key === currentTarget;

        if (isMatch) {
          e.preventDefault();
          triggerKeySound();
          const next = subStep + 1;
          if (next >= targetSeq.length) {
            triggerSuccessSound();
            setPhase(3);
            setIsCompleted(true);
            setFeedbackMsg(
              'Luar biasa! Koordinasi jangkar bertonjolan F & J dengan tuts bawah tengah B & N telah menyatu harmonis dan refleks kembali ke Home Row terbentuk kokoh. Anda siap menaklukkan teks review!'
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
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'b'
                ? 'telunjuk kiri serong ke B'
                : nextKey === 'n'
                ? 'telunjuk kanan serong ke N'
                : nextKey === 'j'
                ? 'telunjuk kanan berlabuh ke J'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah F ➔ B ➔ N ➔ J. Tombol berikutnya: [${expDisplay}].`
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, phase, subStep, isCompleted, triggerKeySound, triggerErrorSound, triggerSuccessSound, onWarmupComplete]);

  return (
    <div className="rounded-3xl border border-primary/30 bg-gradient-to-b from-card via-card/95 to-primary/5 shadow-card overflow-hidden transition-all duration-300">
      {/* Header Bar with Accordion Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-500 text-white shadow-xs">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/30 px-2 py-0.2 text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                Ulasan & Pemantapan · Bottom Row
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Pemantapan Jalur Jangkar & Jangkauan Serong: F ↘ B (Kiri) & J ↙ N (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan B & N'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Visual Pair Vertical/Diagonal Stacks: F ↘ B and J ↙ N */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Hand Stack: F and B */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari 3 (Telunjuk)
              </div>

              <div className="flex items-center gap-5">
                {/* Visual Stack F ↘ B */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: F (Anchor) */}
                  <div
                    data-active={
                      (phase === 0 && ['f', 'b', 'f', 'b', ' '][subStep] === 'f') ||
                      (phase === 2 && ['f', 'b', 'n', 'j', ' '][subStep] === 'f')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  >
                    <span>F</span>
                    <span className="absolute -top-1 -right-1 flex items-center justify-center rounded-full bg-amber-500 px-1 py-0.2 text-[8px] font-black text-white shadow-xs uppercase">
                      Jangkar
                    </span>
                  </div>

                  {/* Diagonal Reach Arrow Indicator */}
                  <div className="flex items-center gap-1 text-primary">
                    <ArrowDownRight className="h-4 w-4 animate-bounce" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      Serong
                    </span>
                  </div>

                  {/* Bottom Key: B */}
                  <div
                    data-active={
                      (phase === 0 && ['f', 'b', 'f', 'b', ' '][subStep] === 'b') ||
                      (phase === 2 && ['f', 'b', 'n', 'j', ' '][subStep] === 'b')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-cyan-500/60 bg-card text-cyan-600 dark:text-cyan-400"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  >
                    <span>B</span>
                    {phase > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Explanation text */}
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Telunjuk Kiri (F ↘ B)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Jangkau Serong Kanan & Segera Berlabuh ke F
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Telunjuk kiri bertolak dari tuts bertonjolan <b>F</b>, menjangkau turun serong ke kanan bawah ke tuts <b>B</b>, lalu <b>segera kembali</b> berlabuh di tuts <b>F</b>. Kelingking (A), manis (S), dan tengah (D) tetap diam berlabuh di Home Row.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Rasakan perbedaan posisi antara tuts V (turun lurus) dan tuts B (turun serong ke arah tengah).
                </span>
              </div>
            </div>

            {/* Right Hand Stack: J and N */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari 5 (Telunjuk)
              </div>

              <div className="flex items-center gap-5">
                {/* Visual Stack J ↙ N */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: J (Anchor) */}
                  <div
                    data-active={
                      (phase === 1 && ['j', 'n', 'j', 'n', ' '][subStep] === 'j') ||
                      (phase === 2 && ['f', 'b', 'n', 'j', ' '][subStep] === 'j')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  >
                    <span>J</span>
                    <span className="absolute -top-1 -right-1 flex items-center justify-center rounded-full bg-amber-500 px-1 py-0.2 text-[8px] font-black text-white shadow-xs uppercase">
                      Jangkar
                    </span>
                  </div>

                  {/* Diagonal Reach Arrow Indicator */}
                  <div className="flex items-center gap-1 text-primary">
                    <ArrowDownLeft className="h-4 w-4 animate-bounce" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      Serong
                    </span>
                  </div>

                  {/* Bottom Key: N */}
                  <div
                    data-active={
                      (phase === 1 && ['j', 'n', 'j', 'n', ' '][subStep] === 'n') ||
                      (phase === 2 && ['f', 'b', 'n', 'j', ' '][subStep] === 'n')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-cyan-500/60 bg-card text-cyan-600 dark:text-cyan-400"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  >
                    <span>N</span>
                    {phase > 1 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Explanation text */}
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Telunjuk Kanan (J ↙ N)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Jangkau Serong Kiri & Segera Berlabuh ke J
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Telunjuk kanan bertolak dari tuts bertonjolan <b>J</b>, menjangkau turun serong ke kiri bawah ke tuts <b>N</b>, lalu <b>segera kembali</b> ke tuts <b>J</b>. Tengah (K), manis (L), dan kelingking (;) tetap tenang di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Rasakan perbedaan posisi antara tuts M (turun lurus) dan tuts N (turun serong ke arah tengah).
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
                  <span>Uji Coba Refleks Transisi Interaktif: F ↘ B & J ↙ N</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 tahap berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Refleks Jalur B & N Mantap!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Tahap {phase + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Left Hand Path F ↘ B */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  phase > 0
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : phase === 0
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Tahap 1</span>
                  {phase > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 0 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['f', 'b', 'f', 'b', ' '].map((char, idx) => {
                    const isPassed = phase > 0 || (phase === 0 && idx < subStep);
                    const isCurrent = phase === 0 && idx === subStep;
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
                  Telunjuk Kiri (F ↘ B)
                </span>
              </div>

              {/* Step 2: Right Hand Path J ↙ N */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  phase > 1
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : phase === 1
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Tahap 2</span>
                  {phase > 1 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 1 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['j', 'n', 'j', 'n', ' '].map((char, idx) => {
                    const isPassed = phase > 1 || (phase === 1 && idx < subStep);
                    const isCurrent = phase === 1 && idx === subStep;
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
                  Telunjuk Kanan (J ↙ N)
                </span>
              </div>

              {/* Step 3: Cross-hand 4-Key Roll F ➔ B ➔ N ➔ J */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  phase > 2
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : phase === 2
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Tahap 3</span>
                  {phase > 2 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 2 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['f', 'b', 'n', 'j', ' '].map((char, idx) => {
                    const isPassed = phase > 2 || (phase === 2 && idx < subStep);
                    const isCurrent = phase === 2 && idx === subStep;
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
                  Silang Telunjuk (F ➔ B ➔ N ➔ J)
                </span>
              </div>
            </div>

            {/* Live Interactive Feedback Display */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs font-bold text-foreground">Panduan Ketukan Langsung:</span>
                  {lastKeyPressed && (
                    <span className="font-mono text-[11px] text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                      Ketukan terakhir: [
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

          {/* Practical Application: Word Showcase for B & N */}
          <div className="rounded-2xl border border-border/80 bg-muted/10 p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              <span>Penerapan Praktis: Kata-Kata Bahasa Indonesia Menggunakan Tuts B & N</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Huruf <b>B</b> dan <b>N</b> adalah dua huruf konsonan paling sering digunakan dalam kosakata bahasa Indonesia, melengkapi seluruh abjad di papan ketik QWERTY.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { word: 'ban', desc: 'roda karet kendaraan' },
                { word: 'nabi', desc: 'pembawa ajaran kebaikan' },
                { word: 'bina', desc: 'membangun dan melatih' },
                { word: 'nusa', desc: 'tanah air nusantara' },
                { word: 'laba', desc: 'hasil keuntungan usaha' },
                { word: 'bumi', desc: 'planet tempat kita hidup' },
                { word: 'aman', desc: 'kondisi tenang sentosa' },
                { word: 'nama', desc: 'sebutan identitas diri' },
                { word: 'budi', desc: 'pekerti dan kebaikan' },
                { word: 'benih', desc: 'bibit awal kehidupan' },
                { word: 'sabun', desc: 'pembersih higienis' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-cyan-500/20 bg-card px-3 py-1.5 shadow-2xs flex items-center gap-2"
                >
                  <span className="font-mono text-xs font-extrabold text-primary">
                    {item.word}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-medium">
                    ({item.desc})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Start Tip Button when warmup completed */}
          {isCompleted && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-left animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                <div>
                  <h5 className="text-xs font-bold text-foreground">
                    Pemanasan Selesai! Jalur Tuts B & N Telah Lancar.
                  </h5>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lanjutkan ke latihan pengetikan utama di bawah untuk menguji kelancaran koordinasi jangkar F, J, tuts B, dan tuts N.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (onWarmupComplete) onWarmupComplete();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:opacity-90 transition-opacity shrink-0"
              >
                <span>Mulai Mengetik Teks Review</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
