import { Store } from '../core/store.ts';
import type { ClefId } from '../theory/clef.ts';
import type { Pitch } from '../theory/pitch.ts';
import { dayOf, need, noteKey, restore, withLesson, withNote, withPractice } from './rules.ts';
import type { Save, Settings } from './types.ts';

const KEY = 'clefling';

/** Storage can be missing or forbidden, for instance inside a sandboxed frame. Then progress lasts for the visit. */
function read(): unknown {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function write(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Nothing to be done; the app keeps working from memory.
  }
}

const store = new Store<Save>(restore(read()));

let pending: ReturnType<typeof setTimeout> | undefined;
store.watch(() => {
  // Notes come in bursts; one write per burst is enough.
  clearTimeout(pending);
  pending = setTimeout(() => write(store.get()), 300);
});
addEventListener('pagehide', () => write(store.get()));

export const progress = {
  get: () => store.get(),
  watch: (run: (save: Save) => void) => store.watch(run),
  need: (clef: ClefId, p: Pitch) => need(store.get(), noteKey(clef, p)),
  recordNote: (clef: ClefId, p: Pitch, ok: boolean) => store.update(withNote(store.get(), noteKey(clef, p), ok)),
  recordLesson: (id: string, accuracy: number) => store.update(withLesson(withPractice(store.get(), dayOf(new Date())), id, accuracy)),
  recordPractice: () => store.update(withPractice(store.get(), dayOf(new Date()))),
  change: (settings: Partial<Settings>) => store.update({ settings: { ...store.get().settings, ...settings } }),
  /** Backup as text. */
  export: () => JSON.stringify(store.get()),
  import: (text: string): boolean => {
    try {
      const data = JSON.parse(text);
      if (data?.version !== 1) return false;
      store.update(restore(data));
      return true;
    } catch {
      return false;
    }
  },
  reset: () => store.update({ ...restore(null), settings: store.get().settings }),
};
