/** Note values, measured in ticks so that dots and beams stay whole numbers. */

export type NoteValue = 'whole' | 'half' | 'quarter' | 'eighth' | 'sixteenth';

export interface Duration {
  readonly value: NoteValue;
  readonly dots: 0 | 1;
}

export const TICKS_PER_QUARTER = 24;

const BASE: Readonly<Record<NoteValue, number>> = {
  whole: 96,
  half: 48,
  quarter: 24,
  eighth: 12,
  sixteenth: 6,
};

export const NOTE_VALUES: readonly NoteValue[] = ['whole', 'half', 'quarter', 'eighth', 'sixteenth'];

export function dur(value: NoteValue, dots: 0 | 1 = 0): Duration {
  return { value, dots };
}

/** A dot adds half of the value it follows. */
export function ticks(d: Duration): number {
  return BASE[d.value] * (d.dots ? 1.5 : 1);
}

export function sameDuration(a: Duration, b: Duration): boolean {
  return a.value === b.value && a.dots === b.dots;
}

/** How many flags or beams a note of this value carries. */
export function flagCount(value: NoteValue): number {
  return value === 'eighth' ? 1 : value === 'sixteenth' ? 2 : 0;
}

export function hasStem(value: NoteValue): boolean {
  return value !== 'whole';
}

export function durationName(d: Duration, kind: 'note' | 'rest' = 'note'): string {
  return `${d.dots ? 'dotted ' : ''}${d.value} ${kind}`;
}

const CODES: Record<string, NoteValue> = {
  w: 'whole',
  h: 'half',
  q: 'quarter',
  e: 'eighth',
  s: 'sixteenth',
};

/** Reads "q", "h." and so on. */
export function parseDuration(text: string): Duration {
  const value = CODES[text[0] ?? ''];
  if (!value || !/^[whqes]\.?$/.test(text)) throw new Error(`Not a duration: ${text}`);
  return dur(value, text.endsWith('.') ? 1 : 0);
}
