import { type NoteValue, TICKS_PER_QUARTER } from './duration.ts';

export interface Meter {
  readonly beats: number;
  /** 2, 4, 8: the kind of note the lower number stands for. */
  readonly unit: number;
  /** Written as C or cut C instead of numbers. */
  readonly sign?: 'common' | 'cut';
}

export function meter(text: string): Meter {
  if (text === 'C') return { beats: 4, unit: 4, sign: 'common' };
  if (text === 'C|') return { beats: 2, unit: 2, sign: 'cut' };
  const [beats, unit] = text.split('/').map(Number);
  if (!beats || !unit) throw new Error(`Not a time signature: ${text}`);
  return { beats, unit };
}

export function measureTicks(m: Meter): number {
  return (m.beats * 4 * TICKS_PER_QUARTER) / m.unit;
}

/** 6/8, 9/8 and 12/8 are felt in groups of three. */
export function isCompound(m: Meter): boolean {
  return m.unit === 8 && m.beats > 3 && m.beats % 3 === 0;
}

/** Length of one felt beat; eighth notes are beamed within it. */
export function beatTicks(m: Meter): number {
  const unit = (4 * TICKS_PER_QUARTER) / m.unit;
  // 3/8 is felt as one beat to the bar, so its notes share one beam.
  return isCompound(m) || (m.unit === 8 && m.beats === 3) ? unit * 3 : unit;
}

export function unitName(m: Meter): NoteValue {
  return m.unit === 2 ? 'half' : m.unit === 8 ? 'eighth' : 'quarter';
}

export function meterText(m: Meter): string {
  return `${m.beats}/${m.unit}`;
}
