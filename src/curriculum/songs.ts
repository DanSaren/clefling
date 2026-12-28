import { music } from '../engraving/notation.ts';
import type { Measure, Score } from '../engraving/score.ts';
import type { ClefId } from '../theory/clef.ts';
import type { Fifths } from '../theory/key.ts';
import { meter } from '../theory/meter.ts';

/** Melodies in the public domain, written in the notation of engraving/notation.ts. */
export interface Song {
  readonly id: string;
  readonly title: string;
  readonly by: string;
  readonly note: string;
  readonly clef: ClefId;
  readonly key: Fifths;
  readonly meter: string;
  readonly bpm: number;
  readonly pickup?: boolean;
  /** One string per phrase; each phrase is one round of a song lesson. */
  readonly phrases: readonly string[];
}

export const SONGS: readonly Song[] = [
  {
    id: 'mary',
    title: 'Mary Had a Little Lamb',
    by: 'Traditional, 19th century',
    note: 'Three neighbouring notes, plus one G.',
    clef: 'treble',
    key: 0,
    meter: '4/4',
    bpm: 116,
    phrases: ['E4:q D4 C4 D4 | E4 E4 E4:h', 'D4:q D4 D4:h | E4:q G4 G4:h', 'E4:q D4 C4 D4 | E4 E4 E4 E4', 'D4:q D4 E4 D4 | C4:w'],
  },
  {
    id: 'ode',
    title: 'Ode to Joy',
    by: 'Ludwig van Beethoven, 1824',
    note: 'From the Ninth Symphony, moved to C major.',
    clef: 'treble',
    key: 0,
    meter: '4/4',
    bpm: 120,
    phrases: [
      'E4:q E4 F4 G4 | G4 F4 E4 D4',
      'C4:q C4 D4 E4 | E4:q. D4:e D4:h',
      'E4:q E4 F4 G4 | G4 F4 E4 D4',
      'C4:q C4 D4 E4 | D4:q. C4:e C4:h',
    ],
  },
  {
    id: 'twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    by: 'French folk tune, 18th century',
    note: 'Mozart wrote twelve variations on it.',
    clef: 'treble',
    key: 0,
    meter: '4/4',
    bpm: 112,
    phrases: [
      'C4:q C4 G4 G4 | A4 A4 G4:h',
      'F4:q F4 E4 E4 | D4 D4 C4:h',
      'G4:q G4 F4 F4 | E4 E4 D4:h',
      'G4:q G4 F4 F4 | E4 E4 D4:h',
      'C4:q C4 G4 G4 | A4 A4 G4:h',
      'F4:q F4 E4 E4 | D4 D4 C4:h',
    ],
  },
  {
    id: 'frere',
    title: 'Frère Jacques',
    by: 'French round, 18th century',
    note: 'A round: a second voice may start two bars later.',
    clef: 'bass',
    key: 0,
    meter: '4/4',
    bpm: 120,
    phrases: [
      'C3:q D3 E3 C3 | C3 D3 E3 C3',
      'E3:q F3 G3:h | E3:q F3 G3:h',
      'G3:e A3 G3 F3 E3:q C3 | G3:e A3 G3 F3 E3:q C3',
      'C3:q G2 C3:h | C3:q G2 C3:h',
    ],
  },
  {
    id: 'largo',
    title: 'Largo, "New World"',
    by: 'Antonín Dvořák, 1893',
    note: 'The cor anglais solo, in C major and in longer note values.',
    clef: 'treble',
    key: 0,
    meter: '4/4',
    bpm: 84,
    phrases: [
      'E4:q. G4:e G4:h | E4:q. D4:e C4:h',
      'D4:q. E4:e G4:q. E4:e | D4:w',
      'E4:q. G4:e G4:h | E4:q. D4:e C4:h',
      'D4:q. E4:e D4:q. C4:e | C4:w',
    ],
  },
  {
    id: 'canon',
    title: 'Canon in D, the bass',
    by: 'Johann Pachelbel, about 1690',
    note: 'The cello repeats these eight notes 28 times.',
    clef: 'bass',
    key: 2,
    meter: '4/4',
    bpm: 66,
    phrases: ['D3:q A2 B2 F#2 | G2 D2 G2 A2'],
  },
  {
    id: 'ode-bass',
    title: 'Ode to Joy, as the cellos start it',
    by: 'Ludwig van Beethoven, 1824',
    note: 'In D major, where cellos and basses play it first.',
    clef: 'bass',
    key: 2,
    meter: '4/4',
    bpm: 120,
    phrases: [
      'F#3:q F#3 G3 A3 | A3 G3 F#3 E3',
      'D3:q D3 E3 F#3 | F#3:q. E3:e E3:h',
      'F#3:q F#3 G3 A3 | A3 G3 F#3 E3',
      'D3:q D3 E3 F#3 | E3:q. D3:e D3:h',
    ],
  },
  {
    id: 'grace',
    title: 'Amazing Grace',
    by: 'Traditional American, 1829',
    note: 'Starts with a pickup: one beat before the first full bar.',
    clef: 'treble',
    key: 1,
    meter: '3/4',
    bpm: 92,
    pickup: true,
    phrases: ['D4:q | G4:h B4:e G4 | B4:h A4:q | G4:h E4:q', 'D4:h D4:q | G4:h B4:e G4 | B4:h A4:q', 'D5:h.~ | D5:h'],
  },
  {
    id: 'minuet',
    title: 'Minuet in G',
    by: 'Christian Petzold, before 1725',
    note: 'Long thought to be by Bach, whose wife copied it into her notebook.',
    clef: 'treble',
    key: 1,
    meter: '3/4',
    bpm: 126,
    phrases: [
      'D5:q G4:e A4 B4 C5 | D5:q G4 G4',
      'E5:q C5:e D5 E5 F#5 | G5:q G4 G4',
      'C5:q D5:e C5 B4 A4 | B4:q C5:e B4 A4 G4',
      'F#4:q G4:e A4 B4 G4 | A4:h.',
    ],
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves',
    by: 'English, 16th century',
    note: 'A swaying 6/8, with a G sharp leading home to A.',
    clef: 'treble',
    key: 0,
    meter: '6/8',
    bpm: 80,
    pickup: true,
    phrases: [
      'A4:e | C5:q D5:e E5:e. F5:s E5:e | D5:q B4:e G4:e. A4:s B4:e',
      'C5:q A4:e A4:e. G#4:s A4:e | B4:q G#4:e E4:q A4:e',
      'C5:q D5:e E5:e. F5:s E5:e | D5:q B4:e G4:e. A4:s B4:e',
      'C5:e. B4:s A4:e G#4:e. F#4:s G#4:e | A4:q. A4:q',
    ],
  },
  {
    id: 'mountain',
    title: 'In the Hall of the Mountain King',
    by: 'Edvard Grieg, 1875',
    note: 'Creeps up from the depths of the orchestra, full of accidentals.',
    clef: 'bass',
    key: 2,
    meter: '4/4',
    bpm: 120,
    phrases: ['B2:e C#3 D3 E3 F#3 D3 F#3:q', 'E#3:e C#3 E#3:q E3:e C3 E3:q', 'B2:e C#3 D3 E3 F#3 D3 F#3 B3', 'A3:e F#3 D3 F#3 A3:h'],
  },
  {
    id: 'elise',
    title: 'Für Elise',
    by: 'Ludwig van Beethoven, 1810',
    note: 'Sixteenth notes in 3/8, rocking between E and D sharp.',
    clef: 'treble',
    key: 0,
    meter: '3/8',
    bpm: 62,
    pickup: true,
    phrases: [
      'E5:s D#5 | E5 D#5 E5 B4 D5 C5 | A4:e r:s C4 E4 A4',
      'B4:e r:s E4 G#4 B4 | C5:e r:s E4 E5 D#5',
      'E5:s D#5 E5 B4 D5 C5 | A4:e r:s C4 E4 A4',
      'B4:e r:s E4 C5 B4 | A4:q',
    ],
  },
];

export function song(id: string): Song {
  const found = SONGS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown song: ${id}`);
  return found;
}

export function songMeasures(s: Song): Measure[] {
  return s.phrases.flatMap(music).map((m, i) => (i === 0 && s.pickup ? { ...m, pickup: true } : m));
}

export function songScore(s: Song): Score {
  return { staves: [{ clef: s.clef, measures: songMeasures(s) }], key: s.key, meter: meter(s.meter) };
}
