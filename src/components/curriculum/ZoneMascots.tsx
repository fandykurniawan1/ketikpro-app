import React from 'react';
import { Sparkles } from 'lucide-react';
import type { LevelZoneTheme } from '@/core/engine/curriculumViewHelpers';
import { computeStaggerDelayMs, useScrollReveal } from '@/hooks/useScrollReveal';
import { ClickSparkBurst } from '@/components/curriculum/ClickSparkBurst';

export const COMPANION_ENCOURAGEMENTS = [
  'Yuk, sedikit lagi!',
  'Jari telunjuk siap!',
  'Keren banget!',
  'Pasti bisa, ayo!',
  'Fokus & semangat!',
];

export interface ZoneMascotSpec {
  id: string;
  zoneId: 'meadow' | 'sky' | 'beach' | 'space';
  name: string;
  side: 'left' | 'right';
  topPct: number;
  phrases: string[];
}

export const ZONE_MASCOT_SPECS: ZoneMascotSpec[] = [
  // Level 1: Home Row — Zona Taman Hijau
  {
    id: 'meadow-bunny',
    zoneId: 'meadow',
    name: 'Kelinci Pastel',
    side: 'left',
    topPct: 24,
    phrases: ['Hop! Mulai dari F & J!', 'Yuk, jari rileks!', 'Kelinci dukung kamu!'],
  },
  {
    id: 'meadow-squirrel',
    zoneId: 'meadow',
    name: 'Tupai Ceria',
    side: 'right',
    topPct: 52,
    phrases: ['Jangan intip keyboard ya!', 'Pelan tapi tepat!', 'Hebat banget!'],
  },
  {
    id: 'meadow-butterfly',
    zoneId: 'meadow',
    name: 'Kupu-kupu Mini',
    side: 'left',
    topPct: 78,
    phrases: ['Terbang raih bintang!', 'Home Row makin jago!', 'Lanjut ke misi berikut!'],
  },
  // Level 2: Top Row — Zona Langit Awan
  {
    id: 'sky-owl',
    zoneId: 'sky',
    name: 'Burung Hantu Pintar',
    side: 'right',
    topPct: 25,
    phrases: ['Hoo-hoo! Baris atas seru!', 'Jangkau R & U pelan-pelan!', 'Kamu cerdas sekali!'],
  },
  {
    id: 'sky-cloud',
    zoneId: 'sky',
    name: 'Awan Tersenyum',
    side: 'left',
    topPct: 53,
    phrases: ['Jari ringan seperti awan!', 'Tetap tenang & fokus!', 'Keren banget!'],
  },
  {
    id: 'sky-balloon',
    zoneId: 'sky',
    name: 'Balon Udara Ceria',
    side: 'right',
    topPct: 80,
    phrases: ['Naik tinggi bersama XP!', 'Hampir puncak Top Row!', 'Mantap jiwa!'],
  },
  // Level 3: Bottom Row — Zona Pantai Cerah
  {
    id: 'beach-crab',
    zoneId: 'beach',
    name: 'Kepiting Kecil Lucu',
    side: 'left',
    topPct: 26,
    phrases: ['Klik-klak! Jari bawah siap!', 'Coba tombol C, V, M!', 'Semangat di pantai!'],
  },
  {
    id: 'beach-turtle',
    zoneId: 'beach',
    name: 'Penyu Mini',
    side: 'right',
    topPct: 55,
    phrases: ['Pelan-pelan asal tepat!', 'Ombak membawa ceria!', 'Akurasimu keren!'],
  },
  {
    id: 'beach-starfish',
    zoneId: 'beach',
    name: 'Bintang Laut Tersenyum',
    side: 'left',
    topPct: 82,
    phrases: ['Raih 3 bintang emas!', 'Kamu juara ketik!', 'Sedikit lagi tuntas!'],
  },
  // Level 4: Kombinasi Seluruh Huruf — Zona Angkasa Berbintang
  {
    id: 'space-astronaut',
    zoneId: 'space',
    name: 'Astronaut Mungil',
    side: 'left',
    topPct: 26,
    phrases: ['3.. 2.. 1.. Meluncur!', '10 jari tanpa melihat!', 'Luar biasa keren!'],
  },
  {
    id: 'space-alien',
    zoneId: 'space',
    name: 'Alien Pastel Ramah',
    side: 'right',
    topPct: 54,
    phrases: ['Beep-boop! Kamu jago!', 'Ayo taklukkan galaksi!', 'Sempurna sekali!'],
  },
  {
    id: 'space-rocket',
    zoneId: 'space',
    name: 'Roket Mini Ceria',
    side: 'left',
    topPct: 81,
    phrases: ['Wushh! WPM makin ngebut!', 'Menuju Garis Finis!', 'Master 10 Jari!'],
  },
];

function renderZoneMascotArtwork(id: string, isReacting: boolean): React.ReactNode {
  switch (id) {
    case 'meadow-bunny':
      return (
        <svg viewBox="0 0 84 86" className="h-16 w-16 sm:h-18 sm:w-18 drop-shadow-sm" aria-hidden="true">
          {/* Hill mound */}
          <path d="M6,80 Q42,50 78,80 Z" fill="#86efac" stroke="#22c55e" strokeWidth="2" />
          {/* Ears */}
          <ellipse cx="32" cy="22" rx="6.5" ry="16" transform="rotate(-10 32 22)" fill="#fce7f3" stroke="#f472b6" strokeWidth="2" />
          <ellipse cx="52" cy="22" rx="6.5" ry="16" transform="rotate(10 52 22)" fill="#fce7f3" stroke="#f472b6" strokeWidth="2" />
          <ellipse cx="32" cy="23" rx="3" ry="10" transform="rotate(-10 32 23)" fill="#fbcfe8" />
          <ellipse cx="52" cy="23" rx="3" ry="10" transform="rotate(10 52 23)" fill="#fbcfe8" />
          {/* Bunny head */}
          <ellipse cx="42" cy="48" rx="18" ry="15" fill="#fff1f2" stroke="#f472b6" strokeWidth="2" />
          <g className="animate-mascot-blink">
            <circle cx="35" cy="46" r="2.5" fill="#1e293b" />
            <circle cx="49" cy="46" r="2.5" fill="#1e293b" />
          </g>
          <ellipse cx="29" cy="51" rx="3" ry="1.8" fill="#fda4af" />
          <ellipse cx="55" cy="51" rx="3" ry="1.8" fill="#fda4af" />
          <polygon points="40,49 44,49 42,52" fill="#fb7185" />
          <path d="M38 54 Q42 57 46 54" fill="none" stroke="#be185d" strokeWidth="1.8" strokeLinecap="round" />
          {/* Paws peeking over hill */}
          <ellipse cx="31" cy="64" rx="5" ry="4" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.8" />
          <ellipse cx="53" cy="64" rx="5" ry="4" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.8" />
        </svg>
      );

    case 'meadow-squirrel':
      return (
        <svg viewBox="0 0 86 84" className="h-16 w-16 sm:h-18 sm:w-18 drop-shadow-sm" aria-hidden="true">
          {/* Fluffy curly tail */}
          <path d="M54,66 C78,62 80,22 58,24 C47,25 48,44 55,48" fill="#fb923c" stroke="#c2410c" strokeWidth="2.2" strokeLinecap="round" />
          {/* Body & Head */}
          <ellipse cx="38" cy="56" rx="14" ry="15" fill="#fdba74" stroke="#c2410c" strokeWidth="2" />
          <ellipse cx="38" cy="58" rx="8" ry="10" fill="#ffedd5" />
          <circle cx="38" cy="36" r="14" fill="#fdba74" stroke="#c2410c" strokeWidth="2" />
          <polygon points="27,26 29,14 35,23" fill="#fb923c" stroke="#c2410c" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="49,26 47,14 41,23" fill="#fb923c" stroke="#c2410c" strokeWidth="2" strokeLinejoin="round" />
          <g className="animate-mascot-blink">
            <circle cx="33" cy="35" r="2.3" fill="#1e293b" />
            <circle cx="43" cy="35" r="2.3" fill="#1e293b" />
          </g>
          <path d="M35 41 Q38 44 41 41" fill="none" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
          {/* Little acorn */}
          <ellipse cx="26" cy="56" rx="5" ry="6" fill="#d97706" stroke="#78350f" strokeWidth="1.6" />
          <path d="M21,53 Q26,47 31,53 Z" fill="#92400e" />
        </svg>
      );

    case 'meadow-butterfly':
      return (
        <svg viewBox="0 0 80 72" className="h-14 w-16 drop-shadow-sm" aria-hidden="true">
          <ellipse cx="25" cy="28" rx="16" ry="13" fill="#f9a8d4" stroke="#db2777" strokeWidth="2" />
          <ellipse cx="55" cy="28" rx="16" ry="13" fill="#f9a8d4" stroke="#db2777" strokeWidth="2" />
          <ellipse cx="27" cy="46" rx="12" ry="9" fill="#fde047" stroke="#eab308" strokeWidth="1.8" />
          <ellipse cx="53" cy="46" rx="12" ry="9" fill="#fde047" stroke="#eab308" strokeWidth="1.8" />
          <circle cx="24" cy="27" r="4.5" fill="#fdf2f8" />
          <circle cx="56" cy="27" r="4.5" fill="#fdf2f8" />
          <rect x="36.5" y="18" width="7" height="36" rx="3.5" fill="#7c2d12" />
          <circle cx="40" cy="18" r="6" fill="#fb923c" stroke="#7c2d12" strokeWidth="1.8" />
          <circle cx="38" cy="17" r="1.4" fill="#1e293b" />
          <circle cx="42" cy="17" r="1.4" fill="#1e293b" />
          <path d="M37,12 Q32,4 28,8" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
          <path d="M43,12 Q48,4 52,8" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'sky-owl':
      return (
        <svg viewBox="0 0 84 86" className="h-16 w-16 sm:h-18 sm:w-18 drop-shadow-sm" aria-hidden="true">
          {/* Cloud perch */}
          <ellipse cx="42" cy="72" rx="30" ry="10" fill="#ffffff" stroke="#bae6fd" strokeWidth="2" />
          {/* Owl body */}
          <ellipse cx="42" cy="46" rx="20" ry="22" fill="#a78bfa" stroke="#6d28d9" strokeWidth="2.2" />
          <ellipse cx="42" cy="53" rx="12" ry="13" fill="#ede9fe" />
          {/* Ear tufts */}
          <polygon points="24,30 22,17 33,26" fill="#8b5cf6" stroke="#6d28d9" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="60,30 62,17 51,26" fill="#8b5cf6" stroke="#6d28d9" strokeWidth="2" strokeLinejoin="round" />
          {/* Big blinking owl eyes */}
          <circle cx="34" cy="38" r="7.5" fill="#ffffff" stroke="#6d28d9" strokeWidth="1.8" />
          <circle cx="50" cy="38" r="7.5" fill="#ffffff" stroke="#6d28d9" strokeWidth="1.8" />
          <g className="animate-mascot-blink">
            <circle cx="34.5" cy="38" r="3.4" fill="#1e293b" />
            <circle cx="49.5" cy="38" r="3.4" fill="#1e293b" />
            <circle cx="33.5" cy="36.8" r="1.1" fill="#ffffff" />
            <circle cx="48.5" cy="36.8" r="1.1" fill="#ffffff" />
          </g>
          {/* Cute beak */}
          <polygon points="39,43 45,43 42,49" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Wings */}
          <ellipse cx="21" cy="50" rx="5.5" ry="11" transform={isReacting ? 'rotate(24 21 50)' : 'rotate(6 21 50)'} fill="#8b5cf6" stroke="#6d28d9" strokeWidth="1.8" />
          <ellipse cx="63" cy="50" rx="5.5" ry="11" transform={isReacting ? 'rotate(-24 63 50)' : 'rotate(-6 63 50)'} fill="#8b5cf6" stroke="#6d28d9" strokeWidth="1.8" />
        </svg>
      );

    case 'sky-cloud':
      return (
        <svg viewBox="0 0 94 68" className="h-14 w-20 sm:h-16 sm:w-22 drop-shadow-sm" aria-hidden="true">
          <circle cx="30" cy="38" r="16" fill="#ffffff" stroke="#7dd3fc" strokeWidth="2.2" />
          <circle cx="49" cy="28" r="20" fill="#ffffff" stroke="#7dd3fc" strokeWidth="2.2" />
          <circle cx="67" cy="38" r="15" fill="#ffffff" stroke="#7dd3fc" strokeWidth="2.2" />
          <rect x="24" y="34" width="48" height="21" rx="10" fill="#ffffff" />
          <path d="M24,55 H70" stroke="#7dd3fc" strokeWidth="2.2" strokeLinecap="round" />
          <g className="animate-mascot-blink">
            <circle cx="41" cy="38" r="2.5" fill="#0369a1" />
            <circle cx="57" cy="38" r="2.5" fill="#0369a1" />
          </g>
          <ellipse cx="35" cy="42" rx="3" ry="1.8" fill="#fda4af" />
          <ellipse cx="63" cy="42" rx="3" ry="1.8" fill="#fda4af" />
          <path d="M44 43 Q49 47.5 54 43" fill="none" stroke="#0369a1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'sky-balloon':
      return (
        <svg viewBox="0 0 80 96" className="h-16 w-14 sm:h-20 sm:w-16 drop-shadow-sm" aria-hidden="true">
          <ellipse cx="40" cy="36" rx="26" ry="29" fill="#fb7185" stroke="#e11d48" strokeWidth="2" />
          <path d="M40,7 C53,7 55,65 40,65 C25,65 27,7 40,7 Z" fill="#fde047" />
          <path d="M40,7 C46,7 47,65 40,65 C33,65 34,7 40,7 Z" fill="#38bdf8" />
          <circle cx="33" cy="34" r="2.2" fill="#1e293b" />
          <circle cx="47" cy="34" r="2.2" fill="#1e293b" />
          <path d="M36 40 Q40 44 44 40" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
          <line x1="32" y1="65" x2="34" y2="76" stroke="#92400e" strokeWidth="2" />
          <line x1="48" y1="65" x2="46" y2="76" stroke="#92400e" strokeWidth="2" />
          <rect x="31" y="76" width="18" height="12" rx="3.5" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
        </svg>
      );

    case 'beach-crab':
      return (
        <svg viewBox="0 0 90 74" className="h-15 w-18 sm:h-16 sm:w-20 drop-shadow-sm" aria-hidden="true">
          {/* Waving claws */}
          <g className={isReacting ? 'animate-mascot-paw-wave' : ''} style={{ transformOrigin: '24px 36px' }}>
            <path d="M24,36 Q14,26 16,18" fill="none" stroke="#ea580c" strokeWidth="4" strokeLinecap="round" />
            <circle cx="15" cy="17" r="7" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
          </g>
          <g className="animate-mascot-paw-wave" style={{ transformOrigin: '66px 36px' }}>
            <path d="M66,36 Q76,26 74,18" fill="none" stroke="#ea580c" strokeWidth="4" strokeLinecap="round" />
            <circle cx="75" cy="17" r="7" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
          </g>
          {/* Legs */}
          <path d="M26,52 L16,60 M30,56 L22,65 M64,52 L74,60 M60,56 L68,65" stroke="#c2410c" strokeWidth="3" strokeLinecap="round" />
          {/* Shell */}
          <ellipse cx="45" cy="46" rx="22" ry="15" fill="#fb7185" stroke="#e11d48" strokeWidth="2.2" />
          <g className="animate-mascot-blink">
            <circle cx="38" cy="41" r="2.6" fill="#1e293b" />
            <circle cx="52" cy="41" r="2.6" fill="#1e293b" />
          </g>
          <path d="M40 48 Q45 52 50 48" fill="none" stroke="#881337" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'beach-turtle':
      return (
        <svg viewBox="0 0 88 74" className="h-15 w-18 drop-shadow-sm" aria-hidden="true">
          {/* Flippers */}
          <ellipse cx="26" cy="54" rx="9" ry="5" transform="rotate(-24 26 54)" fill="#4ade80" stroke="#15803d" strokeWidth="1.8" />
          <ellipse cx="62" cy="54" rx="9" ry="5" transform="rotate(24 62 54)" fill="#4ade80" stroke="#15803d" strokeWidth="1.8" />
          {/* Cute head */}
          <circle cx="67" cy="36" r="10" fill="#86efac" stroke="#15803d" strokeWidth="2" />
          <circle cx="70" cy="34" r="2" fill="#1e293b" />
          <path d="M67 39 Q71 42 74 39" fill="none" stroke="#14532d" strokeWidth="1.8" strokeLinecap="round" />
          {/* Pastel patterned shell */}
          <path d="M18,46 C18,22 60,22 60,46 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.2" />
          <circle cx="39" cy="35" r="7" fill="#fde047" opacity="0.85" />
          <ellipse cx="39" cy="46" rx="22" ry="5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.8" />
        </svg>
      );

    case 'beach-starfish':
      return (
        <svg viewBox="0 0 76 76" className="h-14 w-14 sm:h-16 sm:w-16 drop-shadow-sm" aria-hidden="true">
          <polygon
            points="38,7 46,26 67,27 51,40 56,61 38,49 20,61 25,40 9,27 30,26"
            fill="#fb923c"
            stroke="#ea580c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <g className="animate-mascot-blink">
            <circle cx="33" cy="34" r="2.3" fill="#1e293b" />
            <circle cx="43" cy="34" r="2.3" fill="#1e293b" />
          </g>
          <path d="M34 40 Q38 44 42 40" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'space-astronaut':
      return (
        <svg viewBox="0 0 82 90" className="h-16 w-16 sm:h-18 sm:w-18 drop-shadow-sm" aria-hidden="true">
          {/* Backpack */}
          <rect x="20" y="42" width="42" height="24" rx="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
          {/* Spacesuit */}
          <rect x="27" y="44" width="28" height="28" rx="10" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <rect x="34" y="52" width="14" height="9" rx="3" fill="#38bdf8" />
          {/* Helmet */}
          <circle cx="41" cy="29" r="17" fill="#ffffff" stroke="#94a3b8" strokeWidth="2.2" />
          <ellipse cx="41" cy="30" rx="12" ry="9.5" fill="#1e293b" />
          <g className="animate-mascot-blink">
            <circle cx="36.5" cy="29" r="2.1" fill="#7dd3fc" />
            <circle cx="45.5" cy="29" r="2.1" fill="#7dd3fc" />
          </g>
          <path d="M38 34 Q41 36.5 44 34" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
          {/* Waving arm */}
          <path d="M55,50 Q66,42 64,33" fill="none" stroke="#f8fafc" strokeWidth="6" strokeLinecap="round" />
          <circle cx="64" cy="32" r="4" fill="#f97316" />
        </svg>
      );

    case 'space-alien':
      return (
        <svg viewBox="0 0 82 84" className="h-15 w-16 sm:h-17 sm:w-17 drop-shadow-sm" aria-hidden="true">
          {/* Glowing antenna */}
          <line x1="41" y1="22" x2="41" y2="10" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
          <circle cx="41" cy="8" r="5" fill="#fde047" stroke="#f59e0b" strokeWidth="1.8" />
          {/* Mint pastel alien body */}
          <ellipse cx="41" cy="46" rx="22" ry="23" fill="#6ee7b7" stroke="#059669" strokeWidth="2.2" />
          <ellipse cx="41" cy="56" rx="13" ry="9" fill="#a7f3d0" />
          {/* Three cute blinking eyes */}
          <g className="animate-mascot-blink">
            <circle cx="31" cy="40" r="3.6" fill="#ffffff" stroke="#047857" strokeWidth="1.4" />
            <circle cx="41" cy="35" r="3.8" fill="#ffffff" stroke="#047857" strokeWidth="1.4" />
            <circle cx="51" cy="40" r="3.6" fill="#ffffff" stroke="#047857" strokeWidth="1.4" />
            <circle cx="31" cy="40" r="1.6" fill="#1e293b" />
            <circle cx="41" cy="35" r="1.8" fill="#1e293b" />
            <circle cx="51" cy="40" r="1.6" fill="#1e293b" />
          </g>
          <path d="M34 48 Q41 53.5 48 48" fill="none" stroke="#065f46" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'space-rocket':
    default:
      return (
        <svg viewBox="0 0 82 96" className="h-16 w-14 sm:h-18 sm:w-16 drop-shadow-sm" aria-hidden="true">
          <ellipse cx="41" cy="82" rx="8" ry="11" fill="#fb923c" />
          <ellipse cx="41" cy="79" rx="4.5" ry="7.5" fill="#fde047" />
          <path d="M25,56 L16,72 L31,66 Z" fill="#f43f5e" />
          <path d="M57,56 L66,72 L51,66 Z" fill="#f43f5e" />
          <path d="M41,14 C56,28 56,56 50,70 H32 C26,56 26,28 41,14 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <path d="M33,26 Q41,14 49,26 Z" fill="#ec4899" />
          <circle cx="41" cy="44" r="8.5" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2.5" />
          <circle cx="39" cy="43" r="1.6" fill="#0f172a" />
          <circle cx="43.5" cy="43" r="1.6" fill="#0f172a" />
          <path d="M38.5 46.5 Q41 49 43.5 46.5" fill="none" stroke="#0f172a" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
  }
}

interface InteractiveMascotButtonProps {
  spec: ZoneMascotSpec;
  index: number;
  pitchOffset: number;
  onSqueak: (pitchOffset: number) => void;
}

const InteractiveMascotButton: React.FC<InteractiveMascotButtonProps> = ({
  spec,
  index,
  pitchOffset,
  onSqueak,
}) => {
  const [speechText, setSpeechText] = React.useState<string | null>(null);
  const [isReacting, setIsReacting] = React.useState(false);
  const [phraseIdx, setPhraseIdx] = React.useState(0);
  const [burstKey, setBurstKey] = React.useState(0);
  const speechTimerRef = React.useRef<number | null>(null);
  const bounceTimerRef = React.useRef<number | null>(null);
  const lastHoverSqueakRef = React.useRef<number>(0);
  const { ref: revealRef, isVisible } = useScrollReveal<HTMLDivElement>();

  React.useEffect(() => {
    return () => {
      if (speechTimerRef.current !== null) window.clearTimeout(speechTimerRef.current);
      if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    };
  }, []);

  const triggerReaction = (playAudio: boolean) => {
    const nextPhrase = spec.phrases[phraseIdx % spec.phrases.length]!;
    setPhraseIdx((prev) => prev + 1);
    setSpeechText(nextPhrase);
    setIsReacting(false);
    window.requestAnimationFrame(() => setIsReacting(true));

    if (playAudio) {
      onSqueak(pitchOffset);
    }

    if (speechTimerRef.current !== null) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setSpeechText(null), 2000);

    if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => setIsReacting(false), 650);
  };

  const idleClass =
    spec.id === 'beach-crab'
      ? 'animate-mascot-crab-walk'
      : spec.zoneId === 'space'
        ? 'animate-mascot-zero-g'
        : spec.id === 'meadow-butterfly'
          ? 'animate-scenery-butterfly'
          : 'animate-gentle-float';

  return (
    <div
      ref={revealRef}
      data-revealed={isVisible ? 'true' : 'false'}
      className={`scroll-reveal-item pointer-events-auto absolute -translate-y-1/2 z-15 flex flex-col items-center ${
        spec.side === 'left'
          ? 'left-1.5 sm:left-4 md:left-7'
          : 'right-1.5 sm:right-4 md:right-7'
      }`}
      style={{
        top: `${spec.topPct}%`,
        transitionDelay: `${computeStaggerDelayMs(index, 65, 4)}ms`,
      }}
    >
      {/* 2-Second Speech Bubble on Click/Hover */}
      {speechText && (
        <div
          data-testid={`mascot-speech-${spec.id}`}
          className={`pointer-events-none absolute -top-9 z-40 whitespace-nowrap rounded-2xl border-2 border-amber-300 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-[10px] font-extrabold text-foreground shadow-md animate-speech-pop ${
            spec.side === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {speechText}
        </div>
      )}

      <button
        type="button"
        data-testid={`zone-mascot-${spec.id}`}
        aria-label={`${spec.name} — klik untuk menyapa`}
        onClick={(e) => {
          e.stopPropagation();
          setBurstKey((k) => k + 1);
          triggerReaction(true);
        }}
        onMouseEnter={() => {
          const now = Date.now();
          const shouldSqueak = now - lastHoverSqueakRef.current > 650;
          if (shouldSqueak) lastHoverSqueakRef.current = now;
          triggerReaction(shouldSqueak);
        }}
        className={`relative rounded-2xl p-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-transform hover:scale-110 ${
          isReacting ? 'animate-mascot-squash-bounce' : idleClass
        }`}
      >
        <ClickSparkBurst burstKey={burstKey} ringColorClass="border-amber-400" />
        {spec.id === 'space-rocket' && isReacting && (
          <Sparkles
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 h-5 w-5 text-amber-300 animate-game-sparkle"
          />
        )}
        {renderZoneMascotArtwork(spec.id, isReacting)}
      </button>
    </div>
  );
};

interface ZoneMascotsProps {
  zoneId: LevelZoneTheme['zoneId'];
  onMascotSqueak: (pitchOffset: number) => void;
}

export const ZoneMascots: React.FC<ZoneMascotsProps> = ({ zoneId, onMascotSqueak }) => {
  const normalizedZone = zoneId === 'master' ? 'space' : zoneId;
  const specs = ZONE_MASCOT_SPECS.filter((m) => m.zoneId === normalizedZone);

  if (specs.length === 0) return null;

  return (
    <div
      aria-label="Maskot penjaga zona"
      className="pointer-events-none absolute inset-0 z-15 overflow-visible"
    >
      {specs.map((spec, idx) => (
        <InteractiveMascotButton
          key={spec.id}
          spec={spec}
          index={idx}
          pitchOffset={idx + normalizedZone.length}
          onSqueak={onMascotSqueak}
        />
      ))}
    </div>
  );
};
