import { pick } from '../core/rng.ts';
import type { ClefId } from '../theory/clef.ts';
import { TICKS_PER_QUARTER, ticks } from '../theory/duration.ts';
import { beatTicks, type Meter, measureTicks, meter } from '../theory/meter.ts';
import { type MakeContext, scaled } from './common.ts';
import { makeRhythm, type Pattern, type RhythmItem } from './rhythm.ts';

/** Reading rhythm with your hands: tap along with the metronome. */
export interface TapConfig {
  readonly clef: ClefId;
  readonly meters: readonly string[];
  readonly patterns: readonly Pattern[];
  readonly bars: number;
  /** Quarter notes per minute at the start and end of the lesson. */
  readonly bpm: readonly [number, number];
}

export interface TapQuestion {
  readonly prompt: string;
  readonly clef: ClefId;
  readonly meter: Meter;
  readonly bpm: number;
  readonly measures: readonly (readonly RhythmItem[])[];
  /** Seconds from the first downbeat. */
  readonly onsets: readonly number[];
  /** "measure.event" address of every onset. */
  readonly addresses: readonly string[];
  readonly beat: number;
  readonly beatsPerBar: number;
  readonly length: number;
}

export function makeTap(config: TapConfig, ctx: MakeContext): TapQuestion {
  const m = meter(pick(ctx.rng, config.meters));
  const bpm = scaled(config.bpm, ctx.level);
  const second = 60 / bpm / TICKS_PER_QUARTER;
  const measures = Array.from({ length: config.bars }, () => makeRhythm(ctx.rng, m, config.patterns));
  const onsets: number[] = [];
  const addresses: string[] = [];
  let tick = 0;
  measures.forEach((items, b) => {
    items.forEach((item, i) => {
      if (!item.rest) {
        onsets.push(tick * second);
        addresses.push(`${b}.${i}`);
      }
      tick += ticks(item.dur);
    });
  });
  return {
    prompt: 'Tap the rhythm. You get one bar of clicks first.',
    clef: config.clef,
    meter: m,
    bpm,
    measures,
    onsets,
    addresses,
    beat: beatTicks(m) * second,
    beatsPerBar: measureTicks(m) / beatTicks(m),
    length: tick * second,
  };
}

export type TapGrade = 'good' | 'early' | 'late' | 'missed';

export interface TapResult {
  readonly grades: readonly TapGrade[];
  readonly extra: number;
  /** Constant delay that was taken off, in seconds. */
  readonly offset: number;
}

const REACH = 0.24;
const TOLERANCE = 0.1;
const MAX_OFFSET = 0.15;

/**
 * Grades taps against onsets. Speakers, screens and fingers all add a steady
 * delay that is no fault of the player, so the typical offset is removed first
 * and only unevenness counts.
 */
export function judgeTaps(onsets: readonly number[], taps: readonly number[]): TapResult {
  const nearest = onsets.map((o) => taps.reduce((best, t) => (Math.abs(t - o) < Math.abs(best) ? t - o : best), Number.POSITIVE_INFINITY));
  const close = nearest.filter((d) => Math.abs(d) < REACH).sort((a, b) => a - b);
  const median = close.length ? (close[Math.floor(close.length / 2)] as number) : 0;
  const offset = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, median));

  const free = taps.map((t) => t - offset);
  const grades = onsets.map((onset, i): TapGrade => {
    // A tap belongs to the closest onset, never to one beyond its neighbour.
    const before = i > 0 ? (onset - (onsets[i - 1] as number)) / 2 : REACH;
    const after = i < onsets.length - 1 ? ((onsets[i + 1] as number) - onset) / 2 : REACH;
    let best = -1;
    free.forEach((t, k) => {
      const d = t - onset;
      if (
        d > -Math.min(REACH, before) &&
        d <= Math.min(REACH, after) &&
        (best < 0 || Math.abs(d) < Math.abs((free[best] as number) - onset))
      )
        best = k;
    });
    if (best < 0) return 'missed';
    const d = (free[best] as number) - onset;
    free.splice(best, 1);
    return Math.abs(d) <= TOLERANCE ? 'good' : d < 0 ? 'early' : 'late';
  });
  return { grades, extra: free.length, offset };
}
