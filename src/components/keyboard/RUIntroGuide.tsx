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
  Anchor,
  Compass,
  Hand,
  Check,
  ArrowUp,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface RUIntroGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const RUIntroGuide: React.FC<RUIntroGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Step 0: Reach R with left index finger (from anchor F)
  // Step 1: Reach U with right index finger (from anchor J)
  // Step 2: Rhythmic alternating pattern: ['r', ' ', 'u', ' ', 'r', 'u', ' ']
  // Step 3: Completed
  const [warmupStep, setWarmupStep] = useState<number>(0);
  const [subStepIndex, setSubStepIndex] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Langkah 1: Naikkan jari telunjuk kiri dari tuts jangkar F ke atas untuk menekan tuts R.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWarmupStep(0);
    setSubStepIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Langkah 1: Naikkan jari telunjuk kiri dari tuts jangkar F ke atas untuk menekan tuts R.'
    );
  }, []);

  // Keyboard listener specifically for the interactive R & U warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      // Step 0: Expect 'r' (left index reach upward)
      if (warmupStep === 0) {
        if (key === 'r') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(1);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Sempurna! Telunjuk kiri telah merasakan tuts R di baris atas dan segera kembali ke jangkar F. Langkah 2: Naikkan telunjuk kanan dari tuts jangkar J ke atas untuk menekan tuts U.'
          );
        } else if (key === 'f') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar F di baris beranda. Dorong jari telunjuk kiri Anda satu baris lurus ke atas untuk menekan tuts R.'
          );
        } else if (key === 'e' || key === 't' || key === 'd' || key === 's' || key === 'a') {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan jari kelingking, manis, dan tengah di A-S-D. Hanya telunjuk kiri yang naik dari F ke tombol R.'
          );
        }
      }
      // Step 1: Expect 'u' (right index reach upward)
      else if (warmupStep === 1) {
        if (key === 'u') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(2);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Luar biasa! Telunjuk kanan mantap di tuts U baris atas. Langkah 3: Latih ritme jangkau & kembali dengan pola "r [spasi] u [spasi] r u [spasi]". Mulai dengan menekan tuts R.'
          );
        } else if (key === 'j') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar J di baris beranda. Dorong jari telunjuk kanan Anda satu baris lurus ke atas untuk menekan tuts U.'
          );
        } else if (key === 'y' || key === 'i' || key === 'k' || key === 'l' || key === ';') {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan jari tengah, manis, dan kelingking di K-L-;. Hanya telunjuk kanan yang naik dari J ke tombol U.'
          );
        }
      }
      // Step 2: Rhythmic reach & return combination: ['r', ' ', 'u', ' ', 'r', 'u', ' ']
      else if (warmupStep === 2) {
        const targetSequence = ['r', ' ', 'u', ' ', 'r', 'u', ' '];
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
              'Hebat sekali! Memori otot untuk tuts R dan U beserta refleks kembali ke jangkar F & J telah terbentuk kokoh. Anda siap mengetik teks latihan Top Row!'
            );

            try {
              confetti({
                particleCount: 70,
                spread: 70,
                origin: { y: 0.6 },
              });
            } catch {
              // Ignore if canvas is not available
            }

            if (onWarmupComplete) {
              onWarmupComplete();
            }
          } else {
            setSubStepIndex(next);
            const nextKey = targetSequence[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey!.toUpperCase();
            const fingerHint =
              nextKey === 'r'
                ? 'telunjuk kiri (naik ke atas)'
                : nextKey === 'u'
                ? 'telunjuk kanan (naik ke atas)'
                : 'ibu jari (pastikan telunjuk kembali ke jangkar F/J)';
            setFeedbackMsg(`Bagus! Lanjut ketuk [${nextDisplay}] menggunakan ${fingerHint}.`);
          }
        } else {
          triggerErrorSound();
          const expectedDisplay = currentExpected === ' ' ? 'Spasi' : currentExpected!.toUpperCase();
          setFeedbackMsg(
            `Ketukan berikutnya adalah [${expectedDisplay}]. Perhatikan koordinasi jari telunjuk dan kembalikan ke posisi berlabuh.`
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
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/30 px-2 py-0.2 text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                Pengenalan Tuts Baru · Top Row
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Alur Perkenalan Tombol R & U (Telunjuk Kiri & Kanan — Jangkau Atas & Kembali)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan R & U' : 'Buka Panduan R & U'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Main Key Cards: Left Index (R) and Right Index (U) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Index - Key R */}
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-rose-700 dark:text-rose-300 uppercase">
                Tangan Kiri · Jari 3
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap R with Pillar and Upward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-3)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      F <ArrowUp className="h-3 w-3 inline mx-0.5 text-primary" />
                    </span>
                    <div
                      data-active={warmupStep === 0 || (warmupStep === 2 && ['r', ' ', 'u', ' ', 'r', 'u', ' '][subStepIndex] === 'r') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                      style={{ ['--finger' as string]: 'var(--finger-3)' }}
                    >
                      <span>R</span>
                      {warmupStep > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                    Telunjuk Kiri
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-rose-500" />
                    <span>Jari Telunjuk Kiri (Naik ke Atas)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf R
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak tepat satu baris di atas tuts jangkar <b>F</b>. Gerakkan jari telunjuk kiri lurus naik untuk mengetuk tuts R, lalu <b>segera kembalikan</b> bantalan jari berlabuh ke tonjolan taktil <b>F</b>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-rose-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Jangan mengangkat seluruh pergelangan tangan. Cukup panjangkan ruas jari telunjuk ke atas sementara jari A, S, dan D tetap berada di baris beranda.
                </span>
              </div>
            </div>

            {/* Right Index - Key U */}
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-rose-700 dark:text-rose-300 uppercase">
                Tangan Kanan · Jari 5
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap U with Pillar and Upward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-5)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <div
                      data-active={warmupStep === 1 || (warmupStep === 2 && ['r', ' ', 'u', ' ', 'r', 'u', ' '][subStepIndex] === 'u') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                      style={{ ['--finger' as string]: 'var(--finger-5)' }}
                    >
                      <span>U</span>
                      {warmupStep > 1 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      <ArrowUp className="h-3 w-3 inline mx-0.5 text-primary" /> J
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                    Telunjuk Kanan
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-rose-500" />
                    <span>Jari Telunjuk Kanan (Naik ke Atas)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf U
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak tepat satu baris di atas tuts jangkar <b>J</b>. Gerakkan jari telunjuk kanan lurus naik untuk mengetuk tuts U, lalu <b>segera kembalikan</b> bantalan jari berlabuh ke tonjolan taktil <b>J</b>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-rose-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Pertahankan jari K, L, dan ; tetap rileks berlabuh di posisinya agar keseimbangan tangan kanan terjaga dan akurasi tetap maksimal.
                </span>
              </div>
            </div>
          </div>

          {/* Golden Rule of Top Row Banner */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3 text-left">
            <Anchor className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                Aturan Emas Baris Atas: "Jangkau & Segera Pulang ke Rumah"
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Home Row (A S D F — J K L ;) adalah fondasi berlabuh Anda. Saat mengetik tuts R dan U di baris atas, perlakukan seperti tamasya singkat: telunjuk bergerak lincah menekan tuts atas, lalu dalam hitungan milidetik langsung kembali ke titik jangkar bertonjolan F dan J.
              </p>
            </div>
          </div>

          {/* Interactive Guided Warmup Component */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Keyboard className="h-4 w-4" />
                  <span>Uji Coba Sentuhan Interaktif: Jangkau Atas & Kembali (Reach & Return)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan 3 langkah berikut langsung di keyboard fisik Anda sebelum mengetik teks latihan:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Pemanasan R & U Selesai!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Langkah {warmupStep + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Key R */}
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
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">R</kbd>
                  <span className="text-xs font-sans font-semibold">Telunjuk Kiri (F ⬆ R)</span>
                </div>
              </div>

              {/* Step 2: Key U */}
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
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">U</kbd>
                  <span className="text-xs font-sans font-semibold">Telunjuk Kanan (J ⬆ U)</span>
                </div>
              </div>

              {/* Step 3: Alternating & Space */}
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
                <div className="mt-1 font-mono font-bold text-sm flex items-center gap-2">
                  <kbd className="rounded bg-card px-2 py-0.5 border border-border shadow-2xs">r _ u _ r u _</kbd>
                  <span className="text-xs font-sans font-semibold">Ritme Bergantian</span>
                </div>
              </div>
            </div>

            {/* Interactive Progress Display or Completion Box */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-xs font-bold text-foreground">
                    Petunjuk Langkah Aktif:
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-foreground/90 font-medium leading-relaxed">
                  {feedbackMsg}
                </p>

                {/* Sub-step sequence preview for step 2 */}
                {warmupStep === 2 && (
                  <div className="pt-2 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-semibold text-muted-foreground mr-1">Urutan:</span>
                    {['r', ' ', 'u', ' ', 'r', 'u', ' '].map((item, idx) => {
                      const isPast = idx < subStepIndex;
                      const isCurrent = idx === subStepIndex;
                      const display = item === ' ' ? '␣' : item.toUpperCase();

                      return (
                        <span
                          key={idx}
                          className={`font-mono text-xs px-2 py-0.5 rounded-md font-bold transition-all ${
                            isPast
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                              : isCurrent
                              ? 'bg-primary text-primary-foreground shadow-xs animate-bounce scale-105'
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
                  title="Ulangi Pemanasan R & U"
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
