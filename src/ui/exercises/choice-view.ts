import { h } from '../../core/dom.ts';
import type { ChoiceQuestion } from '../../exercises/choice.ts';
import { artPicture } from '../components/art.ts';
import { StaffView } from '../components/staff-view.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

export function mountChoice(q: ChoiceQuestion, host: ExerciseHost): ExerciseView {
  let tries = 0;
  let done = false;
  if (q.score) {
    const staff = new StaffView({ score: q.score, label: 'Music for the question', space: 18 }, host.scope);
    host.sheet.append(h('div', { class: 'question-staff' }, staff.el));
  } else if (q.art) host.sheet.append(h('div', { class: 'question-art' }, artPicture(q.art, '', 26)));

  const pictures = q.options.some((o) => o.art);
  const buttons = q.options.map((option, i) =>
    h(
      'button',
      { type: 'button', class: 'option', onclick: () => answer(i) },
      h('kbd', null, i + 1),
      option.art ? artPicture(option.art, `Option ${i + 1}`, 15) : h('span', null, option.label),
    ),
  );
  host.tools.append(h('div', { class: `options${pictures ? ' pictures' : ''}`, role: 'group', 'aria-label': 'Answers' }, buttons));
  host.scope.on(window, 'keydown', (e) => {
    const i = Number(e.key) - 1;
    if (buttons[i] && !buttons[i].disabled && !e.ctrlKey && !e.metaKey && !e.altKey) answer(i);
  });

  function answer(i: number): void {
    if (done) return;
    const ok = q.options[i]?.id === q.answer;
    if (++tries === 1) host.count(ok);
    const button = buttons[i] as HTMLButtonElement;
    if (!ok) {
      button.classList.add('wrong', 'shake');
      button.disabled = true;
      host.wrong('Not this one. Try again.');
      return;
    }
    done = true;
    button.classList.add('correct');
    for (const b of buttons) b.disabled = true;
    host.right();
    host.finish({ message: q.explain, ...q.play });
  }

  return {
    hint: () => {
      if (done) return;
      if (tries === 0) host.count(false);
      tries = Math.max(1, tries);
      // Take away one wrong answer at a time.
      const wrong = buttons.findIndex((b, i) => !b.disabled && q.options[i]?.id !== q.answer);
      const b = buttons[wrong];
      if (b) {
        b.disabled = true;
        b.classList.add('wrong');
      }
      host.say('I crossed one out for you.', 'think');
    },
  };
}
