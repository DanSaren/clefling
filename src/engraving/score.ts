import type { ClefId } from '../theory/clef.ts';
import type { Duration } from '../theory/duration.ts';
import type { Fifths } from '../theory/key.ts';
import type { Meter } from '../theory/meter.ts';
import type { Alter, Pitch } from '../theory/pitch.ts';

/** The written page as plain data. The engraver turns it into SVG; the player turns it into sound. */

/** How a note is inked. Meaning is never carried by colour alone: see the labels exercises add. */
export type Tone = 'plain' | 'good' | 'bad' | 'ghost' | 'dim' | 'accent';

export type NoteMark = 'staccato' | 'tenuto' | 'accent' | 'marcato' | 'fermata' | 'trill' | 'mordent' | 'shortTrill' | 'turn';
export type DynamicMark = 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff' | 'sfz' | 'fp';
export type SpanMark = 'slurStart' | 'slurEnd' | 'crescStart' | 'dimStart' | 'hairpinEnd' | 'octaveStart' | 'octaveEnd';
export type SignMark = 'breath' | 'caesura' | 'segno' | 'coda' | 'pedal' | 'pedalUp';
export type Mark = NoteMark | DynamicMark | SpanMark | SignMark;

interface Timed {
  readonly dur: Duration;
  /** Text under the staff, aligned with the event. */
  readonly label?: string;
  /** Smaller lines under the label. */
  readonly detail?: readonly string[];
  readonly labelTone?: Tone;
}

export interface NoteEvent extends Timed {
  readonly kind: 'note';
  readonly pitches: readonly Pitch[];
  readonly tone?: Tone;
  /**
   * Accidentals to print. Left out, they follow from the key and the bar.
   * Notes placed by the learner print exactly what was placed.
   */
  readonly signs?: readonly (Alter | null)[];
  readonly marks?: readonly Mark[];
  readonly tie?: boolean;
  /** Words above the staff, such as a tempo. */
  readonly text?: string;
  /** Set while the learner may still add notes to this chord. */
  readonly openSlot?: number;
}

export interface RestEvent extends Timed {
  readonly kind: 'rest';
  readonly tone?: Tone;
  readonly marks?: readonly Mark[];
}

/** A place the learner can fill. */
export interface SlotEvent extends Timed {
  readonly kind: 'slot';
  readonly id: number;
}

/** A sharp or flat on its own, for writing key signatures. */
export interface SignEvent extends Timed {
  readonly kind: 'sign';
  readonly step: number;
  readonly alter: Alter;
  readonly tone?: Tone;
}

/** Time passing with nothing printed. */
export interface SpaceEvent extends Timed {
  readonly kind: 'space';
}

export type ScoreEvent = NoteEvent | RestEvent | SlotEvent | SignEvent | SpaceEvent;

export type Barline = 'none' | 'single' | 'double' | 'final' | 'repeat';

export interface Measure {
  readonly events: readonly ScoreEvent[];
  /** Defaults to a single line, and to a final one at the end of a piece. */
  readonly end?: Barline;
  readonly startRepeat?: boolean;
  readonly volta?: string;
  /** Words at the end of the bar: "Fine", "D.C. al Fine". */
  readonly endText?: string;
  /** An incomplete first bar; its beats count from the end of the bar. */
  readonly pickup?: boolean;
}

export interface StaffPart {
  readonly clef: ClefId;
  readonly measures: readonly Measure[];
  /** Hide the clef, for exercises that ask for it. */
  readonly hideClef?: boolean;
}

export interface Score {
  /** One staff, or two joined by a brace. */
  readonly staves: readonly StaffPart[];
  readonly key?: Fifths;
  readonly meter?: Meter;
  /** Free note rows without time: every event gets an equally wide cell. */
  readonly even?: boolean;
  /** Beam as in 4/4 without printing a time signature. */
  readonly beamed?: boolean;
}

export function noteEvent(pitches: Pitch | readonly Pitch[], d: Duration, extra: Partial<NoteEvent> = {}): NoteEvent {
  return { kind: 'note', pitches: Array.isArray(pitches) ? pitches : [pitches as Pitch], dur: d, ...extra };
}

export function rest(d: Duration, extra: Partial<RestEvent> = {}): RestEvent {
  return { kind: 'rest', dur: d, ...extra };
}

/** Single staff, single row of events: what most exercises need. */
export function row(clef: ClefId, events: readonly ScoreEvent[], extra: Partial<Score> = {}): Score {
  return { staves: [{ clef, measures: [{ events, end: 'none' }] }], even: true, ...extra };
}
