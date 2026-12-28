import { type Alter, diatonic, fromDiatonic, midi, type Pitch } from './pitch.ts';

export type Quality = 'P' | 'M' | 'm' | 'A' | 'd';

export interface Interval {
  readonly quality: Quality;
  /** 1 = unison, 2 = second ... 8 = octave. Counted inclusively. */
  readonly number: number;
}

/** Semitones of the major or perfect interval of each number. */
const NATURAL = [0, 2, 4, 5, 7, 9, 11, 12];
const PERFECT = new Set([1, 4, 5, 8]);

/** Reads "M3", "P5", "m7". */
export function interval(text: string): Interval {
  const number = Number(text.slice(1));
  const quality = text[0] as Quality;
  if (!'PMmAd'.includes(quality) || !(number >= 1 && number <= 8)) {
    throw new Error(`Not an interval: ${text}`);
  }
  if ((quality === 'P') !== PERFECT.has(number) && quality !== 'A' && quality !== 'd') {
    throw new Error(`No such interval: ${text}`);
  }
  return { quality, number };
}

export function semitones(i: Interval): number {
  const base = NATURAL[i.number - 1] as number;
  switch (i.quality) {
    case 'm':
      return base - 1;
    case 'A':
      return base + 1;
    case 'd':
      return base - (PERFECT.has(i.number) ? 1 : 2);
    default:
      return base;
  }
}

/** The correctly spelled note above (or below) a root. */
export function transpose(root: Pitch, i: Interval, direction: 1 | -1 = 1): Pitch {
  const target = fromDiatonic(diatonic(root) + direction * (i.number - 1));
  const alter = midi(root) + direction * semitones(i) - midi(target);
  if (Math.abs(alter) > 2) throw new Error('Interval needs more than a double accidental');
  return { ...target, alter: alter as Alter };
}

const NUMBER_NAMES = ['unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'octave'];
const QUALITY_NAMES: Record<Quality, string> = {
  P: 'perfect',
  M: 'major',
  m: 'minor',
  A: 'augmented',
  d: 'diminished',
};

export function intervalNumberName(number: number): string {
  return NUMBER_NAMES[number - 1] ?? `${number}th`;
}

export function intervalName(i: Interval): string {
  return `${QUALITY_NAMES[i.quality]} ${intervalNumberName(i.number)}`;
}
