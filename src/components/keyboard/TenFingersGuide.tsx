import React, { useState, useEffect, useCallback } from 'react';
import {
  Hand,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Sparkles,
  Compass,
  ShieldCheck,
  Award,
  Layers,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSound } from '@/hooks/useSound';

interface TenFingersGuideProps {
  lessonId?: string;
  lessonTitle: string;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onWarmupComplete?: () => void;
}

interface FingerZone {
  id: number;
  name: string;
  hand: 'left' | 'right';
  homeKey: string;
  hasBump?: boolean;
  assignedKeys: string[];
  color: string;
  badgeBg: string;
  badgeText: string;
  role: string;
}

const FINGER_ZONES: FingerZone[] = [
  // Tangan Kiri
  {
    id: 0,
    name: 'Kelingking Kiri',
    hand: 'left',
    homeKey: 'A',
    assignedKeys: ['1', 'Q', 'A', 'Z', 'Tab', 'Caps', 'Shift'],
    color: 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-500/20',
    badgeText: 'text-rose-700 dark:text-rose-300',
    role: 'Tepi kiri luar & tombol pengubah (Shift/Tab)',
  },
  {
    id: 1,
    name: 'Manis Kiri',
    hand: 'left',
    homeKey: 'S',
    assignedKeys: ['2', 'W', 'S', 'X'],
    color: 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-500/20',
    badgeText: 'text-amber-700 dark:text-amber-300',
    role: 'Kolom kedua kiri: tuts 2, W, S, X',
  },
  {
    id: 2,
    name: 'Tengah Kiri',
    hand: 'left',
    homeKey: 'D',
    assignedKeys: ['3', 'E', 'D', 'C'],
    color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-500/20',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    role: 'Kolom ketiga kiri: tuts 3, E, D, C',
  },
  {
    id: 3,
    name: 'Telunjuk Kiri',
    hand: 'left',
    homeKey: 'F',
    hasBump: true,
    assignedKeys: ['4', '5', 'R', 'T', 'F', 'G', 'V', 'B'],
    color: 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400',
    badgeBg: 'bg-blue-500/20',
    badgeText: 'text-blue-700 dark:text-blue-300',
    role: 'Poros tengah kiri dengan jangkar bertonjolan F',
  },
  {
    id: 4,
    name: 'Ibu Jari (Kedua Tangan)',
    hand: 'left',
    homeKey: 'Spasi',
    assignedKeys: ['Spasi'],
    color: 'border-violet-500/40 bg-violet-500/10 text-violet-600 dark:text-violet-400',
    badgeBg: 'bg-violet-500/20',
    badgeText: 'text-violet-700 dark:text-violet-300',
    role: 'Bilah tombol Spasi pemisah kata',
  },
  // Tangan Kanan
  {
    id: 5,
    name: 'Telunjuk Kanan',
    hand: 'right',
    homeKey: 'J',
    hasBump: true,
    assignedKeys: ['6', '7', 'Y', 'U', 'H', 'J', 'N', 'M'],
    color: 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400',
    badgeBg: 'bg-blue-500/20',
    badgeText: 'text-blue-700 dark:text-blue-300',
    role: 'Poros tengah kanan dengan jangkar bertonjolan J',
  },
  {
    id: 6,
    name: 'Tengah Kanan',
    hand: 'right',
    homeKey: 'K',
    assignedKeys: ['8', 'I', 'K', ','],
    color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-500/20',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    role: 'Kolom ketiga kanan: tuts 8, I, K, koma (,)',
  },
  {
    id: 7,
    name: 'Manis Kanan',
    hand: 'right',
    homeKey: 'L',
    assignedKeys: ['9', 'O', 'L', '.'],
    color: 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-500/20',
    badgeText: 'text-amber-700 dark:text-amber-300',
    role: 'Kolom kedua kanan: tuts 9, O, L, titik (.)',
  },
  {
    id: 8,
    name: 'Kelingking Kanan',
    hand: 'right',
    homeKey: ';',
    assignedKeys: ['0', 'P', ';', '/', 'Enter', 'Shift'],
    color: 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-500/20',
    badgeText: 'text-rose-700 dark:text-rose-300',
    role: 'Tepi kanan luar, simbol, dan tombol Enter',
  },
];

// 4 Interactive Warm-up Target Sequences testing all ten fingers
const WARMUP_WORDS = ['asdf ', 'jkl; ', 'rfv ujm ', 'fakta juri '];

export const TenFingersGuide: React.FC<TenFingersGuideProps> = ({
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
  const [activeTab, setActiveTab] = useState<'all' | 'left' | 'right'>('all');
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    'Tahap 1: Latih "Left Hand Roll" (A S D F Spasi). Mulai dengan mengetuk tuts A menggunakan kelingking kiri.'
  );

  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const handleResetWarmup = useCallback(() => {
    setWordIndex(0);
    setCharIndex(0);
    setIsCompleted(false);
    setLastKeyPressed(null);
    setFeedbackMsg(
      'Tahap 1: Latih "Left Hand Roll" (A S D F Spasi). Mulai dengan mengetuk tuts A menggunakan kelingking kiri.'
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
              'Luar biasa! Koordinasi seluruh 10 jari berhasil dikalibrasi dengan sempurna. Anda siap untuk sesi latihan penuh!'
            );

            try {
              confetti({
                particleCount: 85,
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
            const phaseTitle =
              nextWord === 1
                ? 'Tahap 2: Latih "Right Hand Roll" (J K L ; Spasi)'
                : nextWord === 2
                ? 'Tahap 3: Latih "3-Row Vertical Reach" (R F V U J M Spasi)'
                : 'Tahap 4: Latih "Full Ten Fingers Word Flow" (F A K T A  J U R I Spasi)';
            setFeedbackMsg(`Hebat! ${phaseTitle}. Mulai dengan ketuk: "${cleanDisplay}".`);
          }
        } else {
          setCharIndex(nextChar);
          const nextTarget = targetWord[nextChar];
          const displayChar = nextTarget === ' ' ? 'Spasi' : nextTarget!.toUpperCase();
          const fingerHint =
            nextTarget === 'a'
              ? 'kelingking kiri (Home Row jangkar A)'
              : nextTarget === 's'
              ? 'jari manis kiri (Home Row jangkar S)'
              : nextTarget === 'd'
              ? 'jari tengah kiri (Home Row jangkar D)'
              : nextTarget === 'f'
              ? 'telunjuk kiri (Home Row jangkar bertonjolan F)'
              : nextTarget === 'j'
              ? 'telunjuk kanan (Home Row jangkar bertonjolan J)'
              : nextTarget === 'k'
              ? 'jari tengah kanan (Home Row jangkar K)'
              : nextTarget === 'l'
              ? 'jari manis kanan (Home Row jangkar L)'
              : nextTarget === ';'
              ? 'kelingking kanan (Home Row jangkar ;)'
              : nextTarget === 'r'
              ? 'telunjuk kiri (Top Row naik dari F)'
              : nextTarget === 'v'
              ? 'telunjuk kiri (Bottom Row turun dari F)'
              : nextTarget === 'u'
              ? 'telunjuk kanan (Top Row naik dari J)'
              : nextTarget === 'm'
              ? 'telunjuk kanan (Bottom Row turun dari J)'
              : nextTarget === 't'
              ? 'telunjuk kiri (Top Row serong dari F)'
              : nextTarget === 'i'
              ? 'jari tengah kanan (Top Row naik dari K)'
              : 'ibu jari kanan/kiri pada bilah Spasi';
          setFeedbackMsg(`Bagus! Lanjut ketuk tuts [${displayChar}] (${fingerHint}).`);
        }
      } else {
        triggerErrorSound();
        const displayChar = targetChar === ' ' ? 'Spasi' : targetChar!.toUpperCase();
        setFeedbackMsg(
          `Karakter yang ditunggu adalah [${displayChar}]. Pastikan jari menekan tuts yang tepat sesuai pembagian wilayah 10 jari.`
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, wordIndex, charIndex, isCompleted, triggerKeySound, triggerErrorSound, triggerSuccessSound, onWarmupComplete]);

  const filteredZones =
    activeTab === 'all'
      ? FINGER_ZONES
      : FINGER_ZONES.filter((z) => z.hand === activeTab || z.id === 4);

  return (
    <div className="rounded-3xl border border-primary/30 bg-gradient-to-b from-card via-card/95 to-primary/5 shadow-card overflow-hidden transition-all duration-300">
      {/* Header Bar with Accordion Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Hand className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 border border-blue-500/30 px-2 py-0.2 text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Integrasi 10 Jari · Pembuka Level 4
              </span>
              <span className="font-mono text-xs font-bold text-foreground">
                {lessonId ? `Pelajaran ${lessonId} · ` : ''}{lessonTitle}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight mt-0.5">
              Panduan Sepuluh Jari: Pembagian Wilayah Kerja & Harmoni Koordinasi
            </h3>
          </div>
        </div>

        {onToggleOpen && (
          <button
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors self-start sm:self-center shadow-xs"
          >
            <span>{isOpen ? 'Sembunyikan Panduan 10 Jari' : 'Buka Panduan 10 Jari'}</span>
            {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Expandable Content Area */}
      {isOpen && (
        <div className="p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
          {/* Milestone Banner */}
          <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-r from-blue-500/10 via-blue-500/5 to-transparent p-4 sm:p-5 text-left flex items-start gap-3.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30">
              <Award className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-300">
                  Transisi ke Touch Typing Sejati: Mengetik Sepuluh Jari Mandiri
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Anda telah menaklukkan seluruh tuts alfabet di Home Row, Top Row, dan Bottom Row. Mulai modul 89 ini, kita mengintegrasikan <b>seluruh sepuluh jari</b> secara serempak. Setiap jari memiliki zona kekuasaan masing-masing; tidak ada tuts yang dibajak oleh jari lain.
              </p>
            </div>
          </div>

          {/* Interactive Finger Zones Explorer */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Peta Wilayah Kerja Sepuluh Jari (Color-coded Finger Territories):
                </h4>
              </div>

              {/* Tab Filter */}
              <div className="flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border/60">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors ${
                    activeTab === 'all'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Semua (10 Jari)
                </button>
                <button
                  onClick={() => setActiveTab('left')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors ${
                    activeTab === 'left'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Tangan Kiri
                </button>
                <button
                  onClick={() => setActiveTab('right')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors ${
                    activeTab === 'right'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Tangan Kanan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {filteredZones.map((zone) => (
                <div
                  key={zone.id}
                  className={`rounded-2xl border p-3.5 text-left transition-all hover:scale-[1.01] ${zone.color}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      {zone.name}
                      {zone.hasBump && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.2 text-[9px] font-extrabold text-amber-700 dark:text-amber-300">
                          Jangkar Tonjolan
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-card/80 border border-border/60 text-foreground">
                      Posisi: {zone.homeKey}
                    </span>
                  </div>

                  <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-1 mb-2">
                    {zone.role}
                  </p>

                  <div className="flex flex-wrap gap-1">
                    {zone.assignedKeys.map((k) => (
                      <span
                        key={k}
                        className={`inline-block font-mono text-[10px] font-black px-1.5 py-0.5 rounded-md border border-border/40 bg-card/70 text-foreground`}
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Three Golden Ten-Finger Rules */}
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="h-4 w-4" />
              <span>3 Aturan Emas Menggunakan Sepuluh Jari (Ten Fingers Golden Rules)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="flex items-start gap-2.5 text-xs text-muted-foreground bg-card/60 p-3 rounded-xl border border-border/50">
                <Compass className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <b className="text-foreground">1. Posisi Jangkar F & J:</b>
                  <p className="mt-0.5 leading-relaxed">
                    Kedua telunjuk berlabuh di tuts bertonjolan <b>F</b> dan <b>J</b>. Jari boleh menjangkau ke baris atas atau bawah, namun harus selalu segera membal kembali ke posisi jangkar.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-muted-foreground bg-card/60 p-3 rounded-xl border border-border/50">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <b className="text-foreground">2. Disiplin Wilayah Tugas:</b>
                  <p className="mt-0.5 leading-relaxed">
                    Setiap tuts memiliki jari pemiliknya masing-masing. Jangan biarkan jari telunjuk mengambil alih tugas jari tengah atau jari manis meski terasa lebih mudah di awal.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-muted-foreground bg-card/60 p-3 rounded-xl border border-border/50">
                <Hand className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <b className="text-foreground">3. Pergelangan Mengambang:</b>
                  <p className="mt-0.5 leading-relaxed">
                    Posisikan pergelangan tangan lurus mengambang santai di atas keyboard seperti pemain piano. Jangan menekan telapak tangan ke meja agar jari memiliki kelenturan pegas alami.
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
                  <span>Pemanasan Ketukan 4 Rangkaian Harmoni Sepuluh Jari</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Latih koordinasi gerakan seluruh jari langsung pada keyboard fisik Anda secara bertahap:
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
                  Rangkaian {wordIndex + 1} dari {WARMUP_WORDS.length}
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

                        return (
                          <span
                            key={cIdx}
                            className={`relative px-0.5 font-bold ${
                              isTarget
                                ? 'text-primary underline underline-offset-4 decoration-2 animate-pulse bg-primary/20 rounded-xs'
                                : isDone
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-foreground'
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
