import { h, type Scope } from '../../core/dom.ts';
import { segmented } from '../components/choices.ts';
import { icon } from '../components/icons.ts';
import { go } from '../navigate.ts';
import type { PracticeChoice } from '../session.ts';

let choice: PracticeChoice = { staff: 'treble', task: 'place', reach: 'staff', signs: 'none' };

export function readChoice(text: string): PracticeChoice {
  const [staff, task, reach, signs] = text.split('-');
  return { ...choice, ...(staff ? { staff, task, reach, signs } : {}) } as PracticeChoice;
}

export function practiceScreen(root: HTMLElement, _scope: Scope): void {
  const set = (change: Partial<PracticeChoice>): void => {
    choice = { ...choice, ...change };
  };
  root.append(
    h(
      'main',
      { class: 'page narrow' },
      h('h1', null, 'Practice'),
      h('p', { class: 'lead' }, 'Ten rounds of exactly what you want. Notes you often miss come up more.'),
      h(
        'form',
        {
          class: 'panel',
          onsubmit: (e: Event) => {
            e.preventDefault();
            go(`set/${choice.staff}-${choice.task}-${choice.reach}-${choice.signs}`);
          },
        },
        segmented(
          'Staff',
          [
            { value: 'treble', label: 'Treble' },
            { value: 'bass', label: 'Bass' },
            { value: 'grand', label: 'Both' },
            { value: 'alto', label: 'Alto' },
            { value: 'tenor', label: 'Tenor' },
          ],
          choice.staff,
          (staff) => set({ staff }),
        ),
        segmented(
          'Task',
          [
            { value: 'place', label: 'Place notes' },
            { value: 'read', label: 'Name notes' },
            { value: 'listen', label: 'By ear' },
          ],
          choice.task,
          (task) => set({ task }),
        ),
        segmented(
          'Reach',
          [
            { value: 'staff', label: 'On the staff' },
            { value: 'ledger', label: 'With ledger lines' },
          ],
          choice.reach,
          (reach) => set({ reach }),
        ),
        segmented(
          'Sharps and flats',
          [
            { value: 'none', label: 'None' },
            { value: 'some', label: 'Mixed in' },
          ],
          choice.signs,
          (signs) => set({ signs }),
        ),
        h('p', { class: 'soft' }, 'With both staves you always place notes, without sharps and flats.'),
        h('button', { type: 'submit', class: 'primary' }, 'Start', icon('next')),
      ),
      h(
        'section',
        { class: 'panel row' },
        h(
          'div',
          null,
          h('h2', null, 'Page of the day'),
          h('p', { class: 'soft' }, 'Six mixed rounds from the lessons you have finished. New every day.'),
        ),
        h('button', { type: 'button', class: 'quiet', onclick: () => go('daily') }, 'Open it'),
      ),
    ),
  );
}
