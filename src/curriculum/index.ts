import { ACCIDENTALS, HARMONY, KEYS, MASTERY } from './chapters-pitch.ts';
import { BASS, LEDGER, TREBLE } from './chapters-reading.ts';
import { BEAT, VALUES } from './chapters-rhythm.ts';
import { EXPRESSION } from './chapters-signs.ts';
import type { Chapter, Lesson } from './types.ts';

/** The course, in order. A new chapter is one more entry in this list. */
export const CHAPTERS: readonly Chapter[] = [TREBLE, BASS, VALUES, BEAT, LEDGER, ACCIDENTALS, KEYS, EXPRESSION, HARMONY, MASTERY];

export const LESSONS: readonly Lesson[] = CHAPTERS.flatMap((c) => c.lessons);

export function findLesson(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

export function chapterOf(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.lessons.some((l) => l.id === id));
}

export function lessonAfter(id: string): Lesson | undefined {
  return LESSONS[LESSONS.findIndex((l) => l.id === id) + 1];
}
