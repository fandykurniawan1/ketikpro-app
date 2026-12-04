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

interface WOReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const WOReviewGuide: React.FC<WOReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand vertical bounce ['s', 'w', 's', 'w', ' ']
  // Phase 1: Right hand vertical bounce ['l', 'o', 'l', 'o', ' ']
  // Phase 2: Cross-hand 4-key roll ['s', 'w', 'o', 'l', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur vertikal jari manis kiri. Mulai dengan menekan tuts jangkar S.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur vertikal jari manis kiri. Mulai dengan menekan tuts jangkar S.'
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

      // Phase 0: Left hand vertical bounce ['s', 'w', 's', 'w', ' ']
      if (phase === 0) {
        const targetSeq = ['s', 'w', 's', 'w', ' '];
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
              'Bagus sekali! Refleks pantulan jari manis kiri (S ⬍ W) terbentuk mantap. Tahap 2: Latih jalur vertikal jari manis kanan. Tekan tuts jangkar L.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'w'
                ? 'naikkan jari manis kiri ke tuts W'
                : nextKey === 's'
                ? 'kembalikan jari manis kiri ke jangkar S'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['a', 'd', 'f'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari A, D, dan F tetap di baris beranda. Hanya jari manis kiri yang bertransisi antara S dan W.'
            );
          } else if (['l', 'o', 'j', 'k', ';'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar S dan tuts atas W.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur S ⬍ W.`);
          }
        }
      }
      // Phase 1: Right hand vertical bounce ['l', 'o', 'l', 'o', ' ']
      else if (phase === 1) {
        const targetSeq = ['l', 'o', 'l', 'o', ' '];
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
              'Hebat! Jalur jari manis kanan (L ⬍ O) sudah sangat luwes. Tahap 3: Alirkan kombinasi empat tuts S ➔ W ➔ O ➔ L. Tekan tuts S.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'o'
                ? 'naikkan jari manis kanan ke tuts O'
                : nextKey === 'l'
                ? 'kembalikan jari manis kanan ke jangkar L'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Tepat! Sekarang ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['j', 'k', ';'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari J, K, dan ; tetap di baris beranda. Hanya jari manis kanan yang bergerak di antara tuts L dan O.'
            );
          } else if (['s', 'w', 'a', 'd', 'f'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar L dan tuts atas O.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur L ⬍ O.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['s', 'w', 'o', 'l', ' ']
      else if (phase === 2) {
        const targetSeq = ['s', 'w', 'o', 'l', ' '];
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
              'Luar biasa! Koordinasi vertikal dan horizontal antara S, W, O, dan L kini telah menyatu alami. Anda siap menaklukkan teks review!'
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
              nextKey === 'w'
                ? 'jari manis kiri naik ke W'
                : nextKey === 'o'
                ? 'jari manis kanan naik ke O'
                : nextKey === 'l'
                ? 'jari manis kanan berlabuh ke L'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah S ➔ W ➔ O ➔ L. Tombol berikutnya: [${expDisplay}].`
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
              Pemantapan Jalur Vertikal Jari Manis: S ⬍ W (Kiri) & L ⬍ O (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan W & O'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Main Comparison Cards: Left Ring (S ⬍ W) and Right Ring (L ⬍ O) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Ring Vertical Track (S ⬍ W) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Jari Manis (Jari 1)
              </div>

              <div className="flex items-start gap-4">
                {/* Vertical KeyStack: W on top, S on bottom with double arrow */}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  {/* Top Key: W */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-primary/60 bg-card text-primary"
                    style={{ ['--finger' as string]: 'var(--finger-1)' }}
                  >
                    <span>W</span>
                  </div>

                  {/* Vertical Connection Arrow */}
                  <div className="flex items-center justify-center py-0.5 text-primary animate-pulse">
                    <ArrowUpDown className="h-4 w-4" />
                  </div>

                  {/* Bottom Key: S */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-foreground/30 bg-muted/40 text-foreground"
                    style={{ ['--finger' as string]: 'var(--finger-1)' }}
                  >
                    <span>S</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Vertikal Jari Manis Kiri: S ⬍ W</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Refleks Pantulan Jari Manis Kiri
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tuts <b>S</b> adalah rumah jangkar, sedangkan <b>W</b> adalah tuts atas langsungnya. Latih jari manis kiri untuk melangkah lincah menekan W lalu langsung memantul turun berlabuh di tuts S.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Kunci Akurasi:</b> Pertahankan telunjuk kiri di tuts bertonjolan F sebagai jangkar penyeimbang tangan kiri.
                </span>
              </div>
            </div>

            {/* Right Ring Vertical Track (L ⬍ O) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Jari Manis (Jari 7)
              </div>

              <div className="flex items-start gap-4">
                {/* Vertical KeyStack: O on top, L on bottom with double arrow */}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  {/* Top Key: O */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-primary/60 bg-card text-primary"
                    style={{ ['--finger' as string]: 'var(--finger-7)' }}
                  >
                    <span>O</span>
                  </div>

                  {/* Vertical Connection Arrow */}
                  <div className="flex items-center justify-center py-0.5 text-primary animate-pulse">
                    <ArrowUpDown className="h-4 w-4" />
                  </div>

                  {/* Bottom Key: L */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-foreground/30 bg-muted/40 text-foreground"
                    style={{ ['--finger' as string]: 'var(--finger-7)' }}
                  >
                    <span>L</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Vertikal Jari Manis Kanan: L ⬍ O</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Refleks Pantulan Jari Manis Kanan
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tuts <b>L</b> adalah rumah jangkar, sedangkan <b>O</b> adalah tuts atas langsungnya. Biasakan jari manis kanan langsung berlabuh kembali ke tuts L sesaat setelah menekan tuts O.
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
                Pada modul ulasan ini, Anda akan memadukan pola vertikal <b>sw</b>, <b>ws</b>, <b>lo</b>, <b>ol</b>, serta kata-kata pendek seperti <b>wol</b>, <b>low</b>, <b>sow</b>, <b>ola</b>, dan <b>wajo</b>. Kunci kecepatan dan akurasi adalah menjaga kedua jari manis memantul kembali ke Home Row setelah menekan tuts atas.
              </p>
            </div>
          </div>

          {/* Interactive Guided Review Warmup */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Keyboard className="h-4 w-4" />
                  <span>Pemanasan Ulasan Interaktif: Latihan Alur S ⬍ W & L ⬍ O</span>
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">s w s w _</kbd>
                  <span className="text-xs font-sans font-semibold">Tangan Kiri (S ⬍ W)</span>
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">l o l o _</kbd>
                  <span className="text-xs font-sans font-semibold">Tangan Kanan (L ⬍ O)</span>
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">s w o l _</kbd>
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
                      ? ['s', 'w', 's', 'w', ' ']
                      : phase === 1
                      ? ['l', 'o', 'l', 'o', ' ']
                      : ['s', 'w', 'o', 'l', ' ']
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
