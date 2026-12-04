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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface WOPracticeGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

// Curated Indonesian words formed exclusively with W, O, E, I, R, U, and Home Row keys (A, S, D, F, G, H, J, K, L, ;)
const WORD_SHOWCASE = [
  { word: 'sawo', meaning: 'Buah manis berkulit cokelat khas Indonesia' },
  { word: 'sawah', meaning: 'Hamparan lahan padi berundak yang hijau' },
  { word: 'jiwa', meaning: 'Ruh batin dan semangat hidup manusia' },
  { word: 'sewa', meaning: 'Memakai sesuatu dengan membayar uang' },
  { word: 'walau', meaning: 'Meskipun atau kendatipun' },
  { word: 'roda', meaning: 'Benda bulat berporos yang berputar lancar' },
  { word: 'solo', meaning: 'Mandiri atau nama kota budaya di Jawa Tengah' },
  { word: 'kado', meaning: 'Hadiah istimewa tanda kasih terkasih' },
  { word: 'sekolah', meaning: 'Tempat menuntut ilmu dan berkawan' },
  { word: 'radio', meaning: 'Media transmisi siaran suara berita dan musik' },
];

// 4 Interactive Warm-up Target Words for progressive muscle memory and ring finger dissociation
const WARMUP_WORDS = ['sawo ', 'roda ', 'jiwa ', 'sekolah '];

export const WOPracticeGuide: React.FC<WOPracticeGuideProps> = ({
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
    'Ketik kata pertama: "sawo " (tekan tuts S, A, W, O, lalu Spasi).'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWordIndex(0);
    setCharIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg('Ketik kata pertama: "sawo " (tekan tuts S, A, W, O, lalu Spasi).');
  }, []);

  // Keyboard handler for interactive word warmup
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
          // Word completed
          const nextWord = wordIndex + 1;
          if (nextWord >= WARMUP_WORDS.length) {
            // All warmup words completed
            triggerSuccessSound();
            setIsCompleted(true);
            setFeedbackMsg(
              'Luar biasa! Semua 4 kata pemanasan W & O berhasil diketik dengan sempurna. Jari manis Anda siap untuk sesi pengetikan teks penuh!'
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
              `Hebat! Kata "${targetWord.trim()}" tuntas. Selanjutnya ketik: "${cleanDisplay} ".`
            );
          }
        } else {
          setCharIndex(nextChar);
          const nextTarget = targetWord[nextChar];
          const displayChar = nextTarget === ' ' ? 'Spasi' : nextTarget!.toUpperCase();
          const fingerHint =
            nextTarget === 'w'
              ? 'jari manis kiri (Top Row naik dari S)'
              : nextTarget === 'o'
              ? 'jari manis kanan (Top Row naik dari L)'
              : nextTarget === 's'
              ? 'jari manis kiri (Home Row jangkar S)'
              : nextTarget === 'l'
              ? 'jari manis kanan (Home Row jangkar L)'
              : nextTarget === 'e'
              ? 'jari tengah kiri (Top Row naik dari D)'
              : nextTarget === 'i'
              ? 'jari tengah kanan (Top Row naik dari K)'
              : nextTarget === 'r'
              ? 'jari telunjuk kiri (Top Row naik dari F)'
              : nextTarget === 'u'
              ? 'jari telunjuk kanan (Top Row naik dari J)'
              : nextTarget === 'a'
              ? 'kelingking kiri (Home Row)'
              : nextTarget === 'd'
              ? 'jari tengah kiri (Home Row)'
              : nextTarget === 'k'
              ? 'jari tengah kanan (Home Row)'
              : nextTarget === 'h'
              ? 'jari telunjuk kanan (ke tengah H)'
              : nextTarget === 'j'
              ? 'jari telunjuk kanan (Home Row)'
              : 'ibu jari';
          setFeedbackMsg(`Bagus! Lanjut ketuk tuts [${displayChar}] menggunakan ${fingerHint}.`);
        }
      } else {
        triggerErrorSound();
        const displayChar = targetChar === ' ' ? 'Spasi' : targetChar!.toUpperCase();
        setFeedbackMsg(
          `Karakter yang ditunggu adalah [${displayChar}]. Perhatikan jangkauan jari manis dan posisi tuts.`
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
                Latihan Kelancaran Kata · Top Row
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Kelancaran Kata Tuts W & O: Penggabungan Jari Manis dengan Home Row
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan Latihan' : 'Buka Panduan Latihan Kata'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Word Showcase Grid: Highlighting Top Row (W/O), vowels, and Home Row synergy */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="h-4 w-4 text-primary" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Kosakata Indonesia Menggunakan Tuts W, O, Vokal Atas & Home Row:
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
                      const isWO = char === 'w' || char === 'o';
                      const isOtherTop = char === 'e' || char === 'i' || char === 'r' || char === 'u';
                      return (
                        <span
                          key={i}
                          className={
                            isWO
                              ? 'text-primary bg-primary/15 px-1 rounded-sm'
                              : isOtherTop
                              ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 px-0.5 rounded-sm'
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
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3 text-left">
            <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                Disosiasi Jari Manis: Kelenturan Mandiri Tanpa Menyeret Kelingking
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Jari manis kiri (<b>W</b>) dan kanan (<b>O</b>) berbagi tendon dengan jari kelingking dan jari tengah. Saat mengetik kata seperti <b>sawo</b>, <b>jiwa</b>, dan <b>sekolah</b>, jangan memaksakan pergelangan tangan berbelok ke luar. Jaga tangan tetap stabil melayang, lalu biarkan jari manis melangkah naik menekan tuts atas dan segera kembali berlabuh di jangkar <b>S</b> dan <b>L</b>.
              </p>
            </div>
          </div>

          {/* Interactive Word Warmup Container */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 text-left space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Keyboard className="h-4 w-4" />
                  <span>Pemanasan Kata Interaktif (4 Kata Uji Kelancaran Tuts W & O)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Ketik 4 kata berikut huruf demi huruf langsung di keyboard fisik Anda:
                </p>
              </div>

              {isCompleted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Pemanasan Kata Selesai!</span>
                </div>
              ) : (
                <span className="text-xs font-mono font-semibold text-muted-foreground self-start sm:self-auto">
                  Kata {wordIndex + 1} dari {WARMUP_WORDS.length}
                </span>
              )}
            </div>

            {/* Word Progress Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {WARMUP_WORDS.map((w, idx) => {
                const isPast = idx < wordIndex;
                const isCurrent = idx === wordIndex && !isCompleted;
                const cleanWord = w.trim();

                return (
                  <div
                    key={w}
                    className={`rounded-xl border p-3 transition-all ${
                      isPast || isCompleted
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : isCurrent
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 text-foreground'
                        : 'border-border bg-muted/30 text-muted-foreground opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase">Kata {idx + 1}</span>
                      {isPast || isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : isCurrent ? (
                        <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                      ) : null}
                    </div>

                    <div className="mt-1 font-mono font-bold text-base flex items-center gap-0.5">
                      {cleanWord.split('').map((char, cIdx) => {
                        const isCharDone = isPast || (isCurrent && cIdx < charIndex) || isCompleted;
                        const isCharActive = isCurrent && cIdx === charIndex;
                        return (
                          <span
                            key={cIdx}
                            className={`px-1 py-0.5 rounded transition-all ${
                              isCharDone
                                ? 'text-emerald-600 dark:text-emerald-400 font-black'
                                : isCharActive
                                ? 'bg-primary text-primary-foreground font-black animate-bounce'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {char}
                          </span>
                        );
                      })}
                      <span
                        className={`text-xs ml-0.5 ${
                          isPast || (isCurrent && charIndex >= cleanWord.length) || isCompleted
                            ? 'text-emerald-500 font-bold'
                            : isCurrent && charIndex === cleanWord.length
                            ? 'bg-primary text-primary-foreground px-1 rounded animate-pulse'
                            : 'text-muted-foreground/40'
                        }`}
                      >
                        ␣
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Instruction Feedback Box */}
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
                  title="Ulangi Pemanasan Kata"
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
