/** Talks to the page that shows Clefling in a frame. The messages carry results only, nothing personal. */

export type EmbedMessage =
  | { readonly type: 'ready' }
  | { readonly type: 'height'; readonly height: number }
  | {
      readonly type: 'complete';
      readonly lesson: string | null;
      readonly title: string;
      readonly accuracy: number;
      readonly stars: number;
    };

export const embedded = window.parent !== window;

export function announce(message: EmbedMessage): void {
  if (embedded) window.parent.postMessage({ source: 'clefling', ...message }, '*');
}

/** Lets the frame grow with its content, so that the host page has no second scrollbar. */
export function shareHeight(root: HTMLElement): void {
  if (!embedded) return;
  root.classList.add('embedded');
  let last = 0;
  new ResizeObserver(() => {
    const height = Math.ceil(root.getBoundingClientRect().height);
    if (Math.abs(height - last) < 2) return;
    last = height;
    announce({ type: 'height', height });
  }).observe(root);
  announce({ type: 'ready' });
}
