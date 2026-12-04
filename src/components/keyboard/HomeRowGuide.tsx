import React from 'react';

interface HomeRowGuideProps {
  activeChar?: string;
  highlightNewKeys?: string[];
  focusHand?: 'left' | 'right' | 'both';
  includeCenterKeys?: boolean;
}

const getActiveCharPrompt = (char: string): string => {
  const c = char.toLowerCase();
  switch (c) {
    case 'a':
      return 'Tekan tombol huruf a menggunakan jari kelingking tangan kiri.';
    case ';':
      return 'Tekan tombol titik koma (;) menggunakan jari kelingking tangan kanan.';
    case 's':
      return 'Tekan tombol huruf s menggunakan jari manis tangan kiri.';
    case 'l':
      return 'Tekan tombol huruf l menggunakan jari manis tangan kanan.';
    case 'd':
      return 'Tekan tombol huruf d menggunakan jari tengah tangan kiri.';
    case 'k':
      return 'Tekan tombol huruf k menggunakan jari tengah tangan kanan.';
    case 'f':
      return 'Tekan tombol huruf f menggunakan jari telunjuk tangan kiri.';
    case 'j':
      return 'Tekan tombol huruf j menggunakan jari telunjuk tangan kanan.';
    case 'g':
      return 'Tekan tombol huruf g menggunakan jari telunjuk tangan kiri (jangkau ke tengah).';
    case 'h':
      return 'Tekan tombol huruf h menggunakan jari telunjuk tangan kanan (jangkau ke tengah).';
    case 'r':
      return 'Tekan tombol huruf r menggunakan jari telunjuk tangan kiri (jangkau ke atas dari tuts F).';
    case 'u':
      return 'Tekan tombol huruf u menggunakan jari telunjuk tangan kanan (jangkau ke atas dari tuts J).';
    case 'e':
      return 'Tekan tombol huruf e menggunakan jari tengah tangan kiri (jangkau ke atas dari tuts D).';
    case 'i':
      return 'Tekan tombol huruf i menggunakan jari tengah tangan kanan (jangkau ke atas dari tuts K).';
    case 'w':
      return 'Tekan tombol huruf w menggunakan jari manis tangan kiri (jangkau ke atas dari tuts S).';
    case 'o':
      return 'Tekan tombol huruf o menggunakan jari manis tangan kanan (jangkau ke atas dari tuts L).';
    case 'q':
      return 'Tekan tombol huruf q menggunakan jari kelingking tangan kiri (jangkau ke atas dari tuts A).';
    case 'y':
      return 'Tekan tombol huruf y menggunakan jari telunjuk tangan kanan (jangkau serong ke kiri atas dari tuts J).';
    case 't':
      return 'Tekan tombol huruf t menggunakan jari telunjuk tangan kiri (jangkau serong ke kanan atas dari tuts F).';
    case 'p':
      return 'Tekan tombol huruf p menggunakan jari kelingking tangan kanan (jangkau ke atas dari tuts titik koma ;).';
    case 'v':
      return 'Tekan tombol huruf v menggunakan jari telunjuk tangan kiri (turun ke baris bawah dari tuts F).';
    case 'm':
      return 'Tekan tombol huruf m menggunakan jari telunjuk tangan kanan (turun ke baris bawah dari tuts J).';
    case 'c':
      return 'Tekan tombol huruf c menggunakan jari tengah tangan kiri (turun ke baris bawah dari tuts D).';
    case ',':
      return 'Tekan tombol tanda koma (,) menggunakan jari tengah tangan kanan (turun ke baris bawah dari tuts K).';
    case 'x':
      return 'Tekan tombol huruf x menggunakan jari manis tangan kiri (turun ke baris bawah dari tuts S).';
    case '.':
      return 'Tekan tombol tanda titik (.) menggunakan jari manis tangan kanan (turun ke baris bawah dari tuts L).';
    case 'z':
      return 'Tekan tombol huruf z menggunakan jari kelingking tangan kiri (turun ke baris bawah dari tuts A).';
    case '/':
      return 'Tekan tombol garis miring (/) menggunakan jari kelingking tangan kanan (turun ke baris bawah dari tuts titik koma ;).';
    case 'b':
      return 'Tekan tombol huruf b menggunakan jari telunjuk tangan kiri (turun serong ke kanan bawah dari tuts jangkar F).';
    case 'n':
      return 'Tekan tombol huruf n menggunakan jari telunjuk tangan kanan (turun serong ke kiri bawah dari tuts jangkar J).';
    case ' ':
      return 'Tekan tombol Spasi menggunakan ibu jari.';
    default:
      return `Tekan tombol "${char}" sesuai posisi jari pemandu.`;
  }
};

export const HomeRowGuide: React.FC<HomeRowGuideProps> = ({
  activeChar,
  highlightNewKeys,
  focusHand = 'both',
  includeCenterKeys = false,
}) => {
  const showCenter =
    includeCenterKeys ||
    Boolean(highlightNewKeys?.some((k) => k.toLowerCase() === 'g' || k.toLowerCase() === 'h')) ||
    activeChar?.toLowerCase() === 'g' ||
    activeChar?.toLowerCase() === 'h';

  const leftHand: [string, number, string, boolean, boolean][] = [
    ['a', 0, 'Kelingking', false, false],
    ['s', 1, 'Manis', false, false],
    ['d', 2, 'Tengah', false, false],
    ['f', 3, 'Telunjuk', true, false], // has tactile bump
    ...(showCenter ? ([['g', 3, 'Jangkau', false, true]] as [string, number, string, boolean, boolean][]) : []),
  ];

  const rightHand: [string, number, string, boolean, boolean][] = [
    ...(showCenter ? ([['h', 5, 'Jangkau', false, true]] as [string, number, string, boolean, boolean][]) : []),
    ['j', 5, 'Telunjuk', true, false], // has tactile bump
    ['k', 6, 'Tengah', false, false],
    ['l', 7, 'Manis', false, false],
    [';', 8, 'Kelingking', false, false],
  ];

  const renderHand = (
    title: string,
    subtitle: string,
    themeClasses: string,
    keys: typeof leftHand
  ) => (
    <div className={`flex-1 rounded-2xl border p-4 shadow-sm transition-all ${themeClasses}`}>
      <div className="mb-1 text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-foreground">
          {title}
        </span>
        <span className="block text-[11px] text-muted-foreground">{subtitle}</span>
      </div>
      <div className="flex justify-center gap-1.5 sm:gap-2.5 pt-2">
        {keys.map(([k, f, name, hasBump, isReach]) => {
          const isActive = activeChar?.toLowerCase() === k;
          const isNewKey = Boolean(highlightNewKeys && highlightNewKeys.includes(k));

          return (
            <div key={k} className="flex flex-col items-center gap-1.5">
              <div
                data-active={isActive ? 'true' : undefined}
                className="finger-pillar w-6 sm:w-7 rounded-t-full"
                style={{
                  height: f === 0 || f === 8 ? 40 : f === 2 || f === 6 ? 58 : 50,
                  ['--finger' as string]: `var(--finger-${f})`,
                }}
              />
              <div
                data-active={isActive ? 'true' : undefined}
                className={`key-cap relative flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl font-mono text-sm uppercase font-bold shadow-xs transition-all ${
                  isNewKey && !isActive
                    ? 'ring-2 ring-rose-500/70 scale-105'
                    : isReach && !isActive
                    ? 'border-dashed border-border/80 opacity-90'
                    : ''
                }`}
                style={{ ['--finger' as string]: `var(--finger-${f})` }}
              >
                <span>{k}</span>
                {hasBump && (
                  <span
                    className="absolute bottom-1 h-1 w-3 sm:w-3.5 rounded-full bg-primary ring-1 ring-background"
                    title="Tonjolan taktil pemandu F/J"
                  />
                )}
                {isNewKey && !isActive && (
                  <span
                    className="absolute -top-1.5 -left-1 flex items-center justify-center rounded-md bg-rose-500 px-1 py-0.2 text-[7px] font-sans font-black text-white shadow-xs uppercase ring-1 ring-background"
                    title="Tombol Baru"
                  >
                    Baru
                  </span>
                )}
                {isReach && !isNewKey && (
                  <span
                    className="absolute -top-1 right-0 text-[8px] text-muted-foreground/70"
                    title="Tuts Jangkauan Tengah"
                  >
                    ✦
                  </span>
                )}
              </div>
              <span className="text-[9px] sm:text-[10px] text-muted-foreground font-semibold">{name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="rounded-2xl border border-border bg-card/70 p-4 sm:p-5 shadow-card space-y-3">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary border-b border-border/50 pb-2">
        <span>Pembagian Wilayah Jari Tangan Kiri & Kanan (Home Row)</span>
        <span className="text-muted-foreground normal-case font-normal text-[11px] hidden sm:inline">
          {showCenter ? '10 Tuts Lengkap (Termasuk Jangkauan G & H)' : 'Fondasi 10 Jari'}
        </span>
      </div>

      <div className="flex flex-col gap-3.5 sm:flex-row">
        {renderHand(
          focusHand === 'left'
            ? 'Tangan Kiri (Fokus Latihan Aktif)'
            : showCenter
            ? 'Tangan Kiri (A - S - D - F - G)'
            : 'Tangan Kiri (A - S - D - F)',
          showCenter
            ? 'Kelingking, Manis, Tengah, Telunjuk (F & Jangkau G)'
            : 'Kelingking, Manis, Tengah, Telunjuk',
          focusHand === 'left'
            ? 'border-primary ring-2 ring-primary/40 bg-primary/10 shadow-sm'
            : focusHand === 'right'
            ? 'border-border/60 bg-muted/20 opacity-60'
            : 'border-primary/20 bg-primary/5',
          leftHand
        )}
        {renderHand(
          focusHand === 'right'
            ? 'Tangan Kanan (Fokus Latihan Aktif)'
            : focusHand === 'left'
            ? 'Tangan Kanan (Posisi Standby)'
            : showCenter
            ? 'Tangan Kanan (H - J - K - L - ;)'
            : 'Tangan Kanan (J - K - L - ;)',
          showCenter
            ? 'Telunjuk (Jangkau H & J), Tengah, Manis, Kelingking'
            : 'Telunjuk, Tengah, Manis, Kelingking',
          focusHand === 'right'
            ? 'border-amber-500 ring-2 ring-amber-500/40 bg-amber-500/10 shadow-sm'
            : focusHand === 'left'
            ? 'border-border/60 bg-muted/20 opacity-60'
            : 'border-amber-500/20 bg-amber-500/5',
          rightHand
        )}
      </div>

      {/* Interactive Space Bar Key Indicator */}
      <div className="flex justify-center pt-0.5">
        <div
          data-active={activeChar === ' ' ? 'true' : undefined}
          className={`key-cap flex h-9 sm:h-10 w-48 sm:w-64 items-center justify-center rounded-xl font-mono text-xs uppercase font-bold transition-all shadow-xs ${
            activeChar === ' '
              ? 'border-primary bg-primary text-primary-foreground scale-105 shadow-md ring-2 ring-primary ring-offset-1'
              : 'border-border/80 bg-muted/40 text-muted-foreground'
          }`}
          style={{ ['--finger' as string]: `var(--finger-4)` }}
        >
          <span>␣ SPASI (Ibu Jari)</span>
        </div>
      </div>

      {/* Dynamic Key Instruction Banner */}
      {activeChar && (
        <div className="flex items-center justify-center pt-1 animate-in fade-in duration-150">
          <div className="inline-flex items-center gap-2 rounded-xl bg-primary/10 border border-primary/25 px-4 py-2 text-xs font-semibold text-primary shadow-xs">
            <span className="inline-block h-2 w-2 rounded-full bg-primary animate-ping" />
            <span>{getActiveCharPrompt(activeChar)}</span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-center text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
          <span className="h-1.5 w-3 rounded-full bg-primary" />
          Tonjolan Taktil Tombol F & J
        </span>
        <span>·</span>
        <span>Ibu jari selalu bersiaga di <b>Spasi</b></span>
        <span>·</span>
        <span>Setelah menjangkau baris lain, <b>selalu kembali ke posisi jangkar ini</b></span>
      </div>
    </div>
  );
};
