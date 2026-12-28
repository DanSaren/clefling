import type { Scope } from '../../core/dom.ts';
import type { Score } from '../../engraving/score.ts';
import type { ClefId } from '../../theory/clef.ts';
import type { Pitch } from '../../theory/pitch.ts';
import type { Mood } from '../components/mascot.ts';
import type { StaffView } from '../components/staff-view.ts';

/** What the lesson screen offers to an exercise. */
export interface ExerciseHost {
  /** The sheet of paper: staff and answers go here. */
  readonly sheet: HTMLElement;
  /** The tray under it: palettes and buttons. */
  readonly tools: HTMLElement;
  readonly scope: Scope;
  say(text: string, mood?: Mood): void;
  /** Counts an answer. Only first tries should be counted, so call it once per item. */
  count(ok: boolean, note?: { clef: ClefId; pitch: Pitch }): void;
  /** Celebrates one right answer, at a note if given. */
  right(staff?: StaffView, address?: string): void;
  wrong(message?: string): void;
  /** The question is complete. Plays the result, if any, while the learner reads on. */
  finish(options?: { message?: string; staff?: StaffView; score?: Score; bpm?: number; order?: readonly number[] }): void;
}

export interface ExerciseView {
  /** Shows the answer to the current item, which then counts as missed. */
  hint?(): void;
  /** Plays the question again, where hearing it is part of the task. */
  replay?(): void;
}
