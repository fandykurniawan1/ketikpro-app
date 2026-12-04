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

interface RUReviewGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const RUReviewGuide: React.FC<RUReviewGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Phase 0: Left hand vertical bounce ['f', 'r', 'f', 'r', ' ']
  // Phase 1: Right hand vertical bounce ['j', 'u', 'j', 'u', ' ']
  // Phase 2: Cross-hand 4-key roll ['f', 'r', 'u', 'j', ' ']
  // Phase 3: Completed
  const [phase, setPhase] = useState<number>(0);
  const [subStep, setSubStep] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih jalur vertikal telunjuk kiri. Mulai dengan menekan tuts jangkar F.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setPhase(0);
    setSubStep(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih jalur vertikal telunjuk kiri. Mulai dengan menekan tuts jangkar F.'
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

      // Phase 0: Left hand vertical bounce ['f', 'r', 'f', 'r', ' ']
      if (phase === 0) {
        const targetSeq = ['f', 'r', 'f', 'r', ' '];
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
              'Bagus sekali! Refleks pantulan tangan kiri (F ⬍ R) terbentuk mantap. Tahap 2: Latih jalur vertikal telunjuk kanan. Tekan tuts jangkar J.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'r'
                ? 'naikkan telunjuk kiri ke tuts R'
                : nextKey === 'f'
                ? 'kembalikan telunjuk kiri ke jangkar F'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Bagus! Lanjut ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['a', 's', 'd'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari A, S, dan D tetap di baris beranda. Hanya telunjuk kiri yang bergerak di antara tuts F dan R.'
            );
          } else if (['j', 'u', 'k', 'l', ';'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kiri. Fokuskan pada tuts jangkar F dan tuts atas R.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur F ⬍ R.`);
          }
        }
      }
      // Phase 1: Right hand vertical bounce ['j', 'u', 'j', 'u', ' ']
      else if (phase === 1) {
        const targetSeq = ['j', 'u', 'j', 'u', ' '];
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
              'Hebat! Jalur tangan kanan (J ⬍ U) sudah sangat luwes. Tahap 3: Alirkan kombinasi empat tuts F ➔ R ➔ U ➔ J. Tekan tuts F.'
            );
          } else {
            setSubStep(next);
            const nextKey = targetSeq[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const actionText =
              nextKey === 'u'
                ? 'naikkan telunjuk kanan ke tuts U'
                : nextKey === 'j'
                ? 'kembalikan telunjuk kanan ke jangkar J'
                : 'tekan Spasi dengan ibu jari';
            setFeedbackMsg(`Tepat! Sekarang ${actionText} [${nextDisplay}].`);
          }
        } else {
          triggerErrorSound();
          if (['k', 'l', ';'].includes(key)) {
            setFeedbackMsg(
              'Pertahankan jari K, L, dan ; tetap di baris beranda. Hanya telunjuk kanan yang bergerak di antara tuts J dan U.'
            );
          } else if (['f', 'r', 'a', 's', 'd'].includes(key)) {
            setFeedbackMsg(
              'Saat ini giliran tangan kanan. Fokuskan pada tuts jangkar J dan tuts atas U.'
            );
          } else {
            const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
            setFeedbackMsg(`Tombol yang diharapkan adalah [${expDisplay}]. Perhatikan jalur J ⬍ U.`);
          }
        }
      }
      // Phase 2: Cross-hand 4-key roll ['f', 'r', 'u', 'j', ' ']
      else if (phase === 2) {
        const targetSeq = ['f', 'r', 'u', 'j', ' '];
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
              'Luar biasa! Koordinasi vertikal dan horizontal antara F, R, U, dan J kini telah menyatu alami. Anda siap menaklukkan teks review!'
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
              nextKey === 'r'
                ? 'telunjuk kiri naik ke R'
                : nextKey === 'u'
                ? 'telunjuk kanan naik ke U'
                : nextKey === 'j'
                ? 'telunjuk kanan berlabuh ke J'
                : 'ibu jari tekan Spasi';
            setFeedbackMsg(`Sempurna! Lanjutkan: [${nextDisplay}] (${actionText}).`);
          }
        } else {
          triggerErrorSound();
          const expDisplay = currentTarget === ' ' ? 'Spasi' : currentTarget!.toUpperCase();
          setFeedbackMsg(
            `Kombinasi aktif adalah F ➔ R ➔ U ➔ J. Tombol berikutnya: [${expDisplay}].`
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
              Pemantapan Jalur Vertikal Telunjuk: F ⬍ R (Kiri) & J ⬍ U (Kanan)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Ulasan' : 'Buka Panduan Ulasan R & U'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Main Comparison Cards: Left Hand (F ⬍ R) and Right Hand (J ⬍ U) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Hand Vertical Track (F ⬍ R) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kiri · Telunjuk (Jari 3)
              </div>

              <div className="flex items-start gap-4">
                {/* Vertical KeyStack: R on top, F on bottom with double arrow */}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  {/* Top Key: R */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-primary/60 bg-card text-primary"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  >
                    <span>R</span>
                  </div>

                  {/* Vertical Connection Arrow */}
                  <div className="flex items-center justify-center py-0.5 text-primary animate-pulse">
                    <ArrowUpDown className="h-4 w-4" />
                  </div>

                  {/* Bottom Key: F (Tactile Bump) */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-foreground/30 bg-muted/40 text-foreground"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  >
                    <span>F</span>
                    <span className="absolute bottom-1 h-1 w-3 rounded-full bg-foreground/60" />
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Vertikal Telunjuk Kiri: F ⬍ R</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Refleks Pantulan Telunjuk Kiri
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tuts <b>F</b> adalah rumah jangkar, sedangkan <b>R</b> adalah tuts atas langsungnya. Biasakan jari telunjuk Anda bergerak seperti pegas: tekan R lalu segera berlabuh kembali merasakan tonjolan pada tuts F.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Kunci Akurasi:</b> Jangan biarkan telunjuk kiri tertinggal mengambang di baris atas setelah menekan R.
                </span>
              </div>
            </div>

            {/* Right Hand Vertical Track (J ⬍ U) */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase">
                Tangan Kanan · Telunjuk (Jari 5)
              </div>

              <div className="flex items-start gap-4">
                {/* Vertical KeyStack: U on top, J on bottom with double arrow */}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  {/* Top Key: U */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-primary/60 bg-card text-primary"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  >
                    <span>U</span>
                  </div>

                  {/* Vertical Connection Arrow */}
                  <div className="flex items-center justify-center py-0.5 text-primary animate-pulse">
                    <ArrowUpDown className="h-4 w-4" />
                  </div>

                  {/* Bottom Key: J (Tactile Bump) */}
                  <div
                    className="key-cap relative flex h-11 w-11 items-center justify-center rounded-xl font-mono text-lg font-black shadow-sm border-2 border-foreground/30 bg-muted/40 text-foreground"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  >
                    <span>J</span>
                    <span className="absolute bottom-1 h-1 w-3 rounded-full bg-foreground/60" />
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-amber-500" />
                    <span>Jalur Vertikal Telunjuk Kanan: J ⬍ U</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Refleks Pantulan Telunjuk Kanan
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tuts <b>J</b> adalah rumah jangkar, sedangkan <b>U</b> adalah tuts atas langsungnya. Latih telunjuk kanan agar secara otomatis turun kembali berlabuh ke tonjolan taktil tuts J setiap kali selesai menekan tuts U.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  <b>Kunci Akurasi:</b> Pastikan jari K, L, dan ; tetap santai dan tidak ikut bergeser saat telunjuk kanan naik ke U.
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
                Pada modul ulasan ini, Anda akan memadukan pasangan kata dan suku kata seperti <b>fr</b>, <b>rf</b>, <b>ju</b>, <b>uj</b>, serta <b>fur</b> dan <b>ruj</b>. Keberhasilan mengetik cepat di modul ini bergantung pada seberapa luwes telunjuk Anda memantul kembali ke posisi berlabuh di Home Row.
              </p>
            </div>
          </div>

          {/* Interactive Guided Review Warmup */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Keyboard className="h-4 w-4" />
                  <span>Pemanasan Ulasan Interaktif: Latihan Alur F ⬍ R & J ⬍ U</span>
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">f r f r _</kbd>
                  <span className="text-xs font-sans font-semibold">Tangan Kiri (F ⬍ R)</span>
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">j u j u _</kbd>
                  <span className="text-xs font-sans font-semibold">Tangan Kanan (J ⬍ U)</span>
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
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">f r u j _</kbd>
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
                      ? ['f', 'r', 'f', 'r', ' ']
                      : phase === 1
                      ? ['j', 'u', 'j', 'u', ' ']
                      : ['f', 'r', 'u', 'j', ' ']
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
                    Tertekan: <kbd className="px-1.5 py-0.5 bg-muted rounded border">{lastKeyPressed.toUpperCase()}</kbd>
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
