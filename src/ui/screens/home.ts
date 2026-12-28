import { effect } from '../../audio/effects.ts';
import { playNote } from '../../audio/engine.ts';
import { playScore } from '../../audio/player.ts';
import { h, replace, type Scope } from '../../core/dom.ts';
import { CHAPTERS } from '../../curriculum/index.ts';
import type { Chapter, Lesson } from '../../curriculum/types.ts';
import { row, type Score, type ScoreEvent } from '../../engraving/score.ts';
import { progress } from '../../progress/store.ts';
import type { Save } from '../../progress/types.ts';
import { type ClefId, pitchAt } from '../../theory/clef.ts';
import { dur } from '../../theory/duration.ts';
import { midi } from '../../theory/pitch.ts';
import { icon, stars } from '../components/icons.ts';
import { StaffView } from '../components/staff-view.ts';
import { go } from '../navigate.ts';
import { isOpen, nextLesson } from '../session.ts';

export function homeScreen(root: HTMLElement, scope: Scope): void {
  const save = progress.get();
  const next = nextLesson(save);
  const fresh = Object.keys(save.lessons).length === 0;
  root.append(
    h(
      'main',
      { class: 'page' },
      h(
        'section',
        { class: 'hero' },
        h(
          'div',
          { class: 'hero-text' },
          h('h1', null, fresh ? 'Learn to read music by writing it' : 'Pick up the pen'),
          h(
            'p',
            null,
            fresh
              ? 'Place a note on the staff, hear it, and soon you will know where each one lives. No experience needed.'
              : next
                ? `Next up: ${next.title}. ${next.summary}`
                : 'Every lesson has a star. The page of the day keeps you sharp.',
          ),
          h(
            'div',
            { class: 'hero-actions' },
            next
              ? h(
                  'button',
                  { type: 'button', class: 'primary', onclick: () => go(`lesson/${next.id}`) },
                  fresh ? 'Start with the first lesson' : 'Continue',
                  icon('next'),
                )
              : null,
            fresh
              ? null
              : h('button', { type: 'button', class: next ? 'quiet' : 'primary', onclick: () => go('daily') }, 'Page of the day'),
          ),
        ),
        doodle(scope),
      ),
      CHAPTERS.map((chapter) => chapterSection(chapter, save, next, scope)),
    ),
  );
}

/** A staff to play with: nothing to get right, everything to hear. */
function doodle(scope: Scope): HTMLElement {
  const size = 8;
  let steps: (number | null)[] = Array(size).fill(null);
  let stop = (): void => {};
  scope.add(() => stop());
  const quarter = dur('quarter');
  const score = (): Score =>
    row(
      'treble',
      steps.map(
        (step, i): ScoreEvent =>
          step === null ? { kind: 'slot', id: i, dur: quarter } : { kind: 'note', pitches: [pitchAt(step, 'treble')], dur: quarter },
      ),
    );
  const play = h('button', { type: 'button', class: 'quiet', onclick: hear }, icon('play'), 'Play');
  const wipe = h('button', { type: 'button', class: 'quiet', onclick: clear }, icon('undo'), 'Wipe');
  const caption = h('span', { class: 'soft' }, 'Try it: tap anywhere on the staff.');
  const staff = new StaffView(
    {
      score: score(),
      label: 'A staff to play with',
      range: [-2, 10],
      input: {
        tool: () => ({ kind: 'note', dur: quarter, sign: null }),
        place: (slot, _staff, step) => {
          steps[slot] = step;
          playNote(midi(pitchAt(step, 'treble')));
          staff.setScore(score());
          staff.flash(`0.0.${slot}`, 'land');
          show();
          if (steps.every((s) => s !== null)) scope.after(700, hear);
        },
      },
    },
    scope,
  );
  function show(): void {
    const some = steps.some((s) => s !== null);
    play.hidden = !some;
    wipe.hidden = !some;
    caption.hidden = some;
  }
  function hear(): void {
    stop();
    stop = playScore(score(), { bpm: 132, onCue: (a) => staff.flash(a, 'sounding', 260) });
  }
  function clear(): void {
    stop();
    effect('page');
    steps = Array(size).fill(null);
    staff.setScore(score());
    show();
  }
  show();
  return h('div', { class: 'sheet doodle' }, staff.el, h('div', { class: 'doodle-foot' }, caption, play, wipe));
}

/** Each chapter is a line of music and each lesson a note on it: open while it waits, filled once it is learned. */
const CONTOUR = [1, 3, 2, 4, 5, 4, 6, 7];

function chapterSection(chapter: Chapter, save: Save, next: Lesson | undefined, scope: Scope): HTMLElement {
  const { lessons } = chapter;
  const earned = lessons.reduce((sum, l) => sum + (save.lessons[l.id]?.stars ?? 0), 0);
  const clef: ClefId = chapter.id === 'bass' || chapter.id === 'keys' ? 'bass' : chapter.id === 'mastery' ? 'alto' : 'treble';
  const steps = lessons.map((_, i) => CONTOUR[i % CONTOUR.length] as number);
  const score: Score = {
    ...row(
      clef,
      lessons.map((lesson, i): ScoreEvent => {
        const done = !!save.lessons[lesson.id]?.stars;
        return {
          kind: 'note',
          pitches: [pitchAt(steps[i] as number, clef)],
          dur: dur(done ? 'quarter' : 'half'),
          tone: lesson === next ? 'accent' : isOpen(save, lesson) ? 'plain' : 'dim',
        };
      }),
    ),
  };
  const staff = new StaffView({ score, label: '', range: [0, 8], space: 15 }, scope);
  staff.el.setAttribute('aria-hidden', 'true');

  const items = lessons.map((lesson, i) => {
    const open = isOpen(save, lesson);
    const record = save.lessons[lesson.id];
    const pitch = pitchAt(steps[i] as number, clef);
    return h(
      'li',
      null,
      h(
        'button',
        {
          type: 'button',
          class: `node${lesson === next ? ' next' : ''}${open ? '' : ' locked'}${record?.stars ? ' done' : ''}`,
          title: open ? lesson.summary : 'Finish the lesson before this one first',
          'aria-disabled': open ? null : 'true',
          onpointerenter: () => staff.flash(`0.0.${i}`, 'sounding', 250),
          onclick: (e: Event) => {
            if (!open) {
              effect('knock');
              const button = e.currentTarget as HTMLElement;
              button.classList.add('shake');
              setTimeout(() => button.classList.remove('shake'), 400);
              return;
            }
            playNote(midi(pitch), { velocity: 0.6 });
            go(`lesson/${lesson.id}`);
          },
        },
        h('span', { class: 'node-title' }, lesson.title),
        open ? stars(record?.stars ?? 0) : icon('lock'),
      ),
    );
  });
  const count = h('span', { class: 'chapter-stars', title: `${earned} of ${lessons.length * 3} stars` });
  replace(count, stars(1, 1), `${earned}/${lessons.length * 3}`);
  return h(
    'section',
    { class: 'chapter', style: `--count:${lessons.length}` },
    h('header', null, h('h2', null, chapter.title), h('p', { class: 'soft' }, chapter.summary), count),
    h('div', { class: 'path' }, staff.el, h('ol', null, items)),
  );
}
