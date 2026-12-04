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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface CCommaReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const CCommaReviewGuide: React.FC<CCommaReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand downward bounce ['d', 'c', 'd', 'c', ' ']
  // Phase 1: Right hand downward bounce ['k', ',', 'k', ',', ' ']
  // Phase 2: Cross-hand 4-key roll ['d', 'c', ',', 'k', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur jangkauan jari tengah kiri (D ⬍ C). Mulai dengan menekan tuts jangkar D.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur jangkauan jari tengah kiri (D ⬍ C). Mulai dengan menekan tuts jangkar D.'
    );
  }, []);

  // Keyboard handler for interactive review warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      // Phase 0: Left hand downward bounce ['d', 'c', 'd', 'c', ' ']
      if (phase === 0) {
        const targetSeq = ['d', 'c', 'd', 'c', ' '];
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
              'Bagus sekali! Jalur jari tengah kiri (D ⬍ C) terbiasa turun dan berlabuh kembali ke D. Tahap 2: Latih jalur jari tengah kanan (K ⬍ ,). Tekan tuts jangkar K.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'c'
                ? 'tekuk jari tengah kiri turun menekan C'
                : nextKey === 'd'
                ? 'kembalikan jari tengah kiri ke jangkar D'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['a', 's', 'f'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari A, S, dan F tetap tenang di baris beranda. Hanya jari tengah kiri yang bertransisi antara D dan C.'
            );
          } else if (['j', 'k', 'l', ';', ','].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar D dan tuts bawah C.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur D ⬍ C.`);
          }
        }
      }
      // Phase 1: Right hand downward bounce ['k', ',', 'k', ',', ' ']
      else if (phase === 1) {
        const targetSeq = ['k', ',', 'k', ',', ' '];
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
              'Hebat! Jalur jari tengah kanan (K ⬍ ,) kini mantap. Tahap 3: Uji ritme 4 tuts silang kedua tangan: D ➔ C ➔ , ➔ K. Mulai dengan menekan tuts D.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === ',' ? 'Koma (,)' : nextKey!.toUpperCase();
            const actionText =
              nextKey === ','
                ? 'tekuk jari tengah kanan turun menekan tanda koma (,)'
                : nextKey === 'k'
                ? 'kembalikan jari tengah kanan ke jangkar K'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Mantap! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['j', 'l', ';'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari J, L, dan ; tetap tenang di baris beranda. Hanya jari tengah kanan yang bertransisi antara K dan koma (,).'
            );
          } else if (['d', 'c', 'a', 's', 'f'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar K dan tuts bawah tanda koma (,).'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget === ',' ? 'Koma (,)' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur K ⬍ ,.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['d', 'c', ',', 'k', ' ']
      else if (phase === 2) {
        const targetSeq = ['d', 'c', ',', 'k', ' '];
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
              'Luar biasa! Koordinasi jangkar D & K dengan tuts bawah C & koma (,) telah menyatu harmonis dan refleks kembali ke Home Row terbentuk kokoh. Anda siap menaklukkan teks review!'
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
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === ',' ? 'Koma (,)' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'c'
                ? 'jari tengah kiri turun ke C'
                : nextKey === ','
                ? 'jari tengah kanan turun ke koma (,)'
                : nextKey === 'k'
                ? 'jari tengah kanan berlabuh ke K'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget === ',' ? 'Koma (,)' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah D ➔ C ➔ , ➔ K. Tombol berikutnya: [${expDisplay}].`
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
              Pemantapan Jalur Jangkar & Jangkauan Bawah: D ⬍ C (Kiri) & K ⬍ , (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan C & ,'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Visual Pair Vertical Stacks: D ⬍ C and K ⬍ , */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Hand Stack: D and C */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari 2 (Tengah)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack D ⬍ C */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: D (Anchor) */}
                  <div
                    data-active={
                      (phase === 0 && ['d', 'c', 'd', 'c', ' '][subStep] === 'd') ||
                      (phase === 2 && ['d', 'c', ',', 'k', ' '][subStep] === 'd')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-2)' }}
                  >
                    <span>D</span>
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

                  {/* Bottom Key: C */}
                  <div
                    data-active={
                      (phase === 0 && ['d', 'c', 'd', 'c', ' '][subStep] === 'c') ||
                      (phase === 2 && ['d', 'c', ',', 'k', ' '][subStep] === 'c')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                    style={{ ['--finger' as string]: 'var(--finger-2)' }}
                  >
                    <span>C</span>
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
                    <span>Jalur Jari Tengah Kiri (D ⬍ C)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar D
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Jari tengah kiri bertolak dari tuts jangkar <b>D</b>, menekuk turun satu baris ke tuts <b>C</b>, lalu <b>segera kembali</b> berlabuh di tuts <b>D</b>. Jari kelingking (A), manis (S), dan telunjuk (F) tetap diam berlabuh di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Rasakan posisi jari telunjuk di F dan manis di S sebagai penopang saat jari tengah melangkah turun ke tuts C.
                </span>
              </div>
            </div>

            {/* Right Hand Stack: K and Comma (,) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari 6 (Tengah)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack K ⬍ , */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: K (Anchor) */}
                  <div
                    data-active={
                      (phase === 1 && ['k', ',', 'k', ',', ' '][subStep] === 'k') ||
                      (phase === 2 && ['d', 'c', ',', 'k', ' '][subStep] === 'k')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-6)' }}
                  >
                    <span>K</span>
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

                  {/* Bottom Key: Comma (,) */}
                  <div
                    data-active={
                      (phase === 1 && ['k', ',', 'k', ',', ' '][subStep] === ',') ||
                      (phase === 2 && ['d', 'c', ',', 'k', ' '][subStep] === ',')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                    style={{ ['--finger' as string]: 'var(--finger-6)' }}
                  >
                    <span>,</span>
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
                    <span>Jalur Jari Tengah Kanan (K ⬍ ,)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar K
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Jari tengah kanan bertolak dari tuts bertonjolan <b>K</b>, menekuk turun satu baris ke tuts koma <b>,</b>, lalu <b>segera kembali</b> ke tuts <b>K</b>. Jari telunjuk (J), manis (L), dan kelingking (;) tetap tenang di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Jangan biarkan jari tengah kanan tertahan di tanda koma; biasakan jari segera kembali otomatis berlabuh di tuts K.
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
                  <span>Uji Coba Refleks Transisi Interaktif: D ⬍ C & K ⬍ ,</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 tahap berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Refleks Jalur C & Koma Mantap!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Tahap {phase + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Left Hand Path D ⬍ C */}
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
                  {['d', 'c', 'd', 'c', ' '].map((char, idx) => {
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
                  Tengah Kiri (D ⬍ C)
                </span>
              </div>

              {/* Step 2: Right Hand Path K ⬍ , */}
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
                  {['k', ',', 'k', ',', ' '].map((char, idx) => {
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
                  Tengah Kanan (K ⬍ ,)
                </span>
              </div>

              {/* Step 3: Cross Hand 4-Key Roll D ➔ C ➔ , ➔ K */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  phase === 3
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : phase === 2
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Tahap 3</span>
                  {phase === 3 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 2 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['d', 'c', ',', 'k', ' '].map((char, idx) => {
                    const isPassed = phase === 3 || (phase === 2 && idx < subStep);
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
                  Kombinasi Silang (D ➔ C ➔ , ➔ K)
                </span>
              </div>
            </div>

            {/* Instruction Feedback Box */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-bold text-foreground">
                  Petunjuk Langkah Aktif:
                </span>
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
                  title="Ulangi Pemanasan Ulasan"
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
                    <span>Mulai Mengetik Teks Review</span>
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
