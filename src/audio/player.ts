import type { Mark, Measure, Score, ScoreEvent } from '../engraving/score.ts';
import { TICKS_PER_QUARTER, ticks } from '../theory/duration.ts';
import { type Fifths, keyAlter } from '../theory/key.ts';
import { diatonic, fromDiatonic, midi, type Pitch } from '../theory/pitch.ts';
import { outputLatency, playNote, startClock } from './engine.ts';

/** One sounding note, timed in seconds from the start. */
export interface Sounding {
  readonly time: number;
  readonly length: number;
  readonly midi: number;
  readonly velocity: number;
}

export interface Cue {
  readonly time: number;
  /** "staff.measure.event", the same address the engraver writes into data-event. */
  readonly address: string;
}

export interface Performance {
  readonly notes: readonly Sounding[];
  readonly cues: readonly Cue[];
  readonly length: number;
}

const LOUDNESS: Partial<Record<Mark, number>> = { pp: 0.22, p: 0.36, mp: 0.52, mf: 0.66, f: 0.84, ff: 1, fp: 0.36 };

/** Works out how a score sounds, including ties, articulation, dynamics and hairpins. */
export function perform(score: Score, bpm: number, order?: readonly number[]): Performance {
  const second = 60 / bpm / TICKS_PER_QUARTER;
  const notes: Sounding[] = [];
  const cues: Cue[] = [];
  let length = 0;
  score.staves.forEach((staff, s) => {
    const sequence = order ?? staff.measures.map((_, i) => i);
    const events = sequence.flatMap((m) => (staff.measures[m] as Measure).events.map((event, i) => ({ event, address: `${s}.${m}.${i}` })));
    const levels = loudness(events.map((e) => e.event));
    const held = new Map<number, number>(); // midi -> index of the note a tie prolongs
    let time = 0;
    events.forEach(({ event, address }, i) => {
      const marks = marksOf(event);
      const written = ticks(event.dur) * second;
      const stretch = marks.includes('fermata') ? 1.8 : 1;
      if (event.kind !== 'space' && event.kind !== 'slot') cues.push({ time, address });
      if (event.kind === 'note') {
        const accent = marks.includes('fp') ? 2.4 : marks.some((m) => m === 'accent' || m === 'marcato' || m === 'sfz') ? 1.35 : 1;
        const short = marks.includes('staccato') ? 0.4 : marks.includes('marcato') ? 0.75 : 0.97;
        for (const p of event.pitches) {
          const key = midi(p) + (levels.octave[i] ? 12 : 0);
          const tiedFrom = held.get(key);
          if (tiedFrom !== undefined) {
            const start = notes[tiedFrom] as Sounding;
            notes[tiedFrom] = { ...start, length: start.length + written * stretch };
            if (!event.tie) held.delete(key);
            continue;
          }
          if (event.tie) held.set(key, notes.length);
          const velocity = Math.min(1, (levels.level[i] as number) * accent);
          notes.push(...ornament(marks, { time, length: written * stretch * short, midi: key, velocity }, neighbours(p, score.key ?? 0)));
        }
      }
      time += written * stretch + (marks.includes('caesura') ? 0.5 : marks.includes('breath') ? 0.18 : 0);
    });
    length = Math.max(length, time);
  });
  return { notes, cues, length };
}

function marksOf(event: ScoreEvent): readonly Mark[] {
  return ('marks' in event && event.marks) || [];
}

/** Dynamics last until the next one; a hairpin moves evenly towards it. */
function loudness(events: readonly ScoreEvent[]): { level: number[]; octave: boolean[] } {
  let level = 0.66;
  let octave = false;
  const octaves: boolean[] = [];
  const out = events.map((event) => {
    const marks = marksOf(event);
    for (const m of marks) level = LOUDNESS[m] ?? level;
    if (marks.includes('octaveStart')) octave = true;
    octaves.push(octave);
    if (marks.includes('octaveEnd')) octave = false;
    return level;
  });
  let from = -1;
  events.forEach((event, i) => {
    const marks = marksOf(event);
    if (from >= 0 && marks.includes('hairpinEnd')) {
      const start = out[from] as number;
      const rising = marksOf(events[from] as ScoreEvent).includes('crescStart');
      const goal = out[i] !== start ? (out[i] as number) : Math.max(0.15, Math.min(1, start + (rising ? 0.4 : -0.4)));
      for (let k = from; k <= i; k++) out[k] = start + ((goal - start) * (k - from)) / (i - from);
      from = -1;
    }
    if (marks.includes('crescStart') || marks.includes('dimStart')) from = i;
  });
  return { level: out, octave: octaves };
}

/** Half steps to the next note above and below, as the key has them: B is followed by C, not C sharp. */
function neighbours(p: Pitch, key: Fifths): readonly [up: number, down: number] {
  const at = (by: number): number => {
    const next = fromDiatonic(diatonic(p) + by);
    return midi({ ...next, alter: keyAlter(key, next.letter) }) - midi(p);
  };
  return [at(1), at(-1)];
}

function ornament(marks: readonly Mark[], note: Sounding, [up, down]: readonly [number, number]): Sounding[] {
  const quick = 0.075;
  const play = (offsets: readonly number[], rest = true): Sounding[] => {
    const out = offsets.map((o, i) => ({ ...note, midi: note.midi + o, time: note.time + i * quick, length: quick * 1.1 }));
    const used = offsets.length * quick;
    if (rest) out.push({ ...note, time: note.time + used, length: Math.max(quick, note.length - used) });
    return out;
  };
  if (marks.includes('trill')) {
    const count = Math.max(4, Math.floor(note.length / quick / 2) * 2);
    return play(
      Array.from({ length: count }, (_, i) => (i % 2 ? 0 : up)),
      false,
    );
  }
  if (marks.includes('mordent')) return play([0, down]);
  if (marks.includes('shortTrill')) return play([0, up]);
  if (marks.includes('turn')) return play([up, 0, down]);
  return [note];
}

export interface PlayOptions {
  readonly bpm?: number;
  readonly order?: readonly number[];
  readonly onCue?: (address: string) => void;
  readonly onEnd?: () => void;
}

/** Plays a score; the returned function stops it. */
export function playScore(score: Score, { bpm = 100, order, onCue, onEnd }: PlayOptions = {}): () => void {
  const { notes, cues, length } = perform(score, bpm, order);
  const queue = [...notes].sort((a, b) => a.time - b.time);
  const lights = [...cues].sort((a, b) => a.time - b.time);
  const clock = startClock();
  const start = clock() + 0.08;
  const stops: (() => void)[] = [];
  let nextNote = 0;
  let nextCue = 0;

  // One slow heartbeat hands notes to the audio clock a moment ahead and lights
  // each one when it is heard. Nothing piles up, however long the piece.
  const beat = (): void => {
    const now = clock() - start;
    for (let n = queue[nextNote]; n && n.time < now + 0.3; n = queue[++nextNote]) {
      stops.push(playNote(n.midi, { at: start + n.time, length: n.length, velocity: n.velocity }));
      if (stops.length > 24) stops.shift();
    }
    const heard = now - outputLatency();
    for (let c = lights[nextCue]; c && c.time <= heard; c = lights[++nextCue]) onCue?.(c.address);
    if (heard >= length) {
      clearInterval(timer);
      onEnd?.();
    }
  };
  const timer = setInterval(beat, 25);
  beat();

  return () => {
    clearInterval(timer);
    for (const stop of stops) stop();
  };
}
