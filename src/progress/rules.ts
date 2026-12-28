import type { ClefId } from '../theory/clef.ts';
import { stepOf } from '../theory/clef.ts';
import type { Pitch } from '../theory/pitch.ts';
import { EMPTY_SAVE, type NoteRecord, type Save } from './types.ts';

/** The rules of progress, as pure functions on the saved data. */

export const PASS = 0.6;

export function starsFor(accuracy: number): number {
  return accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= PASS ? 1 : 0;
}

export function noteKey(clef: ClefId, p: Pitch): string {
  return `${clef}:${stepOf(p, clef)}`;
}

export function withNote(save: Save, key: string, ok: boolean): Save {
  const old: NoteRecord = save.notes[key] ?? { seen: 0, strength: 0.5 };
  // Early answers move the average a lot, later ones less.
  const rate = Math.max(0.15, 1 / (old.seen + 2));
  const strength = old.strength + ((ok ? 1 : 0) - old.strength) * rate;
  return { ...save, placed: save.placed + (ok ? 1 : 0), notes: { ...save.notes, [key]: { seen: old.seen + 1, strength } } };
}

/** How much a note asks for practice: new and shaky notes come up more often. */
export function need(save: Save, key: string): number {
  const record = save.notes[key];
  return record ? 0.6 + 2.4 * (1 - record.strength) : 1.6;
}

export function withLesson(save: Save, id: string, accuracy: number): Save {
  const old = save.lessons[id] ?? { stars: 0, best: 0, plays: 0 };
  const next = { stars: Math.max(old.stars, starsFor(accuracy)), best: Math.max(old.best, accuracy), plays: old.plays + 1 };
  return { ...save, lessons: { ...save.lessons, [id]: next } };
}

/** Local calendar day, "2026-01-31". */
export function dayOf(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dayBefore(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return dayOf(new Date(y, m - 1, d - 1));
}

export function withPractice(save: Save, today: string): Save {
  const { last, days, best } = save.streak;
  if (last === today) return save;
  const next = last === dayBefore(today) ? days + 1 : 1;
  return { ...save, streak: { last: today, days: next, best: Math.max(best, next) } };
}

/** The streak as it stands today: it is lost once a full day was missed. */
export function currentStreak(save: Save, today: string): number {
  const { last, days } = save.streak;
  return last === today || last === dayBefore(today) ? days : 0;
}

/** Reads saved data defensively: anything unknown or damaged falls back to a clean default. */
export function restore(data: unknown): Save {
  if (typeof data !== 'object' || data === null) return EMPTY_SAVE;
  const raw = data as Partial<Save>;
  if (raw.version !== 1) return EMPTY_SAVE;
  const object = <T>(value: unknown, fallback: T): T => (typeof value === 'object' && value !== null ? (value as T) : fallback);
  return {
    version: 1,
    settings: { ...EMPTY_SAVE.settings, ...object(raw.settings, {}) },
    lessons: object(raw.lessons, {}),
    notes: object(raw.notes, {}),
    placed: Number(raw.placed) || 0,
    streak: { ...EMPTY_SAVE.streak, ...object(raw.streak, {}) },
  };
}
