/** The whole "framework": enough to build DOM trees declaratively, with nothing to download. */

export type Child = Node | string | number | null | undefined | false | readonly Child[];

type Props = {
  class?: string;
  style?: string;
  html?: string;
  dataset?: Record<string, string>;
  [attribute: string]: unknown;
};

/**
 * h('button', { class: 'primary', onclick: go }, 'Start')
 * `on*` props become listeners, false and null attributes are left out.
 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === false || value === null || value === undefined) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'html')
      node.innerHTML = value as string; // only ever given our own markup
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  append(node, children);
  return node;
}

export function append(node: Node, children: readonly Child[]): void {
  for (const child of children) {
    if (Array.isArray(child)) append(node, child);
    else if (child !== null && child !== undefined && child !== false) {
      node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
    }
  }
}

export function replace(node: Element, ...children: Child[]): void {
  node.textContent = '';
  append(node, children);
}

export function prefersReducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'less' || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Collects clean-up work, so that a screen can be left without leaking listeners or timers. */
export class Scope {
  private readonly cleanups: (() => void)[] = [];
  private closed = false;

  add(cleanup: () => void): void {
    if (this.closed) cleanup();
    else this.cleanups.push(cleanup);
  }

  on<K extends keyof WindowEventMap>(
    target: Window | Document | HTMLElement,
    type: K,
    listener: (event: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ): void {
    target.addEventListener(type, listener as EventListener, options);
    this.add(() => target.removeEventListener(type, listener as EventListener, options));
  }

  after(ms: number, run: () => void): () => void {
    const id = setTimeout(run, ms);
    const cancel = (): void => clearTimeout(id);
    this.add(cancel);
    return cancel;
  }

  close(): void {
    this.closed = true;
    for (const cleanup of this.cleanups.splice(0).reverse()) cleanup();
  }
}
