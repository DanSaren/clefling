import type { Score } from '../engraving/score.ts';
import type { ChoiceConfig } from '../exercises/choice.ts';
import type { FillConfig } from '../exercises/fill.ts';
import type { KeysigConfig } from '../exercises/keysig.ts';
import type { MarkConfig } from '../exercises/mark.ts';
import type { PlaceConfig } from '../exercises/place.ts';
import type { ReadConfig } from '../exercises/read.ts';
import type { SongConfig } from '../exercises/song.ts';
import type { StackConfig } from '../exercises/stack.ts';
import type { TapConfig } from '../exercises/tap.ts';

/** Every kind of exercise with its settings. A new kind starts with a line here. */
export interface ExerciseConfigs {
  place: PlaceConfig;
  read: ReadConfig;
  fill: FillConfig;
  tap: TapConfig;
  mark: MarkConfig;
  choice: ChoiceConfig;
  keysig: KeysigConfig;
  stack: StackConfig;
  song: SongConfig;
}

export type ExerciseId = keyof ExerciseConfigs;

export type ExerciseSpec = { [K in ExerciseId]: { readonly type: K; readonly config: ExerciseConfigs[K] } }[ExerciseId];

/** A page shown before the exercises: one idea, with music to look at and hear. */
export interface Card {
  readonly title: string;
  readonly text: string;
  readonly score?: Score;
  readonly bpm?: number;
}

export interface Lesson {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly cards: readonly Card[];
  readonly rounds: readonly ExerciseSpec[];
}

export interface Chapter {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly lessons: readonly Lesson[];
}
