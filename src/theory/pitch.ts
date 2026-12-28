/**
 * Pitches as they are written: a letter, an octave and an alteration.
 * Octaves follow scientific pitch notation, so C4 is middle C and the octave
 * number changes between B and C.
 */

/** 0 = C, 1 = D ... 6 = B */
export type Letter = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** -2 = double flat ... 2 = double sharp */
export type Alter = -2 | -1 | 0 | 1 | 2;

export interface Pitch {
  readonly letter: Letter;
  readonly octave: number;
  readonly alter: Alter;
}

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const SEMITONES = [0, 2, 4, 5, 7, 9, 11] as const;
const ACCIDENTAL_TEXT: Record<string, Alter> = { '': 0, '#': 1, '##': 2, x: 2, b: -1, bb: -2 };

export function pitch(letter: number, octave: number, alter: Alter = 0): Pitch {
  return { letter: letter as Letter, octave, alter };
}

/** Reads "C4", "F#5", "Bb3", "Cx4". */
export function parsePitch(text: string): Pitch {
  const match = /^([A-G])(##|#|x|bb|b)?(-?\d)$/.exec(text);
  if (!match) throw new Error(`Not a pitch: ${text}`);
  const letter = LETTERS.indexOf(match[1] as (typeof LETTERS)[number]);
  return pitch(letter, Number(match[3]), ACCIDENTAL_TEXT[match[2] ?? ''] ?? 0);
}

/** Position on an endless white-key ladder. One staff step is one unit. */
export function diatonic(p: Pitch): number {
  return p.octave * 7 + p.letter;
}

export function fromDiatonic(index: number, alter: Alter = 0): Pitch {
  const octave = Math.floor(index / 7);
  return pitch(index - octave * 7, octave, alter);
}

/** MIDI key number; middle C is 60 and A4 is 69. */
export function midi(p: Pitch): number {
  return 12 * (p.octave + 1) + SEMITONES[p.letter] + p.alter;
}

export function frequency(midiNumber: number): number {
  return 440 * 2 ** ((midiNumber - 69) / 12);
}

/** Same letter and alteration, in any octave. */
export function sameName(a: Pitch, b: Pitch): boolean {
  return a.letter === b.letter && a.alter === b.alter;
}

export function samePitch(a: Pitch, b: Pitch): boolean {
  return sameName(a, b) && a.octave === b.octave;
}

export function withAlter(p: Pitch, alter: Alter): Pitch {
  return { letter: p.letter, octave: p.octave, alter };
}

/** Stable text form, the inverse of parsePitch. */
export function pitchId(p: Pitch): string {
  const alter = { '-2': 'bb', '-1': 'b', '0': '', '1': '#', '2': '##' }[String(p.alter)];
  return `${LETTERS[p.letter]}${alter}${p.octave}`;
}
