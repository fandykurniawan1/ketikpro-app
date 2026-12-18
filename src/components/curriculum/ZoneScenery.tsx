import React from 'react';
import type { LevelZoneTheme } from '@/core/engine/curriculumViewHelpers';

interface ZoneSceneryProps {
  zoneId: LevelZoneTheme['zoneId'];
  totalHeightPx: number;
  isFirstZone?: boolean;
  isLastZone?: boolean;
}

/**
 * Ilustrasi vektor SVG berlayer lembut (colorful flat / soft-3D style) untuk menghiasi
 * sisi kiri dan kanan Peta Petualangan Berkelok sesuai tema zona (Level 1–4).
 * Sepenuhnya berada di layer dekoratif (`pointer-events-none`) agar tidak menghalangi klik node.
 */
export const ZoneScenery: React.FC<ZoneSceneryProps> = ({
  zoneId,
  totalHeightPx,
  isFirstZone = false,
  isLastZone = false,
}) => {
  const rowRepeatCount = Math.max(2, Math.floor(totalHeightPx / 440));

  return (
    <div
      aria-hidden="true"
      data-testid={`zone-scenery-${zoneId}`}
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0 opacity-75 dark:opacity-55"
    >
      {zoneId === 'meadow' && (
        <>
          {/* Soft green rolling hills at top-left, mid-right, and bottom */}
          <svg
            viewBox="0 0 1200 260"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 h-44 w-full opacity-55 dark:opacity-25"
          >
            <path
              d="M0,180 Q240,95 520,165 T1200,130 L1200,260 L0,260 Z"
              fill="#bbf7d0"
            />
            <path
              d="M0,210 Q360,145 720,205 T1200,185 L1200,260 L0,260 Z"
              fill="#86efac"
              opacity="0.7"
            />
          </svg>

          {/* Wooden "Start" Signpost near module 01 */}
          {isFirstZone && (
            <div className="absolute left-3 sm:left-8 top-32 opacity-90 dark:opacity-80">
              <svg viewBox="0 0 130 110" className="h-20 w-24 sm:h-24 sm:w-28 drop-shadow-sm">
                <rect x="57" y="42" width="14" height="62" rx="5" fill="#92400e" />
                <rect x="59" y="44" width="4" height="58" rx="2" fill="#b45309" opacity="0.6" />
                <g className="animate-scenery-sway" style={{ transformOrigin: '64px 44px' }}>
                  <path
                    d="M16,18 H102 L118,34 L102,50 H16 Z"
                    fill="#f59e0b"
                    stroke="#b45309"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <path d="M22,23 H98" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
                  <text
                    x="60"
                    y="39"
                    textAnchor="middle"
                    fill="#78350f"
                    fontSize="16"
                    fontWeight="900"
                    fontFamily="sans-serif"
                  >
                    START
                  </text>
                </g>
                <ellipse cx="64" cy="103" rx="22" ry="5" fill="#4ade80" opacity="0.65" />
              </svg>
            </div>
          )}

          {/* Pastel round trees, swaying flowers & fluttering butterflies on left/right flanks */}
          {Array.from({ length: rowRepeatCount }).map((_, idx) => {
            const topPct = 14 + ((idx * 80) / rowRepeatCount);
            const onLeft = idx % 2 === 0;
            return (
              <React.Fragment key={`meadow-cluster-${idx}`}>
                {/* Pastel Tree + Flowers */}
                <div
                  className={`absolute ${onLeft ? 'left-2 sm:left-6' : 'right-2 sm:right-6'} opacity-80 dark:opacity-55`}
                  style={{ top: `${topPct}%` }}
                >
                  <svg viewBox="0 0 120 130" className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-xs">
                    <ellipse cx="60" cy="118" rx="34" ry="8" fill="#86efac" opacity="0.6" />
                    <rect x="52" y="72" width="16" height="44" rx="6" fill="#a16207" />
                    <g className="animate-scenery-sway">
                      <circle cx="60" cy="54" r="30" fill="#4ade80" />
                      <circle cx="42" cy="60" r="20" fill="#34d399" />
                      <circle cx="78" cy="60" r="20" fill="#22c55e" />
                      <circle cx="53" cy="43" r="10" fill="#bbf7d0" opacity="0.55" />
                    </g>
                    {/* Tiny pastel flowers */}
                    <g transform="translate(20, 102)">
                      <circle cx="0" cy="0" r="5" fill="#f472b6" />
                      <circle cx="0" cy="0" r="2.2" fill="#fde047" />
                    </g>
                    <g transform="translate(96, 105)">
                      <circle cx="0" cy="0" r="4.5" fill="#fb923c" />
                      <circle cx="0" cy="0" r="2" fill="#fef08a" />
                    </g>
                  </svg>
                </div>

                {/* Fluttering Butterfly on opposite flank */}
                <div
                  className={`hidden sm:block absolute ${onLeft ? 'right-5 md:right-10' : 'left-5 md:left-10'} opacity-85`}
                  style={{ top: `${Math.min(88, topPct + 9)}%` }}
                >
                  <svg
                    viewBox="0 0 64 56"
                    className="h-12 w-12 animate-scenery-butterfly drop-shadow-xs"
                    style={{ animationDelay: `${idx * 0.9}s` }}
                  >
                    <ellipse cx="22" cy="22" rx="13" ry="10" fill="#f472b6" opacity="0.85" />
                    <ellipse cx="42" cy="22" rx="13" ry="10" fill="#fb7185" opacity="0.85" />
                    <ellipse cx="24" cy="35" rx="9" ry="7" fill="#fbcfe8" />
                    <ellipse cx="40" cy="35" rx="9" ry="7" fill="#fecdd3" />
                    <rect x="30" y="14" width="4" height="28" rx="2" fill="#7c2d12" />
                  </svg>
                </div>
              </React.Fragment>
            );
          })}
        </>
      )}

      {zoneId === 'sky' && (
        <>
          {/* Pastel Rainbow Arch on Top-Right */}
          <svg
            viewBox="0 0 260 150"
            className="absolute right-0 top-12 h-36 w-60 opacity-45 dark:opacity-25"
          >
            <path d="M30,145 A105,105 0 0,1 240,145" fill="none" stroke="#fda4af" strokeWidth="12" strokeLinecap="round" />
            <path d="M44,145 A91,91 0 0,1 226,145" fill="none" stroke="#fdba74" strokeWidth="12" strokeLinecap="round" />
            <path d="M58,145 A77,77 0 0,1 212,145" fill="none" stroke="#fde047" strokeWidth="12" strokeLinecap="round" />
            <path d="M72,145 A63,63 0 0,1 198,145" fill="none" stroke="#86efac" strokeWidth="12" strokeLinecap="round" />
            <path d="M86,145 A49,49 0 0,1 184,145" fill="none" stroke="#7dd3fc" strokeWidth="12" strokeLinecap="round" />
          </svg>

          {/* Drifting Fluffy Clouds + Floating Hot Air Balloon + Tiny Birds */}
          {Array.from({ length: rowRepeatCount }).map((_, idx) => {
            const topPct = 12 + ((idx * 80) / rowRepeatCount);
            const onLeft = idx % 2 === 0;
            return (
              <React.Fragment key={`sky-cluster-${idx}`}>
                {/* Fluffy Cloud */}
                <div
                  className={`absolute ${onLeft ? 'left-2 sm:left-6' : 'right-2 sm:right-6'} opacity-85 dark:opacity-45`}
                  style={{ top: `${topPct}%` }}
                >
                  <svg
                    viewBox="0 0 150 84"
                    className="h-16 w-28 sm:h-20 sm:w-36 animate-scenery-drift drop-shadow-xs"
                    style={{ animationDelay: `${idx * 1.1}s` }}
                  >
                    <circle cx="48" cy="48" r="24" fill="#ffffff" />
                    <circle cx="78" cy="36" r="28" fill="#ffffff" />
                    <circle cx="108" cy="48" r="22" fill="#ffffff" />
                    <rect x="44" y="46" width="66" height="26" rx="13" fill="#ffffff" />
                    <path d="M46,66 H108" stroke="#bae6fd" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
                  </svg>
                </div>

                {/* Colorful Hot Air Balloon or Little Bird on opposite side */}
                {idx % 2 === 0 ? (
                  <div
                    className="hidden sm:block absolute right-4 md:right-10 opacity-90"
                    style={{ top: `${Math.min(86, topPct + 8)}%` }}
                  >
                    <svg
                      viewBox="0 0 100 130"
                      className="h-24 w-20 animate-gentle-float drop-shadow-sm"
                      style={{ animationDelay: `${idx * 0.7}s` }}
                    >
                      <ellipse cx="50" cy="46" rx="32" ry="38" fill="#fb7185" />
                      <path d="M50,8 C66,8 70,84 50,84 C30,84 34,8 50,8 Z" fill="#fde047" />
                      <path d="M50,8 C56,8 58,84 50,84 C42,84 44,8 50,8 Z" fill="#38bdf8" />
                      <line x1="40" y1="83" x2="43" y2="100" stroke="#78350f" strokeWidth="2" />
                      <line x1="60" y1="83" x2="57" y2="100" stroke="#78350f" strokeWidth="2" />
                      <rect x="39" y="100" width="22" height="15" rx="4" fill="#d97706" stroke="#78350f" strokeWidth="2" />
                    </svg>
                  </div>
                ) : (
                  <div
                    className="hidden sm:block absolute left-5 md:left-12 opacity-75"
                    style={{ top: `${Math.min(86, topPct + 10)}%` }}
                  >
                    <svg viewBox="0 0 70 40" className="h-10 w-16 animate-scenery-drift">
                      <path d="M8,22 Q18,10 28,20 Q38,10 48,22" fill="none" stroke="#0284c7" strokeWidth="3.5" strokeLinecap="round" />
                      <path d="M36,12 Q43,4 50,11 Q57,4 64,12" fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </>
      )}

      {zoneId === 'beach' && (
        <>
          {/* Gentle Animated GPU Beach Waves along bottom edge */}
          <svg
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            className="absolute -left-[4%] bottom-0 h-32 w-[108%] opacity-55 dark:opacity-25 animate-scenery-wave"
          >
            <path d="M0,90 Q180,45 360,90 T720,90 T1080,90 L1200,90 L1200,180 L0,180 Z" fill="#38bdf8" opacity="0.45" />
            <path d="M0,120 Q220,85 440,120 T880,120 T1200,110 L1200,180 L0,180 Z" fill="#fed7aa" />
          </svg>

          {Array.from({ length: rowRepeatCount }).map((_, idx) => {
            const topPct = 15 + ((idx * 78) / rowRepeatCount);
            const onLeft = idx % 2 === 0;
            return (
              <React.Fragment key={`beach-cluster-${idx}`}>
                {/* Swaying Palm Tree */}
                <div
                  className={`absolute ${onLeft ? 'left-2 sm:left-6' : 'right-2 sm:right-6'} opacity-85 dark:opacity-60`}
                  style={{ top: `${topPct}%` }}
                >
                  <svg viewBox="0 0 120 130" className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-xs">
                    <ellipse cx="62" cy="118" rx="30" ry="7" fill="#fdba74" opacity="0.65" />
                    <path d="M58,116 Q50,78 64,46" fill="none" stroke="#b45309" strokeWidth="11" strokeLinecap="round" />
                    <g className="animate-scenery-sway" style={{ transformOrigin: '64px 46px' }}>
                      <path d="M64,46 Q30,30 16,52 Q40,46 64,46 Z" fill="#22c55e" />
                      <path d="M64,46 Q42,16 26,24 Q48,32 64,46 Z" fill="#4ade80" />
                      <path d="M64,46 Q94,20 108,38 Q84,36 64,46 Z" fill="#22c55e" />
                      <path d="M64,46 Q92,50 106,66 Q84,56 64,46 Z" fill="#16a34a" />
                      <circle cx="58" cy="52" r="5" fill="#78350f" />
                      <circle cx="67" cy="53" r="5" fill="#78350f" />
                    </g>
                  </svg>
                </div>

                {/* Sandcastle & Starfish or Beach Umbrella on opposite side */}
                {idx % 2 === 0 ? (
                  <div
                    className="hidden sm:block absolute right-4 md:right-10 opacity-90"
                    style={{ top: `${Math.min(86, topPct + 9)}%` }}
                  >
                    <svg viewBox="0 0 110 95" className="h-20 w-24 drop-shadow-xs">
                      {/* Sandcastle */}
                      <rect x="26" y="42" width="58" height="40" rx="4" fill="#fbbf24" />
                      <rect x="18" y="32" width="18" height="50" rx="3" fill="#f59e0b" />
                      <rect x="74" y="32" width="18" height="50" rx="3" fill="#f59e0b" />
                      <polygon points="16,32 27,16 38,32" fill="#fb7185" />
                      <polygon points="72,32 83,16 94,32" fill="#38bdf8" />
                      <path d="M46,82 V64 A9,9 0 0,1 64,64 V82 Z" fill="#92400e" />
                      {/* Starfish */}
                      <polygon
                        points="96,75 99,82 106,82 101,86 103,93 96,89 89,93 91,86 86,82 93,82"
                        fill="#f97316"
                      />
                    </svg>
                  </div>
                ) : (
                  <div
                    className="hidden sm:block absolute left-5 md:left-11 opacity-85"
                    style={{ top: `${Math.min(86, topPct + 9)}%` }}
                  >
                    <svg viewBox="0 0 90 95" className="h-20 w-20 animate-scenery-sway">
                      <line x1="46" y1="36" x2="46" y2="86" stroke="#92400e" strokeWidth="4" strokeLinecap="round" />
                      <path d="M12,42 Q46,10 80,42 Z" fill="#fb7185" />
                      <path d="M32,42 Q46,14 60,42 Z" fill="#fef08a" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </>
      )}

      {(zoneId === 'space' || zoneId === 'master') && (
        <>
          {/* Twinkling Pastel Stars scattered left and right */}
          {Array.from({ length: Math.min(18, rowRepeatCount * 4) }).map((_, i) => {
            const isLeft = i % 2 === 0;
            const xPct = isLeft ? 4 + ((i * 5) % 12) : 84 + ((i * 4) % 12);
            const yPct = 6 + ((i * 19) % 86);
            return (
              <svg
                key={`space-star-${i}`}
                viewBox="0 0 24 24"
                className="absolute h-4 w-4 animate-scenery-twinkle"
                style={{ left: `${xPct}%`, top: `${yPct}%`, animationDelay: `${(i % 5) * 0.6}s` }}
              >
                <path
                  d="M12 2 L14.6 9.4 L22 12 L14.6 14.6 L12 22 L9.4 14.6 L2 12 L9.4 9.4 Z"
                  fill={i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#c4b5fd' : '#7dd3fc'}
                />
              </svg>
            );
          })}

          {Array.from({ length: rowRepeatCount }).map((_, idx) => {
            const topPct = 14 + ((idx * 78) / rowRepeatCount);
            const onLeft = idx % 2 === 0;
            return (
              <React.Fragment key={`space-cluster-${idx}`}>
                {/* Pastel Ringed Planet */}
                <div
                  className={`absolute ${onLeft ? 'left-2 sm:left-6' : 'right-2 sm:right-6'} opacity-85 dark:opacity-75`}
                  style={{ top: `${topPct}%` }}
                >
                  <svg viewBox="0 0 120 100" className="h-22 w-26 sm:h-26 sm:w-30 animate-gentle-float drop-shadow-sm">
                    <ellipse
                      cx="60"
                      cy="52"
                      rx="48"
                      ry="14"
                      transform="rotate(-18 60 52)"
                      fill="none"
                      stroke="#f9a8d4"
                      strokeWidth="7"
                      opacity="0.7"
                    />
                    <circle cx="60" cy="50" r="24" fill="#a78bfa" />
                    <circle cx="52" cy="42" r="8" fill="#ddd6fe" opacity="0.55" />
                    <path
                      d="M18,65 A48,14 -18 0,0 102,39"
                      fill="none"
                      stroke="#fbcfe8"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* Floating Rocket or Mini Satellite on opposite flank */}
                {idx % 2 === 0 ? (
                  <div
                    className="hidden sm:block absolute right-4 md:right-10 opacity-90"
                    style={{ top: `${Math.min(86, topPct + 9)}%` }}
                  >
                    <svg viewBox="0 0 90 110" className="h-22 w-18 animate-gentle-float drop-shadow-sm">
                      <ellipse cx="45" cy="92" rx="9" ry="13" fill="#fb923c" opacity="0.85" />
                      <ellipse cx="45" cy="89" rx="5" ry="9" fill="#fde047" />
                      <path d="M27,62 L18,80 L34,74 Z" fill="#f43f5e" />
                      <path d="M63,62 L72,80 L56,74 Z" fill="#f43f5e" />
                      <path d="M45,14 C62,30 62,62 56,78 H34 C28,62 28,30 45,14 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
                      <path d="M36,28 Q45,14 54,28 Z" fill="#f43f5e" />
                      <circle cx="45" cy="48" r="9" fill="#38bdf8" stroke="#bae6fd" strokeWidth="3" />
                    </svg>
                  </div>
                ) : (
                  <div
                    className="hidden sm:block absolute left-5 md:left-11 opacity-85"
                    style={{ top: `${Math.min(86, topPct + 9)}%` }}
                  >
                    <svg viewBox="0 0 100 80" className="h-16 w-20 animate-scenery-drift">
                      <rect x="8" y="28" width="24" height="22" rx="3" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
                      <rect x="68" y="28" width="24" height="22" rx="3" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
                      <rect x="36" y="24" width="28" height="30" rx="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
                      <line x1="50" y1="24" x2="50" y2="10" stroke="#94a3b8" strokeWidth="2.5" />
                      <circle cx="50" cy="8" r="4" fill="#fbbf24" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            );
          })}

          {/* Grand Waving Finish Arch at bottom of Level 4 */}
          {isLastZone && (
            <div className="absolute inset-x-0 bottom-2 flex justify-center opacity-90">
              <svg viewBox="0 0 260 72" className="h-16 w-60 drop-shadow-sm">
                <path
                  d="M28,70 V26 A102,26 0 0,1 232,26 V70"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <circle cx="28" cy="24" r="7" fill="#f97316" />
                <circle cx="232" cy="24" r="7" fill="#f97316" />
              </svg>
            </div>
          )}
        </>
      )}
    </div>
  );
};
