import { effect } from '../../audio/effects.ts';
import { playNote, wake } from '../../audio/engine.ts';
import { playScore } from '../../audio/player.ts';
import { h, replace, Scope } from '../../core/dom.ts';
import { createRng, randomSeed } from '../../core/rng.ts';
import { lessonAfter } from '../../curriculum/index.ts';
import { song, songScore } from '../../curriculum/songs.ts';
import type { Card } from '../../curriculum/types.ts';
import { makeQuestion } from '../../exercises/index.ts';
import { announce } from '../../platform/embed-bridge.ts';
import { currentStreak, dayOf, starsFor } from '../../progress/rules.ts';
import { progress } from '../../progress/store.ts';
import { midi } from '../../theory/pitch.ts';
import { icon, stars } from '../components/icons.ts';
import { Mascot } from '../components/mascot.ts';
import { splash } from '../components/splash.ts';
import { StaffView } from '../components/staff-view.ts';
import type { ExerciseHost, ExerciseView } from '../exercises/host.ts';
import { mountQuestion } from '../exercises/index.ts';
import { go } from '../navigate.ts';
import { finished, praise, type Session } from '../session.ts';

/** Plays through a session: cards first, then the rounds, then the result. */
export function lessonScreen(session: Session, again: () => Session): (root: HTMLElement, scope: Scope) => void {
  return (root, scope) => {
    const total = session.cards.length + session.rounds.length;
    const rng = createRng(session.seed ?? randomSeed());
    const tally = { right: 0, asked: 0, combo: 0, bestCombo: 0 };
    let page = 0;
    let pageScope = new Scope();
    scope.add(() => pageScope.close());

    const mascot = new Mascot();
    const speech = h('p', { class: 'speech', 'aria-live': 'polite' });
    const bars = Array.from({ length: total }, () => h('i'));
    const combo = h('span', { class: 'combo', hidden: true });
    const prompt = h('h1', { class: 'prompt', tabindex: '-1' });
    const sheet = h('div', { class: 'sheet-body' });
    const tools = h('div', { class: 'tools' });
    const hint = h('button', { type: 'button', class: 'quiet', title: 'Show me (H)' }, icon('hint'), 'Show me');
    const replay = h('button', { type: 'button', class: 'quiet' }, icon('sound'), 'Again');
    const next = h('button', { type: 'button', class: 'primary' }, 'Next', icon('next'));

    root.append(
      h(
        'div',
        { class: 'lesson' },
        h(
          'header',
          { class: 'lesson-top' },
          h(
            'button',
            { type: 'button', class: 'round', 'aria-label': 'Leave', title: 'Leave (Esc)', onclick: () => go('') },
            icon('close'),
          ),
          h('div', { class: 'measures', role: 'img', 'aria-label': 'Progress' }, bars),
          combo,
        ),
        h('main', { class: 'lesson-main' }, prompt, h('div', { class: 'sheet' }, sheet), tools),
        h('footer', { class: 'lesson-foot' }, mascot.el, speech, h('div', { class: 'actions' }, replay, hint, next)),
      ),
    );

    const say = (text: string, mood?: Parameters<Mascot['mood']>[0]): void => {
      speech.textContent = text;
      if (mood) mascot.mood(mood);
    };

    function open(): void {
      pageScope.close();
      pageScope = new Scope();
      replace(sheet);
      replace(tools);
      bars.forEach((b, i) => {
        b.className = i < page ? 'done' : i === page ? 'now' : '';
      });
      hint.hidden = true;
      replay.hidden = true;
      next.hidden = true;
      if (page < session.cards.length) showCard(session.cards[page] as Card);
      else if (page < total) showRound(page - session.cards.length);
      else showResult();
      if (page > 0) prompt.focus({ preventScroll: true });
      scrollTo(0, 0);
    }

    function turn(): void {
      page++;
      effect('page');
      open();
    }

    function showCard(card: Card): void {
      prompt.textContent = card.title;
      let stop = (): void => {};
      pageScope.add(() => stop());
      if (card.score) {
        const score = card.score;
        const staff = new StaffView({ score, label: card.title, onEvent: (address) => soundEvent(score, address) }, pageScope);
        const play = (): void => {
          stop();
          wake();
          stop = playScore(score, { bpm: card.bpm ?? 100, onCue: (a) => staff.flash(a, 'sounding', 350) });
        };
        sheet.append(staff.el);
        tools.append(h('button', { type: 'button', class: 'quiet', onclick: play }, icon('play'), 'Play it'));
      }
      sheet.append(h('p', { class: 'card-text' }, card.text));
      say(page === 0 ? 'Have a look, then we begin.' : 'One more thing.', 'idle');
      ready(page === session.cards.length - 1 ? 'Begin' : 'Next');
    }

    function soundEvent(score: Parameters<typeof playScore>[0], address: string): void {
      const [s, m, i] = address.split('.').map(Number) as [number, number, number];
      const event = score.staves[s]?.measures[m]?.events[i];
      if (event?.kind === 'note') for (const p of event.pitches) playNote(midi(p));
    }

    function ready(label: string): void {
      replace(next, label, icon('next'));
      next.hidden = false;
      next.focus({ preventScroll: true });
    }

    function showRound(index: number): void {
      const level = session.rounds.length > 1 ? index / (session.rounds.length - 1) : 0.5;
      const spec = session.rounds[index] as Session['rounds'][number];
      const question = makeQuestion(spec, { rng, level, need: progress.need });
      prompt.textContent = question.q.prompt;
      let clean = true;
      let over = false;
      let stop = (): void => {};
      pageScope.add(() => stop());

      const host: ExerciseHost = {
        sheet,
        tools,
        scope: pageScope,
        say,
        count(ok, note) {
          tally.asked++;
          if (ok) {
            tally.right++;
            tally.combo++;
            tally.bestCombo = Math.max(tally.bestCombo, tally.combo);
          } else {
            tally.combo = 0;
            clean = false;
          }
          if (note) progress.recordNote(note.clef, note.pitch, ok);
          combo.hidden = tally.combo < 5;
          replace(combo, icon('flame'), `${tally.combo} in a row`);
        },
        right(staff, address) {
          const big = tally.combo > 0 && tally.combo % 10 === 0;
          effect(big ? 'streak' : 'drop');
          mascot.mood(big ? 'proud' : 'happy', 900);
          say(big ? `${tally.combo} in a row!` : praise());
          const spot = staff && address ? staff.position(address) : null;
          if (spot) splash(spot.x, spot.y, big ? 16 : 7, big ? 'gold' : 'good');
        },
        wrong(message) {
          effect('knock');
          say(message ?? 'Not quite.', 'oops');
        },
        finish({ message, staff, score, bpm, order } = {}) {
          over = true;
          hint.hidden = true;
          replay.hidden = true;
          say(message ?? (clean ? finished() : 'Done. That one will come back.'), clean ? 'proud' : 'happy');
          ready(page === total - 1 ? 'Finish' : 'Next');
          if (score) {
            pageScope.after(650, () => {
              stop = playScore(score, { bpm, order, onCue: (a) => staff?.flash(a, 'sounding', 300) });
            });
          }
        },
      };
      say(index === 0 ? 'Take your time.' : '', 'idle');
      const view: ExerciseView = mountQuestion(question, host);
      hint.hidden = !view.hint;
      hint.onclick = () => {
        if (!over) view.hint?.();
      };
      replay.hidden = !view.replay;
      replay.onclick = () => view.replay?.();
    }

    function showResult(): void {
      const accuracy = tally.asked ? tally.right / tally.asked : 1;
      const earned = starsFor(accuracy);
      const { lesson } = session;
      if (lesson) progress.recordLesson(lesson.id, accuracy);
      else progress.recordPractice();
      announce({ type: 'complete', lesson: lesson?.id ?? null, title: session.title, accuracy, stars: earned });

      const passed = earned > 0;
      prompt.textContent = passed ? `${session.title}: done` : 'Almost there';
      const row = stars(earned);
      row.classList.add('big');
      const days = currentStreak(progress.get(), dayOf(new Date()));
      sheet.append(
        h(
          'div',
          { class: 'result' },
          row,
          h('p', null, `${tally.right} of ${tally.asked} right on the first try`),
          h(
            'p',
            { class: 'soft' },
            tally.bestCombo >= 5 ? `Longest run: ${tally.bestCombo}. ` : '',
            days > 1 ? `${days} days in a row.` : 'See you tomorrow?',
          ),
          passed ? null : h('p', { class: 'soft' }, 'One star needs 60 percent. The notes you missed will come up more often.'),
        ),
      );
      if (passed) {
        effect('fanfare');
        [...row.children].slice(0, earned).forEach((star, i) => {
          pageScope.after(250 + i * 280, () => {
            star.classList.add('pop');
            effect('star');
            const r = star.getBoundingClientRect();
            splash(r.left + r.width / 2, r.top + r.height / 2, 10, 'gold');
          });
        });
      }
      const round = session.rounds[0];
      if (passed && round?.type === 'song') showSong(round.config.song);

      say(
        passed ? (earned === 3 ? 'Not a drop out of place!' : 'You did it!') : 'It is a tricky one. Once more?',
        passed ? 'proud' : 'think',
      );
      const following = lesson && passed ? lessonAfter(lesson.id) : undefined;
      const retry = h(
        'button',
        { type: 'button', class: passed ? 'quiet' : 'primary', onclick: restart },
        icon('undo'),
        lesson ? 'Again' : 'Another set',
      );
      const home = h('button', { type: 'button', class: 'quiet', onclick: () => go('') }, 'All lessons');
      tools.append(h('div', { class: 'result-actions' }, home, retry));
      if (following) {
        ready(`Next: ${following.title}`);
        next.onclick = () => go(`lesson/${following.id}`);
      } else retry.focus({ preventScroll: true });
    }

    function showSong(id: string): void {
      const s = song(id);
      const score = songScore(s);
      const staff = new StaffView({ score, label: s.title, space: 13 }, pageScope);
      let stop: (() => void) | null = null;
      const button = h('button', { type: 'button', class: 'quiet' });
      const show = (): void => replace(button, icon(stop ? 'stop' : 'play'), stop ? 'Stop' : 'Hear the whole piece');
      const toggle = (): void => {
        if (stop) {
          stop();
          stop = null;
        } else {
          stop = playScore(score, {
            bpm: s.bpm,
            onCue: (a) => staff.flash(a, 'sounding', 300),
            onEnd: () => {
              stop = null;
              show();
            },
          });
        }
        show();
      };
      button.onclick = toggle;
      pageScope.add(() => stop?.());
      show();
      sheet.append(staff.el, button);
    }

    function restart(): void {
      root.textContent = '';
      scope.close();
      const fresh = new Scope();
      lessonScreen(again(), again)(root, fresh);
      addEventListener('hashchange', () => fresh.close(), { once: true });
    }

    next.onclick = turn;
    scope.on(window, 'keydown', (e) => {
      if (e.key === 'Escape') go('');
      else if (e.key.toLowerCase() === 'h' && !hint.hidden && !document.querySelector('.letters')) hint.click();
      else if (e.key === 'Enter' && !next.hidden && !(e.target as HTMLElement).closest?.('button, a')) next.click();
    });
    open();
  };
}
