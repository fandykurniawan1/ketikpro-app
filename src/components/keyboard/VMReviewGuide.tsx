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

interface VMReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const VMReviewGuide: React.FC<VMReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand downward bounce ['f', 'v', 'f', 'v', ' ']
  // Phase 1: Right hand downward bounce ['j', 'm', 'j', 'm', ' ']
  // Phase 2: Cross-hand 4-key roll ['f', 'v', 'm', 'j', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur jangkauan telunjuk kiri (F ⬍ V). Mulai dengan menekan tuts jangkar bertonjolan F.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur jangkauan telunjuk kiri (F ⬍ V). Mulai dengan menekan tuts jangkar bertonjolan F.'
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

      // Phase 0: Left hand downward bounce ['f', 'v', 'f', 'v', ' ']
      if (phase === 0) {
        const targetSeq = ['f', 'v', 'f', 'v', ' '];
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
              'Bagus sekali! Jalur telunjuk kiri (F ⬍ V) terbiasa turun dan berlabuh kembali ke F. Tahap 2: Latih jalur telunjuk kanan (J ⬍ M). Tekan tuts jangkar bertonjolan J.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'v'
                ? 'tekuk telunjuk kiri turun menekan V'
                : nextKey === 'f'
                ? 'kembalikan telunjuk kiri ke jangkar bertonjolan F'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['a', 's', 'd'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari A, S, dan D tetap tenang di baris beranda. Hanya telunjuk kiri yang bertransisi antara F dan V.'
            );
          } else if (['j', 'k', 'l', ';', 'm'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar F dan tuts bawah V.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur F ⬍ V.`);
          }
        }
      }
      // Phase 1: Right hand downward bounce ['j', 'm', 'j', 'm', ' ']
      else if (phase === 1) {
        const targetSeq = ['j', 'm', 'j', 'm', ' '];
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
              'Hebat! Jalur telunjuk kanan (J ⬍ M) kini mantap. Tahap 3: Uji ritme 4 tuts silang kedua tangan: F ➔ V ➔ M ➔ J. Mulai dengan menekan tuts F.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'm'
                ? 'tekuk telunjuk kanan turun menekan M'
                : nextKey === 'j'
                ? 'kembalikan telunjuk kanan ke jangkar bertonjolan J'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Mantap! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['k', 'l', ';'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari K, L, dan ; tetap tenang di baris beranda. Hanya telunjuk kanan yang bertransisi antara J dan M.'
            );
          } else if (['f', 'v', 'a', 's', 'd'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar J dan tuts bawah M.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur J ⬍ M.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['f', 'v', 'm', 'j', ' ']
      else if (phase === 2) {
        const targetSeq = ['f', 'v', 'm', 'j', ' '];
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
              'Luar biasa! Koordinasi jangkar F & J dengan tuts bawah V & M telah menyatu sempurna dan refleks kembali ke Home Row terbentuk kokoh. Anda siap menaklukkan teks review!'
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
              nextKey === 'v'
                ? 'telunjuk kiri turun ke V'
                : nextKey === 'm'
                ? 'telunjuk kanan turun ke M'
                : nextKey === 'j'
                ? 'telunjuk kanan berlabuh ke J'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah F ➔ V ➔ M ➔ J. Tombol berikutnya: [${expDisplay}].`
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
              Pemantapan Jalur Jangkar & Jangkauan Bawah: F ⬍ V (Kiri) & J ⬍ M (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan V & M'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Visual Pair Vertical Stacks: F ⬍ V and J ⬍ M */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Hand Stack: F and V */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari 3 (Telunjuk)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack F ⬍ V */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: F (Anchor) */}
                  <div
                    data-active={
                      (phase === 0 && ['f', 'v', 'f', 'v', ' '][subStep] === 'f') ||
                      (phase === 2 && ['f', 'v', 'm', 'j', ' '][subStep] === 'f')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  >
                    <span>F</span>
                    {/* Tactile bump marker on F */}
                    <span
                      className="absolute bottom-1 h-1 w-3.5 rounded-full bg-primary ring-1 ring-background"
                      title="Tonjolan taktil jangkar F"
                    />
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

                  {/* Bottom Key: V */}
                  <div
                    data-active={
                      (phase === 0 && ['f', 'v', 'f', 'v', ' '][subStep] === 'v') ||
                      (phase === 2 && ['f', 'v', 'm', 'j', ' '][subStep] === 'v')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  >
                    <span>V</span>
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
                    <span>Jalur Telunjuk Kiri (F ⬍ V)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar Taktil F
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Telunjuk kiri bertolak dari tuts bertonjolan <b>F</b>, menekuk turun satu baris ke tuts <b>V</b>, lalu <b>segera kembali</b> menyentuh tonjolan taktil <b>F</b>. Jari A, S, dan D tetap diam berlabuh sebagai jangkar penyeimbang.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Rasakan tonjolan kecil di bawah tuts F setiap kali telunjuk kembali dari tuts V untuk memastikan akurasi tangan kiri tetap terjaga.
                </span>
              </div>
            </div>

            {/* Right Hand Stack: J and M */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari 5 (Telunjuk)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack J ⬍ M */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: J (Anchor) */}
                  <div
                    data-active={
                      (phase === 1 && ['j', 'm', 'j', 'm', ' '][subStep] === 'j') ||
                      (phase === 2 && ['f', 'v', 'm', 'j', ' '][subStep] === 'j')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  >
                    <span>J</span>
                    {/* Tactile bump marker on J */}
                    <span
                      className="absolute bottom-1 h-1 w-3.5 rounded-full bg-primary ring-1 ring-background"
                      title="Tonjolan taktil jangkar J"
                    />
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

                  {/* Bottom Key: M */}
                  <div
                    data-active={
                      (phase === 1 && ['j', 'm', 'j', 'm', ' '][subStep] === 'm') ||
                      (phase === 2 && ['f', 'v', 'm', 'j', ' '][subStep] === 'm')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-indigo-500/60 bg-card text-indigo-600 dark:text-indigo-400"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  >
                    <span>M</span>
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
                    <span>Jalur Telunjuk Kanan (J ⬍ M)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar Taktil J
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Telunjuk kanan bertolak dari tuts bertonjolan <b>J</b>, menekuk turun satu baris ke tuts <b>M</b>, lalu <b>segera kembali</b> ke tonjolan taktil <b>J</b>. Jari K, L, dan ; tetap tenang di baris beranda sebagai jangkar tangan kanan.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Jangan biarkan telunjuk kanan menetap di baris bawah setelah menekan M; biasakan jari kembali otomatis berlabuh di tuts J.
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
                  <span>Uji Coba Refleks Transisi Interaktif: F ⬍ V & J ⬍ M</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 tahap berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Refleks Jalur V & M Mantap!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Tahap {phase + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Left Hand Path F ⬍ V */}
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
                  {['f', 'v', 'f', 'v', ' '].map((char, idx) => {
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
                  Telunjuk Kiri (F ⬍ V)
                </span>
              </div>

              {/* Step 2: Right Hand Path J ⬍ M */}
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
                  {['j', 'm', 'j', 'm', ' '].map((char, idx) => {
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
                  Telunjuk Kanan (J ⬍ M)
                </span>
              </div>

              {/* Step 3: Cross Hand 4-Key Roll F ➔ V ➔ M ➔ J */}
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
                  {['f', 'v', 'm', 'j', ' '].map((char, idx) => {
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
                  Kombinasi Silang (F ➔ V ➔ M ➔ J)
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
                    Tertekan: <kbd className="px-1.5 py-0.5 bg-muted rounded border">{lastKeyPressed === ' ' ? 'Spasi' : lastKeyPressed.toUpperCase()}</kbd>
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
