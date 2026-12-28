import { lesson, show, songLesson, use } from './build.ts';
import type { Chapter } from './types.ts';

/** Chapters about what surrounds the seven letters: accidentals, keys, intervals, chords, other clefs. */

const SHARPS = 'F#4 C5 G4 D5 A4 E4 C#5 G#4 D4 B4';
const FLATS = 'Bb4 E5 A4 D5 G4 C5 Eb4 Ab4 F4 D4';

export const ACCIDENTALS: Chapter = {
  id: 'accidentals',
  title: 'Sharps, flats, naturals',
  summary: 'The notes between the notes.',
  lessons: [
    lesson(
      'sharps',
      'Sharps',
      'A half step up.',
      [
        {
          title: 'Half steps',
          text: 'A half step is the smallest move: from one piano key to the very next, black or white. A sharp raises a note by a half step.',
          score: show('treble', 'F4:h F#4 G4', { names: true }),
        },
        {
          title: 'Sign first, then the note',
          text: 'We say "F sharp" but write the sign in front of the head, on the same line or space. Pick the sharp, then place the note.',
          score: show('treble', 'C#5:h G#4', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'F#4 C#5 G#4 D#5', count: [2, 3] }, 2),
      use('place', { clef: 'treble', pool: SHARPS, count: [3, 6] }, 4),
      use('read', { clef: 'treble', pool: SHARPS, count: [5, 6] }, 2),
    ),
    lesson(
      'flats',
      'Flats',
      'A half step down.',
      [
        {
          title: 'The flat',
          text: 'A flat lowers a note by a half step. Its round belly marks the line or space.',
          score: show('treble', 'B4:h Bb4 A4', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'Bb4 Eb5 Ab4 Db5', count: [2, 3] }, 2),
      use('place', { clef: 'treble', pool: FLATS, count: [3, 6] }, 4),
      use('read', { clef: 'treble', pool: FLATS, count: [5, 6] }, 2),
    ),
    lesson(
      'bar-rule',
      'Until the barline',
      'How long a sign lasts, and how to cancel it.',
      [
        {
          title: 'It stays',
          text: 'An accidental counts for every later note on the same line or space, until the barline. The second F here is F sharp too, without a new sign.',
          score: show('treble', 'F#4:q G4 F#4 A4 | F4:w', { meter: '4/4', names: true }),
        },
        {
          title: 'The natural',
          text: 'To cancel it within the bar, write a natural.',
          score: show('treble', 'F#4:q G4 F4 E4', { meter: '4/4', names: true }),
        },
      ],
      use('read', { clef: 'treble', pool: 'F#4 G4 A4 C#5 B4 D5 E5', count: [4, 6], carry: true }, 3),
      use('choice', { quiz: 'meaning', signs: 'cat:accidentals' }, 2),
      use('read', { clef: 'treble', pool: 'Bb4 Eb5 G4 F4 A4 C5 D4', count: [5, 6], carry: true }, 3),
    ),
    lesson(
      'bass-accidentals',
      'In the bass clef',
      'The same signs, one clef down.',
      [
        {
          title: 'Nothing new',
          text: 'Accidentals work the same in every clef. Find the letter first, then add the sign.',
          score: show('bass', 'F#3:h Bb2 C#3 Eb3', { names: true }),
        },
      ],
      use('place', { clef: 'bass', pool: 'F#3 C#3 G#2 D3 A2 B2 E3', count: [3, 5] }, 3),
      use('place', { clef: 'bass', pool: 'Bb2 Eb3 Ab3 C3 D3 F3 G2', count: [3, 5] }, 3),
      use('read', { clef: 'bass', pool: 'F#3 C3 G#2 D3 A2 B2 E3', count: [5, 6] }, 2),
    ),
    lesson(
      'enharmonics',
      'Two names, one key',
      'F sharp is also G flat.',
      [
        {
          title: 'Same key, other spelling',
          text: 'F sharp and G flat are the same key on the piano, but not the same note on paper. The spelling tells where the music is going.',
          score: show('treble', 'F#4:h Gb4', { names: true }),
        },
        {
          title: 'White keys too',
          text: 'Between E and F, and between B and C, there is no black key. So E sharp sounds like F, and C flat sounds like B.',
          score: show('treble', 'E#4:h F4 Cb5 B4', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'F#4 Gb4 C#5 Db5 G#4 Ab4 A#4 Bb4 D#5 Eb5', count: [2, 4] }, 4),
      use('read', { clef: 'treble', pool: 'F#4 Gb4 C#5 Db5 G#4 Ab4 A#4 Bb4 D#5 Eb5 E#4 Cb5', count: [4, 5] }, 3),
    ),
  ],
};

export const KEYS: Chapter = {
  id: 'keys',
  title: 'Keys',
  summary: 'Key signatures, and reading inside them.',
  lessons: [
    lesson(
      'scales',
      'Why keys exist',
      'The pattern behind the major scale.',
      [
        {
          title: 'Whole, whole, half',
          text: 'A major scale climbs: whole, whole, half, whole, whole, whole, half. From C that needs only white keys.',
          score: show('treble', 'C4:q D4 E4 F4 G4 A4 B4 C5', { names: true }),
        },
        {
          title: 'Starting on G',
          text: 'From G the same pattern needs an F sharp. Instead of writing it every time, we put it once at the start of the line: a key signature.',
          score: show('treble', 'G4:q A4 B4 C5 D5 E5 F#5 G5', { key: 1, names: true }),
        },
      ],
      use('read', { clef: 'treble', pool: 'E4-G5', key: 1, count: [5, 7] }, 3),
      use('place', { clef: 'treble', pool: 'E4-G5', key: 1, count: [4, 6], accidentals: true }, 3),
    ),
    lesson(
      'sharp-keys',
      'Sharp keys',
      'F C G D A E B.',
      [
        {
          title: 'Always the same order',
          text: 'Sharps arrive in a fixed order: F C G D A E B. "Father Charles Goes Down And Ends Battle." Each has its fixed place on the staff.',
          score: {
            ...show('treble', 'C#5:w', { key: 7 }),
            staves: [{ clef: 'treble', measures: [{ events: [{ kind: 'space', dur: { value: 'whole', dots: 0 } }], end: 'none' }] }],
          },
        },
        {
          title: 'Name the key',
          text: 'The last sharp is always a half step below the key note. Two sharps, F and C: a half step above C sharp is D, so this is D major.',
          score: { ...show('treble', 'D4:w', { key: 2, names: true }) },
        },
      ],
      use('keysig', { clef: 'treble', keys: [1, 2, 3, 4], tellCount: true }, 4),
      use('choice', { quiz: 'key', clef: 'treble', keys: [1, 2, 3, 4, 5] }, 3),
      use('keysig', { clef: 'treble', keys: [2, 3, 4, 5, 6] }, 2),
    ),
    lesson(
      'flat-keys',
      'Flat keys',
      'B E A D G C F.',
      [
        {
          title: 'The same order, backwards',
          text: 'Flats come as B E A D G C F: the order of sharps in reverse.',
          score: {
            ...show('treble', 'Cb5:w', { key: -7 }),
            staves: [{ clef: 'treble', measures: [{ events: [{ kind: 'space', dur: { value: 'whole', dots: 0 } }], end: 'none' }] }],
          },
        },
        {
          title: 'Name the key',
          text: 'With two or more flats, the second to last one names the key. Flats on B, E and A: that is E flat major. One flat alone is F major.',
          score: show('treble', 'Eb4:w', { key: -3, names: true }),
        },
      ],
      use('keysig', { clef: 'treble', keys: [-1, -2, -3, -4], tellCount: true }, 4),
      use('choice', { quiz: 'key', clef: 'treble', keys: [-1, -2, -3, -4, -5] }, 3),
      use('keysig', { clef: 'treble', keys: [-2, -3, -4, -5, -6] }, 2),
    ),
    lesson(
      'bass-keys',
      'Signatures in the bass',
      'The same shapes, one line lower.',
      [
        {
          title: 'Same pattern, other lines',
          text: 'In the bass clef the whole pattern sits one line lower, because every letter does.',
          score: show('bass', 'A2:w', { key: 3, names: true }),
        },
      ],
      use('keysig', { clef: 'bass', keys: [1, -1, 2, -2, 3, -3], tellCount: true }, 4),
      use('choice', { quiz: 'key', clef: 'bass', keys: [1, -1, 2, -2, 3, -3, 4, -4] }, 3),
      use('keysig', { clef: 'bass', keys: [2, -2, 3, -3, 4, -4] }, 2),
    ),
    lesson(
      'reading-in-key',
      'Reading in a key',
      'Keep the signature in mind.',
      [
        {
          title: 'It never goes away',
          text: 'The signature applies to every octave and lasts the whole piece. In D major every F and every C is sharp, unless a natural says otherwise.',
          score: show('treble', 'D4:q F#4 A4 C#5 D5 C#5 A4 F#4', { key: 2, names: true }),
        },
      ],
      use('read', { clef: 'treble', pool: 'D4-F5', key: 2, count: [5, 7] }, 2),
      use('place', { clef: 'treble', pool: 'D4-F5', key: 2, count: [5, 6], accidentals: true }, 2),
      use('read', { clef: 'bass', pool: 'G2-B3', key: -2, count: [5, 7] }, 2),
      use('place', { clef: 'bass', pool: 'G2-B3', key: -3, count: [5, 6], accidentals: true }, 2),
    ),
    lesson(
      'minor-keys',
      'Minor keys',
      'The darker twins.',
      [
        {
          title: 'Shared signatures',
          text: 'Every major key has a relative minor with the same signature, three half steps lower. C major and A minor both have none; G major and E minor share one sharp.',
          score: show('treble', 'E4:q F#4 G4 A4 B4 C5 D5 E5', { key: 1, names: true }),
        },
      ],
      use('choice', { quiz: 'key', clef: 'treble', keys: [1, -1, 2, -2, 3, -3], mode: 'minor' }, 4),
      use('keysig', { clef: 'treble', keys: [1, -1, 2, -2, 3, -3], mode: 'minor' }, 4),
    ),
    songLesson('ode-bass', 'D major, in the clef Beethoven chose.'),
  ],
};

export const HARMONY: Chapter = {
  id: 'harmony',
  title: 'Intervals and chords',
  summary: 'Reading shapes instead of single notes.',
  lessons: [
    lesson(
      'interval-numbers',
      'Counting intervals',
      'Seconds, thirds and beyond.',
      [
        {
          title: 'Count both ends',
          text: 'An interval is named by the letters it spans, both ends included. C to E is C-D-E: a third.',
          score: show('treble', 'C4:h E4', { names: true }),
        },
        {
          title: 'See the shape',
          text: 'Line to line or space to space is always an odd number: 3rd, 5th, 7th. Line to space is always even: 2nd, 4th, 6th, octave.',
          score: show('treble', 'E4+G4:h E4+B4 E4+F4 E4+A4'),
        },
      ],
      use('choice', { quiz: 'interval', clef: 'treble', roots: 'C4-C5', intervals: 'M2 M3 P4 P5', numberOnly: true }, 3),
      use('place', { clef: 'treble', pool: 'C4 F4 G4', count: [1, 1], ask: 'interval', intervals: 'M2 M3 P5 P8' }, 3),
      use('choice', { quiz: 'interval', clef: 'treble', roots: 'C4-A4', intervals: 'M2 M3 P4 P5 M6 M7 P8', numberOnly: true }, 3),
    ),
    lesson(
      'interval-quality',
      'Major, minor, perfect',
      'The exact size.',
      [
        {
          title: 'Two sizes of third',
          text: 'C to E spans four half steps: a major third. C to E flat spans three: a minor third. Seconds, thirds, sixths and sevenths come in major and minor.',
          score: show('treble', 'C4+E4:h C4+Eb4'),
        },
        {
          title: 'Perfect ones',
          text: 'Fourths, fifths and octaves are called perfect: 5, 7 and 12 half steps. One half step wider is augmented, one narrower is diminished.',
          score: show('treble', 'C4+F4:h C4+G4 C4+C5'),
        },
      ],
      use('choice', { quiz: 'interval', clef: 'treble', roots: 'C4-A4', intervals: 'm2 M2 m3 M3' }, 3),
      use('place', { clef: 'treble', pool: 'C4-A4', count: [1, 1], ask: 'interval', intervals: 'm3 M3 P5', accidentals: true }, 3),
      use('choice', { quiz: 'interval', clef: 'treble', roots: 'C4-G4', intervals: 'P4 A4 d5 P5 m6 M6 m7 M7' }, 3),
      use('place', { clef: 'treble', pool: 'C4-F4', count: [1, 1], ask: 'interval', intervals: 'm2 P4 m6 M6 m7 M7', accidentals: true }, 3),
    ),
    lesson(
      'triads',
      'Triads',
      'Three notes, stacked in thirds.',
      [
        {
          title: 'A snowman',
          text: 'A triad is a root with a third and a fifth above it. All three sit on lines, or all three in spaces.',
          score: show('treble', 'C4+E4+G4:h F4+A4+C5'),
        },
        {
          title: 'Major and minor',
          text: 'Major: a major third below a minor third. Minor: the other way round. Only the middle note moves.',
          score: show('treble', 'C4+E4+G4:h C4+Eb4+G4'),
        },
      ],
      use('stack', { clef: 'treble', roots: 'C4 F4 G4', chords: ['major'] }, 2),
      use('stack', { clef: 'treble', roots: 'C4-A4', chords: ['major', 'minor'] }, 3),
      use('choice', { quiz: 'chord', clef: 'treble', roots: 'C4-A4', chords: ['major', 'minor', 'dim', 'aug'] }, 3),
      use('stack', { clef: 'bass', roots: 'G2-D3', chords: ['major', 'minor'] }, 2),
    ),
    lesson(
      'chord-colours',
      'Diminished and augmented',
      'Narrower, wider.',
      [
        {
          title: 'Bending the fifth',
          text: 'Two minor thirds make a diminished triad: tense, wanting to move. Two major thirds make an augmented one: floating, undecided.',
          score: show('treble', 'B3+D4+F4:h C4+E4+G#4'),
        },
      ],
      use('choice', { quiz: 'chord', clef: 'treble', roots: 'C4-A4', chords: ['major', 'minor', 'dim', 'aug'] }, 3),
      use('stack', { clef: 'treble', roots: 'C4-A4', chords: ['dim', 'aug', 'major', 'minor'] }, 5),
    ),
    lesson(
      'inversions',
      'Inversions',
      'The same chord, turned over.',
      [
        {
          title: 'Move the bottom to the top',
          text: 'With the root lowest, a chord is in root position. Lift the lowest note an octave for the first inversion, once more for the second. The root is the upper note of the gap.',
          score: show('treble', 'C4+E4+G4:h E4+G4+C5 G4+C5+E5'),
        },
      ],
      use('stack', { clef: 'treble', roots: 'C4-F4', chords: ['major'], inversions: [0, 1] }, 3),
      use('stack', { clef: 'treble', roots: 'C4-F4', chords: ['major', 'minor'], inversions: [1, 2] }, 4),
    ),
    lesson(
      'sevenths',
      'Seventh chords',
      'One more third on top.',
      [
        {
          title: 'Four notes',
          text: 'Add a third to a triad and you get a seventh chord. The dominant seventh, a major triad with a minor seventh, leads home: G7 wants to go to C.',
          score: show('treble', 'G4+B4+D5+F5:h C5+E5+G5'),
        },
      ],
      use('choice', { quiz: 'chord', clef: 'treble', roots: 'C4-F4', chords: ['dom7', 'maj7', 'min7', 'major'] }, 3),
      use('stack', { clef: 'treble', roots: 'C4-G4', chords: ['dom7', 'maj7', 'min7'] }, 5),
    ),
  ],
};

export const MASTERY: Chapter = {
  id: 'mastery',
  title: 'Real pages',
  summary: 'The moving C clef, and whole melodies from memory of the rules.',
  lessons: [
    songLesson('minuet', 'G major, stepping in eighths.', true),
    songLesson('grace', 'A pickup and wide steps in 3/4.', true),
    lesson(
      'alto-clef',
      'Alto clef',
      'The viola\u2019s home.',
      [
        {
          title: 'C in the middle',
          text: 'The C clef points at middle C. As the alto clef it sits on the 3rd line, right between treble and bass.',
          score: show('alto', 'F3:q A3 C4 E4 G4', { names: true }),
        },
      ],
      use('place', { clef: 'alto', pool: 'A3-E4', count: [3, 5], landmarks: 'C4' }, 3),
      use('read', { clef: 'alto', pool: 'F3-G4', count: [5, 6] }, 2),
      use('place', { clef: 'alto', pool: 'F3-G4', count: [5, 7] }, 3),
    ),
    lesson(
      'tenor-clef',
      'Tenor clef',
      'The cello\u2019s high ground.',
      [
        {
          title: 'The same sign, one line up',
          text: 'As the tenor clef, the C clef sits on the 4th line. Cellos, bassoons and trombones use it to avoid ledger lines.',
          score: show('tenor', 'D3:q G3 C4 E4', { names: true }),
        },
      ],
      use('place', { clef: 'tenor', pool: 'A3-E4', count: [3, 5], landmarks: 'C4' }, 3),
      use('read', { clef: 'tenor', pool: 'D3-E4', count: [5, 6] }, 2),
      use('place', { clef: 'tenor', pool: 'D3-E4', count: [5, 7] }, 3),
    ),
    songLesson('greensleeves', 'Dotted 6/8 and accidentals.', true),
    songLesson('mountain', 'Bass clef, two sharps and troll magic.', true),
    songLesson('elise', 'Sixteenths in 3/8.', true),
  ],
};
