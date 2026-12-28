import type { Question } from '../../exercises/index.ts';
import { mountChoice } from './choice-view.ts';
import { mountFill } from './fill-view.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';
import { mountKeysig } from './keysig-view.ts';
import { mountMark } from './mark-view.ts';
import { mountPlace } from './place-view.ts';
import { mountRead } from './read-view.ts';
import { mountStack } from './stack-view.ts';
import { mountTap } from './tap-view.ts';

type Views = { [K in Question['view']]: (q: Extract<Question, { view: K }>['q'], host: ExerciseHost) => ExerciseView };

const VIEWS: Views = {
  place: mountPlace,
  read: mountRead,
  fill: mountFill,
  tap: mountTap,
  mark: mountMark,
  choice: mountChoice,
  keysig: mountKeysig,
  stack: mountStack,
};

export function mountQuestion(question: Question, host: ExerciseHost): ExerciseView {
  return (VIEWS[question.view] as (q: unknown, host: ExerciseHost) => ExerciseView)(question.q, host);
}
