import { playNote } from '../../audio/engine.ts';
import { h } from '../../core/dom.ts';
import { row, type Score } from '../../engraving/score.ts';
import type { ReadQuestion } from '../../exercises/read.ts';
import { dur } from '../../theory/duration.ts';
import { letterFromKey, letterName, noteName } from '../../theory/naming.ts';
import { type Alter, LETTERS, type Letter, midi, type Pitch } from '../../theory/pitch.ts';
import { accidentalTray } from '../components/sign-tray.ts';
import { StaffView } from '../components/staff-view.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

export function mountRead(q: ReadQuestion, host: ExerciseHost): ExerciseView {
  let at = 0;
  let tries = 0;
  const signs = q.accidentals || q.key ? accidentalTray({ optional: true, lettersTaken: true }) : null;

  const score = (): Score =>
    row(
      q.clef,
      q.notes.map((p, i) => ({
        kind: 'note' as const,
        pitches: [p],
        dur: dur('quarter'),
        tone: i < at ? ('good' as const) : i === at ? ('accent' as const) : ('plain' as const),
        label: i < at ? noteName(p) : i === at ? '?' : undefined,
        labelTone: i < at ? ('good' as const) : ('accent' as const),
      })),
      { key: q.key },
    );
  const staff = new StaffView({ score: score(), label: q.prompt, range: q.range, reserveLabels: true }, host.scope);
  host.sheet.append(staff.el);

  const keys = LETTERS.map((_, i) => {
    const letter = i as Letter;
    return h('button', { type: 'button', class: 'letter', onclick: () => answer(letter) }, letterName(letter));
  });
  host.tools.append(h('div', { class: 'letters', role: 'group', 'aria-label': 'Note names' }, keys));
  if (signs) {
    host.tools.append(signs.el);
    host.say('For a sharp or flat, pick the sign first, then the letter.');
  }
  host.scope.on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const sign = e.key === '#' || e.key === '+' || e.key === '-';
    if (sign && signs?.key(e)) return;
    const letter = letterFromKey(e.key);
    if (letter !== null) answer(letter);
  });

  function answer(letter: Letter): void {
    const goal = q.notes[at];
    if (!goal) return;
    for (const key of keys) key.classList.remove('hinted');
    const alter = (signs?.value() ?? 0) as Alter;
    const ok = letter === goal.letter && alter === goal.alter;
    if (++tries === 1) host.count(ok, { clef: q.clef, pitch: goal });
    if (ok) {
      const address = `0.0.${at}`;
      playNote(midi(goal));
      at++;
      tries = 0;
      signs?.select(null);
      staff.setScore(score());
      staff.flash(address, 'land');
      host.right(staff, address);
      if (at === q.notes.length) host.finish({ staff, score: score(), bpm: 112 });
      return;
    }
    keys[letter]?.classList.add('shake');
    host.scope.after(400, () => keys[letter]?.classList.remove('shake'));
    staff.flash(`0.0.${at}`, 'shake');
    host.wrong(explain(goal, letter));
  }

  function explain(goal: Pitch, letter: Letter): string {
    if (tries >= 3) return `This one is ${noteName(goal)}.`;
    if (letter === goal.letter) {
      const inKey = q.key !== 0 && goal.alter !== 0;
      if (inKey) return `The letter is right. Now check the key signature.`;
      return goal.alter
        ? 'The letter is right, but a sign is in force. Pick it first.'
        : 'The letter is right, but no sign is in force here.';
    }
    const up = ((goal.letter - letter + 7) % 7) as number;
    return up <= 3 ? `Not ${letterName(letter)}: it sits higher.` : `Not ${letterName(letter)}: it sits lower.`;
  }

  return {
    hint: () => {
      const goal = q.notes[at];
      if (!goal) return;
      if (tries === 0) host.count(false, { clef: q.clef, pitch: goal });
      tries = Math.max(tries, 1);
      if (goal.alter) signs?.select(goal.alter);
      keys[goal.letter]?.classList.add('hinted');
      host.scope.after(1600, () => keys[goal.letter]?.classList.remove('hinted'));
      host.say(`This is ${noteName(goal)}.`, 'think');
    },
  };
}
