import type { NamingId } from '../theory/naming.ts';

export interface Settings {
  readonly theme: 'auto' | 'light' | 'dark';
  readonly naming: NamingId;
  readonly music: number;
  readonly effects: number;
  readonly motion: 'full' | 'less';
  /** Every lesson can be opened from the start. */
  readonly openAll: boolean;
}

export interface LessonRecord {
  readonly stars: number;
  /** Best share of first tries that were right, 0 to 1. */
  readonly best: number;
  readonly plays: number;
}

export interface NoteRecord {
  readonly seen: number;
  /** Moving average of first tries, 0 to 1. */
  readonly strength: number;
}

export interface Save {
  readonly version: 1;
  readonly settings: Settings;
  readonly lessons: Readonly<Record<string, LessonRecord>>;
  /** Keyed by clef and staff step, "treble:4". */
  readonly notes: Readonly<Record<string, NoteRecord>>;
  readonly placed: number;
  readonly streak: { readonly last: string; readonly days: number; readonly best: number };
}

export const EMPTY_SAVE: Save = {
  version: 1,
  settings: { theme: 'auto', naming: 'english', music: 0.8, effects: 0.6, motion: 'full', openAll: false },
  lessons: {},
  notes: {},
  placed: 0,
  streak: { last: '', days: 0, best: 0 },
};
