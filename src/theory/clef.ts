import { type Alter, diatonic, fromDiatonic, type Pitch } from './pitch.ts';

export type ClefId = 'treble' | 'bass' | 'alto' | 'tenor';

export interface Clef {
  readonly id: ClefId;
  readonly name: string;
  /** Diatonic index of the note on the bottom line. */
  readonly bottomLine: number;
  /** Staff step the clef sign is centred on (0 = bottom line, 8 = top line). */
  readonly signStep: number;
  /** Steps of the sharps F C G D A E B, and of the flats B E A D G C F. */
  readonly sharpSteps: readonly number[];
  readonly flatSteps: readonly number[];
}

/**
 * Tenor clef is the one that breaks the pattern: its sharps start low, so that
 * the signature never needs a ledger line.
 */
export const CLEFS: Readonly<Record<ClefId, Clef>> = {
  treble: {
    id: 'treble',
    name: 'treble clef',
    bottomLine: 4 * 7 + 2, // E4
    signStep: 2, // curls around G4
    sharpSteps: [8, 5, 9, 6, 3, 7, 4],
    flatSteps: [4, 7, 3, 6, 2, 5, 1],
  },
  bass: {
    id: 'bass',
    name: 'bass clef',
    bottomLine: 2 * 7 + 4, // G2
    signStep: 6, // dots around F3
    sharpSteps: [6, 3, 7, 4, 1, 5, 2],
    flatSteps: [2, 5, 1, 4, 0, 3, -1],
  },
  alto: {
    id: 'alto',
    name: 'alto clef',
    bottomLine: 3 * 7 + 3, // F3
    signStep: 4, // centred on C4
    sharpSteps: [7, 4, 8, 5, 2, 6, 3],
    flatSteps: [3, 6, 2, 5, 1, 4, 0],
  },
  tenor: {
    id: 'tenor',
    name: 'tenor clef',
    bottomLine: 3 * 7 + 1, // D3
    signStep: 6, // centred on C4
    sharpSteps: [2, 6, 3, 7, 4, 8, 5],
    flatSteps: [5, 8, 4, 7, 3, 6, 2],
  },
};

/** Staff step of a pitch: 0 is the bottom line, 1 the space above it, and so on. */
export function stepOf(p: Pitch, clef: ClefId): number {
  return diatonic(p) - CLEFS[clef].bottomLine;
}

export function pitchAt(step: number, clef: ClefId, alter: Alter = 0): Pitch {
  return fromDiatonic(step + CLEFS[clef].bottomLine, alter);
}

export function isLine(step: number): boolean {
  return step % 2 === 0;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th'];

/** "2nd line", "3rd space", "1st ledger line below"... counted the usual way, from the bottom. */
export function describeStep(step: number): string {
  if (step >= 0 && step <= 8) {
    return isLine(step) ? `${ORDINALS[step / 2]} line` : `${ORDINALS[(step - 1) / 2]} space`;
  }
  if (step === -1) return 'space just below the staff';
  if (step === 9) return 'space just above the staff';
  const below = step < 0;
  const side = below ? 'below' : 'above';
  const ledgers = below ? Math.floor(-step / 2) : Math.floor((step - 8) / 2);
  const which = ORDINALS[ledgers - 1] ?? `${ledgers}th`;
  return isLine(step) ? `${which} ledger line ${side}` : `space ${side} the ${which} ledger line ${side}`;
}
