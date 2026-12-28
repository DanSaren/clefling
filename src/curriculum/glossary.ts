import type { GlyphName } from '../engraving/glyphs.ts';
import { music } from '../engraving/notation.ts';
import type { Measure, Score } from '../engraving/score.ts';
import type { ClefId } from '../theory/clef.ts';
import { meter } from '../theory/meter.ts';

/** Every sign the app explains. Lessons, quizzes and the Signs page all read from here. */

export type Category =
  'clefs' | 'notes' | 'rests' | 'accidentals' | 'meter' | 'dynamics' | 'articulation' | 'ornaments' | 'lines' | 'roadmap' | 'tempo';

export const CATEGORIES: Readonly<Record<Category, string>> = {
  clefs: 'Clefs',
  notes: 'Notes',
  rests: 'Rests',
  accidentals: 'Accidentals',
  meter: 'Time signatures',
  dynamics: 'Loudness',
  articulation: 'Touch',
  ornaments: 'Ornaments',
  lines: 'Curves and lines',
  roadmap: 'Repeats and road map',
  tempo: 'Tempo words',
};

export type Art = { readonly glyph: GlyphName } | { readonly text: string } | { readonly score: Score };

export interface Sign {
  readonly id: string;
  readonly name: string;
  readonly category: Category;
  /** Short enough for a quiz answer. */
  readonly meaning: string;
  readonly detail: string;
  readonly art: Art;
  /** Music that shows the sign at work, and is played on request. */
  readonly example?: { readonly score: Score; readonly bpm?: number; readonly order?: readonly number[] };
}

function score(
  text: string,
  clef: ClefId = 'treble',
  extra: Partial<Score> = {},
  change: (m: Measure, i: number) => Measure = (m) => m,
): Score {
  return { staves: [{ clef, measures: music(text).map(change) }], ...extra };
}

const FOUR = { meter: meter('4/4') };
const g = (glyph: GlyphName): Art => ({ glyph });
const t = (text: string): Art => ({ text });
/** A short score without a clef, for signs that only make sense on notes. */
const s = (text: string): Art => ({
  score: { staves: [{ clef: 'treble', hideClef: true, measures: music(text).map((m) => ({ ...m, end: 'none' as const })) }] },
});
const bar = (end: Measure['end']): Art => ({
  score: {
    staves: [{ clef: 'treble', hideClef: true, measures: [{ events: [{ kind: 'space', dur: { value: 'quarter', dots: 0 } }], end }] }],
  },
});

export const SIGNS: readonly Sign[] = [
  // Clefs
  {
    id: 'treble-clef',
    name: 'Treble clef',
    category: 'clefs',
    art: g('gClef'),
    meaning: 'Its curl marks the G above middle C',
    detail:
      'Also called the G clef. The curl wraps around the 2nd line, which is G4. Used for the right hand on piano, violin, flute, guitar and higher voices.',
    example: { score: score('G4:w') },
  },
  {
    id: 'bass-clef',
    name: 'Bass clef',
    category: 'clefs',
    art: g('fClef'),
    meaning: 'Its two dots mark the F below middle C',
    detail:
      'Also called the F clef. The dots sit on either side of the 4th line, which is F3. Used for the left hand on piano, cello, bass and lower voices.',
    example: { score: score('F3:w', 'bass') },
  },
  {
    id: 'c-clef',
    name: 'C clef',
    category: 'clefs',
    art: g('cClef'),
    meaning: 'Its centre marks middle C',
    detail:
      'The line through its middle is middle C. On the 3rd line it is the alto clef, used by the viola. On the 4th line it is the tenor clef, used for high passages on cello, trombone and bassoon.',
    example: { score: score('C4:w', 'alto') },
  },

  // Notes
  {
    id: 'whole-note',
    name: 'Whole note',
    category: 'notes',
    art: s('B4:w'),
    meaning: 'Lasts four quarter notes',
    detail: 'An open head without a stem. In 4/4 it fills the bar.',
    example: { score: score('G4:w', 'treble', FOUR) },
  },
  {
    id: 'half-note',
    name: 'Half note',
    category: 'notes',
    art: s('B4:h'),
    meaning: 'Lasts two quarter notes',
    detail: 'An open head with a stem. Two of them fill a 4/4 bar.',
    example: { score: score('G4:h B4', 'treble', FOUR) },
  },
  {
    id: 'quarter-note',
    name: 'Quarter note',
    category: 'notes',
    art: s('B4:q'),
    meaning: 'A filled head with a plain stem: one beat in 4/4',
    detail: 'The most common beat. Four of them fill a 4/4 bar.',
    example: { score: score('G4:q A4 B4 G4', 'treble', FOUR) },
  },
  {
    id: 'eighth-note',
    name: 'Eighth note',
    category: 'notes',
    art: s('B4:e'),
    meaning: 'Lasts half a quarter note',
    detail: 'A filled head, a stem and one flag. Neighbours in the same beat join their flags into a beam.',
    example: { score: score('G4:e A4 B4 C5 D5 C5 B4 A4', 'treble', FOUR) },
  },
  {
    id: 'sixteenth-note',
    name: 'Sixteenth note',
    category: 'notes',
    art: s('B4:s'),
    meaning: 'Lasts a quarter of a quarter note',
    detail: 'Two flags or two beams. Four of them fit in a quarter-note beat.',
    example: { score: score('G4:s A4 B4 C5 D5:q G4:s A4 B4 C5 D5:q', 'treble', FOUR), bpm: 80 },
  },
  {
    id: 'dotted-note',
    name: 'Dotted note',
    category: 'notes',
    art: s('B4:h.'),
    meaning: 'The dot adds half of the note\u2019s own length',
    detail: 'A half note lasts 2 beats, so a dotted half lasts 2 + 1 = 3. A dotted quarter lasts one and a half.',
    example: { score: score('G4:q. A4:e B4:h', 'treble', FOUR) },
  },
  {
    id: 'beam',
    name: 'Beam',
    category: 'notes',
    art: {
      score: {
        staves: [{ clef: 'treble', hideClef: true, measures: music('G4:e A4').map((m) => ({ ...m, end: 'none' as const })) }],
        beamed: true,
      },
    },
    meaning: 'Joins short notes that share a beat',
    detail: 'Beams replace flags and show at a glance where the beats are. They never change how long a note lasts.',
    example: { score: score('G4:e A4 B4 A4 G4:s A4 B4 C5 B4:q', 'treble', FOUR), bpm: 80 },
  },

  // Rests
  {
    id: 'whole-rest',
    name: 'Whole rest',
    category: 'rests',
    art: s('r:w'),
    meaning: 'Silence for a whole note, or for a full bar',
    detail: 'A block hanging from the 4th line. Alone in a bar it means silence for the entire bar, whatever the time signature.',
    example: { score: score('G4:q A4 B4 G4 | r:w | G4:w', 'treble', FOUR) },
  },
  {
    id: 'half-rest',
    name: 'Half rest',
    category: 'rests',
    art: s('r:h'),
    meaning: 'Silence for a half note',
    detail: 'A block sitting on the 3rd line. The half rest sits like a hat; the whole rest hangs.',
    example: { score: score('G4:h r', 'treble', FOUR) },
  },
  {
    id: 'quarter-rest',
    name: 'Quarter rest',
    category: 'rests',
    art: g('restQuarter'),
    meaning: 'Silence for a quarter note',
    detail: 'One beat of silence in 4/4.',
    example: { score: score('G4:q r B4 r', 'treble', FOUR) },
  },
  {
    id: 'eighth-rest',
    name: 'Eighth rest',
    category: 'rests',
    art: g('rest8th'),
    meaning: 'Silence for an eighth note',
    detail: 'One hook, like the one flag of an eighth note.',
    example: { score: score('G4:e r A4 r B4 r G4 r', 'treble', FOUR) },
  },
  {
    id: 'sixteenth-rest',
    name: 'Sixteenth rest',
    category: 'rests',
    art: g('rest16th'),
    meaning: 'Silence for a sixteenth note',
    detail: 'Two hooks, like the two flags of a sixteenth note.',
    example: { score: score('G4:e. r:s A4:e. r:s B4:h', 'treble', FOUR), bpm: 70 },
  },

  // Accidentals
  {
    id: 'sharp',
    name: 'Sharp',
    category: 'accidentals',
    art: g('accidentalSharp'),
    meaning: 'Raises a note by a half step',
    detail: 'Counts for that line or space until the barline.',
    example: { score: score('F4:h F#4 | G4:w', 'treble', FOUR) },
  },
  {
    id: 'flat',
    name: 'Flat',
    category: 'accidentals',
    art: g('accidentalFlat'),
    meaning: 'Lowers a note by a half step',
    detail: 'Counts for that line or space until the barline.',
    example: { score: score('B4:h Bb4 | A4:w', 'treble', FOUR) },
  },
  {
    id: 'natural',
    name: 'Natural',
    category: 'accidentals',
    art: g('accidentalNatural'),
    meaning: 'Cancels a sharp or flat',
    detail: 'Cancels an earlier accidental in the bar, or the key signature, until the barline.',
    example: { score: score('F#4:h F4 | E4:w', 'treble', FOUR) },
  },
  {
    id: 'double-sharp',
    name: 'Double sharp',
    category: 'accidentals',
    art: g('accidentalDoubleSharp'),
    meaning: 'Raises a note by two half steps',
    detail: 'Keeps the spelling of scales and chords logical. F double sharp sounds like G.',
    example: { score: score('F##4:h G#4', 'treble', FOUR) },
  },
  {
    id: 'double-flat',
    name: 'Double flat',
    category: 'accidentals',
    art: g('accidentalDoubleFlat'),
    meaning: 'Lowers a note by two half steps',
    detail: 'B double flat sounds like A.',
    example: { score: score('Bbb4:h Ab4', 'treble', FOUR) },
  },

  // Meter
  {
    id: 'four-four',
    name: '4/4 time',
    category: 'meter',
    art: { score: { staves: [{ clef: 'treble', hideClef: true, measures: [{ events: [], end: 'none' }] }], meter: meter('4/4') } },
    meaning: 'Four quarter-note beats in a bar',
    detail: 'The upper number counts the beats, the lower one names the note that is one beat.',
    example: { score: score('C5:q G4 A4 G4 | C5 G4 A4 G4', 'treble', FOUR) },
  },
  {
    id: 'three-four',
    name: '3/4 time',
    category: 'meter',
    art: { score: { staves: [{ clef: 'treble', hideClef: true, measures: [{ events: [], end: 'none' }] }], meter: meter('3/4') } },
    meaning: 'Three quarter-note beats in a bar',
    detail: 'The time of the waltz and the minuet: one strong beat, two light ones.',
    example: { score: score('C4:q E4+G4 E4+G4 | G4 E4+C5 E4+C5', 'treble', { meter: meter('3/4') }), bpm: 130 },
  },
  {
    id: 'six-eight',
    name: '6/8 time',
    category: 'meter',
    art: { score: { staves: [{ clef: 'treble', hideClef: true, measures: [{ events: [], end: 'none' }] }], meter: meter('6/8') } },
    meaning: 'Six eighth notes in a bar, felt as two groups of three',
    detail: 'Counted ONE-two-three-FOUR-five-six. The beat you feel is a dotted quarter.',
    example: { score: score('C5:e G4 E4 C5 G4 E4 | D5:q B4:e G4:q.', 'treble', { meter: meter('6/8') }), bpm: 90 },
  },
  {
    id: 'common-time',
    name: 'Common time',
    category: 'meter',
    art: g('timeSigCommon'),
    meaning: 'Another way to write 4/4',
    detail: 'It looks like a C, but began as a broken circle: medieval scribes drew a full circle for three beats.',
  },
  {
    id: 'cut-time',
    name: 'Cut time',
    category: 'meter',
    art: g('timeSigCutCommon'),
    meaning: 'Another way to write 2/2',
    detail: 'Also called alla breve. The half note is the beat, so the music moves twice as lightly as in 4/4.',
  },

  // Dynamics
  {
    id: 'pp',
    name: 'Pianissimo',
    category: 'dynamics',
    art: g('dynamicPP'),
    meaning: 'Very quiet',
    detail: 'Italian for "very soft".',
    example: { score: score('G4:q(pp) A4 B4 C5', 'treble', FOUR) },
  },
  {
    id: 'p',
    name: 'Piano',
    category: 'dynamics',
    art: g('dynamicPiano'),
    meaning: 'Quiet',
    detail: 'The instrument is named after its range: pianoforte, "soft-loud".',
    example: { score: score('G4:q(p) A4 B4 C5', 'treble', FOUR) },
  },
  {
    id: 'mp',
    name: 'Mezzo piano',
    category: 'dynamics',
    art: g('dynamicMP'),
    meaning: 'Moderately quiet',
    detail: 'Mezzo means "half": a little louder than piano.',
    example: { score: score('G4:q(mp) A4 B4 C5', 'treble', FOUR) },
  },
  {
    id: 'mf',
    name: 'Mezzo forte',
    category: 'dynamics',
    art: g('dynamicMF'),
    meaning: 'Moderately loud',
    detail: 'A normal, speaking loudness.',
    example: { score: score('G4:q(mf) A4 B4 C5', 'treble', FOUR) },
  },
  {
    id: 'f',
    name: 'Forte',
    category: 'dynamics',
    art: g('dynamicForte'),
    meaning: 'Loud',
    detail: 'Italian for "strong".',
    example: { score: score('G4:q(f) A4 B4 C5', 'treble', FOUR) },
  },
  {
    id: 'ff',
    name: 'Fortissimo',
    category: 'dynamics',
    art: g('dynamicFF'),
    meaning: 'Very loud',
    detail: 'Italian for "very strong".',
    example: { score: score('G4:q(ff) A4 B4 C5', 'treble', FOUR) },
  },
  {
    id: 'sfz',
    name: 'Sforzato',
    category: 'dynamics',
    art: g('dynamicSforzato'),
    meaning: 'A sudden, forceful accent',
    detail: 'Applies to one note or chord only. Also called sforzando.',
    example: { score: score('G4:q(p) A4 B4(sfz) C5', 'treble', FOUR) },
  },
  {
    id: 'fp',
    name: 'Fortepiano',
    category: 'dynamics',
    art: g('dynamicFortePiano'),
    meaning: 'Loud, then at once quiet',
    detail: 'A loud attack that drops to piano immediately.',
    example: { score: score('G4:q(fp) G4 G4 G4', 'treble', FOUR) },
  },
  {
    id: 'crescendo',
    name: 'Crescendo',
    category: 'dynamics',
    art: s('F5:q(crescStart) F5 F5(hairpinEnd)'),
    meaning: 'Gradually louder',
    detail: 'The hairpin opens towards the loud end. Also written "cresc."',
    example: { score: score('C4:q(p,crescStart) D4 E4 F4 | G4 A4 B4 C5(f,hairpinEnd)', 'treble', FOUR) },
  },
  {
    id: 'diminuendo',
    name: 'Diminuendo',
    category: 'dynamics',
    art: s('F5:q(dimStart) F5 F5(hairpinEnd)'),
    meaning: 'Gradually quieter',
    detail: 'The hairpin closes towards the quiet end. Also called decrescendo.',
    example: { score: score('C5:q(f,dimStart) B4 A4 G4 | F4 E4 D4 C4(p,hairpinEnd)', 'treble', FOUR) },
  },

  // Articulation
  {
    id: 'staccato',
    name: 'Staccato',
    category: 'articulation',
    art: s('A4:q(staccato)'),
    meaning: 'Short and detached',
    detail: 'A dot above or below the notehead. Not to be confused with the dot beside a note, which makes it longer.',
    example: { score: score('G4:q(staccato) A4(staccato) B4(staccato) C5(staccato)', 'treble', FOUR) },
  },
  {
    id: 'tenuto',
    name: 'Tenuto',
    category: 'articulation',
    art: s('A4:q(tenuto)'),
    meaning: 'Held for its full length',
    detail: 'From the Italian for "held". Often with a gentle stress.',
    example: { score: score('G4:q(tenuto) A4(tenuto) B4(tenuto) C5(tenuto)', 'treble', FOUR) },
  },
  {
    id: 'accent',
    name: 'Accent',
    category: 'articulation',
    art: s('A4:q(accent)'),
    meaning: 'Played with emphasis',
    detail: 'Strike this note harder than its neighbours.',
    example: { score: score('G4:q(mp,accent) G4 G4 G4(accent)', 'treble', FOUR) },
  },
  {
    id: 'marcato',
    name: 'Marcato',
    category: 'articulation',
    art: s('A4:q(marcato)'),
    meaning: 'Strongly accented and slightly shortened',
    detail: 'A stronger relative of the accent. Its hat stands above the staff.',
    example: { score: score('G4:q(mp,marcato) G4 G4 G4(marcato)', 'treble', FOUR) },
  },
  {
    id: 'fermata',
    name: 'Fermata',
    category: 'articulation',
    art: s('A4:h(fermata)'),
    meaning: 'Held longer than written, as long as feels right',
    detail: 'Also called a pause, or "bird\u2019s eye". Time stands still until the player or conductor moves on.',
    example: { score: score('G4:q A4 B4 C5(fermata) | G4:w', 'treble', FOUR) },
  },
  {
    id: 'breath',
    name: 'Breath mark',
    category: 'articulation',
    art: g('breathMarkComma'),
    meaning: 'A quick breath, or a tiny gap',
    detail: 'Singers and wind players breathe here; string players lift the bow.',
    example: { score: score('G4:q A4 B4:h(breath) | C5:q B4 G4:h', 'treble', FOUR) },
  },
  {
    id: 'caesura',
    name: 'Caesura',
    category: 'articulation',
    art: g('caesura'),
    meaning: 'A complete break in the sound',
    detail: 'Nicknamed "railroad tracks". The beat stops until the music starts again.',
    example: { score: score('G4:q A4 B4:h(caesura) | C5:q B4 G4:h', 'treble', FOUR) },
  },

  // Ornaments
  {
    id: 'trill',
    name: 'Trill',
    category: 'ornaments',
    art: g('ornamentTrill'),
    meaning: 'Quick alternation with the note above',
    detail: 'Lasts as long as the written note. In baroque music it usually starts on the upper note.',
    example: { score: score('B4:h(trill) C5', 'treble', FOUR) },
  },
  {
    id: 'mordent',
    name: 'Mordent',
    category: 'ornaments',
    art: g('ornamentMordent'),
    meaning: 'A quick dip to the note below and back',
    detail: 'The little stroke through the squiggle tells it apart from the upper mordent.',
    example: { score: score('C5:h(mordent) G4', 'treble', FOUR) },
  },
  {
    id: 'short-trill',
    name: 'Upper mordent',
    category: 'ornaments',
    art: g('ornamentShortTrill'),
    meaning: 'A quick flick to the note above and back',
    detail: 'Also called a short trill or Pralltriller.',
    example: { score: score('C5:h(shortTrill) G4', 'treble', FOUR) },
  },
  {
    id: 'turn',
    name: 'Turn',
    category: 'ornaments',
    art: g('ornamentTurn'),
    meaning: 'Circles the note: above, note, below, note',
    detail: 'Also called gruppetto. A lying S.',
    example: { score: score('C5:h(turn) G4', 'treble', FOUR) },
  },

  // Lines
  {
    id: 'tie',
    name: 'Tie',
    category: 'lines',
    art: s('A4:h~ A4:h'),
    meaning: 'Joins two notes of the same pitch into one long note',
    detail: 'The second note is not struck again. Ties let a note cross a barline.',
    example: { score: score('G4:q A4 B4:h~ | B4:h G4', 'treble', FOUR) },
  },
  {
    id: 'slur',
    name: 'Slur',
    category: 'lines',
    art: s('G4:q(slurStart) B4 A4(slurEnd)'),
    meaning: 'Different notes played smoothly as one gesture',
    detail: 'Looks like a tie, but spans different pitches. On wind instruments: one breath. On strings: one bow.',
    example: { score: score('C4:q(slurStart) E4 G4 C5(slurEnd)', 'treble', FOUR) },
  },
  {
    id: 'ottava',
    name: 'Ottava (8va)',
    category: 'lines',
    art: g('ottavaAlta'),
    meaning: 'Play an octave higher than written',
    detail: 'Saves the reader from a ladder of ledger lines. Under the staff, 8vb means an octave lower.',
    example: { score: score('C5:q(octaveStart) E5 G5 E5(octaveEnd)', 'treble', FOUR) },
  },
  {
    id: 'pedal',
    name: 'Pedal mark',
    category: 'lines',
    art: g('keyboardPedalPed'),
    meaning: 'Hold the sustain pedal down',
    detail: 'Piano only: the strings keep ringing until the star tells you to let go.',
    example: { score: score('C4:q(pedal) E4 G4 C5(pedalUp)', 'treble', FOUR) },
  },

  // Road map
  {
    id: 'double-bar',
    name: 'Double barline',
    category: 'roadmap',
    art: bar('double'),
    meaning: 'The end of a section',
    detail: 'Two thin lines. Often stands where the key or the mood changes.',
  },
  {
    id: 'final-bar',
    name: 'Final barline',
    category: 'roadmap',
    art: bar('final'),
    meaning: 'The end of the piece',
    detail: 'A thin line and a thick one.',
  },
  {
    id: 'repeat',
    name: 'Repeat sign',
    category: 'roadmap',
    art: bar('repeat'),
    meaning: 'Go back and play the section again',
    detail: 'Go back to the matching sign with dots on its right side, or to the beginning when there is none.',
    example: {
      score: score('C4:q E4 G4 E4 | C4:w', 'treble', FOUR, (m, i) => (i === 1 ? { ...m, end: 'repeat' } : m)),
      order: [0, 1, 0, 1],
      bpm: 140,
    },
  },
  {
    id: 'volta',
    name: 'First and second ending',
    category: 'roadmap',
    art: {
      score: {
        staves: [
          {
            clef: 'treble',
            hideClef: true,
            measures: [
              { events: [{ kind: 'space', dur: { value: 'quarter', dots: 0 } }], volta: '1.', end: 'repeat' },
              { events: [{ kind: 'space', dur: { value: 'quarter', dots: 0 } }], volta: '2.', end: 'final' },
            ],
          },
        ],
      },
    },
    meaning: 'A different ending each time through',
    detail: 'Play the bar marked 1 the first time. On the repeat, skip it and play the bar marked 2.',
    example: {
      score: score('C4:q E4 G4 E4 | D4:w | C4:w', 'treble', FOUR, (m, i) =>
        i === 1 ? { ...m, volta: '1.', end: 'repeat' } : i === 2 ? { ...m, volta: '2.' } : m,
      ),
      order: [0, 1, 0, 2],
      bpm: 140,
    },
  },
  {
    id: 'da-capo',
    name: 'D.C. al Fine',
    category: 'roadmap',
    art: t('D.C. al Fine'),
    meaning: 'Back to the beginning, then stop at Fine',
    detail: 'Da capo means "from the head". Fine, said FEE-neh, means "end".',
    example: {
      score: score('C4:q E4 G4 E4 | C4:w | G4:q F4 E4 D4', 'treble', FOUR, (m, i) =>
        i === 1 ? { ...m, endText: 'Fine', end: 'double' } : i === 2 ? { ...m, endText: 'D.C. al Fine', end: 'double' } : m,
      ),
      order: [0, 1, 2, 0, 1],
      bpm: 140,
    },
  },
  {
    id: 'segno',
    name: 'Segno',
    category: 'roadmap',
    art: g('segno'),
    meaning: 'The place D.S. sends you back to',
    detail: 'Dal segno (D.S.) means "from the sign": go back to this sign, not to the beginning.',
    example: {
      score: score('C4:q D4 E4 C4 | E4(segno) F4 G4:h | G4:q F4 E4 D4', 'treble', FOUR, (m, i) =>
        i === 1 ? { ...m, endText: 'Fine' } : i === 2 ? { ...m, endText: 'D.S. al Fine', end: 'double' } : m,
      ),
      order: [0, 1, 2, 1],
      bpm: 140,
    },
  },
  {
    id: 'coda',
    name: 'Coda',
    category: 'roadmap',
    art: g('coda'),
    meaning: 'Marks the jump to a separate ending',
    detail: 'After "D.S. al Coda" or "D.C. al Coda", play until the first coda sign, then jump to the second one: the tail of the piece.',
  },

  // Tempo
  {
    id: 'largo',
    name: 'Largo',
    category: 'tempo',
    art: t('Largo'),
    meaning: 'Very slow and broad',
    detail: 'About 40 to 60 beats per minute.',
    example: { score: score('C4:q E4 G4 E4', 'treble', FOUR), bpm: 48 },
  },
  {
    id: 'adagio',
    name: 'Adagio',
    category: 'tempo',
    art: t('Adagio'),
    meaning: 'Slow, at ease',
    detail: 'About 60 to 76 beats per minute.',
    example: { score: score('C4:q E4 G4 E4', 'treble', FOUR), bpm: 66 },
  },
  {
    id: 'andante',
    name: 'Andante',
    category: 'tempo',
    art: t('Andante'),
    meaning: 'At a walking pace',
    detail: 'About 76 to 108 beats per minute.',
    example: { score: score('C4:q E4 G4 E4', 'treble', FOUR), bpm: 88 },
  },
  {
    id: 'moderato',
    name: 'Moderato',
    category: 'tempo',
    art: t('Moderato'),
    meaning: 'At a moderate speed',
    detail: 'About 108 to 120 beats per minute.',
    example: { score: score('C4:q E4 G4 E4', 'treble', FOUR), bpm: 112 },
  },
  {
    id: 'allegro',
    name: 'Allegro',
    category: 'tempo',
    art: t('Allegro'),
    meaning: 'Fast and lively',
    detail: 'About 120 to 156 beats per minute. The word itself means "cheerful".',
    example: { score: score('C4:q E4 G4 E4', 'treble', FOUR), bpm: 138 },
  },
  {
    id: 'presto',
    name: 'Presto',
    category: 'tempo',
    art: t('Presto'),
    meaning: 'Very fast',
    detail: 'About 168 to 200 beats per minute.',
    example: { score: score('C4:q E4 G4 E4', 'treble', FOUR), bpm: 184 },
  },
  {
    id: 'ritardando',
    name: 'Ritardando',
    category: 'tempo',
    art: t('rit.'),
    meaning: 'Gradually slower',
    detail: 'Often found at the end of a piece or section.',
  },
  {
    id: 'accelerando',
    name: 'Accelerando',
    category: 'tempo',
    art: t('accel.'),
    meaning: 'Gradually faster',
    detail: 'The musical accelerator.',
  },
  {
    id: 'a-tempo',
    name: 'A tempo',
    category: 'tempo',
    art: t('a tempo'),
    meaning: 'Back to the original speed',
    detail: 'Ends a ritardando or accelerando.',
  },
];

const BY_ID = new Map(SIGNS.map((sign) => [sign.id, sign]));

export function sign(id: string): Sign {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown sign: ${id}`);
  return found;
}
