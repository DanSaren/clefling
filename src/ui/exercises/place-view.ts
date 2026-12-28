import { effect } from '../../audio/effects.ts';
import { playNote } from '../../audio/engine.ts';
import { playScore } from '../../audio/player.ts';
import { AccidentalState } from '../../engraving/accidentals.ts';
import type { Measure, NoteEvent, Score, ScoreEvent } from '../../engraving/score.ts';
import { judgePlace, type PlaceQuestion, type Target, targetLabel } from '../../exercises/place.ts';
import type { RhythmItem } from '../../exercises/rhythm.ts';
import { type ClefId, stepOf } from '../../theory/clef.ts';
import { type Duration, dur, durationName, sameDuration } from '../../theory/duration.ts';
import { noteName, noteNameWithOctave } from '../../theory/naming.ts';
import { type Alter, midi, type Pitch } from '../../theory/pitch.ts';
import { valuePicture } from '../components/art.ts';
import { accidentalTray } from '../components/sign-tray.ts';
import { StaffView } from '../components/staff-view.ts';
import { createTray } from '../components/tray.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

interface Slot {
  readonly target: Target;
  readonly bar: number;
  readonly index: number;
  tries: number;
  /** What stands there now, right or wrong. */
  written?: { pitch: Pitch; sign: Alter | null; staff: number; dur: Duration; kind: 'note' | 'rest'; ok: boolean };
}

export function mountPlace(q: PlaceQuestion, host: ExerciseHost): ExerciseView {
  const slots: Slot[] = q.measures.flatMap((bar, b) => bar.map((target, index) => ({ target, bar: b, index, tries: 0 })));
  const tasks = slots.filter((s) => !s.target.given);
  const free = q.values.length > 0;
  let finished = false;

  const signs = q.accidentals ? accidentalTray({ natural: true, optional: true, onChange: () => staff.refresh() }) : null;
  const items: RhythmItem[] = [
    ...q.values.map((d) => ({ dur: d, rest: false })),
    ...(q.rests ? q.values.map((d) => ({ dur: d, rest: true })) : []),
  ];
  const values = free
    ? createTray(
        'Note values',
        items.map((item) => ({ value: item, label: durationName(item.dur, item.rest ? 'rest' : 'note'), picture: valuePicture(item) })),
        {
          numbers: true,
          onChange: () => staff.refresh(),
        },
      )
    : null;

  const tool = (): RhythmItem => values?.value() ?? { dur: tasks.find((s) => !s.written?.ok)?.target.dur ?? dur('quarter'), rest: false };
  const slotDur = (slot: Slot): Duration => slot.target.dur;

  const staff = new StaffView(
    {
      score: toScore(q, slots, free),
      label: q.prompt,
      range: q.range,
      reserveLabels: true,
      landmarks: q.landmarks,
      input: { tool: () => ({ kind: tool().rest ? 'rest' : 'note', dur: tool().dur, sign: signs?.value() ?? null }), place },
      onEvent: (address) => {
        const slot = slots.find((s) => address === addressOf(q, s));
        if (slot?.written?.ok && slot.target.kind === 'note') playNote(midi(slot.written.pitch));
      },
    },
    host.scope,
  );
  host.sheet.append(staff.el);
  if (values) host.tools.append(values.el);
  if (signs) host.tools.append(signs.el);
  if (free) host.say('Pick a value from the tray, then place it.');
  else if (signs && !q.key) host.say('For a sharp or flat, pick the sign first, then place the note.');
  host.scope.on(window, 'keydown', (e) => {
    if (!finished && !e.ctrlKey && !e.metaKey && !e.altKey) void (values?.key(e) || signs?.key(e));
  });

  function earlier(slot: Slot): Pitch[] {
    return slots
      .filter((s) => s.bar === slot.bar && s.index < slot.index && s.target.kind === 'note' && (s.target.given || s.written?.ok))
      .map((s) => s.written?.pitch ?? s.target.pitch);
  }

  function place(id: number, staffIndex: number, step: number): void {
    const slot = slots[id];
    if (!slot || finished) return;
    const item = tool();
    const sign = item.rest ? null : (signs?.value() ?? null);
    const written = { dur: free ? item.dur : slotDur(slot), kind: item.rest ? ('rest' as const) : ('note' as const) };
    const verdict = judgePlace(q, slot.target, { ...written, staff: staffIndex, step, sign }, earlier(slot));
    slot.written = { ...written, pitch: verdict.pitch, sign, staff: staffIndex, ok: verdict.ok };
    slot.tries++;
    if (slot.tries === 1) {
      const clef = q.clefs[slot.target.staff] as ClefId;
      host.count(verdict.ok, slot.target.kind === 'note' ? { clef, pitch: slot.target.pitch } : undefined);
    }
    if (written.kind === 'note') playNote(midi(verdict.pitch));
    else effect('scratch');
    signs?.select(null);
    staff.setScore(toScore(q, slots, free));
    const address = addressOf(q, slot);
    if (verdict.ok) {
      host.right(staff, address);
      staff.flash(address, 'land');
      if (verdict.message) host.say(verdict.message);
      if (tasks.every((s) => s.written?.ok)) finish();
    } else {
      host.wrong(verdict.message);
      staff.flash(address, 'shake');
      if (slot.tries >= 3) reveal(slot);
      host.scope.after(1100, () => {
        if (slot.written?.ok) return;
        slot.written = undefined;
        staff.setScore(toScore(q, slots, free));
        if (slot.tries >= 3) reveal(slot);
      });
    }
  }

  function reveal(slot: Slot): void {
    const clef = q.clefs[slot.target.staff] as ClefId;
    if (slot.target.kind === 'note') staff.showTarget(slots.indexOf(slot), slot.target.staff, stepOf(slot.target.pitch, clef));
    if (signs && slot.target.kind === 'note') signs.select(neededSign(slot));
    values?.select(items.find((i) => i.rest === (slot.target.kind === 'rest') && sameDuration(i.dur, slot.target.dur)) ?? null);
  }

  /** The accidental that has to be written, given the key and what came before in the bar. */
  function neededSign(slot: Slot): Alter | null {
    const state = new AccidentalState(q.key);
    for (const p of earlier(slot)) state.note(p);
    return state.signFor(slot.target.pitch);
  }

  function finish(): void {
    finished = true;
    host.finish({ staff, score: toScore(q, slots, free), bpm: q.bpm });
  }

  let stopListening = (): void => {};
  const listen = (): void => {
    stopListening();
    stopListening = playScore(
      toScore(
        q,
        slots.map((s) => ({ ...s, written: undefined, target: { ...s.target, given: true } })),
        free,
      ),
      { bpm: q.bpm },
    );
  };
  host.scope.add(() => stopListening());
  if (q.ask === 'sound') host.scope.after(500, listen);

  return {
    hint: () => {
      const slot = tasks.find((s) => !s.written?.ok);
      if (!slot) return;
      if (slot.tries === 0) {
        slot.tries = 1;
        host.count(
          false,
          slot.target.kind === 'note' ? { clef: q.clefs[slot.target.staff] as ClefId, pitch: slot.target.pitch } : undefined,
        );
      }
      const { pitch } = slot.target;
      reveal(slot);
      if (slot.target.kind === 'rest') host.say('A rest goes here. I picked the right one for you.', 'think');
      else {
        const name = q.ask === 'octave' ? noteNameWithOctave(pitch) : noteName(pitch);
        host.say(
          `${name} belongs in the circle.${signs?.value() != null ? ' I picked the sign for you.' : ''} Place it to remember it.`,
          'think',
        );
      }
    },
    replay: q.ask === 'sound' ? listen : undefined,
  };
}

function addressOf(q: PlaceQuestion, slot: Slot): string {
  const staff = q.clefs.length > 1 ? (slot.written?.staff ?? slot.target.staff) : 0;
  return `${staff}.${slot.bar}.${slot.index}`;
}

/** The page as it stands: printed notes, placed notes and open places. */
function toScore(q: PlaceQuestion, slots: readonly Slot[], free: boolean): Score {
  const eventFor = (slot: Slot, staff: number): ScoreEvent => {
    const { target, written } = slot;
    const home = q.clefs.length > 1 ? (written?.staff ?? (target.given ? target.staff : 0)) : 0;
    const label = staff === q.clefs.length - 1 || q.clefs.length === 1 ? targetLabel(target, q) : undefined;
    const base = {
      dur: target.dur,
      label: target.kind === 'rest' && !free ? undefined : label,
      labelTone: written ? (written.ok ? ('good' as const) : ('bad' as const)) : undefined,
      detail: free ? detail(target) : undefined,
    };
    if (staff !== home) return { ...base, kind: 'space' };
    if (target.given || written) {
      const tone = target.given ? 'plain' : written?.ok ? 'good' : 'bad';
      const kind = written?.kind ?? target.kind;
      if (kind === 'rest') return { ...base, dur: written?.dur ?? target.dur, kind: 'rest', tone };
      const note: NoteEvent = {
        ...base,
        dur: written?.dur ?? target.dur,
        kind: 'note',
        pitches: [written?.pitch ?? target.pitch],
        tone,
        tie: target.tie && (target.given || written?.ok),
      };
      return written
        ? { ...note, signs: [written.sign], label: q.ask === 'sound' && written.ok ? noteName(written.pitch) : base.label }
        : note;
    }
    return { ...base, kind: 'slot', id: slots.indexOf(slot) };
  };
  const last = q.measures.length - 1;
  return {
    staves: q.clefs.map((clef, staff) => ({
      clef,
      measures: q.measures.map(
        (_, b): Measure => ({
          events: slots.filter((s) => s.bar === b).map((s) => eventFor(s, staff)),
          end: q.meter ? (b === last ? 'double' : 'single') : 'none',
          pickup: b === 0 && q.pickup,
        }),
      ),
    })),
    key: q.key,
    meter: q.meter,
    even: !q.meter,
  };
}

function detail(target: Target): string[] {
  return target.dur.dots ? ['dotted', target.dur.value] : [target.dur.value];
}
