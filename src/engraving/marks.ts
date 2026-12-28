import type { GlyphName } from './glyphs.ts';
import { GLYPHS } from './glyphs.ts';
import type { EventBox } from './layout.ts';
import { HEAD_WIDTH, SP, STAFF_HEIGHT, THIN_BAR } from './metrics.ts';
import { naturalStemEnd, type PlacedNote, yOfStep } from './note.ts';
import { arc, glyphWidth, type Pen } from './pen.ts';
import type { DynamicMark, Mark, ScoreEvent, SignMark, SpanMark } from './score.ts';

/** Signs that belong to a moment rather than a notehead, and signs that span several notes. */

export const DYNAMIC_GLYPHS: Readonly<Record<DynamicMark, GlyphName>> = {
  pp: 'dynamicPP',
  p: 'dynamicPiano',
  mp: 'dynamicMP',
  mf: 'dynamicMF',
  f: 'dynamicForte',
  ff: 'dynamicFF',
  sfz: 'dynamicSforzato',
  fp: 'dynamicFortePiano',
};

const SIGN_GLYPHS: Readonly<Record<SignMark, GlyphName>> = {
  breath: 'breathMarkComma',
  caesura: 'caesura',
  segno: 'segno',
  coda: 'coda',
  pedal: 'keyboardPedalPed',
  pedalUp: 'keyboardPedalUp',
};

export function isBelowMark(mark: Mark): mark is DynamicMark | SignMark {
  return mark in DYNAMIC_GLYPHS || mark in SIGN_GLYPHS;
}

function centred(pen: Pen, name: GlyphName, centre: number, y: number): void {
  const { box } = GLYPHS[name];
  pen.glyph(name, centre - (box[0] + box[2]) / 2, y);
}

export function drawBelow(pen: Pen, marks: readonly (DynamicMark | SignMark)[], box: EventBox, staffTop: number, note?: PlacedNote): void {
  const centre = box.x + HEAD_WIDTH / 2;
  const bottom = staffTop + STAFF_HEIGHT;
  const lowest = note ? Math.max(bottom, yOfStep(note.steps[0] as number, staffTop), stemBottom(note)) : bottom;
  for (const mark of marks) {
    pen.open('mark', `data-mark="${mark}"`);
    if (mark in DYNAMIC_GLYPHS) centred(pen, DYNAMIC_GLYPHS[mark as DynamicMark], centre, lowest + 2.7 * SP);
    else {
      const glyph = SIGN_GLYPHS[mark as SignMark];
      if (mark === 'segno' || mark === 'coda') centred(pen, glyph, centre, staffTop - 1.6 * SP);
      else if (mark === 'pedal' || mark === 'pedalUp') centred(pen, glyph, centre, lowest + 3 * SP);
      // Breath marks and caesuras stand at the top line, between this note and the next.
      else pen.glyph(glyph, box.right - glyphWidth(glyph) - 0.6 * SP, staffTop + (mark === 'breath' ? -0.4 * SP : 0));
    }
    pen.close();
  }
}

function stemBottom(note: PlacedNote): number {
  if (note.stem === 1 || note.event.dur.value === 'whole') return Number.NEGATIVE_INFINITY;
  return note.stemEnd ?? naturalStemEnd(note);
}

function stemTop(note: PlacedNote): number {
  const head = yOfStep(note.steps.at(-1) as number, note.staffTop) - SP / 2;
  if (note.stem === -1 || note.event.dur.value === 'whole') return head;
  return note.stemEnd ?? naturalStemEnd(note);
}

/** Curves and lines still open at the end of a system, so that the next one can go on with them. */
export interface OpenSpans {
  readonly spans: Map<SpanMark, SpanMark>;
  tie: PlacedNote | null;
}

export interface SpanFrame {
  readonly staffTop: number;
  readonly left: number;
  readonly right: number;
  readonly open: OpenSpans;
}

/** What part of a span is drawn here: 0 to 1 when it starts and ends on this system. */
type Part = readonly [from: number, to: number];

export function drawSpans(pen: Pen, boxes: readonly EventBox[], placed: ReadonlyMap<ScoreEvent, PlacedNote>, frame: SpanFrame): void {
  drawTies(pen, boxes, placed, frame);
  const spans: [SpanMark[], SpanMark, (from: EventBox, to: EventBox, start: SpanMark, part: Part) => void][] = [
    [['slurStart'], 'slurEnd', (a, b) => drawSlur(pen, boxes, placed, a, b)],
    [
      ['crescStart', 'dimStart'],
      'hairpinEnd',
      (a, b, kind, part) => drawHairpin(pen, boxes, placed, a, b, kind === 'crescStart', part, frame),
    ],
    [['octaveStart'], 'octaveEnd', (a, b) => drawOctave(pen, boxes, placed, a, b, frame)],
  ];
  const first = boxes[0];
  const last = boxes.at(-1);
  if (!first || !last) return;
  for (const [starts, end, draw] of spans) {
    const going = frame.open.spans.get(end);
    frame.open.spans.delete(end);
    let from: { box: EventBox; mark: SpanMark; at: number } | null = going ? { box: first, mark: going, at: 0.5 } : null;
    for (const box of boxes) {
      const marks: readonly Mark[] = ('marks' in box.event && box.event.marks) || [];
      if (from && marks.includes(end)) {
        draw(from.box, box, from.mark, [from.at, 1]);
        from = null;
      }
      const start = starts.find((s) => marks.includes(s));
      if (start) from = { box, mark: start, at: 0 };
    }
    if (from) {
      draw(from.box, last, from.mark, [from.at, 0.5]);
      frame.open.spans.set(end, from.mark);
    }
  }
}

/** Ties join the noteheads themselves and curve away from the stem. */
function drawTies(pen: Pen, boxes: readonly EventBox[], placed: ReadonlyMap<ScoreEvent, PlacedNote>, frame: SpanFrame): void {
  const tie = (note: PlacedNote, from: number, to: number): void => {
    for (const step of note.steps) {
      const y = yOfStep(step, frame.staffTop) + note.stem * 0.45 * SP;
      pen.path(arc(from, y, to, y, note.stem * 0.8 * SP), 'tie');
      pen.reach(y - SP, y + SP);
    }
  };
  const first = boxes[0];
  if (frame.open.tie && first) tie(frame.open.tie, first.x - 2 * SP, first.x - 0.1 * SP);
  frame.open.tie = null;
  boxes.forEach((box, i) => {
    if (box.event.kind !== 'note' || !box.event.tie) return;
    const note = placed.get(box.event);
    if (!note) return;
    const next = boxes[i + 1];
    const from = box.x + HEAD_WIDTH + 0.1 * SP + (box.event.dur.dots ? 0.8 * SP : 0);
    const to = next ? next.x - 0.1 * SP : frame.right - 0.4 * SP;
    tie(note, from, to);
    if (!next) frame.open.tie = note;
  });
}

function between(boxes: readonly EventBox[], placed: ReadonlyMap<ScoreEvent, PlacedNote>, a: EventBox, b: EventBox): PlacedNote[] {
  return boxes
    .filter((e) => e.tick >= a.tick && e.tick <= b.tick)
    .map((e) => placed.get(e.event))
    .filter((n): n is PlacedNote => !!n);
}

/** Slurs keep to the notehead side, or above when stems point both ways. */
function drawSlur(pen: Pen, boxes: readonly EventBox[], placed: ReadonlyMap<ScoreEvent, PlacedNote>, a: EventBox, b: EventBox): void {
  const notes = between(boxes, placed, a, b);
  const first = notes[0];
  const last = notes.at(-1);
  if (!first || !last) return;
  const below = notes.every((n) => n.stem === 1);
  const edge = (n: PlacedNote): number => (below ? yOfStep(n.steps[0] as number, n.staffTop) + 0.9 * SP : stemTop(n) - 0.4 * SP);
  const y1 = edge(first);
  const y2 = edge(last);
  const inner = notes.map(edge);
  const bulge = below ? Math.max(...inner) - Math.min(y1, y2) : Math.max(y1, y2) - Math.min(...inner);
  const height = (1.2 * SP + bulge) * (below ? 1 : -1);
  pen.path(arc(a.x + HEAD_WIDTH / 2, y1, b.x + HEAD_WIDTH / 2, y2, height), 'slur');
  pen.reach(Math.min(y1, y2) + (below ? 0 : height * 0.8), Math.max(y1, y2) + (below ? height * 0.8 : 0));
}

function drawHairpin(
  pen: Pen,
  boxes: readonly EventBox[],
  placed: ReadonlyMap<ScoreEvent, PlacedNote>,
  a: EventBox,
  b: EventBox,
  opening: boolean,
  [start, end]: Part,
  frame: SpanFrame,
): void {
  const floor = frame.staffTop + STAFF_HEIGHT;
  const lowest = Math.max(
    floor,
    ...between(boxes, placed, a, b).map((n) => Math.max(yOfStep(n.steps[0] as number, n.staffTop) + SP / 2, stemBottom(n))),
  );
  const y = lowest + 2.2 * SP;
  const has = (box: EventBox): boolean => 'marks' in box.event && !!box.event.marks?.some((m) => m in DYNAMIC_GLYPHS);
  const x1 = a.x + (has(a) ? 2.2 * SP : 0);
  const x2 = b.x + (has(b) ? -0.8 * SP : HEAD_WIDTH);
  const gape = (at: number): number => (opening ? at : 1 - at) * 0.65 * SP;
  const line = (side: 1 | -1): string =>
    `M${x1.toFixed(1)} ${(y + side * gape(start)).toFixed(1)}L${x2.toFixed(1)} ${(y + side * gape(end)).toFixed(1)}`;
  pen.path(line(-1) + line(1), 'hairpin');
  pen.reach(y - SP, y + SP);
}

function drawOctave(
  pen: Pen,
  boxes: readonly EventBox[],
  placed: ReadonlyMap<ScoreEvent, PlacedNote>,
  a: EventBox,
  b: EventBox,
  frame: SpanFrame,
): void {
  const y = Math.min(frame.staffTop, ...between(boxes, placed, a, b).map(stemTop)) - 1.4 * SP;
  const right = b.x + HEAD_WIDTH + 0.5 * SP;
  pen.glyph('ottavaAlta', a.x, y);
  pen.path(`M${(a.x + 3.4 * SP).toFixed(1)} ${y - SP}H${right.toFixed(1)}`, 'octave-line');
  pen.rect(right - THIN_BAR, y - SP, THIN_BAR, SP);
}
