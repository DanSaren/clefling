import { interval, transpose } from './interval.ts';
import { type Pitch, pitch } from './pitch.ts';

export type ChordId = 'major' | 'minor' | 'dim' | 'aug' | 'dom7' | 'maj7' | 'min7';

export const CHORDS: Readonly<Record<ChordId, { name: string; intervals: readonly string[] }>> = {
  major: { name: 'major triad', intervals: ['M3', 'P5'] },
  minor: { name: 'minor triad', intervals: ['m3', 'P5'] },
  dim: { name: 'diminished triad', intervals: ['m3', 'd5'] },
  aug: { name: 'augmented triad', intervals: ['M3', 'A5'] },
  dom7: { name: 'dominant seventh', intervals: ['M3', 'P5', 'm7'] },
  maj7: { name: 'major seventh', intervals: ['M3', 'P5', 'M7'] },
  min7: { name: 'minor seventh', intervals: ['m3', 'P5', 'm7'] },
};

export const INVERSION_NAMES = ['root position', 'first inversion', 'second inversion', 'third inversion'];

/** Close-position chord, lowest note first. Each inversion lifts the lowest note an octave. */
export function chord(root: Pitch, id: ChordId, inversion = 0): Pitch[] {
  const notes = [root, ...CHORDS[id].intervals.map((i) => transpose(root, interval(i)))];
  for (let i = 0; i < inversion; i++) {
    const lowest = notes.shift() as Pitch;
    notes.push(pitch(lowest.letter, lowest.octave + 1, lowest.alter));
  }
  return notes;
}
