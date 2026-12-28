import { music } from '../engraving/notation.ts';
import type { NoteEvent, Score, ScoreEvent } from '../engraving/score.ts';
import type { ClefId } from '../theory/clef.ts';
import { meter } from '../theory/meter.ts';
import { noteName, noteNameWithOctave } from '../theory/naming.ts';
import { song } from './songs.ts';
import type { Card, ExerciseConfigs, ExerciseId, ExerciseSpec, Lesson } from './types.ts';

/** Small helpers that keep the lesson files readable. */

export function use<K extends ExerciseId>(type: K, config: ExerciseConfigs[K], times = 1): ExerciseSpec[] {
  return Array.from({ length: times }, () => ({ type, config }) as ExerciseSpec);
}

export function lesson(id: string, title: string, summary: string, cards: readonly Card[], ...rounds: ExerciseSpec[][]): Lesson {
  return { id, title, summary, cards, rounds: rounds.flat() };
}

export function songLesson(id: string, summary: string, write = false): Lesson {
  const s = song(id);
  const card: Card = {
    title: s.title,
    text: `${s.by}. ${s.note} ${write ? 'Pick each note value, then place it.' : 'Place it phrase by phrase, then hear it whole.'}`,
  };
  return lesson(
    `${write ? 'write' : 'song'}-${id}`,
    s.title,
    summary,
    [card],
    s.phrases.flatMap((_, phrase) => use('song', { song: id, phrase, write })),
  );
}

interface ShowOptions {
  readonly meter?: string;
  readonly key?: number;
  /** Print note names under the staff. */
  readonly names?: boolean | 'octave';
}

/** Music for a card, in the notation of engraving/notation.ts. */
export function show(clef: ClefId, text: string, options: ShowOptions = {}): Score {
  const label = (e: ScoreEvent): ScoreEvent => {
    if (!options.names || e.kind !== 'note') return e;
    const name = options.names === 'octave' ? noteNameWithOctave : noteName;
    // Getter: names follow the naming setting even though lessons are built once.
    return Object.defineProperty({ ...(e as NoteEvent) }, 'label', { enumerable: true, get: () => e.pitches.map(name).join(' ') });
  };
  const measures = music(text).map((m) => ({ ...m, events: m.events.map(label), ...(options.meter ? {} : { end: 'none' as const }) }));
  return {
    staves: [{ clef, measures }],
    key: options.key,
    meter: options.meter ? meter(options.meter) : undefined,
    even: !options.meter,
  };
}
