import { type Rng, weighted } from '../core/rng.ts';
import { type Duration, parseDuration, ticks } from '../theory/duration.ts';
import { beatTicks, type Meter, measureTicks } from '../theory/meter.ts';

/** Rhythms are assembled from small patterns, so that they always respect the beat. */

export interface RhythmItem {
  readonly dur: Duration;
  readonly rest: boolean;
}

/** "e. s" is a dotted eighth and a sixteenth; a leading r makes a rest: "rq", "re e". */
export type Pattern = string;

export function parsePattern(pattern: Pattern): RhythmItem[] {
  return pattern.split(' ').map((token) => {
    const rest = token.startsWith('r');
    return { rest, dur: parseDuration(rest ? token.slice(1) : token) };
  });
}

export function rhythmTicks(items: readonly RhythmItem[]): number {
  return items.reduce((sum, i) => sum + ticks(i.dur), 0);
}

export function makeRhythm(rng: Rng, meter: Meter, patterns: readonly Pattern[]): RhythmItem[] {
  const total = measureTicks(meter);
  const beat = beatTicks(meter);
  // A pattern must fill whole beats: "q." belongs in 6/8, "e e" does not.
  const parsed = patterns
    .map((p) => ({ items: parsePattern(p), length: rhythmTicks(parsePattern(p)) }))
    .filter((p) => p.length % beat === 0);
  const out: RhythmItem[] = [];
  let previous = -1;
  for (let at = 0; at < total; ) {
    const fitting = parsed
      .map((_, i) => i)
      .filter((i) => {
        const { length } = parsed[i] as (typeof parsed)[number];
        if (at + length > total) return false;
        // In 4/4 nothing may hide the third beat, except a note that starts the bar.
        return !(meter.beats === 4 && at === beat && length > beat);
      });
    if (!fitting.length) throw new Error(`No pattern fits ${total - at} ticks of ${meter.beats}/${meter.unit}`);
    const choice = weighted(rng, fitting, (i) => (i === previous ? 0.4 : 1));
    previous = choice;
    const { items, length } = parsed[choice] as (typeof parsed)[number];
    out.push(...items);
    at += length;
  }
  // Silence only makes sense between notes.
  return out.some((i) => !i.rest) ? out : makeRhythm(rng, meter, patterns);
}
