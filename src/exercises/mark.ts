import { int, pick, shuffle } from '../core/rng.ts';
import type { Barline, Mark } from '../engraving/score.ts';
import type { ClefId } from '../theory/clef.ts';
import type { Pitch } from '../theory/pitch.ts';
import { type MakeContext, nth, type Pool, phrase, poolPitches } from './common.ts';

/** Putting a sign where it belongs in a line of music. */

export type SignId = Mark | 'barDouble' | 'barFinal' | 'barRepeat';

interface SignTask {
  /** What the learner reads; {n} becomes "third". */
  readonly ask: string;
  readonly name: string;
  readonly where: 'note' | 'bar';
}

/** Instructions describe the effect and leave finding the sign to the learner. */
export const SIGN_TASKS: Readonly<Partial<Record<SignId, SignTask>>> = {
  staccato: { name: 'staccato dot', where: 'note', ask: 'Make the {n} note short and detached.' },
  tenuto: { name: 'tenuto line', where: 'note', ask: 'Hold the {n} note for its full length.' },
  accent: { name: 'accent', where: 'note', ask: 'Strike the {n} note harder than its neighbours.' },
  marcato: { name: 'marcato', where: 'note', ask: 'Give the {n} note the strongest accent, marcato.' },
  fermata: { name: 'fermata', where: 'note', ask: 'Let the player hold the {n} note as long as they like.' },
  trill: { name: 'trill', where: 'note', ask: 'Make the {n} note alternate quickly with the note above.' },
  mordent: { name: 'mordent', where: 'note', ask: 'Ornament the {n} note with one quick dip to the note below.' },
  turn: { name: 'turn', where: 'note', ask: 'Let the {n} note circle through its upper and lower neighbours.' },
  pp: { name: 'pianissimo', where: 'note', ask: 'From the {n} note, play very quietly.' },
  p: { name: 'piano', where: 'note', ask: 'From the {n} note, play quietly.' },
  mp: { name: 'mezzo piano', where: 'note', ask: 'From the {n} note, play moderately quietly.' },
  mf: { name: 'mezzo forte', where: 'note', ask: 'From the {n} note, play moderately loudly.' },
  f: { name: 'forte', where: 'note', ask: 'From the {n} note, play loudly.' },
  ff: { name: 'fortissimo', where: 'note', ask: 'From the {n} note, play very loudly.' },
  sfz: { name: 'sforzato', where: 'note', ask: 'Burst out suddenly on the {n} note.' },
  breath: { name: 'breath mark', where: 'note', ask: 'Take a quick breath after the {n} note.' },
  pedal: { name: 'pedal mark', where: 'note', ask: 'Press the sustain pedal down at the {n} note.' },
  barDouble: { name: 'double barline', where: 'bar', ask: 'A new section starts after the {n} bar. Mark it.' },
  barFinal: { name: 'final barline', where: 'bar', ask: 'The piece ends after the {n} bar. Mark it.' },
  barRepeat: { name: 'end repeat', where: 'bar', ask: 'After the {n} bar, go back to the start and play it again. Mark it.' },
};

export interface MarkConfig {
  readonly clef: ClefId;
  readonly pool: Pool;
  readonly signs: readonly SignId[];
  readonly traySize?: number;
}

export interface MarkQuestion {
  readonly prompt: string;
  readonly clef: ClefId;
  readonly sign: SignId;
  readonly where: 'note' | 'bar';
  readonly index: number;
  readonly pitches: readonly Pitch[];
  readonly bars: number;
  readonly tray: readonly SignId[];
}

export function makeMark(config: MarkConfig, ctx: MakeContext): MarkQuestion {
  const sign = pick(ctx.rng, config.signs);
  const task = taskOf(sign);
  const others = shuffle(
    ctx.rng,
    config.signs.filter((s) => s !== sign),
  ).slice(0, (config.traySize ?? 4) - 1);
  const onBar = task.where === 'bar';
  const count = onBar ? 6 : 5;
  const bars = onBar ? 3 : 1;
  // A piece can only end at its end; everything else may stand anywhere.
  const index =
    sign === 'barFinal' ? bars - 1 : onBar ? int(ctx.rng, 0, bars - 2 + (sign === 'barRepeat' ? 1 : 0)) : int(ctx.rng, 0, count - 1);
  return {
    prompt: task.ask.replace('{n}', nth(index)),
    clef: config.clef,
    sign,
    where: task.where,
    index,
    pitches: phrase(ctx, () => config.clef, poolPitches(config.pool), count),
    bars,
    tray: shuffle(ctx.rng, [sign, ...others]),
  };
}

export function taskOf(sign: SignId): SignTask {
  const task = SIGN_TASKS[sign];
  if (!task) throw new Error(`No placing task for ${sign}`);
  return task;
}

export const BARLINE_OF: Readonly<Partial<Record<SignId, Barline>>> = { barDouble: 'double', barFinal: 'final', barRepeat: 'repeat' };

export function judgeMark(q: MarkQuestion, sign: SignId, index: number): { ok: boolean; message?: string } {
  if (sign !== q.sign)
    return {
      ok: false,
      message: `That is the ${taskOf(sign).name}: "${taskOf(sign).ask.replace('the {n}', 'a').replace('After a bar', 'After this bar')}"`,
    };
  if (index !== q.index)
    return { ok: false, message: `Right sign. It belongs ${q.where === 'bar' ? 'at the end of' : 'on'} the ${nth(q.index)} ${q.where}.` };
  return { ok: true };
}
