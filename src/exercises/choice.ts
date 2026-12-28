import { pick, shuffle } from '../core/rng.ts';
import { type Art, type Category, SIGNS, type Sign, sign } from '../curriculum/glossary.ts';
import { noteEvent, type Score } from '../engraving/score.ts';
import { CHORDS, type ChordId, chord } from '../theory/chord.ts';
import type { ClefId } from '../theory/clef.ts';
import { dur } from '../theory/duration.ts';
import { interval, intervalName, transpose } from '../theory/interval.ts';
import { type Fifths, tonic } from '../theory/key.ts';
import { noteName, noteNameWithOctave } from '../theory/naming.ts';
import { capital, countWord, type MakeContext, type Pool, poolPitches } from './common.ts';

/** Four answers, one right. Each quiz is a function; add one by adding it to QUIZZES. */

export interface Option {
  readonly id: string;
  readonly label?: string;
  readonly art?: Art;
}

export interface ChoiceQuestion {
  readonly prompt: string;
  readonly art?: Art;
  readonly score?: Score;
  readonly options: readonly Option[];
  readonly answer: string;
  readonly explain: string;
  /** Score to sound when the answer is found. */
  readonly play?: { readonly score: Score; readonly bpm?: number; readonly order?: readonly number[] };
}

export type ChoiceConfig =
  | { readonly quiz: 'meaning' | 'sign' | 'name'; readonly signs: string }
  | { readonly quiz: 'key'; readonly clef: ClefId; readonly keys: readonly Fifths[]; readonly mode?: 'major' | 'minor' }
  | { readonly quiz: 'interval'; readonly clef: ClefId; readonly roots: Pool; readonly intervals: string; readonly numberOnly?: boolean }
  | { readonly quiz: 'chord'; readonly clef: ClefId; readonly roots: Pool; readonly chords: readonly ChordId[] }
  | { readonly quiz: 'octave'; readonly clef: ClefId; readonly pool: Pool };

/** "cat:dynamics" for a whole category, or ids separated by spaces. */
export function signList(text: string): Sign[] {
  return text
    .split(' ')
    .flatMap((part) => (part.startsWith('cat:') ? SIGNS.filter((s) => s.category === (part.slice(4) as Category)) : [sign(part)]));
}

function withDistractors<T>(ctx: MakeContext, answer: T, all: readonly T[], count = 4): T[] {
  const others = shuffle(
    ctx.rng,
    all.filter((x) => x !== answer),
  ).slice(0, count - 1);
  return shuffle(ctx.rng, [answer, ...others]);
}

export function makeChoice(config: ChoiceConfig, ctx: MakeContext): ChoiceQuestion {
  switch (config.quiz) {
    case 'meaning':
    case 'sign':
    case 'name':
      return signQuiz(config.quiz, config.signs, ctx);
    case 'key':
      return keyQuiz(config.clef, config.keys, config.mode ?? 'major', ctx);
    case 'interval':
      return intervalQuiz(config, ctx);
    case 'chord':
      return chordQuiz(config, ctx);
    case 'octave':
      return octaveQuiz(config.clef, config.pool, ctx);
  }
}

function signQuiz(quiz: 'meaning' | 'sign' | 'name', ids: string, ctx: MakeContext): ChoiceQuestion {
  const all = signList(ids);
  const answer = pick(ctx.rng, all);
  const options = withDistractors(ctx, answer, all);
  const word = 'text' in answer.art;
  return {
    prompt:
      quiz === 'sign'
        ? `Which one is the ${lower(answer)}? ${answer.meaning}.`
        : quiz === 'name'
          ? 'What is this called?'
          : word
            ? 'What does this word ask for?'
            : 'What does this sign mean?',
    art: quiz === 'sign' ? undefined : answer.art,
    options: options.map((s) => (quiz === 'sign' ? { id: s.id, art: s.art } : { id: s.id, label: quiz === 'name' ? s.name : s.meaning })),
    answer: answer.id,
    explain: `${answer.name}: ${answer.meaning.charAt(0).toLowerCase()}${answer.meaning.slice(1)}. ${answer.detail}`,
    play: answer.example,
  };
}

function lower(s: Sign): string {
  return /^[A-Z]\.|^\d/.test(s.name) || s.category === 'tempo' ? s.name : s.name.charAt(0).toLowerCase() + s.name.slice(1);
}

function keyQuiz(clef: ClefId, keys: readonly Fifths[], mode: 'major' | 'minor', ctx: MakeContext): ChoiceQuestion {
  const answer = pick(ctx.rng, keys);
  const name = (k: Fifths): string => `${noteName(tonic(k, mode))} ${mode}`;
  const count = Math.abs(answer);
  const kind = answer > 0 ? 'sharp' : 'flat';
  const trick =
    mode === 'minor'
      ? `Its relative major is ${noteName(tonic(answer))}; go three half steps down.`
      : answer > 0
        ? 'The last sharp is one half step below the tonic.'
        : answer < -1
          ? 'The second to last flat names the key.'
          : answer === -1
            ? 'One flat is the key to remember: F.'
            : '';
  return {
    prompt: `Which ${mode} key has this signature?`,
    score: { staves: [{ clef, measures: [{ events: [{ kind: 'space', dur: dur('whole') }], end: 'none' }] }], key: answer, even: true },
    options: withDistractors(ctx, answer, keys).map((k) => ({ id: String(k), label: name(k) })),
    answer: String(answer),
    explain: `${name(answer)} has ${countWord(count)} ${kind}${count === 1 ? '' : 's'}. ${trick}`,
  };
}

function intervalQuiz(config: Extract<ChoiceConfig, { quiz: 'interval' }>, ctx: MakeContext): ChoiceQuestion {
  const all = config.intervals.split(' ');
  const answer = pick(ctx.rng, all);
  const kind = interval(answer);
  const roots = poolPitches(config.roots).filter((r) => Math.abs(transpose(r, kind).alter) < 2);
  const root = pick(ctx.rng, roots);
  const top = transpose(root, kind);
  const label = (id: string): string =>
    config.numberOnly ? (intervalName(interval(id)).split(' ')[1] as string) : intervalName(interval(id));
  const score: Score = {
    staves: [{ clef: config.clef, measures: [{ events: [noteEvent(root, dur('half')), noteEvent(top, dur('half'))], end: 'none' }] }],
    even: true,
  };
  return {
    prompt: 'What interval is this?',
    score,
    options: withDistractors(ctx, answer, all).map((id) => ({ id, label: capital(label(id)) })),
    answer,
    explain: `${noteName(root)} to ${noteName(top)} is a ${label(answer)}. Count the letters, both ends included.`,
    play: { score, bpm: 90 },
  };
}

function chordQuiz(config: Extract<ChoiceConfig, { quiz: 'chord' }>, ctx: MakeContext): ChoiceQuestion {
  const answer = pick(ctx.rng, config.chords);
  const roots = poolPitches(config.roots).filter((r) => chord(r, answer).every((p) => Math.abs(p.alter) < 2));
  const notes = chord(pick(ctx.rng, roots), answer);
  const score: Score = {
    staves: [{ clef: config.clef, measures: [{ events: [noteEvent(notes, dur('whole'))], end: 'none' }] }],
    even: true,
  };
  return {
    prompt: 'What kind of chord is this?',
    score,
    options: withDistractors(ctx, answer, config.chords).map((id) => ({ id, label: capital(CHORDS[id].name) })),
    answer,
    explain: `${notes.map(noteName).join(' ')} is a ${CHORDS[answer].name}: ${CHORDS[answer].intervals.map((i) => intervalName(interval(i))).join(' and ')} above the root.`,
    play: { score, bpm: 90 },
  };
}

function octaveQuiz(clef: ClefId, pool: Pool, ctx: MakeContext): ChoiceQuestion {
  const all = poolPitches(pool);
  const answer = pick(ctx.rng, all);
  const id = noteNameWithOctave(answer);
  // The most tempting wrong answers: the same letter elsewhere, and the neighbours.
  const near = all.filter((p) => p === answer || p.letter === answer.letter || Math.abs(all.indexOf(p) - all.indexOf(answer)) <= 2);
  const score: Score = { staves: [{ clef, measures: [{ events: [noteEvent(answer, dur('whole'))], end: 'none' }] }], even: true };
  return {
    prompt: 'Which note is this, exactly?',
    score,
    options: withDistractors(ctx, answer, near.length >= 4 ? near : all).map((p) => ({
      id: noteNameWithOctave(p),
      label: noteNameWithOctave(p),
    })),
    answer: id,
    explain: `This is ${id}. Octave numbers change at every C, and middle C is C4.`,
    play: { score },
  };
}
