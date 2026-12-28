import { song } from '../curriculum/songs.ts';
import type { ExerciseSpec } from '../curriculum/types.ts';
import { type ChoiceQuestion, makeChoice } from './choice.ts';
import type { MakeContext } from './common.ts';
import { type FillQuestion, makeFill } from './fill.ts';
import { type KeysigQuestion, makeKeysig } from './keysig.ts';
import { type MarkQuestion, makeMark } from './mark.ts';
import { makePlace, type PlaceQuestion } from './place.ts';
import { makeRead, type ReadQuestion } from './read.ts';
import { makeSongPhrase } from './song.ts';
import { makeStack, type StackQuestion } from './stack.ts';
import { makeTap, type TapQuestion } from './tap.ts';

/** A question ready to be shown. Songs become placing questions; the view does not know the difference. */
export type Question =
  | { readonly view: 'place'; readonly q: PlaceQuestion }
  | { readonly view: 'read'; readonly q: ReadQuestion }
  | { readonly view: 'fill'; readonly q: FillQuestion }
  | { readonly view: 'tap'; readonly q: TapQuestion }
  | { readonly view: 'mark'; readonly q: MarkQuestion }
  | { readonly view: 'choice'; readonly q: ChoiceQuestion }
  | { readonly view: 'keysig'; readonly q: KeysigQuestion }
  | { readonly view: 'stack'; readonly q: StackQuestion };

export function makeQuestion(spec: ExerciseSpec, ctx: MakeContext): Question {
  switch (spec.type) {
    case 'place':
      return { view: 'place', q: makePlace(spec.config, ctx) };
    case 'song':
      return { view: 'place', q: makeSongPhrase(song(spec.config.song), spec.config.phrase, !!spec.config.write) };
    case 'read':
      return { view: 'read', q: makeRead(spec.config, ctx) };
    case 'fill':
      return { view: 'fill', q: makeFill(spec.config, ctx) };
    case 'tap':
      return { view: 'tap', q: makeTap(spec.config, ctx) };
    case 'mark':
      return { view: 'mark', q: makeMark(spec.config, ctx) };
    case 'choice':
      return { view: 'choice', q: makeChoice(spec.config, ctx) };
    case 'keysig':
      return { view: 'keysig', q: makeKeysig(spec.config, ctx) };
    case 'stack':
      return { view: 'stack', q: makeStack(spec.config, ctx) };
  }
}
