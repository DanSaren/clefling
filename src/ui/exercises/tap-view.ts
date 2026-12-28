import { effect } from '../../audio/effects.ts';
import { outputLatency, playNote, startClock, wake } from '../../audio/engine.ts';
import { playScore } from '../../audio/player.ts';
import { h, Scope } from '../../core/dom.ts';
import type { Score, Tone } from '../../engraving/score.ts';
import { judgeTaps, type TapGrade, type TapQuestion } from '../../exercises/tap.ts';
import { icon } from '../components/icons.ts';
import { StaffView } from '../components/staff-view.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

const TONES: Readonly<Record<TapGrade, Tone>> = { good: 'good', early: 'bad', late: 'bad', missed: 'dim' };
const PASS = 0.7;

export function mountTap(q: TapQuestion, host: ExerciseHost): ExerciseView {
  let run: Scope | null = null;
  let taps: number[] = [];
  let start = 0;
  let clock = (): number => 0;
  let counted = false;
  let done = false;

  const score = (grades?: readonly TapGrade[]): Score => ({
    staves: [
      {
        clef: q.clef,
        measures: q.measures.map((items, b) => ({
          events: items.map((item, i) => {
            if (item.rest) return { kind: 'rest' as const, dur: item.dur };
            const grade = grades?.[q.addresses.indexOf(`${b}.${i}`)];
            return {
              kind: 'note' as const,
              pitches: [{ letter: 6 as const, octave: 4, alter: 0 as const }],
              dur: item.dur,
              tone: grade ? TONES[grade] : ('plain' as const),
              label: grade && grade !== 'good' ? grade : undefined,
              labelTone: grade ? TONES[grade] : undefined,
            };
          }),
        })),
      },
    ],
    meter: q.meter,
  });
  const staff = new StaffView({ score: score(), label: q.prompt, reserveLabels: true }, host.scope);
  const lamp = h(
    'div',
    { class: 'metronome', 'aria-hidden': 'true' },
    Array.from({ length: q.beatsPerBar }, () => h('i')),
  );
  const pad = h('button', { type: 'button', class: 'tap-pad' }, h('span', null, 'Start'));
  const listen = h('button', { type: 'button', class: 'quiet', onclick: hear }, icon('play'), 'Hear it first');
  host.sheet.append(staff.el, lamp);
  host.tools.append(pad, listen);

  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    press();
  });
  // Screen readers and Enter arrive as clicks without a pointer.
  pad.addEventListener('click', (e) => {
    if (e.detail === 0 && !run) press();
  });
  host.scope.on(window, 'keydown', (e) => {
    if (e.key !== ' ' || e.repeat || done) return;
    e.preventDefault();
    press();
  });
  host.scope.add(() => stop());

  function press(): void {
    if (done) return;
    if (!run) return begin();
    const time = clock() - start - outputLatency();
    if (time > -q.beat / 2) taps.push(time);
    playNote(71, { length: 0.25, velocity: 0.7 });
    pad.classList.remove('hit');
    void pad.offsetWidth;
    pad.classList.add('hit');
  }

  function stop(): void {
    run?.close();
    run = null;
  }

  let stopHearing = (): void => {};
  host.scope.add(() => stopHearing());
  function hear(): void {
    if (run) return;
    stopHearing();
    wake();
    stopHearing = playScore(score(), { bpm: q.bpm, onCue: (a) => staff.flash(a, 'sounding', 220) });
  }

  function begin(): void {
    stopHearing();
    const current = new Scope();
    run = current;
    taps = [];
    staff.setScore(score());
    listen.hidden = true;
    (pad.firstChild as HTMLElement).textContent = 'Tap';
    pad.classList.add('live');
    host.say('Listen to the clicks. Your turn after one bar.', 'think');

    clock = startClock();
    start = clock() + 0.3 + q.beat * q.beatsPerBar;

    // Sound, lamps and the end all follow the one clock, however slow the machine.
    const beats = Math.round(q.length / q.beat);
    let sounded = -q.beatsPerBar;
    let lit = -q.beatsPerBar;
    const timer = setInterval(() => {
      const now = clock() - start;
      for (; sounded < beats && sounded * q.beat < now + 0.12; sounded++) {
        effect(sounded % q.beatsPerBar === 0 ? 'beatStrong' : 'beat', start + sounded * q.beat);
      }
      for (; lit < beats && lit * q.beat + outputLatency() <= now; lit++) light(lit);
      if (now > q.length + 0.3) end();
    }, 15);
    current.add(() => clearInterval(timer));
  }

  function light(beat: number): void {
    const index = ((beat % q.beatsPerBar) + q.beatsPerBar) % q.beatsPerBar;
    [...lamp.children].forEach((el, i) => el.classList.toggle('on', i === index));
    lamp.classList.toggle('counting', beat < 0);
    if (beat === 0) host.say('Now!', 'idle');
  }

  function end(): void {
    stop();
    for (const el of lamp.children) el.classList.remove('on');
    pad.classList.remove('live');
    const result = judgeTaps(q.onsets, taps);
    const good = result.grades.filter((g) => g === 'good').length;
    staff.setScore(score(result.grades));
    if (!counted) {
      // The first attempt counts, note by note; a stray tap costs one.
      counted = true;
      result.grades.forEach((g, i) => host.count(g === 'good' && i >= result.extra));
    }
    if (good / q.onsets.length >= PASS && result.extra <= 1) {
      done = true;
      pad.hidden = true;
      host.right();
      host.finish({ message: good === q.onsets.length ? 'Every single one, right on time.' : `${good} of ${q.onsets.length} on time.` });
      return;
    }
    (pad.firstChild as HTMLElement).textContent = 'Try again';
    listen.hidden = false;
    host.wrong(advice(result.grades, result.extra));
  }

  function advice(grades: readonly TapGrade[], extra: number): string {
    const count = (g: TapGrade): number => grades.filter((x) => x === g).length;
    if (count('missed') === grades.length) return 'I did not hear any taps. Press the big button or the space bar.';
    if (extra > 1) return `${extra} taps too many. Hold still during rests and long notes.`;
    if (count('early') > count('late')) return 'A little early. Lean back and wait for the click.';
    if (count('late') > count('early')) return 'A little late. Look one note ahead.';
    return 'Some notes slipped by. Hear it first, then try again.';
  }

  return {};
}
