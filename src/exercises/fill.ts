import { int, pick } from '../core/rng.ts';
import type { ClefId } from '../theory/clef.ts';
import { type Duration, durationName, parseDuration, ticks } from '../theory/duration.ts';
import { type Meter, measureTicks, meter, meterText } from '../theory/meter.ts';
import type { Pitch } from '../theory/pitch.ts';
import { countWord, type MakeContext, type Pool, phrase, poolPitches } from './common.ts';
import { makeRhythm, type Pattern, type RhythmItem } from './rhythm.ts';

/** Completing a bar: the values have to add up to the time signature. */
export interface FillConfig {
  readonly clef: ClefId;
  readonly pool: Pool;
  readonly meters: readonly string[];
  readonly patterns: readonly Pattern[];
  /** Values in the tray, "q h rq". */
  readonly tray: string;
  /** Ask for an exact number of signs in later rounds. */
  readonly exact?: boolean;
}

export interface FillQuestion {
  readonly prompt: string;
  readonly clef: ClefId;
  readonly meter: Meter;
  /** The bar as composed; items from `from` to `to` (exclusive) are missing. */
  readonly items: readonly RhythmItem[];
  readonly pitches: readonly Pitch[];
  readonly from: number;
  readonly to: number;
  readonly gap: number;
  readonly tray: readonly RhythmItem[];
  readonly exact: number | null;
}

export function makeFill(config: FillConfig, ctx: MakeContext): FillQuestion {
  const m = meter(pick(ctx.rng, config.meters));
  const items = makeRhythm(ctx.rng, m, config.patterns);
  const length = items.length;
  const missing = Math.max(1, Math.min(length > 1 ? length - 1 : 1, int(ctx.rng, 1, 1 + Math.round(ctx.level * 3))));
  const from = int(ctx.rng, 0, length - missing);
  const to = from + missing;
  const gap = items.slice(from, to).reduce((sum, i) => sum + ticks(i.dur), 0);
  const exact = config.exact && ctx.level > 0.4 && missing > 1 ? missing : null;
  return {
    prompt: exact
      ? `Complete the ${meterText(m)} bar with exactly ${countWord(exact)} signs.`
      : `Complete the bar: it needs ${beatsText(m)}.`,
    clef: config.clef,
    meter: m,
    items,
    pitches: phrase(ctx, () => config.clef, poolPitches(config.pool), 16),
    from,
    to,
    gap,
    tray: config.tray.split(' ').map((t) => ({ rest: t.startsWith('r'), dur: parseDuration(t.replace('r', '')) })),
    exact,
  };
}

export function beatsText(m: Meter): string {
  const unit = { 2: 'half', 4: 'quarter', 8: 'eighth' }[m.unit] ?? '';
  return `${countWord(m.beats)} ${unit}-note beats`;
}

export interface FillVerdict {
  readonly ok: boolean;
  readonly full: boolean;
  readonly message?: string;
}

/** Judges adding one more sign to what already fills the gap. */
export function judgeFill(q: FillQuestion, placed: readonly RhythmItem[], next: RhythmItem): FillVerdict {
  const used = placed.reduce((sum, i) => sum + ticks(i.dur), 0);
  const size = ticks(next.dur);
  const left = q.gap - used;
  const kind = next.rest ? 'rest' : 'note';
  if (size > left) {
    return { ok: false, full: false, message: `A ${durationName(next.dur, kind)} is too long: only ${spell(left)} left.` };
  }
  const count = placed.length + 1;
  if (q.exact !== null) {
    if (size === left && count < q.exact) {
      return {
        ok: false,
        full: false,
        message: `That fills the bar with only ${countWord(count)}. Use ${countWord(q.exact)} signs: pick shorter ones.`,
      };
    }
    if (size < left && count >= q.exact) {
      return { ok: false, full: false, message: `That would leave a gap after ${countWord(count)} signs. Pick longer ones, or undo.` };
    }
  }
  return { ok: true, full: size === left };
}

const LENGTHS: readonly [number, string][] = [
  [96, 'a whole note'],
  [72, 'a dotted half'],
  [48, 'a half note'],
  [36, 'a dotted quarter'],
  [24, 'a quarter note'],
  [18, 'a dotted eighth'],
  [12, 'an eighth note'],
  [6, 'a sixteenth note'],
];

/** Says a length in note values: "a half note and an eighth note". */
export function spell(length: number): string {
  const parts: string[] = [];
  let left = length;
  for (const [size, name] of LENGTHS) {
    if (size <= left) {
      parts.push(name);
      left -= size;
    }
  }
  return `${parts.join(' and ')} ${parts.length > 1 ? 'are' : 'is'}`;
}

export function barTicks(q: FillQuestion): number {
  return measureTicks(q.meter);
}

export function asDurations(items: readonly RhythmItem[]): Duration[] {
  return items.map((i) => i.dur);
}
