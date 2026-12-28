import { type Rng, weighted } from '../core/rng.ts';
import { type ClefId, stepOf } from '../theory/clef.ts';
import { type Fifths, keyAlter } from '../theory/key.ts';
import { diatonic, fromDiatonic, type Pitch, parsePitch, pitchId } from '../theory/pitch.ts';

/** What generators know about the moment they are asked for a question. */
export interface MakeContext {
  readonly rng: Rng;
  /** 0 at the start of a lesson, 1 at its end: questions grow with it. */
  readonly level: number;
  /** How much a note deserves practice; 1 is neutral. */
  readonly need: (clef: ClefId, pitch: Pitch) => number;
}

/** A range such as "C4-G5", or a list such as "F4 A4 C5 E5". */
export type Pool = string;

export function poolPitches(pool: Pool, key: Fifths = 0): Pitch[] {
  const range = /^(\S+)-([A-G]\S*)$/.exec(pool);
  if (!range) return pool.split(' ').map(parsePitch);
  const low = diatonic(parsePitch(range[1] as string));
  const high = diatonic(parsePitch(range[2] as string));
  return Array.from({ length: high - low + 1 }, (_, i) => {
    const p = fromDiatonic(low + i);
    return { ...p, alter: keyAlter(key, p.letter) };
  });
}

/** A count that grows from the first number to the second during a lesson. */
export function scaled([from, to]: readonly [number, number], level: number): number {
  return Math.round(from + (to - from) * level);
}

/**
 * A phrase that covers what needs practice but still sings: small steps are
 * likelier than leaps, and a note never comes three times in a row.
 */
export function phrase(ctx: MakeContext, clefOf: (p: Pitch) => ClefId, pool: readonly Pitch[], count: number, distinct = false): Pitch[] {
  const out: Pitch[] = [];
  const used = new Map<string, number>();
  while (out.length < count) {
    const last = out.at(-1);
    const before = out.at(-2);
    let options = pool.filter((p) => !(last && before && p === last && p === before));
    if (distinct) {
      const fresh = options.filter((p) => !out.some((o) => o.letter === p.letter));
      if (fresh.length) options = fresh;
      else break;
    }
    if (!options.length) options = [...pool];
    const next = weighted(ctx.rng, options, (p) => {
      const leap = last ? Math.abs(diatonic(p) - diatonic(last)) : 2;
      const flow = leap === 0 ? 0.35 : 1 / (0.6 + leap * 0.28);
      const seen = used.get(pitchId(p)) ?? 0;
      return (flow * ctx.need(clefOf(p), p)) / (1 + seen * 1.4);
    });
    used.set(pitchId(next), (used.get(pitchId(next)) ?? 0) + 1);
    out.push(next);
  }
  return out;
}

/** Staff steps to keep in view: the staff, what is asked, and a little room for mistakes. */
export function visibleRange(pitches: readonly Pitch[], clef: ClefId): [number, number] {
  const steps = pitches.map((p) => stepOf(p, clef));
  return [Math.min(-2, ...steps.map((s) => s - 1)), Math.max(10, ...steps.map((s) => s + 1))];
}

export function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

export function countWord(n: number): string {
  return COUNT[n] ?? String(n);
}

const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];

export function nth(index: number): string {
  return NTH[index] ?? `${index + 1}th`;
}
