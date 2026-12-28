import { effect } from '../../audio/effects.ts';
import { playNote } from '../../audio/engine.ts';
import { h, type Scope } from '../../core/dom.ts';
import { openExternal } from '../../platform/native.ts';
import { progress } from '../../progress/store.ts';
import type { Settings } from '../../progress/types.ts';
import { NAMINGS, type NamingId } from '../../theory/naming.ts';
import { segmented } from '../components/choices.ts';

const REPOSITORY = 'https://github.com/DanSaren/clefling';

export function settingsScreen(root: HTMLElement, scope: Scope): void {
  const { settings } = progress.get();
  const slider = (label: string, key: 'music' | 'effects', test: () => void): HTMLElement =>
    h(
      'label',
      { class: 'slider' },
      h('span', null, label),
      h('input', {
        type: 'range',
        min: 0,
        max: 1,
        step: 0.05,
        value: settings[key],
        oninput: (e: Event) => progress.change({ [key]: Number((e.target as HTMLInputElement).value) }),
        onchange: test,
      }),
    );

  const status = h('p', { class: 'soft', role: 'status' });
  const box = h('textarea', {
    rows: 3,
    'aria-label': 'Backup text',
    placeholder: 'Paste a backup here, or press "Make a backup".',
    spellcheck: 'false',
  });
  const reset = h('button', { type: 'button', class: 'quiet danger' }, 'Erase progress');
  let armed = false;
  reset.onclick = () => {
    if (!armed) {
      armed = true;
      reset.textContent = 'Really erase all stars and notes?';
      scope.after(4000, () => {
        armed = false;
        reset.textContent = 'Erase progress';
      });
      return;
    }
    progress.reset();
    armed = false;
    reset.textContent = 'Erase progress';
    status.textContent = 'Progress erased.';
  };

  root.append(
    h(
      'main',
      { class: 'page narrow' },
      h('h1', null, 'Settings'),
      h(
        'section',
        { class: 'panel' },
        h('h2', null, 'Sound'),
        slider('Notes', 'music', () => playNote(67)),
        slider('Effects', 'effects', () => effect('drop')),
      ),
      h(
        'section',
        { class: 'panel' },
        h('h2', null, 'Look'),
        segmented<Settings['theme']>(
          'Theme',
          [
            { value: 'auto', label: 'As the system' },
            { value: 'light', label: 'Day' },
            { value: 'dark', label: 'Night' },
          ],
          settings.theme,
          (theme) => progress.change({ theme }),
        ),
        segmented<Settings['motion']>(
          'Movement',
          [
            { value: 'full', label: 'Lively' },
            { value: 'less', label: 'Calm' },
          ],
          settings.motion,
          (motion) => progress.change({ motion }),
        ),
      ),
      h(
        'section',
        { class: 'panel' },
        h('h2', null, 'Learning'),
        segmented<NamingId>(
          'Note names',
          Object.values(NAMINGS).map((n) => ({ value: n.id, label: n.label })),
          settings.naming,
          (naming) => progress.change({ naming }),
        ),
        h(
          'label',
          { class: 'check' },
          h('input', {
            type: 'checkbox',
            checked: settings.openAll,
            onchange: (e: Event) => progress.change({ openAll: (e.target as HTMLInputElement).checked }),
          }),
          'Open every lesson, in any order',
        ),
      ),
      h(
        'section',
        { class: 'panel' },
        h('h2', null, 'Your progress'),
        h('p', { class: 'soft' }, 'Progress is kept on this device only. A backup is a piece of text you can move to another one.'),
        box,
        h(
          'div',
          { class: 'hero-actions' },
          h(
            'button',
            {
              type: 'button',
              class: 'quiet',
              onclick: () => {
                box.value = progress.export();
                box.select();
                void navigator.clipboard?.writeText(box.value).then(
                  () => {
                    status.textContent = 'Backup copied.';
                  },
                  () => {
                    status.textContent = 'Backup ready: copy the text above.';
                  },
                );
              },
            },
            'Make a backup',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'quiet',
              onclick: () => {
                status.textContent = progress.import(box.value) ? 'Backup restored.' : 'That does not look like a Clefling backup.';
              },
            },
            'Restore',
          ),
          reset,
        ),
        status,
      ),
      h(
        'p',
        { class: 'soft about' },
        `Clefling ${__APP_VERSION__}. Free software under the MIT licence. `,
        h('a', { href: REPOSITORY, target: '_blank', rel: 'noopener', onclick: openExternal }, 'Source code'),
        '  ',
        h('a', { href: `${REPOSITORY}/releases/latest`, target: '_blank', rel: 'noopener', onclick: openExternal }, 'Newest version'),
      ),
    ),
  );
}
