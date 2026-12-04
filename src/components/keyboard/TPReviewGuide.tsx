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
  Anchor,
  Hand,
  ArrowUpDown,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface TPReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const TPReviewGuide: React.FC<TPReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand diagonal bounce ['f', 't', 'f', 't', ' ']
  // Phase 1: Right hand vertical bounce [';', 'p', ';', 'p', ' ']
  // Phase 2: Cross-hand 4-key roll ['f', 't', 'p', ';', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur jangkauan telunjuk kiri. Mulai dengan menekan tuts jangkar bertonjolan F.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur jangkauan telunjuk kiri. Mulai dengan menekan tuts jangkar bertonjolan F.'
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

      // Phase 0: Left hand diagonal bounce ['f', 't', 'f', 't', ' ']
      if (phase === 0) {
        const targetSeq = ['f', 't', 'f', 't', ' '];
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
              'Bagus sekali! Refleks jangkauan telunjuk kiri (F ⬍ T) terbentuk mantap. Tahap 2: Latih jalur vertikal kelingking kanan. Tekan tuts jangkar titik koma (;).'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 't'
                ? 'rentangkan telunjuk kiri serong ke kanan atas menekan T'
                : nextKey === 'f'
                ? 'kembalikan telunjuk kiri ke jangkar bertonjolan F'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (key === 'r') {
            setFeedbackMsg(
              'Itu tuts R (lurus ke atas dari F). Untuk tuts T, geser telunjuk serong ke kanan atas (ke kolom tengah).'
            );
          } else if (['a', 's', 'd', 'w', 'e', 'g'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari A, S, dan D tetap di baris beranda. Hanya telunjuk kiri yang bertransisi antara F dan T.'
            );
          } else if (['j', 'k', 'l', ';', 'u', 'i', 'o', 'p'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar F dan tuts atas T.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur F ⬍ T.`);
          }
        }
      }
      // Phase 1: Right hand vertical bounce [';', 'p', ';', 'p', ' ']
      else if (phase === 1) {
        const targetSeq = [';', 'p', ';', 'p', ' '];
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
              'Hebat! Jalur pantulan kelingking kanan (; ⬍ P) sudah sangat luwes. Tahap 3: Alirkan kombinasi empat tuts F ➔ T ➔ P ➔ ;. Mulai dengan menekan tuts jangkar F.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'p'
                ? 'naikkan kelingking kanan ke tuts sudut P'
                : nextKey === ';'
                ? 'kembalikan kelingking kanan ke jangkar titik koma (;)'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Tepat! Sekarang ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['j', 'k', 'l', 'u', 'i', 'o'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari J, K, dan L tetap di baris beranda. Hanya kelingking kanan yang bergerak antara tuts ; dan P.'
            );
          } else if (['f', 't', 'a', 's', 'd', 'r', 'g'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar ; dan tuts atas P.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur ; ⬍ P.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['f', 't', 'p', ';', ' ']
      else if (phase === 2) {
        const targetSeq = ['f', 't', 'p', ';', ' '];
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
              'Luar biasa! Koordinasi kolom tengah telunjuk kiri dan sudut luar kelingking kanan telah menyatu harmonis. Anda siap menaklukkan teks review!'
            );

            try {
              confetti({
                particleCount: 70,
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
              nextKey === 't'
                ? 'telunjuk kiri jangkau ke T'
                : nextKey === 'p'
                ? 'kelingking kanan naik ke P'
                : nextKey === ';'
                ? 'kelingking kanan berlabuh ke ;'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah F ➔ T ➔ P ➔ ;. Tombol berikutnya: [${expDisplay}].`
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
                Ulasan & Pemantapan · Top Row
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Pemantapan Jalur Jangkar & Jangkau: F ⬍ T (Kiri) & ; ⬍ P (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan T & P'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Visual Pair Vertical Stacks: F ⬍ T and ; ⬍ P */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Hand Stack: F and T */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari 3 (Telunjuk)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack F ⬍ T */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Top Key: T */}
                  <div
                    data-active={
                      (phase === 0 && ['f', 't', 'f', 't', ' '][subStep] === 't') ||
                      (phase === 2 && ['f', 't', 'p', ';', ' '][subStep] === 't')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  >
                    <span>T</span>
                    {phase > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  {/* Vertical Bounce Arrow Indicator */}
                  <div className="flex items-center gap-1 text-primary">
                    <ArrowUpDown className="h-4 w-4 animate-bounce" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      Jangkau
                    </span>
                  </div>

                  {/* Anchor Key: F */}
                  <div
                    data-active={
                      (phase === 0 && ['f', 't', 'f', 't', ' '][subStep] === 'f') ||
                      (phase === 2 && ['f', 't', 'p', ';', ' '][subStep] === 'f')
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
                    <span className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-amber-500 px-1 py-0.2 text-[8px] font-black text-white shadow-xs uppercase">
                      Jangkar
                    </span>
                  </div>
                </div>

                {/* Explanation text */}
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Telunjuk Kiri (F ⬍ T)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Jangkau Serong Tengah & Tonjolan Taktil
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Telunjuk kiri bertolak dari tuts bertonjolan <b>F</b>, menjangkau serong kanan atas ke tuts <b>T</b>, lalu <b>segera kembali</b> menyentuh tonjolan taktil <b>F</b>. Jari A, S, dan D tetap diam berlabuh sebagai jangkar penyeimbang.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Rasakan tonjolan kecil di bawah tuts F setiap kali telunjuk kembali dari tuts T untuk memastikan akurasi tangan kiri tetap terjaga.
                </span>
              </div>
            </div>

            {/* Right Hand Stack: ; and P */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari 8 (Kelingking)
              </div>

              <div className="flex items-center gap-5">
                {/* Vertical Key Stack ; ⬍ P */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  {/* Top Key: P */}
                  <div
                    data-active={
                      (phase === 1 && [';', 'p', ';', 'p', ' '][subStep] === 'p') ||
                      (phase === 2 && ['f', 't', 'p', ';', ' '][subStep] === 'p')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                    style={{ ['--finger' as string]: 'var(--finger-8)' }}
                  >
                    <span>P</span>
                    {phase > 1 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  {/* Vertical Bounce Arrow Indicator */}
                  <div className="flex items-center gap-1 text-primary">
                    <ArrowUpDown className="h-4 w-4 animate-bounce" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      Pantul
                    </span>
                  </div>

                  {/* Anchor Key: ; */}
                  <div
                    data-active={
                      (phase === 1 && [';', 'p', ';', 'p', ' '][subStep] === ';') ||
                      (phase === 2 && ['f', 't', 'p', ';', ' '][subStep] === ';')
                        ? 'true'
                        : undefined
                    }
                    className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-amber-500/60 bg-card text-amber-600 dark:text-amber-400"
                    style={{ ['--finger' as string]: 'var(--finger-8)' }}
                  >
                    <span>;</span>
                    <span className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-amber-500 px-1 py-0.2 text-[8px] font-black text-white shadow-xs uppercase">
                      Jangkar
                    </span>
                  </div>
                </div>

                {/* Explanation text */}
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Kelingking Kanan (; ⬍ P)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Sudut Terluar Kanan & Jangkar Semicolon
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Kelingking kanan menekan tuts jangkar <b>;</b>, naik lurus ke tuts sudut <b>P</b>, lalu <b>segera memantul kembali</b> ke tuts <b>;</b>. Jaga pergelangan tangan tetap lurus tanpa memutar lengan ke kanan.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Refleks Kunci:</b> Jangan biarkan kelingking melayang bebas setelah mengetuk P. Tarik segera kembali berlabuh di tuts titik koma (;).
                </span>
              </div>
            </div>
          </div>

          {/* Cross Coordination Insight Card */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3 text-left">
            <Anchor className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                Keseimbangan Silang: Kolom Tengah Kiri & Sudut Terluar Kanan
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pola latihan kata seperti <b>ft ;p ft ;p</b> dan <b>tepi peta top pot</b> melatih koordinasi silang simetris antara sisi terdalam tangan kiri (telunjuk T) dan sisi terluar tangan kanan (kelingking P). Disiplin kembali ke jangkar F dan ; adalah rahasia utama kelancaran mengetik tanpa melihat keyboard.
              </p>
            </div>
          </div>

          {/* Interactive Guided Warmup Container */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Keyboard className="h-4 w-4" />
                  <span>Pemanasan Pantulan Jangkar Interaktif (3 Tahap Ulasan T & P)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan berikut langsung di keyboard fisik Anda sebelum mengetik teks pelajaran:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Pemanasan Ulasan Selesai!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Tahap {phase + 1} dari 3
                </span>
              )}
            </div>

            {/* Phase Progression Steps */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Phase 1: Left Hand Bounce (f, t, f, t) */}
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
                  <span className="text-[11px] font-bold uppercase">Tahap 1: Tangan Kiri</span>
                  {phase > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 0 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['f', 't', 'f', 't', ' '].map((char, idx) => {
                    const isDone = phase > 0 || (phase === 0 && idx < subStep);
                    const isCurr = phase === 0 && idx === subStep;
                    return (
                      <span
                        key={idx}
                        className={`px-1 py-0.5 rounded text-[11px] font-mono transition-all ${
                          isDone
                            ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                            : isCurr
                            ? 'bg-primary text-primary-foreground font-black animate-pulse'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {char === ' ' ? '␣' : char.toUpperCase()}
                      </span>
                    );
                  })}
                  <span className="text-[10px] font-sans text-muted-foreground ml-1">(F ⬍ T)</span>
                </div>
              </div>

              {/* Phase 2: Right Hand Bounce (;, p, ;, p) */}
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
                  <span className="text-[11px] font-bold uppercase">Tahap 2: Tangan Kanan</span>
                  {phase > 1 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 1 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {[';', 'p', ';', 'p', ' '].map((char, idx) => {
                    const isDone = phase > 1 || (phase === 1 && idx < subStep);
                    const isCurr = phase === 1 && idx === subStep;
                    return (
                      <span
                        key={idx}
                        className={`px-1 py-0.5 rounded text-[11px] font-mono transition-all ${
                          isDone
                            ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                            : isCurr
                            ? 'bg-primary text-primary-foreground font-black animate-pulse'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {char === ' ' ? '␣' : char.toUpperCase()}
                      </span>
                    );
                  })}
                  <span className="text-[10px] font-sans text-muted-foreground ml-1">(; ⬍ P)</span>
                </div>
              </div>

              {/* Phase 3: Cross Roll (f, t, p, ;) */}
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
                  <span className="text-[11px] font-bold uppercase">Tahap 3: Aliran Silang</span>
                  {phase === 3 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 2 ? (
                    <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['f', 't', 'p', ';', ' '].map((char, idx) => {
                    const isDone = phase === 3 || (phase === 2 && idx < subStep);
                    const isCurr = phase === 2 && idx === subStep;
                    return (
                      <span
                        key={idx}
                        className={`px-1 py-0.5 rounded text-[11px] font-mono transition-all ${
                          isDone
                            ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                            : isCurr
                            ? 'bg-primary text-primary-foreground font-black animate-pulse'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {char === ' ' ? '␣' : char.toUpperCase()}
                      </span>
                    );
                  })}
                  <span className="text-[10px] font-sans text-muted-foreground ml-1">(F➔T➔P➔;)</span>
                </div>
              </div>
            </div>

            {/* Instruction Feedback Box */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Anchor className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-xs font-bold text-foreground">
                    Petunjuk Jalur Aktif:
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
                  title="Ulangi Pemanasan Pantulan"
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
