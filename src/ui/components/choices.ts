import { h } from '../../core/dom.ts';

export interface ChoiceOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

/** A segmented control built on radio buttons, so that keyboard and screen readers work by themselves. */
let serial = 0;

export function segmented<T extends string>(
  label: string,
  options: readonly ChoiceOption<T>[],
  value: T,
  onChange: (value: T) => void,
): HTMLElement {
  const name = `seg-${serial++}`;
  return h(
    'fieldset',
    { class: 'segmented' },
    h('legend', null, label),
    h(
      'div',
      { role: 'radiogroup', 'aria-label': label },
      options.map((o) =>
        h(
          'label',
          null,
          h('input', { type: 'radio', name, value: o.value, checked: o.value === value, onchange: () => onChange(o.value) }),
          h('span', null, o.label),
        ),
      ),
    ),
  );
}
