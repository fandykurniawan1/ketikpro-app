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
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface BNPracticeGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

// Curated Indonesian words focusing on B and N combined with mastered alphabet keys
const WORD_SHOWCASE = [
  { word: 'buku', meaning: 'Sumber ilmu pengetahuan dan jendela dunia' },
  { word: 'nusa', meaning: 'Tanah air kepulauan nusantara yang indah' },
  { word: 'bina', meaning: 'Membangun potensi generasi unggul berprestasi' },
  { word: 'benih', meaning: 'Awal mula pertumbuhan tanaman subur berfaedah' },
  { word: 'bunga', meaning: 'Puspa elok penyejuk pandangan di taman asri' },
  { word: 'kebun', meaning: 'Lahan hijau produktif penghasil buah segar' },
  { word: 'bulan', meaning: 'Penerang malam gemerlap di langit sunyi' },
  { word: 'tenang', meaning: 'Kondisi tenteram penuh kedamaian dan fokus' },
  { word: 'bangun', meaning: 'Bangkit bersemangat menyambut hari baru' },
  { word: 'benar', meaning: 'Sesuai kenyataan, tepat, jujur, dan terarah' },
];

// 4 Interactive Warm-up Target Phrases for B & N practice
const WARMUP_WORDS = ['bina bangsa ', 'bawa buku ', 'nanas manis ', 'kebun bunga '];

export const BNPracticeGuide: React.FC<BNPracticeGuideProps> = ({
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
    'Ketik frasa pertama: "bina bangsa " (latih kombinasi B telunjuk kiri dan N telunjuk kanan).'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWordIndex(0);
    setCharIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Ketik frasa pertama: "bina bangsa " (latih kombinasi B telunjuk kiri dan N telunjuk kanan).'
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
              'Luar biasa! Semua 4 frasa pemanasan B & N berhasil diketik dengan lancar. Seluruh 26 huruf alfabet siap dipraktikkan!'
            );

            try {
              confetti({
                particleCount: 80,
                spread: 75,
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
          const displayChar = nextTarget === ' ' ? 'Spasi' : nextTarget!.toUpperCase();
          const fingerHint =
            nextTarget === 'b'
              ? 'telunjuk kiri (Bottom Row serong kanan dari jangkar F)'
              : nextTarget === 'n'
              ? 'telunjuk kanan (Bottom Row serong kiri dari jangkar J)'
              : nextTarget === 'a'
              ? 'kelingking kiri (Home Row jangkar A)'
              : nextTarget === 'i'
              ? 'jari tengah kanan (Top Row naik dari K)'
              : nextTarget === 'g'
              ? 'telunjuk kiri (Home Row geser dari F)'
              : nextTarget === 's'
              ? 'jari manis kiri (Home Row jangkar S)'
              : nextTarget === 'w'
              ? 'jari manis kiri (Top Row naik dari S)'
              : nextTarget === 'u'
              ? 'telunjuk kanan (Top Row naik dari J)'
              : nextTarget === 'k'
              ? 'jari tengah kanan (Home Row jangkar K)'
              : nextTarget === 'm'
              ? 'telunjuk kanan (Bottom Row lurus turun dari J)'
              : nextTarget === 'e'
              ? 'jari tengah kiri (Top Row naik dari D)'
              : 'jari yang sesuai dan kembalikan ke jangkar';
          setFeedbackMsg(`Bagus! Lanjut ketuk tuts [${displayChar}] (${fingerHint}).`);
        }
      } else {
        triggerErrorSound();
        const displayChar = targetChar === ' ' ? 'Spasi' : targetChar!.toUpperCase();
        setFeedbackMsg(
          `Karakter yang ditunggu adalah [${displayChar}]. Perhatikan koordinasi telunjuk kiri (B) dan telunjuk kanan (N).`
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
                Kelancaran Kata & Kalimat · 26 Alfabet Lengkap
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Praktik Kata & Kalimat Tuts B dan N: Integrasi Alfabet Penuh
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
          {/* Milestone Banner: Complete Alphabet Mastery */}
          <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent p-4 sm:p-5 text-left flex items-start gap-3.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <Award className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Tonggak Sejarah Mengetik: 26 Huruf Alfabet Lengkap Dikuasai!
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Selamat! Dengan hadirnya tuts <b>B</b> dan <b>N</b>, Anda kini telah menaklukkan seluruh 26 huruf alfabet (A–Z) pada baris beranda (Home Row), baris atas (Top Row), dan baris bawah (Bottom Row). Latihan ini mengasah integrasi kata dan kalimat utuh bahasa Indonesia dengan ritme yang alami.
              </p>
            </div>
          </div>

          {/* Word Showcase Grid: Highlighting B, N, Home Row, and Top Row */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="h-4 w-4 text-primary" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Kosakata Pilihan Menggunakan Tuts B, N, Serta Seluruh Huruf yang Telah Dikuasai:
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
                      const isBN = char === 'b' || char === 'n';
                      return (
                        <span
                          key={i}
                          className={
                            isBN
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
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Teknik Emas: Jangkauan Serong Tengah & Refleks Membal Telunjuk</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <Compass className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <b className="text-foreground">Refleks Membal ke Jangkar Bertonjolan (F & J):</b>
                  <p className="mt-0.5 leading-relaxed">
                    Tuts <b>B</b> (telunjuk kiri serong kanan bawah) dan <b>N</b> (telunjuk kanan serong kiri bawah) berada di baris bawah tengah. Segera setelah tombol disentuh ringan, biarkan jari membal kembali ke tuts jangkar <b>F</b> dan <b>J</b> yang memiliki tonjolan taktil.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <b className="text-foreground">Pergelangan Mengambang Sejajar (Floating Wrists):</b>
                  <p className="mt-0.5 leading-relaxed">
                    Jangan menekan pergelangan tangan ke meja saat menjangkau bagian tengah bawah. Jaga telapak tangan tetap mengambang santai agar sendi telunjuk dapat menjangkau <b>B</b> dan <b>N</b> dengan luwes tanpa memelintir tangan.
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
                  <span>Pemanasan Ketukan 4 Frasa Latihan (Tuts B & N)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Latih koordinasi kedua telunjuk pada kata bermakna langsung di keyboard fisik Anda:
                </p>
              </div>

              {isCompleted ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Pemanasan Selesai!
                  </span>
                  <button
                    onClick={handleResetWarmup}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors p-1"
                    title="Ulangi Pemanasan"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Ulangi</span>
                  </button>
                </div>
              ) : (
                <span className="text-xs font-mono font-bold text-muted-foreground">
                  Frasa {wordIndex + 1} dari {WARMUP_WORDS.length}
                </span>
              )}
            </div>

            {/* Interactive Target Display */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/30 rounded-2xl p-4 sm:p-5 border border-border/60">
              <div className="flex flex-wrap items-center gap-2">
                {WARMUP_WORDS.map((w, wIdx) => {
                  const isCurrent = wIdx === wordIndex;
                  const isPast = wIdx < wordIndex || isCompleted;

                  return (
                    <div
                      key={wIdx}
                      className={`flex items-center font-mono text-base sm:text-lg px-3 py-1.5 rounded-xl border transition-all ${
                        isCurrent && !isCompleted
                          ? 'border-primary bg-primary/10 shadow-xs'
                          : isPast
                          ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 opacity-90'
                          : 'border-border/60 bg-card text-muted-foreground opacity-50'
                      }`}
                    >
                      {w.split('').map((c, cIdx) => {
                        const isTarget = isCurrent && cIdx === charIndex && !isCompleted;
                        const isDone = isPast || (isCurrent && cIdx < charIndex);
                        const isCharBN = c === 'b' || c === 'n';

                        return (
                          <span
                            key={cIdx}
                            className={`relative px-0.5 font-bold ${
                              isTarget
                                ? 'text-primary underline underline-offset-4 decoration-2 animate-pulse bg-primary/20 rounded-xs'
                                : isDone
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isCharBN
                                ? 'text-foreground font-black'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {c === ' ' ? '␣' : c}
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Realtime Key Feedback Pill */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-muted-foreground font-semibold">Tuts Ditekan:</span>
                <span className="grid h-8 min-w-8 px-2 place-items-center rounded-lg border border-border bg-card font-mono text-xs font-bold text-foreground shadow-2xs">
                  {lastKeyPressed === ' ' ? 'Spasi' : (lastKeyPressed?.toUpperCase() ?? '—')}
                </span>
              </div>
            </div>

            {/* Dynamic Interactive Guidance Message */}
            <div className="flex items-start gap-2.5 rounded-xl bg-card border border-border/80 p-3 text-xs shadow-2xs">
              <ArrowRight className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-muted-foreground leading-relaxed">
                {feedbackMsg}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
