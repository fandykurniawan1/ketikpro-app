import React, { useState, useEffect, useCallback } from 'react';
import {
  Timer,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Sparkles,
  BookOpen,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface ZSlashPracticeGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

// Curated Indonesian words and terms with Z and Slash (/), using only mastered keys
const WORD_SHOWCASE = [
  { word: 'ya/tidak', meaning: 'Pilihan opsi biner yang tegas' },
  { word: 'kopi/teh', meaning: 'Pilihan hidangan minuman hangat' },
  { word: 'pagi/sore', meaning: 'Waktu beraktivitas harian' },
  { word: 'putra/putri', meaning: 'Generasi penerus harapan bangsa' },
  { word: 'zat cair', meaning: 'Wujud materi mengalir seperti air' },
  { word: 'gizi cukup', meaning: 'Asupan nutrisi tubuh seimbang' },
  { word: 'ijazah resmi', meaning: 'Tanda kelulusan sah berbobot' },
  { word: 'ziarah suci', meaning: 'Perjalanan refleksi dan doa' },
  { word: 'plaza megah', meaning: 'Gedung perbelanjaan terkemuka' },
  { word: 'zamrud', meaning: 'Batu permata hijau khatulistiwa' },
];

// 4 Interactive Warm-up Target Phrases for Z & Slash practice
const WARMUP_WORDS = ['ya/tidak ', 'pagi/sore ', 'zat cair ', 'gizi cukup '];

export const ZSlashPracticeGuide: React.FC<ZSlashPracticeGuideProps> = ({
  lessonId,
  lessonTitle,
  isOpen = true,
  onToggleOpen,
  onWarmupComplete,
}) => {
  const [wordIndex, setWordIndex] = useState<number>(0);
  const [charIndex, setCharIndex] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Ketik frasa pertama: "ya/tidak " (perhatikan garis miring menempel tanpa spasi).'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWordIndex(0);
    setCharIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Ketik frasa pertama: "ya/tidak " (perhatikan garis miring menempel tanpa spasi).'
    );
  }, []);

  // Keyboard listener for interactive practice warmup
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing) return;

      const key = e.key.toLowerCase();
      setLastKeyPressed(key);

      const targetWord = WARMUP_WORDS[wordIndex];
      if (!targetWord) return;

      const targetChar = targetWord[charIndex];
      const isSpaceExpected = targetChar === ' ';
      const isSpacePressed = key === ' ' || key === 'spacebar';
      const isMatch = isSpaceExpected ? isSpacePressed : key === targetChar;

      if (isMatch) {
        e.preventDefault();
        triggerKeySound();
        const nextChar = charIndex + 1;

        if (nextChar >= targetWord.length) {
          // Phrase completed
          const nextWord = wordIndex + 1;
          if (nextWord >= WARMUP_WORDS.length) {
            // All warmup phrases completed
            triggerSuccessSound();
            setIsCompleted(true);
            setFeedbackMsg(
              'Luar biasa! Semua 4 frasa pemanasan Z & garis miring (/) berhasil diketik dengan lancar. Anda siap untuk sesi pengetikan penuh!'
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
            setWordIndex(nextWord);
            setCharIndex(0);
            const followingWord = WARMUP_WORDS[nextWord];
            const cleanDisplay = followingWord?.trim();
            setFeedbackMsg(
              `Hebat! Frasa "${targetWord.trim()}" tuntas. Selanjutnya ketik: "${cleanDisplay} ".`
            );
          }
        } else {
          setCharIndex(nextChar);
          const nextTarget = targetWord[nextChar];
          const displayChar = nextTarget === ' ' ? 'Spasi' : nextTarget === '/' ? 'Garis Miring (/)' : nextTarget!.toUpperCase();
          const fingerHint =
            nextTarget === 'z'
              ? 'jari kelingking kiri (Bottom Row tekuk turun dari A)'
              : nextTarget === '/'
              ? 'jari kelingking kanan (Bottom Row tekuk turun dari ;)'
              : nextTarget === 'a'
              ? 'kelingking kiri (Home Row jangkar A)'
              : nextTarget === 'y'
              ? 'telunjuk kanan (Top Row jangkau serong dari J)'
              : nextTarget === 't'
              ? 'telunjuk kiri (Top Row serong dari F)'
              : nextTarget === 'i'
              ? 'jari tengah kanan (Top Row naik dari K)'
              : nextTarget === 'd'
              ? 'jari tengah kiri (Home Row jangkar D)'
              : nextTarget === 'k'
              ? 'jari tengah kanan (Home Row jangkar K)'
              : nextTarget === 'p'
              ? 'kelingking kanan (Top Row naik dari ;)'
              : nextTarget === 'g'
              ? 'telunjuk kiri (Home Row geser dari F)'
              : nextTarget === 's'
              ? 'jari manis kiri (Home Row jangkar S)'
              : nextTarget === 'o'
              ? 'jari manis kanan (Top Row naik dari L)'
              : nextTarget === 'r'
              ? 'telunjuk kiri (Top Row naik dari F)'
              : nextTarget === 'e'
              ? 'jari tengah kiri (Top Row naik dari D)'
              : nextTarget === 'c'
              ? 'jari tengah kiri (Bottom Row turun dari D)'
              : nextTarget === 'u'
              ? 'telunjuk kanan (Top Row naik dari J)'
              : 'jari yang sesuai dan kembalikan ke jangkar';
          setFeedbackMsg(`Bagus! Lanjut ketuk tuts [${displayChar}] (${fingerHint}).`);
        }
      } else {
        triggerErrorSound();
        const displayChar = targetChar === ' ' ? 'Spasi' : targetChar === '/' ? 'Garis Miring (/)' : targetChar!.toUpperCase();
        setFeedbackMsg(
          `Karakter yang ditunggu adalah [${displayChar}]. Perhatikan koordinasi kelingking kiri (Z) dan kanan (/).`
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, wordIndex, charIndex, isCompleted, triggerKeySound, triggerErrorSound, triggerSuccessSound, onWarmupComplete]);

  return (
    <div className="rounded-3xl border border-primary/30 bg-gradient-to-b from-card via-card/95 to-primary/5 shadow-card overflow-hidden transition-all duration-300">
      {/* Header Bar with Accordion Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Timer className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.2 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                Latihan Kelancaran Kata & Pilihan · Bottom Row
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Kelancaran Kata & Garis Miring: Memori Otot Jari Kelingking
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Latihan' : 'Buka Panduan Latihan Praktik'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Word Showcase Grid: Highlighting Z, Slash, Home Row, and Top Row */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="h-4 w-4 text-primary" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Kosakata & Pasangan Alternatif Menggunakan Tuts Z, Garis Miring (/), Home Row & Baris Atas:
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {WORD_SHOWCASE.map((item) => (
                <div
                  key={item.word}
                  className="rounded-xl border border-border bg-card p-3 shadow-2xs text-left hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center gap-0.5 font-mono font-black text-sm text-foreground">
                    {item.word.split('').map((char, i) => {
                      const isZSlash = char === 'z' || char === '/';
                      return (
                        <span
                          key={i}
                          className={
                            isZSlash
                              ? 'text-primary bg-primary/15 px-1 rounded-sm'
                              : 'text-foreground'
                          }
                        >
                          {char}
                        </span>
                      );
                    })}
                  </div>
                  <span className="block text-[11px] text-muted-foreground mt-1 line-clamp-1">
                    {item.meaning}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Golden Technique Card */}
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              <Sparkles className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <span>Teknik Emas: Mengetik Garis Miring (/) & Independensi Kelingking</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <Compass className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <b className="text-foreground">Aturan Pasangan Garis Miring Tanpa Spasi:</b>
                  <p className="mt-0.5 leading-relaxed">
                    Dalam pasangan kata alternatif seperti <code>ya/tidak</code> atau <code>kopi/teh</code>, simbol <b>garis miring (/) menempel langsung</b> tanpa spasi di antara kedua kata. Spasi diketik setelah kata kedua tuntas.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <b className="text-foreground">Refleks Berlabuh Kelingking:</b>
                  <p className="mt-0.5 leading-relaxed">
                    Kelingking kiri dan kanan adalah jari terluar. Jangan biarkan pergelangan tangan terangkat; segera setelah mengetuk tuts <b>Z</b> atau <b>/</b>, kembalikan bantalan jari ke tuts jangkar <b>A</b> dan <b>;</b>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Guided Warmup Component */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Keyboard className="h-4 w-4" />
                  <span>Pemanasan Ketukan 4 Frasa Latihan (Z & Garis Miring)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Latih koordinasi kelingking pada kata bermakna dan pasangan alternatif langsung di keyboard fisik Anda:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Pemanasan Praktik Tuntas!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Frasa {wordIndex + 1} dari {WARMUP_WORDS.length}
                </span>
              )}
            </div>

            {/* Word Progress Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              {WARMUP_WORDS.map((word, wIdx) => {
                const isWordDone = isCompleted || wIdx < wordIndex;
                const isWordCurrent = !isCompleted && wIdx === wordIndex;

                return (
                  <div
                    key={wIdx}
                    className={`rounded-xl border p-3 transition-all ${
                      isWordDone
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : isWordCurrent
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                        : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase">Frasa {wIdx + 1}</span>
                      {isWordDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : isWordCurrent ? (
                        <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                      ) : null}
                    </div>

                    <div className="mt-1 font-mono font-black text-xs flex items-center gap-0.5 flex-wrap">
                      {word.split('').map((char, cIdx) => {
                        const isCharDone = isWordDone || (isWordCurrent && cIdx < charIndex);
                        const isCharCurrent = isWordCurrent && cIdx === charIndex;

                        return (
                          <span
                            key={cIdx}
                            className={`px-0.5 py-0.2 rounded transition-all ${
                              isCharDone
                                ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                                : isCharCurrent
                                ? 'bg-primary text-primary-foreground font-black animate-pulse'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {char === ' ' ? '␣' : char}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Interactive Feedback Display */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs font-bold text-foreground">Status Pemanasan:</span>
                  {lastKeyPressed && (
                    <span className="font-mono text-[11px] text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                      Tombol ditekan: [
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

          {/* Quick Start Action Button when completed */}
          {isCompleted && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-left animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                <div>
                  <h5 className="text-xs font-bold text-foreground">
                    Pemanasan Praktik Selesai! Siap Mengetik Teks Penuh.
                  </h5>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lanjutkan ke sesi pengetikan di bawah untuk mengasah kecepatan dan akurasi mengetik tuts Z dan pilihan garis miring (/).
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (onWarmupComplete) onWarmupComplete();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:opacity-90 transition-opacity shrink-0"
              >
                <span>Mulai Mengetik Teks Praktik</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
