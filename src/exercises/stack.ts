import { pick } from '../core/rng.ts';
import { CHORDS, type ChordId, chord, INVERSION_NAMES } from '../theory/chord.ts';
import { type ClefId, pitchAt } from '../theory/clef.ts';
import { noteName } from '../theory/naming.ts';
import { type Alter, diatonic, type Pitch, samePitch } from '../theory/pitch.ts';
import { type MakeContext, type Pool, poolPitches, visibleRange } from './common.ts';

/** Building a chord by stacking notes on a given one. */
export interface StackConfig {
  readonly clef: ClefId;
  /** Possible roots. */
  readonly roots: Pool;
  readonly chords: readonly ChordId[];
  readonly inversions?: readonly number[];
}

export interface StackQuestion {
  readonly prompt: string;
  readonly clef: ClefId;
  /** Lowest note first; the first one is printed. */
  readonly notes: readonly Pitch[];
  readonly accidentals: boolean;
  readonly range: readonly [number, number];
}

export function makeStack(config: StackConfig, ctx: MakeContext): StackQuestion {
  const id = pick(ctx.rng, config.chords);
  const inversion = pick(ctx.rng, config.inversions ?? [0]);
  // Leave out spellings that need double accidentals: correct, but no help in learning.
  const roots = poolPitches(config.roots).filter((r) => chord(r, id).every((p) => Math.abs(p.alter) < 2));
  const root = pick(ctx.rng, roots);
  const notes = chord(root, id, inversion);
  const where = inversion ? `, ${INVERSION_NAMES[inversion]}` : '';
  return {
    prompt: `Build ${article(noteName(root))} ${noteName(root)} ${CHORDS[id].name}${where}. The lowest note is given.`,
    clef: config.clef,
    notes,
    accidentals: true,
    range: visibleRange(notes, config.clef),
  };
}

function article(name: string): string {
  return /^[AEFH]/.test(name) && !/^Fa/.test(name) ? 'an' : 'a';
}

export function judgeStack(
  q: StackQuestion,
  placed: readonly Pitch[],
  step: number,
  sign: Alter | null,
): { ok: boolean; pitch: Pitch; message?: string } {
  const pitch = pitchAt(step, q.clef, sign ?? 0);
  if (placed.some((p) => diatonic(p) === diatonic(pitch))) return { ok: false, pitch, message: 'There is already a note there.' };
  if (q.notes.some((p) => samePitch(p, pitch))) return { ok: true, pitch };
  const spot = q.notes.find((p) => diatonic(p) === diatonic(pitch));
  if (spot) {
    return {
      ok: false,
      pitch,
      message: `Right spot, wrong shade: count the half steps. It needs ${spot.alter > 0 ? 'a sharp' : spot.alter < 0 ? 'a flat' : 'no accidental'}.`,
    };
  }
  const line = q.notes[0] as Pitch;
  const sameFamily = q.notes.length === 3 && diatonic(pitch) - diatonic(line) > 7;
  return {
    ok: false,
    pitch,
    message: sameFamily
      ? 'Keep the chord close together, within an octave.'
      : `${noteName(pitch)} is not in this chord. Chords are built by skipping every other letter.`,
  };
}
