import { lesson, show, songLesson, use } from './build.ts';
import type { Chapter } from './types.ts';

/** Chapters about where notes live on the staff. */

export const TREBLE: Chapter = {
  id: 'treble',
  title: 'The high staff',
  summary: 'Treble clef: from middle C to the top of the staff.',
  lessons: [
    lesson(
      'lines-spaces',
      'Lines and spaces',
      'Where a note can sit.',
      [
        {
          title: 'Five lines, four spaces',
          text: 'Music is written on a staff. A note sits on a line, or in a space between two lines. Both are counted from the bottom up.',
          score: show('treble', 'E4:w F4 G4 A4 B4 C5 D5 E5 F5'),
        },
        {
          title: 'Higher is higher',
          text: 'The higher a note sits, the higher it sounds. Each move from a line to the next space is one step.',
          score: show('treble', 'E4:q F4 G4 A4 B4 C5 D5 E5'),
          bpm: 140,
        },
      ],
      use('place', { clef: 'treble', pool: 'E4-F5', count: [2, 5], ask: 'position' }, 7),
    ),
    lesson(
      'first-three',
      'C, D and E',
      'Middle C and its neighbours.',
      [
        {
          title: 'The treble clef',
          text: 'The clef tells which note is which. The treble clef curls around the 2nd line and names it G. It is also called the G clef.',
          score: show('treble', 'G4:w', { names: true }),
        },
        {
          title: 'Middle C',
          text: 'Seven letters, A to G, repeat for ever. Middle C sits just below the staff on a short line of its own, a ledger line. D hangs under the staff and E sits on the lowest line.',
          score: show('treble', 'C4:h D4 E4', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'C4-E4', count: [2, 5], landmarks: 'C4' }, 4),
      use('read', { clef: 'treble', pool: 'C4-E4', count: [4, 5] }),
      use('place', { clef: 'treble', pool: 'C4-E4', count: [5, 6] }, 2),
    ),
    lesson(
      'up-to-g',
      'Up to G',
      'Five notes, one hand.',
      [
        {
          title: 'F and G',
          text: 'F fills the 1st space. G is the line the clef curls around. C to G lie under the five fingers of one hand on a piano.',
          score: show('treble', 'C4:q D4 E4 F4 G4', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'C4-G4', count: [3, 5], landmarks: 'C4 G4' }, 3),
      use('read', { clef: 'treble', pool: 'C4-G4', count: [5, 6] }, 2),
      use('place', { clef: 'treble', pool: 'C4-G4', count: [5, 7] }, 3),
    ),
    songLesson('mary', 'Your first melody.'),
    lesson(
      'spaces',
      'The spaces: F A C E',
      'Four notes that spell a word.',
      [
        {
          title: 'FACE',
          text: 'From the bottom up, the four spaces of the treble staff spell FACE.',
          score: show('treble', 'F4:q A4 C5 E5', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'F4 A4 C5 E5', count: [3, 6] }, 4),
      use('read', { clef: 'treble', pool: 'F4 A4 C5 E5', count: [5, 6] }, 2),
      use('place', { clef: 'treble', pool: 'F4-E5', count: [5, 6] }, 2),
    ),
    lesson(
      'lines',
      'The lines: E G B D F',
      'Every good bird does fly.',
      [
        {
          title: 'Every Good Bird Does Fly',
          text: 'The first letters give the five lines, from the bottom up: E G B D F.',
          score: show('treble', 'E4:q G4 B4 D5 F5', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'E4 G4 B4 D5 F5', count: [3, 6] }, 4),
      use('read', { clef: 'treble', pool: 'E4 G4 B4 D5 F5', count: [5, 6] }, 2),
      use('place', { clef: 'treble', pool: 'E4-F5', count: [5, 7] }, 2),
    ),
    songLesson('ode', 'A melody that walks step by step.'),
    lesson(
      'treble-all',
      'The whole high staff',
      'Seven notes at a time, no hints.',
      [
        {
          title: 'All together',
          text: 'When you hesitate, jump to a note you are sure of (G on the 2nd line, C in the 3rd space) and step from there. Where two octaves fit, either is right.',
          score: show('treble', 'C4:q G4 C5 G5', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'C4-G5', count: [5, 7] }, 5),
      use('read', { clef: 'treble', pool: 'C4-G5', count: [6, 8] }, 3),
    ),
  ],
};

export const BASS: Chapter = {
  id: 'bass',
  title: 'The low staff',
  summary: 'Bass clef: the left hand, the cello and the low voices.',
  lessons: [
    lesson(
      'bass-first',
      'The F clef',
      'The clef with the two dots.',
      [
        {
          title: 'The bass clef',
          text: 'The two dots stand on either side of the 4th line and name it F. It is also called the F clef.',
          score: show('bass', 'F3:w', { names: true }),
        },
        {
          title: 'Up to middle C',
          text: 'From F, step up through G, A and B. The next step is middle C, on a ledger line above the staff: the very same C that hangs below the treble staff.',
          score: show('bass', 'F3:q G3 A3 B3 C4', { names: true }),
        },
      ],
      use('place', { clef: 'bass', pool: 'F3-C4', count: [3, 5], landmarks: 'F3 C4' }, 3),
      use('read', { clef: 'bass', pool: 'F3-C4', count: [5, 6] }, 2),
      use('place', { clef: 'bass', pool: 'F3-C4', count: [5, 6] }, 3),
    ),
    lesson(
      'bass-spaces',
      'The spaces: A C E G',
      'All cows eat grass.',
      [
        {
          title: 'All Cows Eat Grass',
          text: 'The four spaces of the bass staff, from the bottom up: A C E G.',
          score: show('bass', 'A2:q C3 E3 G3', { names: true }),
        },
      ],
      use('place', { clef: 'bass', pool: 'A2 C3 E3 G3', count: [3, 6] }, 4),
      use('read', { clef: 'bass', pool: 'A2 C3 E3 G3', count: [5, 6] }, 2),
      use('place', { clef: 'bass', pool: 'A2-G3', count: [5, 6] }, 2),
    ),
    lesson(
      'bass-lines',
      'The lines: G B D F A',
      'Good birds do fly away.',
      [
        {
          title: 'Good Birds Do Fly Away',
          text: 'The five lines, from the bottom up: G B D F A.',
          score: show('bass', 'G2:q B2 D3 F3 A3', { names: true }),
        },
      ],
      use('place', { clef: 'bass', pool: 'G2 B2 D3 F3 A3', count: [3, 6] }, 4),
      use('read', { clef: 'bass', pool: 'G2 B2 D3 F3 A3', count: [5, 6] }, 2),
      use('place', { clef: 'bass', pool: 'G2-A3', count: [5, 7] }, 2),
    ),
    songLesson('frere', 'A round for low voices.'),
    lesson(
      'bass-all',
      'The whole low staff',
      'Seven notes at a time, no hints.',
      [
        {
          title: 'Handholds',
          text: 'Trust F on the 4th line, C in the 2nd space, and middle C above the staff. Everything else is a step or two away.',
          score: show('bass', 'C3:q F3 C4', { names: true }),
        },
      ],
      use('place', { clef: 'bass', pool: 'F2-C4', count: [5, 7] }, 5),
      use('read', { clef: 'bass', pool: 'F2-C4', count: [6, 8] }, 3),
    ),
    lesson(
      'both-clefs',
      'High and low',
      'Switching clefs without stumbling.',
      [
        {
          title: 'Same place, other name',
          text: 'The clef decides. The 3rd line is B in the treble clef and D in the bass clef. Look at the clef before every line.',
          score: show('bass', 'D3:w', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'C4-G5', count: [5, 6] }),
      use('place', { clef: 'bass', pool: 'F2-C4', count: [5, 6] }),
      use('read', { clef: 'treble', pool: 'C4-G5', count: [6, 6] }),
      use('read', { clef: 'bass', pool: 'F2-C4', count: [6, 6] }),
      use('place', { clef: 'treble', pool: 'C4-G5', count: [7, 7] }),
      use('place', { clef: 'bass', pool: 'F2-C4', count: [7, 7] }),
    ),
  ],
};

export const LEDGER: Chapter = {
  id: 'beyond',
  title: 'Beyond the staff',
  summary: 'Ledger lines, octave numbers and the grand staff.',
  lessons: [
    lesson(
      'octaves',
      'Which C?',
      'Octaves and their numbers.',
      [
        {
          title: 'Octave numbers',
          text: 'The same letter returns every eight notes, an octave apart. A number tells them apart. Middle C is C4, and the number goes up at every C.',
          score: show('treble', 'C4:q C5 C6', { names: 'octave' }),
        },
      ],
      use('choice', { quiz: 'octave', clef: 'treble', pool: 'C4-G5' }, 2),
      use('place', { clef: 'treble', pool: 'C4-G5', count: [3, 6], ask: 'octave' }, 3),
      use('choice', { quiz: 'octave', clef: 'bass', pool: 'G2-C4' }, 2),
      use('place', { clef: 'bass', pool: 'F2-C4', count: [4, 6], ask: 'octave' }, 2),
    ),
    lesson(
      'ledger-treble',
      'Ledger lines, treble',
      'Down to A3 and up to C6.',
      [
        {
          title: 'Extra lines',
          text: 'Ledger lines carry the staff on, one short line at a time. Above the treble staff come G, then A on the 1st ledger line, B, and C on the 2nd.',
          score: show('treble', 'F5:q G5 A5 B5 C6', { names: true }),
        },
        {
          title: 'And below',
          text: 'Under middle C come B and then A, on the 2nd ledger line below.',
          score: show('treble', 'C4:q B3 A3', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'F5-C6', count: [3, 5], ask: 'octave' }, 3),
      use('place', { clef: 'treble', pool: 'A3-D4', count: [3, 4], ask: 'octave' }, 2),
      use('read', { clef: 'treble', pool: 'A3-C6', count: [5, 7] }, 2),
      use('place', { clef: 'treble', pool: 'A3-C6', count: [5, 6], ask: 'octave' }, 2),
    ),
    lesson(
      'ledger-bass',
      'Ledger lines, bass',
      'Down to C2 and up to E4.',
      [
        {
          title: 'Below the bass staff',
          text: 'Under the lowest line come F, then E on the 1st ledger line, D, and C on the 2nd.',
          score: show('bass', 'G2:q F2 E2 D2 C2', { names: true }),
        },
        {
          title: 'Above it',
          text: 'Above middle C the bass clef can climb on, through D to E on the 2nd ledger line.',
          score: show('bass', 'A3:q B3 C4 D4 E4', { names: true }),
        },
      ],
      use('place', { clef: 'bass', pool: 'C2-G2', count: [3, 5], ask: 'octave' }, 3),
      use('place', { clef: 'bass', pool: 'A3-E4', count: [3, 4], ask: 'octave' }, 2),
      use('read', { clef: 'bass', pool: 'C2-E4', count: [5, 7] }, 2),
      use('place', { clef: 'bass', pool: 'C2-E4', count: [5, 6], ask: 'octave' }, 2),
    ),
    lesson(
      'grand-staff',
      'The grand staff',
      'Two staves, one instrument.',
      [
        {
          title: 'Joined by a brace',
          text: 'Piano music uses both staves at once: usually the right hand above, the left hand below. Middle C lies exactly halfway between them.',
          score: {
            staves: [show('treble', 'C4:w', { names: true }).staves[0] as never, show('bass', 'C4:w').staves[0] as never],
            even: true,
          },
        },
      ],
      use('place', { clef: 'grand', pool: 'G3-F4', count: [3, 5], ask: 'octave', landmarks: 'C4' }, 2),
      use('place', { clef: 'grand', pool: 'C3-C5', count: [4, 6], ask: 'octave' }, 3),
      use('place', { clef: 'grand', pool: 'G2-F5', count: [5, 7], ask: 'octave' }, 3),
    ),
    lesson(
      'by-ear',
      'By ear',
      'Hear it, then write it.',
      [
        {
          title: 'Your ear knows',
          text: 'Listen to the notes. The first is given; the others are close by. Ask yourself: did it go up, down, or stay? And was it a step or a leap?',
          score: show('treble', 'C4:q D4 E4 C4', { names: true }),
        },
      ],
      use('place', { clef: 'treble', pool: 'C4 D4 E4', count: [3, 3], ask: 'sound' }, 2),
      use('place', { clef: 'treble', pool: 'C4-G4', count: [3, 5], ask: 'sound' }, 4),
    ),
  ],
};
