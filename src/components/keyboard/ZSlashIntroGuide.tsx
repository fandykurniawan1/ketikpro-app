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
  Compass,
  Hand,
  Check,
  ArrowDown,
  Layers,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface ZSlashIntroGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

export const ZSlashIntroGuide: React.FC<ZSlashIntroGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  // Step 0: Reach Z with left pinky finger (downward from anchor A)
  // Step 1: Reach slash (/) with right pinky finger (downward from anchor ;)
  // Step 2: Rhythmic alternating pattern: ['z', ' ', '/', ' ', 'z', '/', ' ']
  // Step 3: Completed
  const [warmupStep, setWarmupStep] = useState<number>(0);
  const [subStepIndex, setSubStepIndex] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Langkah 1: Turunkan jari kelingking kiri dari tuts jangkar A ke baris bawah untuk menekan tuts Z.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWarmupStep(0);
    setSubStepIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Langkah 1: Turunkan jari kelingking kiri dari tuts jangkar A ke baris bawah untuk menekan tuts Z.'
    );
  }, []);

  // Keyboard listener specifically for the interactive Z & Slash warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      // Step 0: Expect 'z' (left pinky finger downward reach from A)
      if (warmupStep === 0) {
        if (key === 'z') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(1);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Sempurna! Jari kelingking kiri telah merasakan tuts Z di baris bawah dan segera kembali ke jangkar A. Langkah 2: Turunkan jari kelingking kanan dari tuts jangkar titik koma (;) ke baris bawah untuk menekan tuts garis miring (/).'
          );
        } else if (key === 'a') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar A di baris beranda. Tekuk jari kelingking kiri Anda turun satu baris ke bawah untuk menekan tuts Z.'
          );
        } else if (key === 'q') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts Q (baris atas dari A). Untuk tuts Z, tekuk jari kelingking kiri turun satu baris ke baris bawah.'
          );
        } else if (['s', 'd', 'f', 'x', 'c'].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan jari manis (S), tengah (D), dan telunjuk (F) di Home Row. Hanya jari kelingking kiri yang melangkah ke tuts Z.'
          );
        }
      }
      // Step 1: Expect '/' (right pinky finger downward reach from ;)
      else if (warmupStep === 1) {
        if (key === '/') {
          e.preventDefault();
          triggerKeySound();
          setWarmupStep(2);
          setSubStepIndex(0);
          setFeedbackMsg(
            'Luar biasa! Jari kelingking kanan sukses mengunci tuts garis miring (/) di baris bawah. Langkah 3: Latih ritme jangkau & kembali dengan pola "z [spasi] / [spasi] z / [spasi]". Mulai dengan menekan tuts Z.'
          );
        } else if (key === ';') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu adalah tuts jangkar titik koma (;) di baris beranda. Tekuk jari kelingking kanan Anda turun satu baris ke bawah untuk menekan garis miring (/).'
          );
        } else if (key === 'p') {
          triggerErrorSound();
          setFeedbackMsg(
            'Itu tuts P (baris atas dari ;). Untuk garis miring (/), tekuk jari kelingking kanan turun satu baris ke baris bawah.'
          );
        } else if (['j', 'k', 'l', '.', ','].includes(key)) {
          triggerErrorSound();
          setFeedbackMsg(
            'Pertahankan telunjuk (J), tengah (K), dan manis (L) di Home Row. Hanya jari kelingking kanan yang turun menekan tuts garis miring (/).'
          );
        }
      }
      // Step 2: Rhythmic reach & return combination: ['z', ' ', '/', ' ', 'z', '/', ' ']
      else if (warmupStep === 2) {
        const targetSequence = ['z', ' ', '/', ' ', 'z', '/', ' '];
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
              'Hebat sekali! Memori otot untuk tuts Z dan garis miring (/) di ujung baris bawah beserta refleks kembali ke jangkar A & ; telah terbentuk kokoh. Anda siap mengetik teks latihan utama!'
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
            setSubStepIndex(next);
            const nextKey = targetSequence[next];
            const nextDisplay = nextKey === ' ' ? 'Spasi' : nextKey === '/' ? 'Garis Miring (/)' : nextKey!.toUpperCase();
            const fingerHint =
              nextKey === 'z'
                ? 'jari kelingking kiri (turun ke bawah dari A)'
                : nextKey === '/'
                ? 'jari kelingking kanan (turun ke bawah dari ;)'
                : 'ibu jari (pastikan jari kelingking kembali ke jangkar A dan ;)';
            setFeedbackMsg(`Bagus! Lanjut ketuk [${nextDisplay}] menggunakan ${fingerHint}.`);
          }
        } else {
          triggerErrorSound();
          const expectedDisplay = currentExpected === ' ' ? 'Spasi' : currentExpected === '/' ? 'Garis Miring (/)' : currentExpected!.toUpperCase();
          setFeedbackMsg(
            `Ketukan berikutnya adalah [${expectedDisplay}]. Perhatikan koordinasi jari kelingking kiri/kanan dan kembalikan ke posisi jangkar A dan ;.`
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
                Level 3 · Bottom Row Intro
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Alur Perkenalan Tombol Z & Garis Miring (Jari Kelingking Kiri & Kanan — Jangkau Bawah & Kembali)
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Z & /' : 'Buka Panduan Z & /'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Level 3 Bottom Row Concept Banner */}
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 sm:p-5 flex items-start gap-3.5 text-left shadow-xs">
            <Layers className="h-6 w-6 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Ujung Terluar Baris Bawah: Jari Kelingking Kiri (Z) & Kanan (/)
              </h4>
              <p className="text-xs text-rose-950/80 dark:text-rose-200/90 leading-relaxed">
                Tuts <b>Z</b> dan tanda <b>garis miring (/)</b> berada di posisi paling tepi baris bawah. Tombol <b>Z</b> dijangkau oleh kelingking kiri turun dari jangkar <b>A</b>, dan simbol <b>garis miring (/)</b> dijangkau oleh kelingking kanan turun dari jangkar <b>titik koma (;)</b>.
              </p>
            </div>
          </div>

          {/* Main Key Cards: Left Pinky (Z) and Right Pinky (/) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Pinky - Key Z */}
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-rose-700 dark:text-rose-300 uppercase">
                Tangan Kiri · Jari 0 (Kelingking)
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap Z with Pillar and Downward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-0)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      A <ArrowDown className="h-3 w-3 inline mx-0.5 text-primary" />
                    </span>
                    <div
                      data-active={warmupStep === 0 || (warmupStep === 2 && ['z', ' ', '/', ' ', 'z', '/', ' '][subStepIndex] === 'z') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                      style={{ ['--finger' as string]: 'var(--finger-0)' }}
                    >
                      <span>Z</span>
                      {warmupStep > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                    Kelingking Kiri
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-rose-500" />
                    <span>Jari Kelingking Kiri (Turun ke Bawah)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Huruf Z
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak tepat satu baris di bawah tuts jangkar <b>A</b>. Tekuk kelingking kiri turun untuk mengetuk tuts <b>Z</b>, lalu <b>segera kembalikan</b> bantalan jari berlabuh ke tuts <b>A</b> di baris beranda.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-rose-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Kelingking adalah jari terpendek. Jaga agar siku dan pergelangan tangan tidak melintir ke luar; tekuk kelingking secara alami dan kembalikan ke A.
                </span>
              </div>
            </div>

            {/* Right Pinky - Key Slash (/) */}
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-xl bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold text-rose-700 dark:text-rose-300 uppercase">
                Tangan Kanan · Jari 8 (Kelingking)
              </div>

              <div className="flex items-start gap-3.5">
                {/* Visual KeyCap Slash with Pillar and Downward Reach Arrow */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className="finger-pillar w-8 h-12 rounded-t-full"
                    style={{ ['--finger' as string]: 'var(--finger-8)' }}
                  />
                  <div className="flex items-center gap-1.5">
                    <div
                      data-active={warmupStep === 1 || (warmupStep === 2 && ['z', ' ', '/', ' ', 'z', '/', ' '][subStepIndex] === '/') ? 'true' : undefined}
                      className="key-cap relative flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-xl font-black shadow-md border-2 border-rose-500/60 bg-card text-rose-600 dark:text-rose-400"
                      style={{ ['--finger' as string]: 'var(--finger-8)' }}
                    >
                      <span>/</span>
                      {warmupStep > 1 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold text-muted-foreground flex items-center">
                      <ArrowDown className="h-3 w-3 inline mx-0.5 text-primary" /> ;
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                    Kelingking Kanan
                  </span>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Hand className="h-3.5 w-3.5 text-rose-500" />
                    <span>Jari Kelingking Kanan (Turun ke Bawah)</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-foreground">
                    Tombol Garis Miring (/)
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Terletak tepat satu baris di bawah tuts jangkar titik koma <b>;</b>. Tekuk kelingking kanan turun untuk mengetuk garis miring <b>/</b>, lalu <b>segera kembalikan</b> bantalan jari ke posisi berlabuh di tuts <b>;</b>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-background/60 p-2.5 text-left text-[11px] text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-rose-500 shrink-0" />
                <span>
                  <b>Tips Ergonomi:</b> Jaga agar jari telunjuk kanan tetap merasakan tonjolan tuts J agar tangan kanan tidak kehilangan posisi jangkar saat kelingking turun.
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
                  <span>Pemanasan Interaktif: Tekuk & Sentuh Tuts Z dan /</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lakukan pemanasan bertahap langsung menggunakan keyboard fisik Anda untuk mengunci memori otot kelingking:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Memori Otot Z & / Terbentuk!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Langkah {warmupStep + 1} dari 3
                </span>
              )}
            </div>

            {/* Step Pills Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Step 1: Reach Z */}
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
                <div className="mt-1 font-mono font-bold text-sm">
                  Tekan Tuts [Z]
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  Kelingking Kiri (A ⬇ Z)
                </span>
              </div>

              {/* Step 2: Reach Slash */}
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
                <div className="mt-1 font-mono font-bold text-sm">
                  Tekan Tuts [/]
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  Kelingking Kanan (; ⬇ /)
                </span>
              </div>

              {/* Step 3: Rhythmic Combination */}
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
                <div className="mt-1 font-mono font-bold text-xs flex items-center gap-1 flex-wrap">
                  {['z', ' ', '/', ' ', 'z', '/', ' '].map((char, idx) => {
                    const isPassed = warmupStep > 2 || (warmupStep === 2 && idx < subStepIndex);
                    const isCurrent = warmupStep === 2 && idx === subStepIndex;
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
                  Ritme Alternasi Z & /
                </span>
              </div>
            </div>

            {/* Live Interactive Feedback Display */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs font-bold text-foreground">Instruksi Langsung:</span>
                  {lastKeyPressed && (
                    <span className="font-mono text-[11px] text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                      Tombol terdeteksi: [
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

          {/* Golden Reach Rule for Pinky Keys */}
          <div className="rounded-2xl border border-border/80 bg-muted/10 p-4 sm:p-5 text-left space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
              <Compass className="h-4 w-4 text-primary" />
              <span>Prinsip Utama: Jangkau & Kembali (*Reach and Return*)</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Jari kelingking tidak boleh menetap di baris bawah. Segera setelah jari menekan tuts <b>Z</b> atau <b>garis miring (/)</b>, jari harus langsung melenting kembali berlabuh di tuts jangkar <b>A</b> dan <b>;</b>. Ini menjaga kecepatan, ketepatan, dan mencegah kelelahan otot kelingking.
            </p>
          </div>

          {/* Quick Start Tip Button when warmup completed */}
          {isCompleted && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-left animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                <div>
                  <h5 className="text-xs font-bold text-foreground">
                    Pemanasan Selesai! Tuts Z & / Telah Terkunci.
                  </h5>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lanjutkan ke latihan pengetikan utama di bawah untuk melatih variasi ritme tuts Z dan garis miring (/).
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (onWarmupComplete) onWarmupComplete();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:opacity-90 transition-opacity shrink-0"
              >
                <span>Mulai Mengetik Teks Modul</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
