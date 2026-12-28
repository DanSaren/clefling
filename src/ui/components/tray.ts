import { h } from '../../core/dom.ts';

export interface TrayItem<T> {
  readonly value: T;
  readonly label: string;
  readonly picture: Node;
  /** Extra keys besides the number. */
  readonly keys?: readonly string[];
}

export interface Tray<T> {
  readonly el: HTMLElement;
  readonly value: () => T | null;
  readonly select: (value: T | null) => void;
  readonly key: (e: KeyboardEvent) => boolean;
}

/** A row of tools of which one, or none when `optional`, is in the hand. */
export function createTray<T>(
  name: string,
  items: readonly TrayItem<T>[],
  options: { optional?: boolean; numbers?: boolean; onChange?: (value: T | null) => void } = {},
): Tray<T> {
  let current: T | null = options.optional ? null : ((items[0]?.value ?? null) as T | null);
  const buttons = items.map((item, i) => {
    const key = options.numbers ? String(i + 1) : item.keys?.[0];
    return h(
      'button',
      {
        type: 'button',
        class: 'tool',
        title: key ? `${item.label} (${key})` : item.label,
        'aria-label': item.label,
        onclick: () => choose(item.value),
      },
      item.picture,
      key ? h('kbd', null, key) : null,
    );
  });
  const show = (): void => {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i]?.value === current)));
  };
  const choose = (value: T): void => {
    current = options.optional && current === value ? null : value;
    show();
    options.onChange?.(current);
  };
  show();
  return {
    el: h('div', { class: 'tray', role: 'group', 'aria-label': name }, buttons),
    value: () => current,
    select: (value) => {
      current = value;
      show();
    },
    key: (e) => {
      const index = items.findIndex((item, i) => (options.numbers && e.key === String(i + 1)) || item.keys?.includes(e.key));
      const item = items[index];
      if (!item) return false;
      choose(item.value);
      return true;
    },
  };
}
