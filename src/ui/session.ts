import { createRng, pick, seedFrom, shuffle } from '../core/rng.ts';
import { chapterOf, findLesson, LESSONS } from '../curriculum/index.ts';
import type { Card, ExerciseSpec, Lesson } from '../curriculum/types.ts';
import { dayOf } from '../progress/rules.ts';
import type { Save } from '../progress/types.ts';
import type { ClefId } from '../theory/clef.ts';

/** A row of rounds to play through: a lesson, a practice set or the page of the day. */
export interface Session {
  readonly title: string;
  readonly lesson?: Lesson;
  readonly cards: readonly Card[];
  readonly rounds: readonly ExerciseSpec[];
  readonly seed?: number;
}

export function lessonSession(id: string): Session | null {
  const lesson = findLesson(id);
  return lesson ? { title: lesson.title, lesson, cards: lesson.cards, rounds: lesson.rounds } : null;
}

export function isOpen(save: Save, lesson: Lesson): boolean {
  if (save.settings.openAll || (save.lessons[lesson.id]?.stars ?? 0) > 0) return true;
  const siblings = chapterOf(lesson.id)?.lessons ?? [];
  const before = siblings[siblings.indexOf(lesson) - 1];
  return !before || (save.lessons[before.id]?.stars ?? 0) > 0;
}

/** The first lesson in the course that has no star yet. */
export function nextLesson(save: Save): Lesson | undefined {
  return LESSONS.find((l) => !save.lessons[l.id]?.stars);
}

export type PracticeStaff = ClefId | 'grand';

export interface PracticeChoice {
  readonly staff: PracticeStaff;
  readonly task: 'place' | 'read' | 'listen';
  readonly reach: 'staff' | 'ledger';
  readonly signs: 'none' | 'some';
}

const POOLS: Record<PracticeStaff, Record<PracticeChoice['reach'], string>> = {
  treble: { staff: 'C4-G5', ledger: 'A3-C6' },
  bass: { staff: 'F2-C4', ledger: 'C2-E4' },
  alto: { staff: 'E3-G4', ledger: 'B2-C5' },
  tenor: { staff: 'C3-E4', ledger: 'G2-A4' },
  grand: { staff: 'G2-F5', ledger: 'C2-C6' },
};
const SIGNED: Record<ClefId, readonly string[]> = {
  treble: ['F#4 C5 G4 D5 A4 E4 C#5 G#4 B4', 'Bb4 E5 A4 D5 G4 C5 Eb4 Ab4 F4'],
  bass: ['F#3 C#3 G#2 D3 A2 B2 E3', 'Bb2 Eb3 Ab3 C3 D3 F3 G2'],
  alto: ['F#3 C#4 G#3 D4 A3 B3 E4', 'Bb3 Eb4 Ab3 C4 D4 F3 G3'],
  tenor: ['F#3 C#4 G#3 D4 A3 B3 E3', 'Bb3 Eb3 Ab3 C4 D4 F3 G3'],
};

export function practiceSession(choice: PracticeChoice): Session {
  const { staff, task, reach, signs } = choice;
  const pool = POOLS[staff][reach];
  const rounds = Array.from({ length: 10 }, (_, i): ExerciseSpec => {
    const signed = signs === 'some' && staff !== 'grand' && i % 2 === 1;
    const notes = signed ? (SIGNED[staff][(i >> 1) % 2] as string) : pool;
    if (task === 'read' && staff !== 'grand')
      return { type: 'read', config: { clef: staff, pool: notes, count: signed ? [4, 6] : [5, 8] } };
    if (task === 'listen' && staff !== 'grand') return { type: 'place', config: { clef: staff, pool: notes, count: [3, 5], ask: 'sound' } };
    const exact = reach === 'ledger' || staff === 'grand';
    return {
      type: 'place',
      config: {
        clef: staff,
        pool: notes,
        count: signed ? [3, 6] : [4, 7],
        ask: exact ? 'octave' : 'letter',
        accidentals: signs === 'some',
      },
    };
  });
  return { title: 'Practice', cards: [], rounds };
}

/** Six rounds drawn from what has been learned; the same all day, new tomorrow. */
export function dailySession(save: Save, now = new Date()): Session {
  const day = dayOf(now);
  const rng = createRng(seedFrom(day));
  const known = LESSONS.filter((l) => save.lessons[l.id]?.stars);
  const source = known.length ? known : LESSONS.slice(0, 3);
  const all = shuffle(
    rng,
    source.flatMap((l) => l.rounds.filter((r) => r.type !== 'song' && r.type !== 'tap')),
  );
  const rounds: ExerciseSpec[] = [];
  while (rounds.length < 6 && all.length) {
    // Spread the kinds of exercise as far as the learned lessons allow.
    const fresh = all.findIndex((r) => !rounds.slice(-2).some((x) => x.type === r.type));
    rounds.push(...all.splice(Math.max(0, fresh), 1));
  }
  return { title: 'Page of the day', cards: [], rounds, seed: seedFrom(day) + 1 };
}

const PRAISE = ['Right.', 'Yes.', 'That\u2019s it.', 'Spot on.', 'Good eye.', 'Neat.'];
const FINISHED = ['Clean page.', 'Well placed.', 'That reads beautifully.', 'Lovely line.'];

export const praise = (): string => pick(Math.random, PRAISE);
export const finished = (): string => pick(Math.random, FINISHED);
