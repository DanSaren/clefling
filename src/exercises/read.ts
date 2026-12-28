import { pick } from '../core/rng.ts';
import type { ClefId } from '../theory/clef.ts';
import type { Fifths } from '../theory/key.ts';
import type { Pitch } from '../theory/pitch.ts';
import { type MakeContext, type Pool, phrase, poolPitches, scaled, visibleRange } from './common.ts';

/** The reverse skill: the notes are printed, the learner names them. */
export interface ReadConfig {
  readonly clef: ClefId;
  readonly pool: Pool;
  readonly count: readonly [number, number];
  readonly key?: Fifths;
  /** Every note counts, but only one accidental is printed: "it lasts until the barline". */
  readonly carry?: boolean;
}

export interface ReadQuestion {
  readonly prompt: string;
  readonly clef: ClefId;
  readonly key: Fifths;
  readonly notes: readonly Pitch[];
  /** True when answers may need a sharp or flat. */
  readonly accidentals: boolean;
  readonly range: readonly [number, number];
}

export function makeRead(config: ReadConfig, ctx: MakeContext): ReadQuestion {
  const { clef, key = 0 } = config;
  const pool = poolPitches(config.pool, key);
  let notes = phrase(ctx, () => clef, pool, scaled(config.count, ctx.level), !config.carry && !key && pool.some((p) => p.alter));
  if (config.carry)
    notes = carried(
      notes,
      pick(
        ctx.rng,
        pool.filter((p) => p.alter !== 0),
      ),
    );
  return {
    prompt: config.carry
      ? 'Name the notes. A sharp or flat lasts until the barline.'
      : key
        ? 'Name the notes. Mind the key signature.'
        : 'Name the notes, one by one.',
    clef,
    key,
    notes,
    accidentals: notes.some((p) => p.alter !== 0),
    range: visibleRange(notes, clef),
  };
}

/** Puts one altered note into the bar twice: the second time, its sign is no longer printed. */
function carried(notes: readonly Pitch[], altered: Pitch): Pitch[] {
  const others = notes.filter((p) => p.letter !== altered.letter);
  return [altered, ...others.slice(0, 1), altered, ...others.slice(1, Math.max(1, notes.length - 2))];
}
