import { pick } from '../core/rng.ts';
import { CLEFS, type ClefId, describeStep, pitchAt } from '../theory/clef.ts';
import { type Fifths, signatureLetters, tonic } from '../theory/key.ts';
import { letterName, noteName } from '../theory/naming.ts';
import type { Alter } from '../theory/pitch.ts';
import { countWord, type MakeContext } from './common.ts';

/** Writing a key signature: the right signs, in the right order, on the right lines. */
export interface KeysigConfig {
  readonly clef: ClefId;
  readonly keys: readonly Fifths[];
  /** Tell how many signs the key has. */
  readonly tellCount?: boolean;
  readonly mode?: 'major' | 'minor';
}

export interface KeysigQuestion {
  readonly prompt: string;
  readonly clef: ClefId;
  readonly key: Fifths;
  readonly alter: Alter;
  readonly steps: readonly number[];
}

export function makeKeysig(config: KeysigConfig, ctx: MakeContext): KeysigQuestion {
  // Easier keys first: the list is ordered, and the window moves along it.
  const window = Math.max(2, Math.ceil(config.keys.length * (0.4 + 0.6 * ctx.level)));
  const key = pick(ctx.rng, config.keys.slice(0, window));
  const mode = config.mode ?? 'major';
  const count = Math.abs(key);
  const kind = `${key > 0 ? 'sharp' : 'flat'}${count === 1 ? '' : 's'}`;
  const name = `${noteName(tonic(key, mode))} ${mode}`;
  const clef = CLEFS[config.clef];
  return {
    prompt: config.tellCount ? `${name} has ${countWord(count)} ${kind}. Write the key signature.` : `Write the key signature of ${name}.`,
    clef: config.clef,
    key,
    alter: key > 0 ? 1 : -1,
    steps: (key > 0 ? clef.sharpSteps : clef.flatSteps).slice(0, count),
  };
}

export function judgeKeysig(q: KeysigQuestion, index: number, step: number, sign: Alter): { ok: boolean; message?: string } {
  if (sign !== q.alter) return { ok: false, message: `This key uses ${q.alter > 0 ? 'sharps' : 'flats'}.` };
  const goal = q.steps[index] as number;
  if (step === goal) return { ok: true };
  const letter = signatureLetters(q.key)[index] as 0;
  const placed = pitchAt(step, q.clef);
  if (placed.letter === letter) {
    return { ok: false, message: `${letterName(letter)} is right, but by custom it goes on the ${describeStep(goal)}.` };
  }
  const order = signatureLetters(q.alter * 7)
    .map(letterName)
    .join(' ');
  return { ok: false, message: `That is ${letterName(placed.letter)}. The order is ${order}, so ${letterName(letter)} comes next.` };
}
