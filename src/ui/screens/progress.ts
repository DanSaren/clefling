import { playNote } from '../../audio/engine.ts';
import { h, type Scope } from '../../core/dom.ts';
import { LESSONS } from '../../curriculum/index.ts';
import { noteEvent, type Score } from '../../engraving/score.ts';
import { currentStreak, dayOf, noteKey } from '../../progress/rules.ts';
import { progress } from '../../progress/store.ts';
import { type ClefId, pitchAt } from '../../theory/clef.ts';
import { dur } from '../../theory/duration.ts';
import { noteName } from '../../theory/naming.ts';
import { midi } from '../../theory/pitch.ts';
import { StaffView } from '../components/staff-view.ts';

const LEVELS = ['new', 'shaky', 'growing', 'solid'] as const;

/** Four levels in words as well as colour, so that nothing depends on seeing the difference. */
function levelOf(key: string): number {
  const record = progress.get().notes[key];
  if (!record?.seen) return 0;
  return record.strength < 0.6 ? 1 : record.strength < 0.85 || record.seen < 4 ? 2 : 3;
}

export function progressScreen(root: HTMLElement, scope: Scope): void {
  const save = progress.get();
  const earned = Object.values(save.lessons).reduce((sum, l) => sum + l.stars, 0);
  const fact = (value: string | number, label: string): HTMLElement =>
    h('div', { class: 'fact' }, h('strong', null, value), h('span', { class: 'soft' }, label));
  const days = currentStreak(save, dayOf(new Date()));

  const map = (clef: ClefId, title: string): HTMLElement => {
    const pitches = Array.from({ length: 15 }, (_, i) => pitchAt(i - 3, clef));
    const levels = pitches.map((p) => levelOf(noteKey(clef, p)));
    const score: Score = {
      staves: [
        {
          clef,
          measures: [
            {
              events: pitches.map((p, i) =>
                noteEvent(p, dur('whole'), { tone: (['dim', 'bad', 'accent', 'good'] as const)[levels[i] as number], label: noteName(p) }),
              ),
              end: 'none',
            },
          ],
        },
      ],
      even: true,
    };
    const staff = new StaffView(
      {
        score,
        label: `${title}: ${pitches.map((p, i) => `${noteName(p)} ${LEVELS[levels[i] as number]}`).join(', ')}`,
        onEvent: (a) => playNote(midi(pitches[Number(a.split('.')[2])] as (typeof pitches)[number])),
      },
      scope,
    );
    const shaky = pitches.filter((_, i) => levels[i] === 1).map(noteName);
    return h(
      'section',
      { class: 'panel' },
      h('h2', null, title),
      staff.el,
      h(
        'p',
        { class: 'soft' },
        shaky.length
          ? `Worth another look: ${[...new Set(shaky)].join(', ')}.`
          : levels.some(Boolean)
            ? 'Nothing shaky here right now.'
            : 'Notes will light up here as you place them.',
      ),
    );
  };

  root.append(
    h(
      'main',
      { class: 'page' },
      h('h1', null, 'Progress'),
      h(
        'div',
        { class: 'facts' },
        fact(days, days === 1 ? 'day in a row' : 'days in a row'),
        fact(`${earned}/${LESSONS.length * 3}`, 'stars'),
        fact(save.placed, save.placed === 1 ? 'note placed right' : 'notes placed right'),
        fact(save.streak.best, 'longest streak'),
      ),
      h(
        'p',
        { class: 'legend' },
        LEVELS.map((l) => h('span', { class: `key ${l}` }, l)),
      ),
      map('treble', 'High staff'),
      map('bass', 'Low staff'),
    ),
  );
}
