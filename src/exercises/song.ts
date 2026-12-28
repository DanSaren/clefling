import type { Song } from '../curriculum/songs.ts';
import { songMeasures } from '../curriculum/songs.ts';
import { music } from '../engraving/notation.ts';
import type { Duration } from '../theory/duration.ts';
import { sameDuration } from '../theory/duration.ts';
import { keyAlter } from '../theory/key.ts';
import { meter } from '../theory/meter.ts';
import { visibleRange } from './common.ts';
import type { PlaceQuestion, Target } from './place.ts';

/** Writes out one phrase of a real melody, using the placing exercise. */
export interface SongConfig {
  readonly song: string;
  readonly phrase: number;
  /** Also choose the note values. */
  readonly write?: boolean;
}

export function makeSongPhrase(s: Song, phrase: number, write: boolean): PlaceQuestion {
  const bars = music(s.phrases[phrase] as string);
  const all = songMeasures(s).flatMap((m) => m.events);
  const values: Duration[] = [];
  let rests = false;
  let altered = false;
  for (const event of all) {
    if (event.kind === 'rest') rests = true;
    if (event.kind === 'note' && event.pitches.some((p) => p.alter !== keyAlter(s.key, p.letter))) altered = true;
    if (!values.some((v) => sameDuration(v, event.dur))) values.push(event.dur);
  }
  const measures = bars.map((bar) =>
    bar.events.map((event): Target => {
      const isNote = event.kind === 'note';
      const pitch = isNote ? event.pitches[0] : undefined;
      return {
        kind: isNote ? 'note' : 'rest',
        pitch: pitch ?? { letter: 6, octave: 4, alter: 0 },
        dur: event.dur,
        staff: 0,
        tie: isNote && event.tie,
        given: !isNote && !write,
      };
    }),
  );
  const pitches = all.flatMap((e) => (e.kind === 'note' ? e.pitches : []));
  return {
    prompt: write ? 'Write this phrase: note values and pitches.' : 'Place the notes of this phrase.',
    // Several octaves of one letter may fit; a melody needs the exact one.
    ask: 'octave',
    clefs: [s.clef],
    measures,
    key: s.key,
    meter: meter(s.meter),
    pickup: phrase === 0 && s.pickup,
    bpm: s.bpm,
    values: write ? values : [],
    rests: rests && write,
    accidentals: altered,
    landmarks: [],
    range: visibleRange(pitches, s.clef),
  };
}
