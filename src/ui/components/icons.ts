import { h } from '../../core/dom.ts';

/** Line icons on a 24 grid. Each one shows what its button does. */
const PATHS = {
  learn: 'M3 7h18M3 12h18M3 17h18M8 17a2 1.6 0 1 0 .01 0M12 9V17',
  practice: 'M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3',
  songs: 'M9 17V6l10-2v11M9 17a2.5 2 0 1 1-5 0 2.5 2 0 0 1 5 0zM19 15a2.5 2 0 1 1-5 0 2.5 2 0 0 1 5 0z',
  signs: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M10 8h5',
  progress: 'M4 20V11M10 20V5M16 20v-7M22 20H2',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  close: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5l11 7-11 7z',
  stop: 'M7 7h10v10H7z',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2',
  sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  muted: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6',
  next: 'M5 12h14M13 6l6 6-6 6',
  flame: 'M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.500 2C10.500 8 11 5.500 12 3z',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
} as const;

export type IconName = keyof typeof PATHS;

export function icon(name: IconName): HTMLElement {
  return h('span', { class: 'icon', html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>` });
}

const STAR = 'M12 2.6l2.8 6 6.500.8-4.800 4.500 1.300 6.500L12 17.200 6.200 20.400l1.300-6.500L2.700 9.400l6.500-.8z';

export function stars(count: number, of = 3): HTMLElement {
  const one = (i: number): string => `<svg viewBox="0 0 24 24" class="${i < count ? 'on' : ''}"><path d="${STAR}"/></svg>`;
  return h('span', {
    class: 'stars',
    role: 'img',
    'aria-label': `${count} of ${of} stars`,
    html: Array.from({ length: of }, (_, i) => one(i)).join(''),
  });
}
