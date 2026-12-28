import { lesson, show, use } from './build.ts';
import { sign } from './glossary.ts';
import type { Chapter } from './types.ts';

/** Chapter about everything that tells a player how, not what, to play. */

const POOL = 'E4-C5';
const example = (id: string) => sign(id).example?.score;

export const EXPRESSION: Chapter = {
  id: 'signs',
  title: 'Signs of expression',
  summary: 'Loudness, touch, ornaments and the road map.',
  lessons: [
    lesson(
      'dynamics',
      'Loud and quiet',
      'From pp to ff.',
      [
        {
          title: 'Two words',
          text: 'Piano means quiet, forte means loud. Double the letter and it is stronger: pp is very quiet, ff very loud. An m, for mezzo, means "moderately".',
          score: show('treble', 'G4:q(p) A4 B4 C5 | G4(f) A4 B4 C5', { meter: '4/4' }),
        },
        {
          title: 'Hairpins',
          text: 'A wedge that opens grows louder: crescendo. One that closes grows quieter: diminuendo. Dynamics stand below the staff and last until the next one.',
          score: example('crescendo'),
        },
      ],
      use('choice', { quiz: 'meaning', signs: 'cat:dynamics' }, 3),
      use('mark', { clef: 'treble', pool: POOL, signs: ['pp', 'p', 'mp', 'mf', 'f', 'ff'] }, 4),
      use('choice', { quiz: 'sign', signs: 'cat:dynamics' }, 2),
    ),
    lesson(
      'articulation',
      'Touch',
      'Short, held, struck.',
      [
        {
          title: 'Dots and dashes',
          text: 'A dot over or under the head means staccato: short and detached. A line means tenuto: hold it fully. Both sit on the side of the head, away from the stem.',
          score: show('treble', 'G4:q(staccato) A4(staccato) B4(tenuto) C5(tenuto)', { meter: '4/4' }),
        },
        {
          title: 'Accents',
          text: 'The wedge asks for emphasis, the hat for still more. A fermata lets time stand still.',
          score: show('treble', 'G4:q(accent) A4 B4(marcato) C5 | G4:w(fermata)', { meter: '4/4' }),
        },
      ],
      use('mark', { clef: 'treble', pool: POOL, signs: ['staccato', 'tenuto', 'accent', 'marcato', 'fermata'] }, 5),
      use('choice', { quiz: 'meaning', signs: 'cat:articulation' }, 4),
    ),
    lesson(
      'curves',
      'Ties and slurs',
      'Two curves that look alike.',
      [
        {
          title: 'Tie',
          text: 'A tie joins two notes of the same pitch. Play the first and hold it for the length of both.',
          score: example('tie'),
        },
        {
          title: 'Slur',
          text: 'A slur covers different pitches. Play them smoothly, in one breath or one bow: legato.',
          score: example('slur'),
        },
      ],
      use('choice', { quiz: 'name', signs: 'cat:lines' }, 2),
      use('choice', { quiz: 'meaning', signs: 'cat:lines crescendo diminuendo' }, 4),
      use('choice', { quiz: 'sign', signs: 'tie slur crescendo diminuendo ottava' }, 2),
    ),
    lesson(
      'ornaments',
      'Ornaments',
      'Small signs, quick fingers.',
      [
        { title: 'Trill', text: 'Alternate quickly with the note above, for as long as the note lasts.', score: example('trill') },
        {
          title: 'Mordent and turn',
          text: 'A mordent dips to the note below and back. A turn circles the note from above.',
          score: show('treble', 'C5:h(mordent) B4(turn)', { meter: '4/4' }),
        },
      ],
      use('choice', { quiz: 'name', signs: 'cat:ornaments' }, 2),
      use('mark', { clef: 'treble', pool: POOL, signs: ['trill', 'mordent', 'turn', 'fermata', 'staccato'] }, 4),
      use('choice', { quiz: 'meaning', signs: 'cat:ornaments' }, 2),
    ),
    lesson(
      'road-map',
      'Finding your way',
      'Repeats, endings and jumps.',
      [
        {
          title: 'Repeat',
          text: 'Two dots before a thick barline send you back: to the matching sign, or to the beginning.',
          score: example('repeat'),
        },
        {
          title: 'Jumps',
          text: 'D.C., da capo: back to the beginning. D.S., dal segno: back to the sign. Fine marks where to stop; the coda is a separate ending.',
          score: example('da-capo'),
        },
      ],
      use('mark', { clef: 'treble', pool: POOL, signs: ['barDouble', 'barFinal', 'barRepeat'] }, 3),
      use('choice', { quiz: 'meaning', signs: 'cat:roadmap' }, 4),
      use('choice', { quiz: 'sign', signs: 'cat:roadmap' }, 2),
    ),
    lesson(
      'all-signs',
      'Every sign',
      'A bit of everything.',
      [{ title: 'The whole drawer', text: 'Signs from the entire chapter, in any order.' }],
      use(
        'mark',
        { clef: 'treble', pool: POOL, signs: ['staccato', 'accent', 'tenuto', 'fermata', 'trill', 'p', 'f', 'sfz', 'breath'], traySize: 5 },
        4,
      ),
      use('choice', { quiz: 'meaning', signs: 'cat:dynamics cat:articulation cat:ornaments cat:lines cat:roadmap' }, 5),
    ),
  ],
};
