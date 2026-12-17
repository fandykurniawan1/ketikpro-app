import { fingerMap, fingerNames, keyFor } from '@/core/constants/curriculum';

export interface FingerInstruction {
  targetKeyId: string;
  keyLabel: string;
  fingerIndex: number;
  fingerLabel: string;
  instructionText: string;
  needShift: boolean;
  shiftSide: 'left' | 'right' | null;
  cssVar: string;
  pastelHex: string;
  borderHex: string;
}

export const FINGER_THREE_PALETTE: Record<number, { pastelHex: string; borderHex: string; textHex: string }> = {
  0: { pastelHex: '#ffe4e6', borderHex: '#fb7185', textHex: '#9f1239' }, // Kelingking kiri
  1: { pastelHex: '#fef3c7', borderHex: '#f59e0b', textHex: '#92400e' }, // Manis kiri
  2: { pastelHex: '#dcfce7', borderHex: '#22c55e', textHex: '#166534' }, // Tengah kiri
  3: { pastelHex: '#cffafe', borderHex: '#06b6d4', textHex: '#155e75' }, // Telunjuk kiri
  4: { pastelHex: '#ffedd5', borderHex: '#fb923c', textHex: '#9a3412' }, // Ibu jari / Spasi (Oranye ceria)
  5: { pastelHex: '#dbeafe', borderHex: '#3b82f6', textHex: '#1e40af' }, // Telunjuk kanan
  6: { pastelHex: '#f3e8ff', borderHex: '#a855f7', textHex: '#6b21a8' }, // Tengah kanan
  7: { pastelHex: '#fce7f3', borderHex: '#ec4899', textHex: '#9d174d' }, // Manis kanan
  8: { pastelHex: '#fee2e2', borderHex: '#f43f5e', textHex: '#9f1239' }, // Kelingking kanan
};

export function formatReadableKeyLabel(keyId: string, originalChar: string): string {
  if (keyId === ' ') return 'Spasi';
  if (keyId === '\n') return 'Enter';
  if (keyId === 'Backspace') return 'Backspace';
  if (originalChar && originalChar !== ' ' && originalChar !== '\n') {
    return originalChar.length === 1 ? originalChar.toUpperCase() : originalChar;
  }
  return keyId.toUpperCase();
}

export function getFingerInstruction(nextChar: string): FingerInstruction {
  if (!nextChar) {
    return {
      targetKeyId: '',
      keyLabel: 'Siap',
      fingerIndex: 3,
      fingerLabel: 'Telunjuk Kiri & Kanan',
      instructionText: 'Letakkan jari di Home Row (F & J)',
      needShift: false,
      shiftSide: null,
      cssVar: 'var(--finger-3)',
      pastelHex: '#ffedd5',
      borderHex: '#f97316',
    };
  }

  const { key, shift } = keyFor(nextChar);
  const fIdx = fingerMap[key] ?? 4;
  const rawFingerName = fingerNames[fIdx] ?? 'Jari Terkait';
  const fingerLabel = rawFingerName.startsWith('Ibu')
    ? 'Ibu Jari'
    : `Jari ${rawFingerName}`;
  const keyLabel = formatReadableKeyLabel(key, nextChar);
  const shiftSide: 'left' | 'right' | null = shift ? (fIdx >= 5 ? 'left' : 'right') : null;
  const palette = FINGER_THREE_PALETTE[fIdx] ?? FINGER_THREE_PALETTE[4]!;

  const instructionText = shift
    ? `${fingerLabel} → ${keyLabel} (+ Shift ${shiftSide === 'left' ? 'Kiri' : 'Kanan'})`
    : `${fingerLabel} → ${keyLabel}`;

  return {
    targetKeyId: key,
    keyLabel,
    fingerIndex: fIdx,
    fingerLabel,
    instructionText,
    needShift: shift,
    shiftSide,
    cssVar: `var(--finger-${fIdx})`,
    pastelHex: palette.pastelHex,
    borderHex: palette.borderHex,
  };
}

export type FingerSlotId = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8';

export const FINGER_SLOT_SPECS: Array<{
  slot: FingerSlotId;
  hand: 'left' | 'right';
  fingerIndex: number;
  homeKeyId: string;
  xOffsetOnHome: number;
}> = [
  { slot: 'L0', hand: 'left', fingerIndex: 0, homeKeyId: 'a', xOffsetOnHome: 0 },
  { slot: 'L1', hand: 'left', fingerIndex: 1, homeKeyId: 's', xOffsetOnHome: 0 },
  { slot: 'L2', hand: 'left', fingerIndex: 2, homeKeyId: 'd', xOffsetOnHome: 0 },
  { slot: 'L3', hand: 'left', fingerIndex: 3, homeKeyId: 'f', xOffsetOnHome: 0 },
  { slot: 'L4', hand: 'left', fingerIndex: 4, homeKeyId: ' ', xOffsetOnHome: -1.32 },
  { slot: 'R4', hand: 'right', fingerIndex: 4, homeKeyId: ' ', xOffsetOnHome: 0.08 },
  { slot: 'R5', hand: 'right', fingerIndex: 5, homeKeyId: 'j', xOffsetOnHome: 0 },
  { slot: 'R6', hand: 'right', fingerIndex: 6, homeKeyId: 'k', xOffsetOnHome: 0 },
  { slot: 'R7', hand: 'right', fingerIndex: 7, homeKeyId: 'l', xOffsetOnHome: 0 },
  { slot: 'R8', hand: 'right', fingerIndex: 8, homeKeyId: ';', xOffsetOnHome: 0 },
];

export function resolveFingerSlotForKey(rawKey: string): FingerSlotId | null {
  if (!rawKey) return null;
  const low = rawKey.toLowerCase();
  if (low === 'shiftl' || low === 'ctrll' || low === 'tab' || low === 'caps' || low === 'win' || low === 'shift') {
    return 'L0';
  }
  if (low === 'altl') return 'L4';
  if (low === 'altr') return 'R4';
  if (low === ' ') return 'R4';
  if (low === 'shiftr' || low === 'ctrlr' || low === 'fn' || low === 'backspace' || rawKey === '\n' || low === 'enter') {
    return 'R8';
  }

  const mappedKey = keyFor(rawKey).key;
  const fIdx = fingerMap[mappedKey];
  if (typeof fIdx !== 'number') return null;

  switch (fIdx) {
    case 0:
      return 'L0';
    case 1:
      return 'L1';
    case 2:
      return 'L2';
    case 3:
      return 'L3';
    case 4:
      return 'R4';
    case 5:
      return 'R5';
    case 6:
      return 'R6';
    case 7:
      return 'R7';
    case 8:
      return 'R8';
    default:
      return null;
  }
}
