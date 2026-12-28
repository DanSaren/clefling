import { flagCount, ticks } from '../theory/duration.ts';
import { beatTicks, isCompound, type Meter } from '../theory/meter.ts';
import { BEAM, BEAM_GAP, SP, STEM } from './metrics.ts';
import { naturalStemEnd, type PlacedNote, stemDirection, stemX } from './note.ts';
import type { Pen } from './pen.ts';
import type { ScoreEvent } from './score.ts';

/**
 * Which events of a bar are joined by beams, as lists of event indexes.
 * Beams show the beat: they may not hide where one starts. Runs of plain
 * eighths may be joined across two beats (4/4) or the whole bar (3/4).
 */
export function beamGroups(events: readonly ScoreEvent[], meter: Meter | undefined, startTick = 0): number[][] {
  if (!meter) return [];
  const beat = beatTicks(meter);
  const wide = meter.unit === 4 && !isCompound(meter) ? (meter.beats === 3 ? beat * 3 : beat * 2) : beat;

  const split = (window: number): number[][] => {
    const groups: number[][] = [];
    let group: number[] = [];
    let groupWindow = -1;
    let tick = startTick;
    events.forEach((event, i) => {
      const beamable = event.kind === 'note' && flagCount(event.dur.value) > 0;
      const here = Math.floor(tick / window);
      if (!beamable || here !== groupWindow) {
        if (group.length > 1) groups.push(group);
        group = [];
      }
      if (beamable) {
        group.push(i);
        groupWindow = here;
      }
      tick += ticks(event.dur);
    });
    if (group.length > 1) groups.push(group);
    return groups;
  };

  const plain = (group: number[]): boolean => group.every((i) => events[i]?.dur.value === 'eighth' && !events[i]?.dur.dots);
  const wideGroups = split(wide).filter(plain);
  const taken = new Set(wideGroups.flat());
  const narrow = split(beat).filter((g) => !g.some((i) => taken.has(i)));
  return [...wideGroups, ...narrow].sort((a, b) => (a[0] as number) - (b[0] as number));
}

/** Gives the notes of a group one stem direction and stems that end on a common line. */
export function alignStems(notes: readonly PlacedNote[]): void {
  const stem = stemDirection(notes.flatMap((n) => n.steps));
  for (const n of notes) n.stem = stem;
  const first = notes[0] as PlacedNote;
  const last = notes.at(-1) as PlacedNote;
  const x1 = stemX(first);
  const span = stemX(last) - x1 || 1;
  const rise = naturalStemEnd(last) - naturalStemEnd(first);
  const slope = Math.max(-SP, Math.min(SP, rise * 0.5)) / span;
  const lineAt = (n: PlacedNote, base: number): number => base + (stemX(n) - x1) * slope;

  // Slide the beam away from the heads until the shortest stem is long enough.
  const shorten = 0.6 * SP;
  let base = naturalStemEnd(first) + stem * shorten;
  for (const n of notes) {
    const limit = naturalStemEnd(n) + stem * shorten;
    const here = lineAt(n, base);
    if ((here - limit) * stem > 0) base += limit - here;
  }
  for (const n of notes) n.stemEnd = lineAt(n, base);
}

export function drawBeams(pen: Pen, notes: readonly PlacedNote[]): void {
  const stem = (notes[0] as PlacedNote).stem;
  const thickness = BEAM * stem;
  const bar = (x1: number, y1: number, x2: number, y2: number): void => {
    pen.path(
      `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}` +
        `L${x2.toFixed(2)} ${(y2 + thickness).toFixed(2)}L${x1.toFixed(2)} ${(y1 + thickness).toFixed(2)}Z`,
      'beam',
    );
  };
  // A beam takes the colour of its notes once they agree on one.
  const tones = new Set(notes.map((n) => n.event.tone ?? 'plain'));
  pen.open(`tone-${tones.size === 1 ? [...tones][0] : 'plain'}`);
  const x = (n: PlacedNote): number => stemX(n);
  const y = (n: PlacedNote): number => n.stemEnd as number;
  const first = notes[0] as PlacedNote;
  const last = notes.at(-1) as PlacedNote;
  const slope = (y(last) - y(first)) / (x(last) - x(first) || 1);
  bar(x(first) - STEM / 2, y(first), x(last) + STEM / 2, y(last));

  const offset = (BEAM + BEAM_GAP) * stem;
  const second = notes.map((n) => flagCount(n.event.dur.value) > 1);
  for (let i = 0; i < notes.length; i++) {
    if (!second[i]) continue;
    let j = i;
    while (second[j + 1]) j++;
    const a = notes[i] as PlacedNote;
    const b = notes[j] as PlacedNote;
    if (i === j) {
      // A lone sixteenth gets a stub pointing at the note it shares its beat with.
      const dir = i === 0 ? 1 : -1;
      const end = x(a) + dir * 1.1 * SP;
      bar(x(a), y(a) + offset, end, y(a) + offset + (end - x(a)) * slope);
    } else {
      bar(x(a) - STEM / 2, y(a) + offset, x(b) + STEM / 2, y(b) + offset);
    }
    i = j;
  }
  pen.close();
}
