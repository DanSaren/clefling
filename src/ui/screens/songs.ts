import { wake } from '../../audio/engine.ts';
import { playScore } from '../../audio/player.ts';
import { h, replace, type Scope } from '../../core/dom.ts';
import { LESSONS } from '../../curriculum/index.ts';
import { SONGS, type Song, songScore } from '../../curriculum/songs.ts';
import { progress } from '../../progress/store.ts';
import { tonic } from '../../theory/key.ts';
import { meter, meterText } from '../../theory/meter.ts';
import { noteName } from '../../theory/naming.ts';
import { icon, stars } from '../components/icons.ts';
import { StaffView } from '../components/staff-view.ts';
import { go } from '../navigate.ts';

export function songsScreen(root: HTMLElement, scope: Scope): void {
  let stopCurrent: (() => void) | null = null;
  scope.add(() => stopCurrent?.());

  const entry = (s: Song): HTMLElement => {
    const score = songScore(s);
    const body = h('div', { class: 'song-body' });
    const play = h('button', { type: 'button', class: 'round', 'aria-label': `Play ${s.title}` }, icon('play'));
    let staff: StaffView | null = null;
    const details = h('details', { class: 'panel song' });
    const lesson = LESSONS.find((l) => l.id === `song-${s.id}` || l.id === `write-${s.id}`);
    const record = lesson && progress.get().lessons[lesson.id];
    const reset = (): void => replace(play, icon('play'));
    play.onclick = (e) => {
      e.preventDefault();
      const wasPlaying = play.dataset.on === '1';
      stopCurrent?.();
      if (wasPlaying) return;
      wake();
      details.open = true;
      showStaff();
      const stop = playScore(score, { bpm: s.bpm, onCue: (a) => staff?.flash(a, 'sounding', 300), onEnd: () => stopCurrent?.() });
      play.dataset.on = '1';
      replace(play, icon('stop'));
      stopCurrent = () => {
        stop();
        play.dataset.on = '';
        reset();
        stopCurrent = null;
      };
    };
    const showStaff = (): void => {
      if (staff) return;
      staff = new StaffView({ score, label: s.title, space: 13 }, scope);
      body.prepend(staff.el);
    };
    // The page of music is only engraved once somebody looks at it.
    details.addEventListener('toggle', () => details.open && showStaff());
    body.append(
      h('p', null, s.note),
      h(
        'div',
        { class: 'hero-actions' },
        h('button', { type: 'button', class: 'quiet', onclick: () => go(`song/${s.id}`) }, icon('practice'), 'Place the notes'),
        h(
          'button',
          { type: 'button', class: 'quiet', onclick: () => go(`song/${s.id}-write`) },
          icon('practice'),
          'Write notes and values',
        ),
      ),
    );
    const key = `${noteName(tonic(s.key))} major`;
    const minor = { greensleeves: 'A minor', elise: 'A minor', mountain: 'B minor' }[s.id];
    details.append(
      h(
        'summary',
        null,
        play,
        h('span', { class: 'song-title' }, h('strong', null, s.title), h('span', { class: 'soft' }, s.by)),
        h('span', { class: 'song-facts soft' }, `${s.clef} clef, ${minor ?? key}, ${meterText(meter(s.meter))}`),
        record ? stars(record.stars) : null,
      ),
      body,
    );
    return details;
  };
  root.append(
    h(
      'main',
      { class: 'page narrow' },
      h('h1', null, 'Songs'),
      h('p', { class: 'lead' }, 'Real melodies to hear, follow and write out yourself.'),
      SONGS.map(entry),
    ),
  );
}
