import { chance, pick } from '../core/rng.ts';
import { AccidentalState } from '../engraving/accidentals.ts';
import { type ClefId, describeStep, isLine, pitchAt, stepOf } from '../theory/clef.ts';
import { type Duration, dur, durationName, parseDuration, sameDuration } from '../theory/duration.ts';
import { interval, intervalName, transpose } from '../theory/interval.ts';
import type { Fifths } from '../theory/key.ts';
import type { Meter } from '../theory/meter.ts';
import { noteName, noteNameWithOctave } from '../theory/naming.ts';
import { type Alter, diatonic, type Pitch, parsePitch, sameName, samePitch } from '../theory/pitch.ts';
import { type MakeContext, type Pool, phrase, poolPitches, scaled, visibleRange } from './common.ts';

/** How a note is asked for, which also decides what counts as right. */
export type Ask =
  | 'letter' // "C": any C on the staff
  | 'octave' // "C5": that C only
  | 'position' // "line 2"
  | 'sound' // heard, not named
  | 'interval'; // "a fifth above the given note"

export interface PlaceConfig {
  /** Two clefs make a grand staff. */
  readonly clef: ClefId | 'grand';
  readonly pool: Pool;
  readonly count: readonly [number, number];
  readonly ask?: Ask;
  readonly key?: Fifths;
  /** Offer sharps, flats and naturals even if none is asked for. */
  readonly accidentals?: boolean;
  /** Notes whose letter is shown at the edge of the staff, as a handhold. */
  readonly landmarks?: string;
  /** Note values to choose from; without it every note is a plain quarter. */
  readonly values?: string;
  readonly rests?: boolean;
  readonly intervals?: string;
}

export interface Target {
  readonly kind: 'note' | 'rest';
  readonly pitch: Pitch;
  readonly dur: Duration;
  readonly staff: number;
  /** Printed from the start: context, not a task. */
  readonly given?: boolean;
  readonly tie?: boolean;
  readonly label?: string;
}

export interface PlaceQuestion {
  readonly prompt: string;
  readonly ask: Ask;
  readonly clefs: readonly ClefId[];
  readonly measures: readonly (readonly Target[])[];
  readonly key: Fifths;
  readonly meter?: Meter;
  readonly pickup?: boolean;
  readonly bpm: number;
  /** Which palettes the learner gets; empty means the note value is picked for them. */
  readonly values: readonly Duration[];
  readonly rests: boolean;
  readonly accidentals: boolean;
  readonly landmarks: readonly Pitch[];
  readonly range: readonly [number, number];
}

export function makePlace(config: PlaceConfig, ctx: MakeContext): PlaceQuestion {
  const { clef, ask = 'letter', key = 0 } = config;
  const clefs: ClefId[] = clef === 'grand' ? ['treble', 'bass'] : [clef];
  const staffFor = (p: Pitch): number => (clefs.length === 1 || diatonic(p) >= 28 ? 0 : 1);
  const clefFor = (p: Pitch): ClefId => clefs[staffFor(p)] as ClefId;
  const pool = poolPitches(config.pool, key);
  const count = scaled(config.count, ctx.level);
  const altered = pool.some((p) => p.alter !== 0) && !key;

  let targets: Target[];
  if (ask === 'interval') targets = intervalTargets(config, ctx, pool);
  else {
    const values = (config.values ?? 'q').split(' ').map(parseDuration);
    targets = phrase(ctx, clefFor, pool, count, altered).map((pitch, i): Target => {
      const value = config.values ? pick(ctx.rng, values) : dur('quarter');
      const isRest = !!config.rests && i > 0 && chance(ctx.rng, 0.3);
      return {
        kind: isRest ? 'rest' : 'note',
        pitch,
        dur: value,
        staff: staffFor(pitch),
        given: ask === 'sound' && i === 0,
      };
    });
  }
  const pitches = targets.map((t) => t.pitch);
  const range: [number, number] = [-2, 10];
  for (const c of clefs) {
    const [low, high] = visibleRange(clefs.length > 1 ? pitches.filter((p) => clefFor(p) === c) : [...pool, ...pitches], c);
    range[0] = Math.min(range[0], low);
    range[1] = Math.max(range[1], high);
  }
  return {
    prompt: promptFor(config, targets),
    ask,
    clefs,
    measures: [targets],
    key,
    bpm: 112,
    values: (config.values ?? '').split(' ').filter(Boolean).map(parseDuration),
    rests: !!config.rests,
    accidentals: !!config.accidentals || altered,
    landmarks: config.landmarks ? config.landmarks.split(' ').map(parsePitch) : [],
    range,
  };
}

function intervalTargets(config: PlaceConfig, ctx: MakeContext, pool: readonly Pitch[]): Target[] {
  const kind = interval(pick(ctx.rng, (config.intervals ?? 'P5').split(' ')));
  const roots = pool.filter((p) => Math.abs(transpose(p, kind).alter) < 2);
  const root = pick(ctx.rng, roots);
  const base = { kind: 'note', dur: dur('half'), staff: 0 } as const;
  return [
    { ...base, pitch: root, given: true, label: noteName(root) },
    { ...base, pitch: transpose(root, kind), label: `${intervalName(kind)} up` },
  ];
}

function promptFor(config: PlaceConfig, targets: readonly Target[]): string {
  const many = targets.length > 1;
  switch (config.ask ?? 'letter') {
    case 'position':
      return 'Put a note on each line or space named below the staff.';
    case 'octave':
      return 'Place these notes in the right octave.';
    case 'sound':
      return 'Listen, then place what you hear. The first note is given.';
    case 'interval': {
      const [root, top] = targets as [Target, Target];
      return `Place the note a ${top.label?.replace(' up', '')} above ${noteName(root.pitch)}.`;
    }
    default:
      if (config.values) return 'Pick each note value, then place the note.';
      return many ? 'Place these notes on the staff.' : 'Place this note on the staff.';
  }
}

export function targetLabel(target: Target, q: PlaceQuestion): string {
  if (target.label) return target.label;
  if (target.kind === 'rest') return 'rest';
  switch (q.ask) {
    case 'octave':
      return noteNameWithOctave(target.pitch);
    case 'sound':
      return '?';
    case 'position': {
      const step = stepOf(target.pitch, q.clefs[target.staff] as ClefId);
      return `${isLine(step) ? 'line' : 'space'} ${Math.floor(step / 2) + 1}`;
    }
    default:
      return noteName(target.pitch);
  }
}

export interface PlaceInput {
  readonly kind: 'note' | 'rest';
  readonly staff: number;
  readonly step: number;
  /** The accidental the learner picked, or null for none. */
  readonly sign: Alter | null;
  readonly dur: Duration;
}

export interface Verdict {
  readonly ok: boolean;
  /** What was actually written, taking key signature and earlier accidentals into account. */
  readonly pitch: Pitch;
  readonly message?: string;
}

/**
 * Judges one placed note. `earlier` are the notes before it in the same bar:
 * their accidentals still count.
 */
export function judgePlace(q: PlaceQuestion, target: Target, input: PlaceInput, earlier: readonly Pitch[]): Verdict {
  const clef = q.clefs[input.staff] as ClefId;
  const natural = pitchAt(input.step, clef);
  const state = new AccidentalState(q.key);
  for (const p of earlier) state.note(p);
  const pitch: Pitch = { ...natural, alter: input.sign ?? state.inForce(natural) };

  if (input.kind !== target.kind) {
    return {
      ok: false,
      pitch,
      message: target.kind === 'rest' ? 'This spot is silent: it needs a rest.' : 'This spot needs a note, not a rest.',
    };
  }
  if (!sameDuration(input.dur, target.dur)) {
    return {
      ok: false,
      pitch,
      message: `That is a ${durationName(input.dur, input.kind)}. Here we need a ${durationName(target.dur, target.kind)}.`,
    };
  }
  if (target.kind === 'rest') return { ok: true, pitch };

  const ok =
    q.ask === 'letter'
      ? sameName(pitch, target.pitch)
      : q.ask === 'position'
        ? diatonic(pitch) === diatonic(target.pitch)
        : samePitch(pitch, target.pitch);
  if (ok) {
    const spare = input.sign !== null && state.inForce(natural) === input.sign;
    return { ok, pitch, message: spare ? `Right. ${noteName(pitch)} was already in force here, so the sign is optional.` : undefined };
  }
  return { ok, pitch, message: explainMiss(q, target, pitch, input.step) };
}

function explainMiss(q: PlaceQuestion, target: Target, pitch: Pitch, step: number): string {
  if (q.ask === 'position') return `That is the ${describeStep(step)}. Count from the bottom.`;
  const goal = target.pitch;
  const heard = q.ask === 'sound';
  const name = q.ask === 'letter' || heard ? noteName(pitch) : noteNameWithOctave(pitch);
  const sameSpot = q.ask === 'letter' ? pitch.letter === goal.letter : diatonic(pitch) === diatonic(goal);
  if (sameSpot && !heard) {
    const sign = goal.alter > 0 ? 'a sharp' : goal.alter < 0 ? 'a flat' : 'a natural';
    return `Right spot, but that reads ${name}. It needs ${sign}.`;
  }
  const steps = nearestSteps(q, goal, pitch);
  const count = Math.abs(steps);
  const direction = steps > 0 ? 'higher' : 'lower';
  if (heard) return `That is ${name}. The note you heard is ${direction}.`;
  return `That is ${name}. Go ${count} step${count === 1 ? '' : 's'} ${direction}.`;
}

/** Signed distance to the target; when any octave will do, to the closest one. */
function nearestSteps(q: PlaceQuestion, goal: Pitch, from: Pitch): number {
  const exact = diatonic(goal) - diatonic(from);
  if (q.ask !== 'letter') return exact;
  const folded = ((exact % 7) + 7) % 7;
  return folded > 3 ? folded - 7 : folded;
}
