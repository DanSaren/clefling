import { effect } from '../../audio/effects.ts';
import { playNote } from '../../audio/engine.ts';
import { row, type Score, type ScoreEvent } from '../../engraving/score.ts';
import { judgeKeysig, type KeysigQuestion } from '../../exercises/keysig.ts';
import { pitchAt } from '../../theory/clef.ts';
import { dur } from '../../theory/duration.ts';
import { scale, tonic } from '../../theory/key.ts';
import { noteName } from '../../theory/naming.ts';
import { type Alter, midi } from '../../theory/pitch.ts';
import { accidentalTray } from '../components/sign-tray.ts';
import { StaffView } from '../components/staff-view.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

const CELLS = 7;

export function mountKeysig(q: KeysigQuestion, host: ExerciseHost): ExerciseView {
  const placed: number[] = [];
  let bad: { step: number; sign: Alter } | null = null;
  let tries = 0;
  let done = false;
  const signs = accidentalTray({ onChange: () => staff.refresh() });

  const score = (): Score => {
    const quarter = dur('quarter');
    const events = Array.from({ length: CELLS }, (_, i): ScoreEvent => {
      if (i < placed.length) return { kind: 'sign', step: placed[i] as number, alter: q.alter, dur: quarter, tone: 'good' };
      if (i === placed.length && bad) return { kind: 'sign', step: bad.step, alter: bad.sign, dur: quarter, tone: 'bad' };
      if (i === placed.length && !done) return { kind: 'slot', id: i, dur: quarter };
      return { kind: 'space', dur: quarter };
    });
    return row(q.clef, events);
  };
  const staff = new StaffView(
    { score: score(), label: q.prompt, range: [-2, 10], input: { tool: () => ({ kind: 'sign', sign: signs.value() ?? 1 }), place } },
    host.scope,
  );
  host.sheet.append(staff.el);
  host.tools.append(signs.el);
  host.scope.on(window, 'keydown', (e) => {
    if (!done) signs.key(e);
  });

  function place(_slot: number, _staff: number, step: number): void {
    if (done) return;
    const index = placed.length;
    const sign = signs.value() ?? 1;
    const verdict = judgeKeysig(q, index, step, sign);
    if (++tries === 1) host.count(verdict.ok);
    playNote(midi(pitchAt(step, q.clef, sign)), { length: 0.6 });
    if (verdict.ok) {
      placed.push(step);
      tries = 0;
      done = placed.length === q.steps.length;
      staff.setScore(score());
      staff.flash(`0.0.${index}`, 'land');
      host.right(staff, `0.0.${index}`);
      if (done) {
        const octave = q.clef === 'treble' ? 4 : 2;
        host.finish({
          message: `${noteName(tonic(q.key))} major. This is its scale.`,
          score: row(
            q.clef,
            scale(q.key, 'major', octave).map((p) => ({ kind: 'note', pitches: [p], dur: dur('eighth') })),
          ),
          bpm: 100,
        });
      }
      return;
    }
    bad = { step, sign };
    effect('knock');
    staff.setScore(score());
    staff.flash(`0.0.${index}`, 'shake');
    host.wrong(verdict.message);
    host.scope.after(1100, () => {
      bad = null;
      if (!done) staff.setScore(score());
    });
  }

  return {
    hint: () => {
      if (done) return;
      if (tries === 0) host.count(false);
      tries = Math.max(1, tries);
      bad = null;
      signs.select(q.alter);
      staff.setScore(score());
      const step = q.steps[placed.length] as number;
      staff.showTarget(placed.length, 0, step);
      host.say(`${noteName(pitchAt(step, q.clef, q.alter))} goes in the circle.`, 'think');
    },
  };
}
