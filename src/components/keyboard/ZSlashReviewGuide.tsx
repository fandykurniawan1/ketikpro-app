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
  Split,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface ZSlashReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const ZSlashReviewGuide: React.FC<ZSlashReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand downward bounce ['a', 'z', 'a', 'z', ' ']
  // Phase 1: Right hand downward bounce [';', '/', ';', '/', ' ']
  // Phase 2: Cross-hand 4-key roll ['a', 'z', '/', ';', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur jangkauan kelingking kiri (A ⬍ Z). Mulai dengan menekan tuts jangkar A.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur jangkauan kelingking kiri (A ⬍ Z). Mulai dengan menekan tuts jangkar A.'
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

      // Phase 0: Left hand downward bounce ['a', 'z', 'a', 'z', ' ']
      if (phase === 0) {
        const targetSeq = ['a', 'z', 'a', 'z', ' '];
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
              'Bagus sekali! Jalur kelingking kiri (A ⬍ Z) terbiasa turun dan berlabuh kembali ke A. Tahap 2: Latih jalur kelingking kanan (; ⬍ /). Tekan tuts jangkar titik koma (;).'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'z'
                ? 'tekuk kelingking kiri turun menekan Z'
                : nextKey === 'a'
                ? 'kembalikan kelingking kiri ke jangkar A'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['s', 'd', 'f', 'x'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari manis (S), tengah (D), dan telunjuk (F) tenang di Home Row. Hanya jari kelingking kiri yang bertransisi antara A dan Z.'
            );
          } else if (['j', 'k', 'l', ';', '/', '.'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar A dan tuts bawah Z.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur A ⬍ Z.`);
          }
        }
      }
      // Phase 1: Right hand downward bounce [';', '/', ';', '/', ' ']
      else if (phase === 1) {
        const targetSeq = [';', '/', ';', '/', ' '];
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
              'Hebat! Jalur kelingking kanan (; ⬍ /) kini mantap. Tahap 3: Uji ritme 4 tuts silang kedua tangan: A ➔ Z ➔ / ➔ ;. Mulai dengan menekan tuts jangkar A.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === '/' ? 'Garis Miring (/)' : nextKey === ';' ? 'Titik Koma (;)' : nextKey!.toUpperCase();
            const actionText =
              nextKey === '/'
                ? 'tekuk kelingking kanan turun menekan garis miring (/)'
                : nextKey === ';'
                ? 'kembalikan kelingking kanan ke jangkar ;'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Mantap! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['j', 'k', 'l', '.'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan telunjuk (J), tengah (K), dan manis (L) tenang di Home Row. Hanya jari kelingking kanan yang bertransisi antara ; dan garis miring (/).'
            );
          } else if (['a', 'z', 's', 'd', 'f'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar ; dan tuts bawah garis miring (/).'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget === '/' ? 'Garis Miring (/)' : currentTarget === ';' ? 'Titik Koma (;)' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur ; ⬍ /.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['a', 'z', '/', ';', ' ']
      else if (phase === 2) {
        const targetSeq = ['a', 'z', '/', ';', ' '];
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
              'Luar biasa! Koordinasi jangkar A & ; dengan tuts bawah Z & garis miring (/) telah menyatu harmonis dan refleks kembali ke Home Row terbentuk kokoh. Anda siap menaklukkan teks review!'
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
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === '/' ? 'Garis Miring (/)' : nextKey === ';' ? 'Titik Koma (;)' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'z'
                ? 'kelingking kiri turun ke Z'
                : nextKey === '/'
                ? 'kelingking kanan turun ke garis miring (/)'
                : nextKey === ';'
                ? 'kelingking kanan berlabuh ke ;'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget === '/' ? 'Garis Miring (/)' : currentTarget === ';' ? 'Titik Koma (;)' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah A ➔ Z ➔ / ➔ ;. Tombol berikutnya: [${expDisplay}].`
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
              Pemantapan Jalur Jangkar & Jangkauan Bawah: A ⬍ Z (Kiri) & ; ⬍ / (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan Z & /'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Visual Pair Vertical Stacks: A ⬍ Z and ; ⬍ / */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Hand Stack: A and Z */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari 0 (Kelingking)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack A ⬍ Z */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: A (Anchor) */}
                  <div
                    data-active={
                      (phase === 0 && ['a', 'z', 'a', 'z', ' '][subStep] === 'a') ||
                      (phase === 2 && ['a', 'z', '/', ';', ' '][subStep] === 'a')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-0)' }}
                  >
                    <span>A</span>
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

                  {/* Bottom Key: Z */}
                  <div
                    data-active={
                      (phase === 0 && ['a', 'z', 'a', 'z', ' '][subStep] === 'z') ||
                      (phase === 2 && ['a', 'z', '/', ';', ' '][subStep] === 'z')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                    style={{ ['--finger' as string]: 'var(--finger-0)' }}
                  >
                    <span>Z</span>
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
                    <span>Jalur Kelingking Kiri (A ⬍ Z)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar A
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Kelingking kiri bertolak dari tuts jangkar <b>A</b>, menekuk turun satu baris ke tuts <b>Z</b>, lalu <b>segera kembali</b> berlabuh di tuts <b>A</b>. Jari manis (S), tengah (D), dan telunjuk (F) tetap diam berlabuh di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Jangan memutar pergelangan tangan ke luar saat kelingking menjangkau Z. Latih otot kelingking menekuk mandiri.
                </span>
              </div>
            </div>

            {/* Right Hand Stack: Semicolon (;) and Slash (/) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari 8 (Kelingking)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack ; ⬍ / */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Home Key: ; (Anchor) */}
                  <div
                    data-active={
                      (phase === 1 && [';', '/', ';', '/', ' '][subStep] === ';') ||
                      (phase === 2 && ['a', 'z', '/', ';', ' '][subStep] === ';')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-8)' }}
                  >
                    <span>;</span>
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

                  {/* Bottom Key: Slash (/) */}
                  <div
                    data-active={
                      (phase === 1 && [';', '/', ';', '/', ' '][subStep] === '/') ||
                      (phase === 2 && ['a', 'z', '/', ';', ' '][subStep] === '/')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                    style={{ ['--finger' as string]: 'var(--finger-8)' }}
                  >
                    <span>/</span>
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
                    <span>Jalur Kelingking Kanan (; ⬍ /)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tekuk Turun & Kembali ke Jangkar ;
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Kelingking kanan bertolak dari tuts jangkar <b>;</b>, menekuk turun satu baris ke tuts garis miring <b>/</b>, lalu <b>segera kembali</b> ke tuts <b>;</b>. Telunjuk (J), tengah (K), dan manis (L) tetap tenang di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Pertahankan telunjuk kanan di tonjolan J sebagai penstabil posisi tangan saat kelingking menjangkau garis miring (/).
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
                  <span>Uji Coba Refleks Transisi Interaktif: A ⬍ Z & ; ⬍ /</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 tahap berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Refleks Jalur Z & / Mantap!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Tahap {phase + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Left Hand Path A ⬍ Z */}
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
                  {['a', 'z', 'a', 'z', ' '].map((char, idx) => {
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
                  Kelingking Kiri (A ⬍ Z)
                </span>
              </div>

              {/* Step 2: Right Hand Path ; ⬍ / */}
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
                  {[';', '/', ';', '/', ' '].map((char, idx) => {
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
                  Kelingking Kanan (; ⬍ /)
                </span>
              </div>

              {/* Step 3: Cross-hand 4-Key Roll A ➔ Z ➔ / ➔ ; */}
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
                  {['a', 'z', '/', ';', ' '].map((char, idx) => {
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
                        {char === ' ' ? '␣' : char === '/' ? '/' : char.toUpperCase()}
                      </span>
                    );
                  })}
                </div>
                <span className="text-[11px] font-medium text-muted-foreground mt-1 block">
                  Silang Kelingking (A ➔ Z ➔ / ➔ ;)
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
                      {lastKeyPressed === ' ' ? 'Spasi' : lastKeyPressed === '/' ? '/' : lastKeyPressed.toUpperCase()}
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

          {/* Practical Application: Word Showcase and Slash Symbol */}
          <div className="rounded-2xl border border-border/80 bg-muted/10 p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <Split className="h-4 w-4 text-primary" />
              <span>Penerapan Praktis: Kosakata Huruf Z & Fungsi Garis Miring (/)</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Tuts <b>Z</b> membentuk kosakata bernilai serapan resmi dalam bahasa Indonesia, sedangkan simbol <b>garis miring (/)</b> digunakan sebagai pemisah alternatif pilihan, rasio perbandingan, maupun format penomoran.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { word: 'zat /', desc: 'materi zat' },
                { word: 'gizi /', desc: 'nutrisi sehat' },
                { word: 'zakat /', desc: 'kewajiban zakat' },
                { word: 'lazim /', desc: 'terbiasa / umum' },
                { word: 'ijazah /', desc: 'tanda tamat' },
                { word: 'ziarah /', desc: 'kunjungan' },
                { word: 'jazz /', desc: 'genre musik' },
                { word: 'plaza /', desc: 'area pertokoan' },
                { word: 'zero /', desc: 'titik nol' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-rose-500/20 bg-card px-3 py-1.5 shadow-2xs flex items-center gap-2"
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
                    Pemanasan Selesai! Memori Jalur Z & / Siap Digunakan.
                  </h5>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lanjutkan ke latihan pengetikan utama di bawah untuk menguji kelancaran integrasi jangkar A, ;, tuts Z, dan garis miring (/).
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
