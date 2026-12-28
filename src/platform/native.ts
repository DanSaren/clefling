interface TauriGlobal {
  readonly core: { invoke(command: string, args?: Record<string, unknown>): Promise<unknown> };
}

const tauri = (window as { __TAURI__?: TauriGlobal }).__TAURI__;

export const isNative = tauri !== undefined;

/** In the desktop app, links open in the system browser; on the web the link simply works. */
export function openExternal(event: Event): void {
  if (!tauri) return;
  event.preventDefault();
  const { href } = event.currentTarget as HTMLAnchorElement;
  void tauri.core.invoke('open_link', { url: href }).catch(() => {});
}
