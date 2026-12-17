import React from 'react';
import { fingerMap, fingerNames } from '@/core/constants/curriculum';

const MINI_NUMBER_ROW: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

const MINI_KEYBOARD_ROWS: string[][] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

interface MiniVirtualKeyboardProps {
  targetChar: string;
  lastHit?: { key: string; ok: boolean; at: number } | null;
  hideTargetHighlight?: boolean;
  caption?: string;
  compact?: boolean;
  showNumberRow?: boolean;
}

export const MiniVirtualKeyboard: React.FC<MiniVirtualKeyboardProps> = ({
  targetChar,
  lastHit,
  hideTargetHighlight = false,
  caption = 'Target Berikutnya:',
  compact = true,
  showNumberRow = false,
}) => {
  const cleanTarget = hideTargetHighlight ? '' : targetChar.toLowerCase();
  const targetFinger = cleanTarget ? (fingerMap[cleanTarget] ?? -1) : -1;
  const targetFingerName = targetFinger >= 0 ? fingerNames[targetFinger] : null;
  const shouldShowNumbers =
    showNumberRow ||
    /^[0-9]$/.test(cleanTarget) ||
    Boolean(lastHit && /^[0-9]$/.test(lastHit.key));
  const rowsToRender = shouldShowNumbers
    ? [MINI_NUMBER_ROW, ...MINI_KEYBOARD_ROWS]
    : MINI_KEYBOARD_ROWS;

  return (
    <div
      className={`shrink-0 rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xs shadow-xs ${
        compact ? 'px-3 py-2 space-y-1.5' : 'p-3 sm:p-4 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold uppercase tracking-wider text-muted-foreground">
            {caption}
          </span>
          {hideTargetHighlight ? (
            <span className="text-muted-foreground font-semibold italic">
              Mode Ingatan — Ketik dari memori otot!
            </span>
          ) : cleanTarget ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono font-black text-primary uppercase">
              <span>{cleanTarget === ' ' ? 'Spasi' : cleanTarget}</span>
              {targetFingerName && (
                <span className="font-sans text-[10px] sm:text-[11px] font-semibold text-foreground">
                  · {targetFingerName}
                </span>
              )}
            </span>
          ) : (
            <span className="text-muted-foreground italic">Siap mengetik...</span>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[10px] sm:text-[11px] text-muted-foreground">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'var(--finger-0)' }} />
          <span>Kelingking</span>
          <span className="inline-block h-2.5 w-2.5 rounded-full ml-1" style={{ background: 'var(--finger-1)' }} />
          <span>Manis</span>
          <span className="inline-block h-2.5 w-2.5 rounded-full ml-1" style={{ background: 'var(--finger-2)' }} />
          <span>Tengah</span>
          <span className="inline-block h-2.5 w-2.5 rounded-full ml-1" style={{ background: 'var(--finger-3)' }} />
          <span>Telunjuk</span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-1">
        {rowsToRender.map((row, rIdx) => {
          const indentIdx = shouldShowNumbers ? Math.max(0, rIdx - 1) : rIdx;
          return (
          <div
            key={rIdx}
            className="flex items-center justify-center gap-1 sm:gap-1.5"
            style={{ paddingLeft: `${indentIdx * 14}px` }}
          >
            {row.map((keyId) => {
              const fingerIdx = fingerMap[keyId] ?? 0;
              const isTarget = Boolean(cleanTarget) && cleanTarget === keyId;
              const isHomeBump = keyId === 'f' || keyId === 'j';
              const recentHit =
                lastHit && Date.now() - lastHit.at < 260 && lastHit.key.toLowerCase() === keyId
                  ? lastHit.ok
                    ? 'ok'
                    : 'bad'
                  : undefined;

              return (
                <div
                  key={keyId}
                  data-active={isTarget ? 'true' : undefined}
                  data-hit={recentHit}
                  className={`key-cap relative grid ${
                    compact ? 'h-7 w-7 sm:h-8 sm:w-8 text-[11px] sm:text-xs' : 'h-9 w-8 sm:h-10 sm:w-10 text-xs sm:text-sm'
                  } place-items-center rounded-lg font-mono font-bold uppercase transition-all ${
                    isTarget ? 'ring-2 ring-primary scale-105 z-10 shadow-md' : 'opacity-90'
                  }`}
                  style={{ ['--finger' as string]: `var(--finger-${fingerIdx})` }}
                  title={`${keyId.toUpperCase()} (${fingerNames[fingerIdx]})`}
                >
                  <span>{keyId}</span>
                  {isHomeBump && (
                    <span className="absolute bottom-0.5 h-0.5 w-2.5 rounded-full bg-current opacity-80" />
                  )}
                </div>
              );
            })}
          </div>
          );
        })}
      </div>
    </div>
  );
};
