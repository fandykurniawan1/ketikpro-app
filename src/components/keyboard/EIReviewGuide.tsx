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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface EIReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const EIReviewGuide: React.FC<EIReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand vertical bounce ['d', 'e', 'd', 'e', ' ']
  // Phase 1: Right hand vertical bounce ['k', 'i', 'k', 'i', ' ']
  // Phase 2: Cross-hand 4-key roll ['d', 'e', 'i', 'k', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur vertikal jari tengah kiri. Mulai dengan menekan tuts jangkar D.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur vertikal jari tengah kiri. Mulai dengan menekan tuts jangkar D.'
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

      // Phase 0: Left hand vertical bounce ['d', 'e', 'd', 'e', ' ']
      if (phase === 0) {
        const targetSeq = ['d', 'e', 'd', 'e', ' '];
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
              'Bagus sekali! Refleks pantulan tangan kiri (D ⬍ E) terbentuk mantap. Tahap 2: Latih jalur vertikal jari tengah kanan. Tekan tuts jangkar K.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'e'
                ? 'naikkan jari tengah kiri ke tuts E'
                : nextKey === 'd'
                ? 'kembalikan jari tengah kiri ke jangkar D'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['a', 's', 'f'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari A, S, dan F tetap di baris beranda. Hanya jari tengah kiri yang bertransisi antara D dan E.'
            );
          } else if (['k', 'i', 'j', 'l', ';'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar D dan tuts atas E.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur D ⬍ E.`);
          }
        }
      }
      // Phase 1: Right hand vertical bounce ['k', 'i', 'k', 'i', ' ']
      else if (phase === 1) {
        const targetSeq = ['k', 'i', 'k', 'i', ' '];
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
              'Hebat! Jalur tangan kanan (K ⬍ I) sudah sangat luwes. Tahap 3: Alirkan kombinasi empat tuts D ➔ E ➔ I ➔ K. Tekan tuts D.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'i'
                ? 'naikkan jari tengah kanan ke tuts I'
                : nextKey === 'k'
                ? 'kembalikan jari tengah kanan ke jangkar K'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Tepat! Sekarang ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['j', 'l', ';'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari J, L, dan ; tetap di baris beranda. Hanya jari tengah kanan yang bergerak di antara tuts K dan I.'
            );
          } else if (['d', 'e', 'a', 's', 'f'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar K dan tuts atas I.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur K ⬍ I.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['d', 'e', 'i', 'k', ' ']
      else if (phase === 2) {
        const targetSeq = ['d', 'e', 'i', 'k', ' '];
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
              'Luar biasa! Koordinasi vertikal dan horizontal antara D, E, I, dan K kini telah menyatu alami. Anda siap menaklukkan teks review!'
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
              nextKey === 'e'
                ? 'jari tengah kiri naik ke E'
                : nextKey === 'i'
                ? 'jari tengah kanan naik ke I'
                : nextKey === 'k'
                ? 'jari tengah kanan berlabuh ke K'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah D ➔ E ➔ I ➔ K. Tombol berikutnya: [${expDisplay}].`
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
              Pemantapan Jalur Vertikal Jari Tengah: D ⬍ E (Kiri) & K ⬍ I (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan E & I'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Main Comparison Cards: Left Middle (D ⬍ E) and Right Middle (K ⬍ I) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Middle Vertical Track (D ⬍ E) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari Tengah (Jari 2)
              </div>

              <div className="flex items-start gap-4">
                {/* Vertical KeyStack: E on top, D on bottom with double arrow */}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  {/* Top Key: E */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-primary/60 bg-card text-primary"
                    style={{ ['--finger' as string]: 'var(--finger-2)' }}
                  >
                    <span>E</span>
                  </div>

                  {/* Vertical Connection Arrow */}
                  <div className="flex items-center justify-center py-0.5 text-primary animate-pulse">
                    <ArrowUpDown className="h-4 w-4" />
                  </div>

                  {/* Bottom Key: D */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-foreground/30 bg-muted/40 text-foreground"
                    style={{ ['--finger' as string]: 'var(--finger-2)' }}
                  >
                    <span>D</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Vertikal Jari Tengah Kiri: D ⬍ E</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Refleks Pantulan Jari Tengah Kiri
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tuts <b>D</b> adalah rumah jangkar, sedangkan <b>E</b> adalah tuts atas langsungnya. Latih jari tengah untuk bergerak lincah menekan E lalu langsung memantul turun berlabuh di tuts D.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Kunci Akurasi:</b> Pertahankan telunjuk kiri tetap merasakan tonjolan tuts F agar tangan kiri tidak tergelincir.
                </span>
              </div>
            </div>

            {/* Right Middle Vertical Track (K ⬍ I) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari Tengah (Jari 6)
              </div>

              <div className="flex items-start gap-4">
                {/* Vertical KeyStack: I on top, K on bottom with double arrow */}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  {/* Top Key: I */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-primary/60 bg-card text-primary"
                    style={{ ['--finger' as string]: 'var(--finger-6)' }}
                  >
                    <span>I</span>
                  </div>

                  {/* Vertical Connection Arrow */}
                  <div className="flex items-center justify-center py-0.5 text-primary animate-pulse">
                    <ArrowUpDown className="h-4 w-4" />
                  </div>

                  {/* Bottom Key: K */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-foreground/30 bg-muted/40 text-foreground"
                    style={{ ['--finger' as string]: 'var(--finger-6)' }}
                  >
                    <span>K</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Vertikal Jari Tengah Kanan: K ⬍ I</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Refleks Pantulan Jari Tengah Kanan
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tuts <b>K</b> adalah rumah jangkar, sedangkan <b>I</b> adalah tuts atas langsungnya. Biasakan jari tengah kanan langsung berlabuh kembali ke tuts K sesaat setelah menekan tuts I.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Kunci Akurasi:</b> Jari telunjuk kanan tetap bertengger di tuts bertonjolan J sebagai jangkar panduan.
                </span>
              </div>
            </div>
          </div>

          {/* Anchor Bounce Tip Box */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3 text-left">
            <Anchor className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                Teknik Pantulan Jangkar (*Anchor Bounce*)
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pada modul ulasan ini, Anda akan memadukan pola vertikal <b>de</b>, <b>ed</b>, <b>ki</b>, <b>ik</b>, serta kata-kata pendek seperti <b>die</b>, <b>eid</b>, <b>ide</b>, <b>kei</b>, dan <b>kid</b>. Kunci kecepatan dan akurasi adalah menjaga kedua jari tengah memantul kembali ke Home Row setelah menekan tuts atas.
              </p>
            </div>
          </div>

          {/* Interactive Guided Review Warmup */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Keyboard className="h-4 w-4" />
                  <span>Pemanasan Ulasan Interaktif: Latihan Alur D ⬍ E & K ⬍ I</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan 3 tahapan pemanasan berikut langsung di keyboard Anda sebelum masuk ke teks latihan utama:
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

            {/* Progression Step Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Left Hand Bounce */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  phase > 0
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : phase === 0
                    ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-500/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Tahap 1</span>
                  {phase > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 0 ? (
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">d e d e _</kbd>
                  <span className="text-xs font-sans font-semibold">Tangan Kiri (D ⬍ E)</span>
                </div>
              </div>

              {/* Step 2: Right Hand Bounce */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  phase > 1
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : phase === 1
                    ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-500/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Tahap 2</span>
                  {phase > 1 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 1 ? (
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">k i k i _</kbd>
                  <span className="text-xs font-sans font-semibold">Tangan Kanan (K ⬍ I)</span>
                </div>
              </div>

              {/* Step 3: 4-Key Roll */}
              <div
                className={`rounded-xl border p-3 transition-all ${
                  phase > 2
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : phase === 2
                    ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-500/5 text-foreground'
                    : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase">Tahap 3</span>
                  {phase > 2 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : phase === 2 ? (
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  ) : null}
                </div>
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">d e i k _</kbd>
                  <span className="text-xs font-sans font-semibold">Aliran 4 Tuts Lengkap</span>
                </div>
              </div>
            </div>

            {/* Instruction Feedback and Sequence Pill Box */}
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-bold text-foreground">
                  Petunjuk Tahap Aktif:
                </span>
                <p className="text-xs sm:text-sm text-foreground/90 font-medium leading-relaxed">
                  {feedbackMsg}
                </p>

                {/* Substep sequence visualization */}
                {!isCompleted && (
                  <div className="pt-2 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-semibold text-muted-foreground mr-1">Rangkaian:</span>
                    {(phase === 0
                      ? ['d', 'e', 'd', 'e', ' ']
                      : phase === 1
                      ? ['k', 'i', 'k', 'i', ' ']
                      : ['d', 'e', 'i', 'k', ' ']
                    ).map((item, idx) => {
                      const isPast = idx < subStep;
                      const isCurrent = idx === subStep;
                      const display = item === ' ' ? '␣' : item.toUpperCase();

                      return (
                        <span
                          key={idx}
                          className={`font-mono text-xs px-2 py-0.5 rounded-md font-bold transition-all ${
                            isPast
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                              : isCurrent
                              ? 'bg-amber-500 text-white shadow-xs animate-bounce scale-105'
                              : 'bg-muted text-muted-foreground/60 border border-border/50'
                          }`}
                        >
                          {display}
                        </span>
                      );
                    })}
                  </div>
                )}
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
