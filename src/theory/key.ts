import { type Alter, fromDiatonic, LETTERS, type Letter, type Pitch, pitch } from './pitch.ts';

/** Position on the circle of fifths: positive counts sharps, negative counts flats. */
export type Fifths = number;

/** Order in which sharps appear: F C G D A E B. Flats use the reverse. */
export const SHARP_ORDER: readonly Letter[] = [3, 0, 4, 1, 5, 2, 6];
export const FLAT_ORDER: readonly Letter[] = [6, 2, 5, 1, 4, 0, 3];

export interface KeyName {
  readonly letter: Letter;
  readonly alter: Alter;
}

/** The letters a key signature alters, in the order they are written. */
export function signatureLetters(fifths: Fifths): readonly Letter[] {
  return (fifths >= 0 ? SHARP_ORDER : FLAT_ORDER).slice(0, Math.abs(fifths));
}

/** The alteration a key signature gives to a letter. */
export function keyAlter(fifths: Fifths, letter: Letter): Alter {
  if (!signatureLetters(fifths).includes(letter)) return 0;
  return fifths > 0 ? 1 : -1;
}

/** Walks the circle of fifths from C (major) or A (minor). */
export function tonic(fifths: Fifths, mode: 'major' | 'minor' = 'major'): KeyName {
  const position = fifths + (mode === 'minor' ? 3 : 0); // 0 = C, 1 = G, -1 = F ...
  const letter = ((((position * 4) % 7) + 7) % 7) as Letter;
  // F is position -1; every seven fifths further adds a sharp.
  const alter = Math.floor((position + 1) / 7) as Alter;
  return { letter, alter };
}

/** Ascending major or natural minor scale, one octave including the upper tonic. */
export function scale(fifths: Fifths, mode: 'major' | 'minor', octave: number): Pitch[] {
  const start = pitch(tonic(fifths, mode).letter, octave);
  const first = start.octave * 7 + start.letter;
  return Array.from({ length: 8 }, (_, i) => {
    const p = fromDiatonic(first + i);
    return { ...p, alter: keyAlter(fifths, p.letter) };
  });
}

/** Plain-text tonic, "F#" or "Bb". */
export function keyText(key: KeyName): string {
  return LETTERS[key.letter] + (key.alter > 0 ? '#' : key.alter < 0 ? 'b' : '');
}
