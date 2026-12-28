import { type Duration, parseDuration } from '../theory/duration.ts';
import { parsePitch } from '../theory/pitch.ts';
import type { Mark, Measure, ScoreEvent } from './score.ts';

/**
 * A compact way to write music in source code:
 *
 *   C4:q D4 E4:e(staccato) F4~ | F4:h r:q C4+E4+G4:q(f,accent) |
 *
 * pitch or r (rest), joined with + for chords; ":" and a value (w h q e s, with
 * "." for a dot) that stays until the next one; "~" ties to the next note;
 * marks in brackets; "|" ends a bar.
 */
export function music(text: string): Measure[] {
  let value: Duration = parseDuration('q');
  return text
    .split('|')
    .map((bar) => bar.trim())
    .filter(Boolean)
    .map((bar) => ({
      events: bar.split(/\s+/).map((token): ScoreEvent => {
        const match = /^([^:~(]+)(?::([whqes]\.?))?(~)?(?:\(([\w,]+)\))?$/.exec(token);
        if (!match) throw new Error(`Cannot read note "${token}"`);
        const [, what = '', length, tie, markText] = match;
        if (length) value = parseDuration(length);
        const marks = markText ? (markText.split(',') as Mark[]) : undefined;
        if (what === 'r') return { kind: 'rest', dur: value, marks };
        return { kind: 'note', pitches: what.split('+').map(parsePitch), dur: value, tie: !!tie, marks };
      }),
    }));
}
