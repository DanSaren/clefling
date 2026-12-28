import { type ClefId, stepOf } from '../theory/clef.ts';
import { type Duration, flagCount, hasStem, type NoteValue } from '../theory/duration.ts';
import type { Alter } from '../theory/pitch.ts';
import { GLYPHS, type GlyphName } from './glyphs.ts';
import {
  HEAD_WIDTH,
  LEDGER,
  LEDGER_EXTENSION,
  SP,
  STAFF_HEIGHT,
  STEM,
  STEM_ATTACH_X,
  STEM_ATTACH_Y,
  STEM_LENGTH,
  STEP,
  WHOLE_WIDTH,
} from './metrics.ts';
import { glyphWidth, type Pen } from './pen.ts';
import type { NoteEvent, NoteMark } from './score.ts';

export type StemDirection = 1 | -1; // 1 = up

export const ACCIDENTAL_GLYPH: Readonly<Record<Alter, GlyphName>> = {
  [-2]: 'accidentalDoubleFlat',
  [-1]: 'accidentalFlat',
  0: 'accidentalNatural',
  1: 'accidentalSharp',
  2: 'accidentalDoubleSharp',
};

const HEADS: Readonly<Record<NoteValue, GlyphName>> = {
  whole: 'noteheadWhole',
  half: 'noteheadHalf',
  quarter: 'noteheadBlack',
  eighth: 'noteheadBlack',
  sixteenth: 'noteheadBlack',
};

const MARK_GLYPHS: Readonly<Record<NoteMark, readonly [above: GlyphName, below: GlyphName]>> = {
  staccato: ['articStaccatoAbove', 'articStaccatoBelow'],
  tenuto: ['articTenutoAbove', 'articTenutoBelow'],
  accent: ['articAccentAbove', 'articAccentBelow'],
  marcato: ['articMarcatoAbove', 'articMarcatoBelow'],
  fermata: ['fermataAbove', 'fermataAbove'],
  trill: ['ornamentTrill', 'ornamentTrill'],
  mordent: ['ornamentMordent', 'ornamentMordent'],
  shortTrill: ['ornamentShortTrill', 'ornamentShortTrill'],
  turn: ['ornamentTurn', 'ornamentTurn'],
};
/** Dots and dashes hug the notehead; everything else stays above the staff. */
const HUGGING = new Set<NoteMark>(['staccato', 'tenuto', 'accent']);

export function headWidth(value: NoteValue): number {
  return value === 'whole' ? WHOLE_WIDTH : HEAD_WIDTH;
}

export function yOfStep(step: number, staffTop: number): number {
  return staffTop + STAFF_HEIGHT - step * STEP;
}

/** The note farthest from the middle line decides; on a draw, or on the line itself, stems go down. */
export function stemDirection(steps: readonly number[]): StemDirection {
  const high = Math.max(...steps) - 4;
  const low = 4 - Math.min(...steps);
  return low > high ? 1 : -1;
}

export interface PlacedNote {
  readonly event: NoteEvent;
  readonly steps: readonly number[]; // low to high
  readonly x: number;
  readonly staffTop: number;
  stem: StemDirection;
  /** Set for beamed notes, whose stems end at the beam. */
  stemEnd?: number;
}

export function placeNote(event: NoteEvent, clef: ClefId, x: number, staffTop: number): PlacedNote {
  const steps = event.pitches.map((p) => stepOf(p, clef)).sort((a, b) => a - b);
  return { event, steps, x, staffTop, stem: stemDirection(steps) };
}

export function stemX(note: PlacedNote): number {
  return note.stem === 1 ? note.x + STEM_ATTACH_X - STEM / 2 : note.x + STEM / 2;
}

/** Free end of an unbeamed stem. Notes on ledger lines reach back to the middle line. */
export function naturalStemEnd(note: PlacedNote): number {
  const outer = note.stem === 1 ? (note.steps.at(-1) as number) : (note.steps[0] as number);
  const end = yOfStep(outer, note.staffTop) - note.stem * STEM_LENGTH;
  const middle = yOfStep(4, note.staffTop);
  return note.stem === 1 ? Math.min(end, middle) : Math.max(end, middle);
}

/** Notes a second apart cannot share a side of the stem; returns which ones move across. */
export function displacedHeads(steps: readonly number[], stem: StemDirection): boolean[] {
  const out = steps.map(() => false);
  const order = stem === 1 ? steps.map((_, i) => i) : steps.map((_, i) => steps.length - 1 - i);
  for (let k = 1; k < order.length; k++) {
    const here = order[k] as number;
    const before = order[k - 1] as number;
    const gap = Math.abs((steps[here] as number) - (steps[before] as number));
    if (gap <= 1 && !out[before]) out[here] = true;
  }
  return out;
}

/** Accidentals need three spaces between them to share a column. */
export function accidentalColumns(steps: readonly number[]): number[] {
  const columns: number[][] = [];
  const result = steps.map(() => 0);
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i] as number;
    let c = 0;
    while (columns[c]?.some((s) => Math.abs(s - step) < 6)) c++;
    columns[c] ??= [];
    columns[c]?.push(step);
    result[i] = c;
  }
  return result;
}

const ACCIDENTAL_PITCH = 1.15 * SP;

export function accidentalWidth(signs: readonly (Alter | null)[], steps: readonly number[]): number {
  const shown = steps.filter((_, i) => signs[i] != null);
  if (!shown.length) return 0;
  return (Math.max(...accidentalColumns(shown)) + 1) * ACCIDENTAL_PITCH + 0.2 * SP;
}

function ledgers(pen: Pen, steps: readonly number[], x: number, width: number, staffTop: number): void {
  const line = (step: number): void =>
    pen.rect(x - LEDGER_EXTENSION, yOfStep(step, staffTop) - LEDGER / 2, width + 2 * LEDGER_EXTENSION, LEDGER, 'ledger');
  for (let s = -2; s >= Math.min(...steps); s -= 2) line(s);
  for (let s = 10; s <= Math.max(...steps); s += 2) line(s);
}

function augmentationDot(pen: Pen, x: number, step: number, staffTop: number): void {
  // A dot never sits on a line: it moves to the space above.
  pen.glyph('augmentationDot', x, yOfStep(step % 2 === 0 ? step + 1 : step, staffTop));
}

/**
 * Draws one note or chord. `signs` are the accidentals to print, in the order
 * of `event.pitches` (which exercises and the layout keep low to high).
 */
export function drawNote(pen: Pen, note: PlacedNote, signs: readonly (Alter | null)[]): void {
  const { event, steps, x, staffTop, stem } = note;
  const { value, dots } = event.dur;
  const width = headWidth(value);
  const displaced = displacedHeads(steps, stem);

  ledgers(pen, steps, x, width, staffTop);

  const signed = steps.map((step, i) => ({ step, sign: signs[i] ?? null })).filter((s) => s.sign !== null);
  const columns = accidentalColumns(signed.map((s) => s.step));
  const shift = displaced.some(Boolean) && stem === -1 ? width : 0;
  signed.forEach(({ step, sign }, i) => {
    const glyph = ACCIDENTAL_GLYPH[sign as Alter];
    const right = x - shift - 0.25 * SP - (columns[i] as number) * ACCIDENTAL_PITCH;
    pen.glyph(glyph, right - glyphWidth(glyph), yOfStep(step, staffTop));
  });

  steps.forEach((step, i) => {
    const headX = displaced[i] ? x + stem * (width - STEM) : x;
    pen.glyph(HEADS[value], headX, yOfStep(step, staffTop));
  });
  if (dots) {
    const right = x + width + (displaced.some(Boolean) && stem === 1 ? width : 0) + 0.4 * SP;
    for (const step of steps) augmentationDot(pen, right, step, staffTop);
  }

  if (hasStem(value)) {
    const sx = stemX(note);
    const end = note.stemEnd ?? naturalStemEnd(note);
    const start = yOfStep((stem === 1 ? steps[0] : steps.at(-1)) as number, staffTop) - stem * STEM_ATTACH_Y;
    pen.rect(sx - STEM / 2, Math.min(start, end), STEM, Math.abs(end - start), 'stem');
    const flags = flagCount(value);
    if (flags && note.stemEnd === undefined) {
      const kind = flags === 1 ? 'flag8th' : 'flag16th';
      pen.glyph(`${kind}${stem === 1 ? 'Up' : 'Down'}`, sx - STEM / 2, end);
    }
  }
  drawNoteMarks(pen, note, width);
}

function drawNoteMarks(pen: Pen, note: PlacedNote, width: number): void {
  const { event, steps, staffTop, stem, x } = note;
  const marks = (event.marks ?? []).filter((m): m is NoteMark => m in MARK_GLYPHS);
  if (!marks.length) return;
  const centre = x + width / 2;
  const top = steps.at(-1) as number;
  const stemTop = stem === 1 && hasStem(event.dur.value) ? (note.stemEnd ?? naturalStemEnd(note)) : Number.POSITIVE_INFINITY;
  let hug = stem === 1 ? (steps[0] as number) : top; // notehead side
  let ceiling = Math.min(staffTop, yOfStep(top, staffTop) - SP / 2, stemTop) - 0.6 * SP;

  for (const mark of marks) {
    const [above, below] = MARK_GLYPHS[mark];
    if (HUGGING.has(mark)) {
      const side = stem === 1 ? -1 : 1;
      hug += side * 2;
      // Inside the staff these signs sit in spaces, never on lines.
      if (hug >= 0 && hug <= 8 && hug % 2 === 0) hug += side;
      const glyph = side === 1 ? above : below;
      const y = yOfStep(hug, staffTop);
      const half = glyphHeight(glyph) / 2;
      pen.glyph(glyph, centre - glyphWidth(glyph) / 2, side === 1 ? y + half : y - half);
      ceiling = Math.min(ceiling, y - SP);
    } else {
      pen.glyph(above, centre - glyphWidth(above) / 2, ceiling);
      ceiling -= glyphHeight(above) + 0.4 * SP;
    }
  }
}

function glyphHeight(name: GlyphName): number {
  const { box } = GLYPHS[name];
  return box[3] - box[1];
}

const RESTS: Readonly<Record<NoteValue, GlyphName>> = {
  whole: 'restWhole',
  half: 'restHalf',
  quarter: 'restQuarter',
  eighth: 'rest8th',
  sixteenth: 'rest16th',
};

/** The whole rest hangs from the 4th line; the half rest sits on the 3rd. */
export function drawRest(pen: Pen, d: Duration, x: number, staffTop: number): void {
  pen.glyph(RESTS[d.value], x, yOfStep(d.value === 'whole' ? 6 : 4, staffTop));
  if (d.dots) augmentationDot(pen, x + glyphWidth(RESTS[d.value]) + 0.4 * SP, 5, staffTop);
}

export function restGlyph(value: NoteValue): GlyphName {
  return RESTS[value];
}

export function headGlyph(value: NoteValue): GlyphName {
  return HEADS[value];
}
