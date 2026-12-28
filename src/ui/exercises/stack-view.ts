import { playNote } from '../../audio/engine.ts';
import { row, type Score } from '../../engraving/score.ts';
import { judgeStack, type StackQuestion } from '../../exercises/stack.ts';
import { stepOf } from '../../theory/clef.ts';
import { dur } from '../../theory/duration.ts';
import { noteName } from '../../theory/naming.ts';
import { diatonic, midi, type Pitch, samePitch } from '../../theory/pitch.ts';
import { accidentalTray } from '../components/sign-tray.ts';
import { StaffView } from '../components/staff-view.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

export function mountStack(q: StackQuestion, host: ExerciseHost): ExerciseView {
  const placed: Pitch[] = [q.notes[0] as Pitch];
  let bad: Pitch | null = null;
  let tries = 0;
  let done = false;
  const signs = accidentalTray({ natural: false, optional: true, onChange: () => staff.refresh() });

  const score = (): Score => {
    const pitches = [...placed, ...(bad ? [bad] : [])].sort((a, b) => diatonic(a) - diatonic(b));
    return row(q.clef, [
      {
        kind: 'note',
        pitches,
        dur: dur('whole'),
        tone: bad ? 'bad' : done ? 'good' : 'plain',
        openSlot: done || bad ? undefined : 0,
        label: pitches.map(noteName).join(' '),
        labelTone: bad ? 'bad' : 'plain',
      },
    ]);
  };
  const staff = new StaffView(
    {
      score: score(),
      label: q.prompt,
      range: q.range,
      reserveLabels: true,
      space: 20,
      input: { tool: () => ({ kind: 'note', dur: dur('whole'), sign: signs.value() }), place },
    },
    host.scope,
  );
  host.sheet.append(staff.el);
  host.tools.append(signs.el);
  host.scope.on(window, 'keydown', (e) => {
    if (!done) signs.key(e);
  });

  function place(_slot: number, _staff: number, step: number): void {
    if (done || bad) return;
    const verdict = judgeStack(q, placed, step, signs.value());
    if (++tries === 1) host.count(verdict.ok);
    playNote(midi(verdict.pitch));
    signs.select(null);
    if (verdict.ok) {
      placed.push(verdict.pitch);
      tries = 0;
      done = placed.length === q.notes.length;
      staff.setScore(score());
      staff.flash('0.0.0', 'land');
      host.right(staff, '0.0.0');
      if (done) host.finish({ staff, score: score(), bpm: 80, message: `${q.notes.map(noteName).join(', ')}. Listen to its colour.` });
      return;
    }
    bad = verdict.pitch;
    staff.setScore(score());
    staff.flash('0.0.0', 'shake');
    host.wrong(verdict.message);
    host.scope.after(1100, () => {
      bad = null;
      staff.setScore(score());
    });
  }

  return {
    hint: () => {
      const next = q.notes.find((n) => !placed.some((p) => samePitch(p, n)));
      if (done || bad || !next) return;
      if (tries === 0) host.count(false);
      tries = Math.max(1, tries);
      signs.select(next.alter ? next.alter : null);
      staff.refresh();
      staff.showTarget(0, 0, stepOf(next, q.clef));
      host.say(`${noteName(next)} goes in the circle.${next.alter ? ' I picked the sign for you.' : ''}`, 'think');
    },
  };
}
