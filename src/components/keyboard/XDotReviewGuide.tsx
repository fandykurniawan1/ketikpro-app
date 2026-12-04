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
  ArrowUpDown,
  Check,
  FileText,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface XDotReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const XDotReviewGuide: React.FC<XDotReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand downward bounce ['s', 'x', 's', 'x', ' ']
  // Phase 1: Right hand downward bounce ['l', '.', 'l', '.', ' ']
  // Phase 2: Cross-hand 4-key roll ['s', 'x', '.', 'l', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur jangkauan jari manis kiri (S ⬍ X). Mulai dengan menekan tuts jangkar S.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur jangkauan jari manis kiri (S ⬍ X). Mulai dengan menekan tuts jangkar S.'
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

      // Phase 0: Left hand downward bounce ['s', 'x', 's', 'x', ' ']
      if (phase === 0) {
        const targetSeq = ['s', 'x', 's', 'x', ' '];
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
              'Bagus sekali! Jalur jari manis kiri (S ⬍ X) terbiasa turun dan berlabuh kembali ke S. Tahap 2: Latih jalur jari manis kanan (L ⬍ .). Tekan tuts jangkar L.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'x'
                ? 'tekuk jari manis kiri turun menekan X'
                : nextKey === 's'
                ? 'kembalikan jari manis kiri ke jangkar S'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['a', 'd', 'f', 'c'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan kelingking (A), tengah (D), dan telunjuk (F) tenang di Home Row. Hanya jari manis kiri yang bertransisi antara S dan X.'
            );
          } else if (['j', 'k', 'l', ';', '.', ','].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar S dan tuts bawah X.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur S ⬍ X.`);
          }
        }
      }
      // Phase 1: Right hand downward bounce ['l', '.', 'l', '.', ' ']
      else if (phase === 1) {
        const targetSeq = ['l', '.', 'l', '.', ' '];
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
              'Hebat! Jalur jari manis kanan (L ⬍ .) kini mantap. Tahap 3: Uji ritme 4 tuts silang kedua tangan: S ➔ X ➔ . ➔ L. Mulai dengan menekan tuts S.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === '.' ? 'Titik (.)' : nextKey!.toUpperCase();
            const actionText =
              nextKey === '.'
                ? 'tekuk jari manis kanan turun menekan tanda titik (.)'
                : nextKey === 'l'
                ? 'kembalikan jari manis kanan ke jangkar L'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Mantap! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['j', 'k', ';', ','].includes(key)) {
            setFeedbackMsg(
              'Pertahankan telunjuk (J), tengah (K), dan kelingking (;) tenang di Home Row. Hanya jari manis kanan yang bertransisi antara L dan titik (.).'
            );
          } else if (['s', 'x', 'a', 'd', 'f', 'c'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar L dan tuts bawah tanda titik (.).'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget === '.' ? 'Titik (.)' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur L ⬍ .`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['s', 'x', '.', 'l', ' ']
      else if (phase === 2) {
        const targetSeq = ['s', 'x', '.', 'l', ' '];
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
              'Luar biasa! Koordinasi jangkar S & L dengan tuts bawah X & titik (.) telah menyatu harmonis dan refleks kembali ke Home Row terbentuk kokoh. Anda siap menaklukkan teks review!'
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
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === '.' ? 'Titik (.)' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'x'
                ? 'jari manis kiri turun ke X'
                : nextKey === '.'
                ? 'jari manis kanan turun ke titik (.)'
                : nextKey === 'l'
                ? 'jari manis kanan berlabuh ke L'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget === '.' ? 'Titik (.)' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah S ➔ X ➔ . ➔ L. Tombol berikutnya: [${expDisplay}].`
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
              Pemantapan Jalur Jangkar & Jangkauan Bawah: S ⬍ X (Kiri) & L ⬍ . (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan X & .'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Visual Pair Vertical Stacks: S ⬍ X and L ⬍ . */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Hand Stack: S and X */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari 1 (Manis)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack S ⬍ X */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: S (Anchor) */}
                  <div
                    data-active={
                      (phase === 0 && ['s', 'x', 's', 'x', ' '][subStep] === 's') ||
                      (phase === 2 && ['s', 'x', '.', 'l', ' '][subStep] === 's')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-1)' }}
                  >
                    <span>S</span>
                    <span className="absolute -top-1 -right-1 flex items-center justify-center rounded-full bg-amber-500 px-1 py-0.2 text-[8px] font-black text-white shadow-xs uppercase">
                      Jangkar
                    </span>
                  </div>

                  {/* Vertical Bounce Arrow Indicator */}
                  <div className="flex items-center gap-1 text-primary">
                    <ArrowUpDown className="h-4 w-4 animate-bounce" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      Jangkau
                    </span>
                  </div>

                  {/* Bottom Key: X */}
                  <div
                    data-active={
                      (phase === 0 && ['s', 'x', 's', 'x', ' '][subStep] === 'x') ||
                      (phase === 2 && ['s', 'x', '.', 'l', ' '][subStep] === 'x')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                    style={{ ['--finger' as string]: 'var(--finger-1)' }}
                  >
                    <span>X</span>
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
                    <span>Jalur Jari Manis Kiri (S ⬍ X)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar S
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Jari manis kiri bertolak dari tuts jangkar <b>S</b>, menekuk turun satu baris ke tuts <b>X</b>, lalu <b>segera kembali</b> berlabuh di tuts <b>S</b>. Kelingking (A), tengah (D), dan telunjuk (F) tetap diam berlabuh di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Jari manis memiliki tendon yang dekat dengan jari tengah. Jangan paksa pergelangan berputar; latih jari manis bergerak mandiri menekan tuts X.
                </span>
              </div>
            </div>

            {/* Right Hand Stack: L and Period (.) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari 7 (Manis)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack L ⬍ . */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: L (Anchor) */}
                  <div
                    data-active={
                      (phase === 1 && ['l', '.', 'l', '.', ' '][subStep] === 'l') ||
                      (phase === 2 && ['s', 'x', '.', 'l', ' '][subStep] === 'l')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-7)' }}
                  >
                    <span>L</span>
                    <span className="absolute -top-1 -right-1 flex items-center justify-center rounded-full bg-amber-500 px-1 py-0.2 text-[8px] font-black text-white shadow-xs uppercase">
                      Jangkar
                    </span>
                  </div>

                  {/* Vertical Bounce Arrow Indicator */}
                  <div className="flex items-center gap-1 text-primary">
                    <ArrowUpDown className="h-4 w-4 animate-bounce" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      Jangkau
                    </span>
                  </div>

                  {/* Bottom Key: Period (.) */}
                  <div
                    data-active={
                      (phase === 1 && ['l', '.', 'l', '.', ' '][subStep] === '.') ||
                      (phase === 2 && ['s', 'x', '.', 'l', ' '][subStep] === '.')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                    style={{ ['--finger' as string]: 'var(--finger-7)' }}
                  >
                    <span>.</span>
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
                    <span>Jalur Jari Manis Kanan (L ⬍ .)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar L
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Jari manis kanan bertolak dari tuts bertonjolan <b>L</b>, menekuk turun satu baris ke tuts titik <b>.</b>, lalu <b>segera kembali</b> ke tuts <b>L</b>. Telunjuk (J), tengah (K), dan kelingking (;) tetap tenang di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Pertahankan telunjuk kanan menyentuh tonjolan taktil tuts J sebagai patokan kestabilan posisi saat jari manis menekan titik (.).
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
                  <span>Uji Coba Refleks Transisi Interaktif: S ⬍ X & L ⬍ .</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 tahap berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Refleks Jalur X & Titik Mantap!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Tahap {phase + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Left Hand Path S ⬍ X */}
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
                  {['s', 'x', 's', 'x', ' '].map((char, idx) => {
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
                  Manis Kiri (S ⬍ X)
                </span>
              </div>

              {/* Step 2: Right Hand Path L ⬍ . */}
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
                  {['l', '.', 'l', '.', ' '].map((char, idx) => {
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
                        {char === ' ' ? '␣' : char}
                      </span>
                    );
                  })}
                </div>
                <span className="text-[11px] font-medium text-muted-foreground mt-1 block">
                  Manis Kanan (L ⬍ .)
                </span>
              </div>

              {/* Step 3: Cross-hand 4-Key Roll S ➔ X ➔ . ➔ L */}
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
                  {['s', 'x', '.', 'l', ' '].map((char, idx) => {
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
                        {char === ' ' ? '␣' : char === '.' ? '.' : char.toUpperCase()}
                      </span>
                    );
                  })}
                </div>
                <span className="text-[11px] font-medium text-muted-foreground mt-1 block">
                  Silang Tangan (S ➔ X ➔ . ➔ L)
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
                      {lastKeyPressed === ' ' ? 'Spasi' : lastKeyPressed === '.' ? '.' : lastKeyPressed.toUpperCase()}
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

          {/* Practical Application: Punctuation Rhythm & Words Ending with Period */}
          <div className="rounded-2xl border border-border/80 bg-muted/10 p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <FileText className="h-4 w-4 text-primary" />
              <span>Penerapan Praktis: Ritme Penutupan Kata dengan Tanda Titik (.)</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Dalam mengetik tulisan nyata, tanda titik (.) digunakan untuk menutup kalimat atau singkatan. Aturan baku: <b>tanda titik menempel langsung pada huruf terakhir kata</b> tanpa spasi, lalu diikuti <b>satu spasi</b> sebelum mengetik kata berikutnya.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { word: 'taksi.', desc: 'taksi umum' },
                { word: 'lux.', desc: 'cahaya / mewah' },
                { word: 'expo.', desc: 'pameran' },
                { word: 'teks.', desc: 'tulisan' },
                { word: 'max.', desc: 'maksimal' },
                { word: 'fix.', desc: 'pasti / tetap' },
                { word: 'six.', desc: 'angka enam' },
                { word: 'alex.', desc: 'nama orang' },
                { word: 'reflex.', desc: 'gerak refleks' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-indigo-500/20 bg-card px-3 py-1.5 shadow-2xs flex items-center gap-2"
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
                    Pemanasan Selesai! Memori Otot X & Titik Siap Digunakan.
                  </h5>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lanjutkan ke latihan pengetikan utama di bawah untuk menguji kecepatan dan akurasi Anda.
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
