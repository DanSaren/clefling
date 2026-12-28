import { lesson, show, songLesson, use } from './build.ts';
import type { Chapter } from './types.ts';

/** Chapters about time: how long notes last, and when they come. */

const POOL = 'G4-D5';

export const VALUES: Chapter = {
  id: 'values',
  title: 'How long a note lasts',
  summary: 'Note values, rests, dots and full bars.',
  lessons: [
    lesson(
      'whole-half-quarter',
      'Whole, half, quarter',
      'The three slow values.',
      [
        {
          title: 'The shape is the length',
          text: 'Height tells the pitch; shape tells the time. An open head without a stem is a whole note: four beats.',
          score: show('treble', 'B4:w', { meter: '4/4' }),
        },
        {
          title: 'Halves and quarters',
          text: 'Add a stem and the note is half as long. Fill the head, and it is halved again: the quarter note, one beat in 4/4.',
          score: show('treble', 'A4:h A4 | A4:q A4 A4 A4', { meter: '4/4' }),
        },
      ],
      use('choice', { quiz: 'name', signs: 'whole-note half-note quarter-note' }, 2),
      use('place', { clef: 'treble', pool: POOL, count: [2, 4], values: 'w h q' }, 3),
      use('fill', { clef: 'treble', pool: POOL, meters: ['4/4'], patterns: ['h', 'q', 'q q'], tray: 'w h q' }, 4),
    ),
    lesson(
      'eighths',
      'Eighths and sixteenths',
      'Flags and beams.',
      [
        {
          title: 'One flag',
          text: 'A flag halves the note again. Two eighth notes fill one quarter-note beat. Side by side, their flags join into a beam.',
          score: show('treble', 'G4:q G4:e G4 A4:q A4:e A4', { meter: '4/4' }),
        },
        {
          title: 'Two flags',
          text: 'A second flag, or a second beam, makes sixteenth notes: four to a beat.',
          score: show('treble', 'G4:s A4 B4 A4 G4:q G4:s A4 B4 A4 G4:q', { meter: '4/4' }),
          bpm: 80,
        },
      ],
      use('choice', { quiz: 'name', signs: 'whole-note half-note quarter-note eighth-note sixteenth-note' }, 2),
      use('place', { clef: 'treble', pool: POOL, count: [3, 4], values: 'h q e s' }, 3),
      use('fill', { clef: 'treble', pool: POOL, meters: ['4/4'], patterns: ['h', 'q', 'e e', 's s s s'], tray: 'h q e s' }, 4),
    ),
    lesson(
      'rests',
      'Rests',
      'Silence is written down too.',
      [
        {
          title: 'Every note has its rest',
          text: 'The whole rest hangs from the 4th line. The half rest sits on the 3rd. They look alike: the heavy one hangs, the light one sits.',
          score: show('treble', 'r:w | r:h B4', { meter: '4/4' }),
        },
        {
          title: 'Shorter rests',
          text: 'The quarter rest is a zigzag. The eighth rest has one hook and the sixteenth rest two, just like the flags.',
          score: show('treble', 'G4:q r G4:e r G4:e. r:s', { meter: '4/4' }),
          bpm: 80,
        },
      ],
      use('choice', { quiz: 'name', signs: 'cat:rests' }, 3),
      use('place', { clef: 'treble', pool: POOL, count: [3, 5], values: 'h q e', rests: true }, 3),
      use(
        'fill',
        {
          clef: 'treble',
          pool: POOL,
          meters: ['4/4'],
          patterns: ['h', 'q', 'rq', 'rh', 'e e', 'e re'],
          tray: 'h q e rh rq re',
          exact: true,
        },
        4,
      ),
    ),
    lesson(
      'dots',
      'Dots',
      'Half as long again.',
      [
        {
          title: 'The dot',
          text: 'A dot behind a note adds half of its length. A half note is 2 beats, so a dotted half is 2 + 1 = 3 beats.',
          score: show('treble', 'G4:h. A4:q', { meter: '4/4' }),
        },
        {
          title: 'Dotted quarter',
          text: 'One and a half beats. An eighth note usually follows to complete the pair: long, short.',
          score: show('treble', 'G4:q. A4:e B4:q. A4:e', { meter: '4/4' }),
        },
      ],
      use('choice', { quiz: 'name', signs: 'dotted-note half-note quarter-note tie staccato' }),
      use('place', { clef: 'treble', pool: POOL, count: [3, 4], values: 'h. q. h q e' }, 3),
      use('fill', { clef: 'treble', pool: POOL, meters: ['4/4'], patterns: ['h.', 'q. e', 'h', 'q', 'e. s'], tray: 'h. h q. q e. e s' }, 4),
    ),
    lesson(
      'three-two',
      '3/4 and 2/4',
      'The numbers at the start.',
      [
        {
          title: 'Time signature',
          text: 'The upper number says how many beats are in a bar. The lower one says which note is one beat: 4 stands for a quarter note. This is 3/4, the waltz.',
          score: show('treble', 'C5:q G4 G4 | C5 G4 G4 | C5:h.', { meter: '3/4' }),
          bpm: 140,
        },
      ],
      use('choice', { quiz: 'meaning', signs: 'four-four three-four six-eight common-time cut-time' }, 2),
      use('fill', { clef: 'treble', pool: POOL, meters: ['3/4'], patterns: ['h', 'q', 'e e', 'h.'], tray: 'h. h q e' }, 3),
      use(
        'fill',
        { clef: 'treble', pool: POOL, meters: ['2/4', '3/4'], patterns: ['h', 'q', 'e e', 'q. e', 'rq'], tray: 'h q. q e rq', exact: true },
        4,
      ),
    ),
    lesson(
      'six-eight',
      '6/8',
      'Two beats that swing in threes.',
      [
        {
          title: 'Six eighths, two beats',
          text: 'In 6/8 the eighth notes come in two groups of three. Count ONE two three FOUR five six. Each beat is a dotted quarter.',
          score: show('treble', 'C5:e B4 A4 G4 A4 B4 | C5:q G4:e C5:q.', { meter: '6/8' }),
          bpm: 90,
        },
        {
          title: '6/8 or 3/4?',
          text: 'Both bars hold six eighth notes. The beams show the difference: two groups of three here, three groups of two in 3/4.',
          score: show('treble', 'G4:q A4:e B4:q A4:e | G4:q. G4', { meter: '6/8' }),
          bpm: 90,
        },
      ],
      use('fill', { clef: 'treble', pool: POOL, meters: ['6/8'], patterns: ['q.', 'e e e', 'q e'], tray: 'q. q e' }, 4),
      use(
        'fill',
        {
          clef: 'treble',
          pool: POOL,
          meters: ['6/8', '3/4', '4/4'],
          patterns: ['q.', 'e e e', 'q e', 'q', 'e e'],
          tray: 'h q. q e',
          exact: true,
        },
        4,
      ),
    ),
    songLesson('twinkle', 'Write it: values and pitches.', true),
  ],
};

export const BEAT: Chapter = {
  id: 'beat',
  title: 'Feeling the beat',
  summary: 'Tap rhythms along with the metronome.',
  lessons: [
    lesson(
      'tap-first',
      'Steady hands',
      'Quarters, halves and wholes.',
      [
        {
          title: 'Tap where notes begin',
          text: 'You hear one bar of clicks, then the music starts. Tap once for every note, at the moment it begins. A half note is one tap that lasts two beats.',
          score: show('treble', 'B4:q B4 B4:h | B4:h B4:q B4', { meter: '4/4' }),
          bpm: 80,
        },
      ],
      use('tap', { clef: 'treble', meters: ['4/4'], patterns: ['q', 'h', 'q q'], bars: 2, bpm: [72, 88] }, 5),
    ),
    lesson(
      'tap-rests',
      'Holding still',
      'Counting through silence.',
      [
        {
          title: 'Do not tap the rests',
          text: 'Keep counting inside. A silent beat takes just as long as a sounding one.',
          score: show('treble', 'B4:q r B4 B4 | r B4 B4:h', { meter: '4/4' }),
          bpm: 80,
        },
      ],
      use('tap', { clef: 'treble', meters: ['4/4', '3/4'], patterns: ['q', 'rq', 'q q', 'h'], bars: 2, bpm: [76, 92] }, 5),
    ),
    lesson(
      'tap-eighths',
      'Eighth notes',
      'Two to a beat.',
      [
        {
          title: 'One-and two-and',
          text: 'Say "and" between the beats. Eighth notes fall on the number and on the "and".',
          score: show('treble', 'B4:q B4:e B4 B4:q B4:e B4', { meter: '4/4' }),
          bpm: 76,
        },
      ],
      use('tap', { clef: 'treble', meters: ['4/4', '2/4', '3/4'], patterns: ['q', 'e e', 'q', 'h'], bars: 2, bpm: [66, 88] }, 6),
    ),
    lesson(
      'tap-dotted',
      'Long, short',
      'Dotted rhythms.',
      [
        {
          title: 'The dot takes the beat',
          text: 'After a dotted quarter, the eighth note comes on the "and" of the second beat: ONE two-AND.',
          score: show('treble', 'B4:q. B4:e B4:q B4 | B4:q. B4:e B4:h', { meter: '4/4' }),
          bpm: 76,
        },
      ],
      use('tap', { clef: 'treble', meters: ['4/4', '2/4'], patterns: ['q. e', 'q', 'e e', 'h'], bars: 2, bpm: [66, 84] }, 6),
    ),
    lesson(
      'tap-six',
      'Swaying in 6/8',
      'Two big beats.',
      [
        {
          title: 'Click on ONE and FOUR',
          text: 'The metronome now clicks the big beats, each three eighth notes long.',
          score: show('treble', 'B4:q B4:e B4 B4 B4 | B4:q. B4:q B4:e', { meter: '6/8' }),
          bpm: 80,
        },
      ],
      use('tap', { clef: 'treble', meters: ['6/8'], patterns: ['q.', 'e e e', 'q e'], bars: 2, bpm: [68, 88] }, 5),
    ),
    lesson(
      'tap-sixteenths',
      'Sixteenths',
      'Four to a beat.',
      [
        {
          title: 'One-e-and-a',
          text: 'Four quick, even taps. Take it slowly; even matters more than fast.',
          score: show('treble', 'B4:s B4 B4 B4 B4:q B4:e B4:s B4 B4:q', { meter: '4/4' }),
          bpm: 60,
        },
      ],
      use('tap', { clef: 'treble', meters: ['4/4', '2/4'], patterns: ['q', 'e e', 's s s s', 'e s s', 'q'], bars: 2, bpm: [50, 66] }, 5),
    ),
    lesson(
      'tempo-words',
      'Tempo words',
      'Largo, allegro and the rest.',
      [
        {
          title: 'Italian for speed',
          text: 'A word above the first bar sets the speed. From slow to fast: largo, adagio, andante, moderato, allegro, presto.',
        },
        { title: 'Changing speed', text: 'Ritardando slows down, accelerando speeds up, and a tempo returns to where you were.' },
      ],
      use('choice', { quiz: 'meaning', signs: 'cat:tempo' }, 5),
      use('choice', { quiz: 'sign', signs: 'cat:tempo' }, 4),
    ),
    songLesson('largo', 'Dotted rhythms from the New World.', true),
  ],
};
