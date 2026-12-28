import { CLEFS } from '../theory/clef.ts';
import { ticks } from '../theory/duration.ts';
import type { Fifths } from '../theory/key.ts';
import { type Meter, measureTicks } from '../theory/meter.ts';
import type { Alter } from '../theory/pitch.ts';
import { AccidentalState } from './accidentals.ts';
import { alignStems, beamGroups, drawBeams } from './beams.ts';
import { GLYPHS, type GlyphName } from './glyphs.ts';
import { drawBelow, drawSpans, isBelowMark, type OpenSpans } from './marks.ts';
import { BAR_GAP, GRAND_GAP, HEAD_WIDTH, SP, STAFF_HEIGHT, STAFF_LINE, STEP, THICK_BAR, THIN_BAR } from './metrics.ts';
import {
  ACCIDENTAL_GLYPH,
  accidentalWidth,
  drawNote,
  drawRest,
  headWidth,
  type PlacedNote,
  placeNote,
  restGlyph,
  yOfStep,
} from './note.ts';
import { glyphWidth, Pen } from './pen.ts';
import type { Barline, Measure, NoteEvent, RestEvent, Score, ScoreEvent, StaffPart } from './score.ts';

export interface LayoutOptions {
  /** Available width in user units (10 per staff space). */
  readonly width: number;
  /** Staff steps that must stay visible because the learner may place notes there. */
  readonly range?: readonly [low: number, high: number];
  /** Reserve a line of text under the staff even when no event has a label yet. */
  readonly labels?: boolean;
}

export interface EventBox {
  readonly event: ScoreEvent;
  readonly staff: number;
  readonly measure: number;
  readonly index: number;
  /** Start time in ticks from the beginning of the score. */
  readonly tick: number;
  readonly system: number;
  /** Left edge of the notehead. */
  readonly x: number;
  readonly left: number;
  readonly right: number;
}

export interface SystemBox {
  /** Top line of each staff. */
  readonly staffTops: readonly number[];
  readonly top: number;
  readonly bottom: number;
  /** Where the music starts, after clef and signatures. */
  readonly musicLeft: number;
  readonly right: number;
}

export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly markup: string;
  readonly events: readonly EventBox[];
  readonly systems: readonly SystemBox[];
}

const CLEF_GLYPHS = { treble: 'gClef', bass: 'fClef', alto: 'cClef', tenor: 'cClef' } as const;
const EDGE = 0.2 * SP;
const BRACE_ROOM = 1.6 * SP;
const LABEL_SPACE = 2.6 * SP;
const DETAIL_SPACE = 1.3 * SP;

/** One moment in a bar: everything that starts together, on any staff. */
interface Column {
  readonly tick: number;
  readonly before: number;
  readonly head: number;
  readonly spring: number;
}

interface MeasurePlan {
  readonly columns: readonly Column[];
  readonly signs: readonly (readonly (readonly (Alter | null)[])[])[]; // staff > event > pitch
  readonly natural: number;
  readonly startTick: number;
}

function spring(duration: number): number {
  return Math.max(2.1 * SP, 4 * SP * Math.sqrt(duration / 24));
}

/** Estimated from the font sizes in music.css: 21 for labels, 12.5 for the lines under them. */
function labelWidth(event: ScoreEvent): number {
  return Math.max((event.label?.length ?? 0) * 12.2, ...(event.detail ?? []).map((line) => line.length * 5.9));
}

function planMeasure(score: Score, index: number, states: readonly AccidentalState[]): MeasurePlan {
  const onsets = new Map<number, { before: number; head: number; label: number }>();
  let length = 0;
  const signs = score.staves.map((staff, s) => {
    const measure = staff.measures[index] as Measure;
    const state = states[s] as AccidentalState;
    state.newBar();
    let tick = 0;
    const result = measure.events.map((event) => {
      const shown = event.kind === 'note' ? signsOf(event, state) : [];
      const steps = event.kind === 'note' ? placeNote(event, staff.clef, 0, 0).steps : [];
      const column = onsets.get(tick) ?? { before: 0, head: 0, label: 0 };
      column.label = Math.max(column.label, labelWidth(event));
      column.before = Math.max(column.before, accidentalWidth(shown, steps));
      column.head = Math.max(column.head, event.kind === 'rest' ? glyphWidth(restGlyph(event.dur.value)) : headWidth(event.dur.value));
      onsets.set(tick, column);
      tick += ticks(event.dur);
      return shown;
    });
    length = Math.max(length, tick);
    return result;
  });

  const starts = [...onsets.keys()].sort((a, b) => a - b);
  const columns = starts.map((tick, i): Column => {
    const next = starts[i + 1] ?? length;
    const { before, head, label } = onsets.get(tick) as { before: number; head: number; label: number };
    const after = onsets.get(next);
    // Neighbouring labels must not touch, however short the notes are.
    const room = label || after?.label ? (label + (after?.label ?? 0)) / 2 + 0.7 * SP - (after?.before ?? 0) : 0;
    return { tick, before, head, spring: Math.max(spring(next - tick), room) };
  });
  const first = score.staves[0]?.measures[index] as Measure;
  const pad = 1.7 * SP + (first.startRepeat ? 1.8 * SP : 0) + (first.end === 'repeat' ? 1.2 * SP : 0);
  return {
    columns,
    signs,
    natural: columns.reduce((sum, c) => sum + c.before + c.spring, pad),
    startTick: first.pickup && score.meter ? measureTicks(score.meter) - length : 0,
  };
}

function signsOf(event: NoteEvent, state: AccidentalState): readonly (Alter | null)[] {
  const signs = event.signs ?? event.pitches.map((p) => state.signFor(p));
  for (const p of event.pitches) state.note(p);
  return signs;
}

function prefixWidth(score: Score, first: boolean): number {
  let width = EDGE + (score.staves.length > 1 ? BRACE_ROOM : 0);
  if (score.staves.some((s) => !s.hideClef)) width += 3.6 * SP;
  else width += SP;
  if (score.key) width += Math.abs(score.key) * SP + 0.6 * SP;
  if (first && score.meter) width += 2.6 * SP;
  return width + 0.6 * SP;
}

/** Width at which a score fits on one line without being squeezed. */
export function naturalWidth(score: Score): number {
  const states = score.staves.map(() => new AccidentalState(score.key ?? 0));
  const bars = score.staves[0]?.measures ?? [];
  return bars.reduce((sum, _, i) => sum + planMeasure(score, i, states).natural, prefixWidth(score, true));
}

/** The least width that shows a score without squeezing: its longest bar has to fit on a line. */
export function minimumWidth(score: Score): number {
  const states = score.staves.map(() => new AccidentalState(score.key ?? 0));
  const bars = score.staves[0]?.measures ?? [];
  if (score.even) return prefixWidth(score, true) + (bars[0]?.events.length ?? 0) * 2.9 * SP;
  return prefixWidth(score, true) + Math.max(0, ...bars.map((_, i) => planMeasure(score, i, states).natural));
}

/** Engraves a score into the given width, breaking it into systems as needed. */
export function layoutScore(score: Score, options: LayoutOptions): Layout {
  const { width } = options;
  const count = score.staves[0]?.measures.length ?? 0;
  const states = score.staves.map(() => new AccidentalState(score.key ?? 0));
  const plans = Array.from({ length: count }, (_, i) => planMeasure(score, i, states));

  // Fill each system with as many bars as fit.
  const lines: number[][] = [];
  let used = Number.POSITIVE_INFINITY;
  plans.forEach((plan, i) => {
    if (used + plan.natural > width && !(score.even && lines.length)) {
      lines.push([]);
      used = prefixWidth(score, lines.length === 1);
    }
    lines.at(-1)?.push(i);
    used += plan.natural;
  });

  const parts: string[] = [];
  const events: EventBox[] = [];
  const systems: SystemBox[] = [];
  let y = 0;
  let tickBase = 0;
  const open = score.staves.map((): OpenSpans => ({ spans: new Map(), tie: null }));
  lines.forEach((measures, lineIndex) => {
    const system = new SystemEngraver(score, options, plans, measures, lineIndex, open, tickBase);
    const { top, bottom } = system.engrave();
    const shift = y - top;
    parts.push(`<g transform="translate(0 ${shift.toFixed(2)})">${system.pen}</g>`);
    events.push(...system.events);
    systems.push({
      staffTops: system.staffTops.map((t) => t + shift),
      top: y,
      bottom: y + bottom - top,
      musicLeft: system.musicLeft,
      right: width,
    });
    y += bottom - top + SP;
    tickBase = system.tick;
  });
  return { width, height: Math.max(y - SP, SP), markup: parts.join(''), events, systems };
}

class SystemEngraver {
  readonly pen = new Pen();
  readonly events: EventBox[] = [];
  readonly staffTops: readonly number[];
  musicLeft = 0;

  /** Running time; after engraving, the time at which the next system starts. */
  tick: number;
  private readonly score: Score;
  private readonly options: LayoutOptions;
  private readonly plans: readonly MeasurePlan[];
  private readonly measures: readonly number[];
  private readonly line: number;
  private readonly open: readonly OpenSpans[];
  private readonly placed = new Map<ScoreEvent, PlacedNote>();

  constructor(
    score: Score,
    options: LayoutOptions,
    plans: readonly MeasurePlan[],
    measures: readonly number[],
    line: number,
    open: readonly OpenSpans[],
    tick: number,
  ) {
    this.score = score;
    this.options = options;
    this.plans = plans;
    this.measures = measures;
    this.line = line;
    this.open = open;
    this.tick = tick;
    this.staffTops = score.staves.map((_, i) => i * (STAFF_HEIGHT + GRAND_GAP));
  }

  private get bottomLine(): number {
    return (this.staffTops.at(-1) as number) + STAFF_HEIGHT;
  }

  engrave(): { top: number; bottom: number } {
    const { pen, options } = this;
    const [low, high] = options.range ?? [-1, 9];
    pen.reach(
      Math.min(-1.5 * SP, yOfStep(high, 0) - SP),
      Math.max(this.bottomLine + 1.5 * SP, yOfStep(low, this.bottomLine - STAFF_HEIGHT) + SP),
    );
    this.drawStaves();
    const x = this.drawPrefix();
    this.musicLeft = x;
    this.drawMeasures(x);
    const bottom = this.drawLabels(pen.bottom);
    return { top: pen.top - 0.5 * SP, bottom };
  }

  private drawStaves(): void {
    const { pen, options, staffTops } = this;
    const left = staffTops.length > 1 ? BRACE_ROOM : 0;
    pen.open('staff-lines');
    for (const top of staffTops) {
      for (let i = 0; i < 5; i++) pen.rect(left, top + i * SP - STAFF_LINE / 2, options.width - left, STAFF_LINE);
    }
    pen.close();
    if (staffTops.length > 1) {
      const height = this.bottomLine;
      const scale = height / STAFF_HEIGHT;
      pen.raw(
        `<path class="brace" transform="translate(0 ${height}) scale(${(scale * 0.8).toFixed(3)} ${scale.toFixed(3)})" d="${GLYPHS.brace.d}"/>`,
      );
      pen.rect(left, 0, THIN_BAR, height, 'barline');
    }
  }

  private drawPrefix(): number {
    const { pen, score, staffTops } = this;
    let x = EDGE + (staffTops.length > 1 ? BRACE_ROOM : 0) + 0.4 * SP;
    const clefX = x;
    if (score.staves.some((s) => !s.hideClef)) {
      pen.open('clef');
      score.staves.forEach((staff, i) => {
        if (staff.hideClef) return;
        pen.glyph(CLEF_GLYPHS[staff.clef], clefX, yOfStep(CLEFS[staff.clef].signStep, staffTops[i] as number));
      });
      pen.close();
      x += 3.4 * SP;
    } else x += SP;
    if (score.key) {
      score.staves.forEach((staff, i) => drawSignature(pen, staff, score.key as Fifths, x, staffTops[i] as number));
      x += Math.abs(score.key) * SP + 0.6 * SP;
    }
    if (this.line === 0 && score.meter) {
      for (const top of staffTops) drawMeter(pen, score.meter, x, top);
      x += 2.6 * SP;
    }
    return x + 0.2 * SP;
  }

  private drawMeasures(left: number): void {
    const { score, measures, plans, options, pen, staffTops } = this;
    const natural = measures.reduce((sum, m) => sum + (plans[m] as MeasurePlan).natural, 0);
    const available = options.width - left;
    let x = left;
    for (const m of measures) {
      const plan = plans[m] as MeasurePlan;
      const span = score.even ? available : (plan.natural / natural) * available;
      this.drawMeasure(m, plan, x, span);
      x += span;
      const last = m === plans.length - 1;
      const measure = score.staves[0]?.measures[m] as Measure;
      const kind = measure.end ?? (last ? 'final' : 'single');
      drawBarline(pen, kind, x, staffTops, this.bottomLine);
    }
    const all = score.staves.map((_, s) => this.events.filter((e) => e.staff === s));
    all.forEach((boxes, s) => {
      drawSpans(pen, boxes, this.placed, {
        staffTop: staffTops[s] as number,
        left,
        right: options.width,
        open: this.open[s] as OpenSpans,
      });
    });
  }

  private drawMeasure(m: number, plan: MeasurePlan, x: number, span: number): void {
    const { score, pen, staffTops } = this;
    const measure = score.staves[0]?.measures[m] as Measure;
    let start = x + 1.2 * SP;
    if (measure.startRepeat) {
      drawStartRepeat(pen, x, staffTops, this.bottomLine);
      start += 1.8 * SP;
    }
    const end = x + span - (measure.end === 'repeat' ? 1.4 * SP : 0.2 * SP);
    const positions = score.even ? evenCells(plan, x, x + span) : justified(plan, start, end);
    if (measure.volta) drawVolta(pen, measure, x, x + span, staffTops[0] as number);
    if (measure.endText) pen.text(measure.endText, x + span, -1.6 * SP, 'direction end');

    let length = 0;
    score.staves.forEach((staff, s) => {
      const part = staff.measures[m] as Measure;
      const staffTop = staffTops[s] as number;
      const notes = new Map<number, PlacedNote>();
      let tick = 0;
      part.events.forEach((event, i) => {
        const cell = positions.get(tick) as Cell;
        if (event.kind === 'note') notes.set(i, placeNote(event, staff.clef, cell.x, staffTop));
        this.events.push({ event, staff: s, measure: m, index: i, tick: this.tick + tick, system: this.line, ...cell });
        tick += ticks(event.dur);
      });
      length = Math.max(length, tick);

      const groups = beamGroups(part.events, score.meter ?? (score.beamed ? { beats: 4, unit: 4 } : undefined), plan.startTick);
      for (const group of groups) alignStems(group.map((i) => notes.get(i) as PlacedNote));
      part.events.forEach((event, i) => this.drawEvent(event, m, i, s, notes.get(i), plan, staffTop));
      for (const group of groups)
        drawBeams(
          pen,
          group.map((i) => notes.get(i) as PlacedNote),
        );
    });
    this.tick += length;
  }

  private drawEvent(
    event: ScoreEvent,
    m: number,
    i: number,
    s: number,
    note: PlacedNote | undefined,
    plan: MeasurePlan,
    staffTop: number,
  ): void {
    const { pen } = this;
    if (event.kind === 'slot' || event.kind === 'space') return;
    const box = this.events.findLast((b) => b.event === event && b.measure === m && b.index === i) as EventBox;
    pen.open(`event tone-${event.tone ?? 'plain'}`, `data-event="${s}.${m}.${i}"`);
    if (event.kind === 'sign') {
      pen.glyph(ACCIDENTAL_GLYPH[event.alter], box.x, yOfStep(event.step, staffTop));
      pen.close();
      return;
    }
    if (event.kind === 'note' && note) {
      this.placed.set(event, note);
      drawNote(pen, note, plan.signs[s]?.[i] ?? []);
      if (event.text) pen.text(event.text, box.x, Math.min(staffTop, pen.top + 2 * SP) - 1.8 * SP, 'direction');
    } else {
      const rest = event as RestEvent;
      const single = this.score.staves[s]?.measures[m]?.events.length === 1;
      // A whole rest alone in a bar means "the whole bar" and stands in the middle.
      const x = single && rest.dur.value === 'whole' ? (box.left + box.right - HEAD_WIDTH) / 2 : box.x;
      drawRest(pen, rest.dur, x, staffTop);
    }
    pen.close();
    const below = (event.marks ?? []).filter(isBelowMark);
    if (below.length) drawBelow(pen, below, box, staffTop, note);
  }

  private drawLabels(bottom: number): number {
    const { pen } = this;
    const labelled = this.events.filter((e) => e.event.label);
    if (!labelled.length && !this.options.labels) return bottom + 0.5 * SP;
    const y = bottom + LABEL_SPACE;
    const lines = Math.max(0, ...labelled.map((e) => e.event.detail?.length ?? 0));
    for (const { event, x, staff, measure, index } of labelled) {
      const width = event.kind === 'rest' ? glyphWidth(restGlyph(event.dur.value)) : headWidth(event.dur.value);
      pen.open(`label tone-${event.labelTone ?? 'plain'}`, `data-label="${staff}.${measure}.${index}"`);
      pen.text(event.label as string, x + width / 2, y, 'note-label');
      event.detail?.forEach((line, i) => pen.text(line, x + width / 2, y + (i + 1) * DETAIL_SPACE, 'note-detail'));
      pen.close();
    }
    return y + 0.8 * SP + lines * DETAIL_SPACE;
  }
}

interface Cell {
  readonly x: number;
  readonly left: number;
  readonly right: number;
}

/** Equal cells with the notehead in the middle, so every slot is equally easy to hit. */
function evenCells(plan: MeasurePlan, left: number, right: number): Map<number, Cell> {
  const cell = (right - left) / Math.max(1, plan.columns.length);
  return new Map(
    plan.columns.map((c, i) => [
      c.tick,
      { x: left + (i + 0.5) * cell - c.head / 2 + c.before / 4, left: left + i * cell, right: left + (i + 1) * cell },
    ]),
  );
}

/** Longer notes get more room, but not proportionally more: the engraver's compromise. */
function justified(plan: MeasurePlan, start: number, end: number): Map<number, Cell> {
  const fixed = plan.columns.reduce((sum, c) => sum + c.before, 0);
  const springs = plan.columns.reduce((sum, c) => sum + c.spring, 0);
  const stretch = Math.max(0.2, (end - start - fixed) / springs);
  const cells = new Map<number, Cell>();
  let x = start;
  for (const c of plan.columns) {
    const right = x + c.before + c.spring * stretch;
    cells.set(c.tick, { x: x + c.before, left: x, right });
    x = right;
  }
  return cells;
}

function drawSignature(pen: Pen, staff: StaffPart, key: Fifths, x: number, staffTop: number): void {
  const clef = CLEFS[staff.clef];
  const steps = (key > 0 ? clef.sharpSteps : clef.flatSteps).slice(0, Math.abs(key));
  pen.open('signature');
  steps.forEach((step, i) => pen.glyph(key > 0 ? 'accidentalSharp' : 'accidentalFlat', x + i * SP, yOfStep(step, staffTop)));
  pen.close();
}

function drawMeter(pen: Pen, m: Meter, x: number, staffTop: number): void {
  pen.open('meter');
  if (m.sign) pen.glyph(m.sign === 'common' ? 'timeSigCommon' : 'timeSigCutCommon', x, yOfStep(4, staffTop));
  else {
    drawNumber(pen, m.beats, x, yOfStep(6, staffTop));
    drawNumber(pen, m.unit, x, yOfStep(2, staffTop));
  }
  pen.close();
}

function drawNumber(pen: Pen, n: number, x: number, y: number): void {
  const digits = [...String(n)].map((d) => `timeSig${d}` as GlyphName);
  const width = digits.reduce((sum, d) => sum + glyphWidth(d), 0);
  let at = x + (1.8 * SP - width) / 2;
  for (const d of digits) {
    pen.glyph(d, at, y);
    at += glyphWidth(d);
  }
}

/** Draws a barline whose right edge is at x. */
function drawBarline(pen: Pen, kind: Barline, x: number, staffTops: readonly number[], bottom: number): void {
  if (kind === 'none') return;
  const line = (right: number, w: number): void => pen.rect(right - w, 0, w, bottom, 'barline');
  if (kind === 'single') return line(x, THIN_BAR);
  if (kind === 'double') {
    line(x, THIN_BAR);
    return line(x - THIN_BAR - BAR_GAP, THIN_BAR);
  }
  line(x, THICK_BAR);
  line(x - THICK_BAR - BAR_GAP, THIN_BAR);
  if (kind === 'repeat') repeatDots(pen, x - THICK_BAR - 2 * BAR_GAP - THIN_BAR - 0.4 * SP, staffTops);
}

function drawStartRepeat(pen: Pen, x: number, staffTops: readonly number[], bottom: number): void {
  pen.rect(x, 0, THICK_BAR, bottom, 'barline');
  pen.rect(x + THICK_BAR + BAR_GAP, 0, THIN_BAR, bottom, 'barline');
  repeatDots(pen, x + THICK_BAR + 2 * BAR_GAP + THIN_BAR, staffTops);
}

/** The two dots stand in the 2nd and 3rd space. */
function repeatDots(pen: Pen, x: number, staffTops: readonly number[]): void {
  for (const top of staffTops) {
    pen.glyph('augmentationDot', x, yOfStep(3, top));
    pen.glyph('augmentationDot', x, yOfStep(5, top));
  }
}

function drawVolta(pen: Pen, measure: Measure, left: number, right: number, staffTop: number): void {
  const y = staffTop - 3.6 * SP;
  pen.rect(left + STEP / 2, y, right - left - STEP, THIN_BAR);
  pen.rect(left + STEP / 2, y, THIN_BAR, 1.8 * SP);
  if (measure.end === 'repeat') pen.rect(right - STEP / 2 - THIN_BAR, y, THIN_BAR, 1.8 * SP);
  pen.text(measure.volta as string, left + 1.2 * SP, y + 1.9 * SP, 'volta');
}
