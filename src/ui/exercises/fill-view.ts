import { effect } from '../../audio/effects.ts';
import { playNote } from '../../audio/engine.ts';
import { h, replace } from '../../core/dom.ts';
import type { Score, ScoreEvent } from '../../engraving/score.ts';
import { capital } from '../../exercises/common.ts';
import { barTicks, beatsText, type FillQuestion, judgeFill } from '../../exercises/fill.ts';
import type { RhythmItem } from '../../exercises/rhythm.ts';
import { durationName, ticks } from '../../theory/duration.ts';
import { beatTicks } from '../../theory/meter.ts';
import { midi, type Pitch } from '../../theory/pitch.ts';
import { valuePicture } from '../components/art.ts';
import { icon } from '../components/icons.ts';
import { StaffView } from '../components/staff-view.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

export function mountFill(q: FillQuestion, host: ExerciseHost): ExerciseView {
  const placed: RhythmItem[] = [];
  let missed = false;
  let done = false;
  const pitchFor = (i: number): Pitch => q.pitches[i % q.pitches.length] as Pitch;

  const score = (): Score => {
    const used = placed.reduce((sum, i) => sum + ticks(i.dur), 0);
    const event = (item: RhythmItem, i: number, mine: boolean): ScoreEvent =>
      item.rest
        ? { kind: 'rest', dur: item.dur, tone: mine ? 'good' : 'plain' }
        : { kind: 'note', pitches: [pitchFor(i)], dur: item.dur, tone: mine ? 'good' : 'plain' };
    const events: ScoreEvent[] = [
      ...q.items.slice(0, q.from).map((item, i) => event(item, i, false)),
      ...placed.map((item, i) => event(item, q.from + i, true)),
      ...gapEvents(q.gap - used),
      ...q.items.slice(q.to).map((item, i) => event(item, q.from + placed.length + i, false)),
    ];
    return { staves: [{ clef: q.clef, measures: [{ events, end: 'single' }] }], meter: q.meter };
  };
  const staff = new StaffView({ score: score(), label: q.prompt, range: [-2, 9] }, host.scope);
  const meterBar = h('div', { class: 'beats', role: 'img' });
  host.sheet.append(staff.el, meterBar);

  const undo = h(
    'button',
    { type: 'button', class: 'tool', title: 'Undo (Backspace)', 'aria-label': 'Undo', onclick: takeBack },
    icon('undo'),
  );
  const buttons = q.tray.map((item, i) =>
    h(
      'button',
      {
        type: 'button',
        class: 'tool',
        title: `${durationName(item.dur, item.rest ? 'rest' : 'note')} (${i + 1})`,
        'aria-label': durationName(item.dur, item.rest ? 'rest' : 'note'),
        onclick: () => add(item),
      },
      valuePicture(item),
      h('kbd', null, i + 1),
    ),
  );
  host.tools.append(h('div', { class: 'tray', role: 'group', 'aria-label': 'Note values' }, buttons, undo));
  host.scope.on(window, 'keydown', (e) => {
    if (e.key === 'Backspace') takeBack();
    const item = q.tray[Number(e.key) - 1];
    if (item && !e.ctrlKey && !e.metaKey && !e.altKey) add(item);
  });
  drawBeats();

  function drawBeats(): void {
    const total = barTicks(q);
    const beat = beatTicks(q.meter);
    const before = q.items.slice(0, q.from).reduce((sum, i) => sum + ticks(i.dur), 0);
    const mine = placed.reduce((sum, i) => sum + ticks(i.dur), 0);
    const share = (t: number): string => `${(t / total) * 100}%`;
    const piece = (cls: string, from: number, length: number): HTMLElement | null =>
      length > 0 ? h('i', { class: cls, style: `left:${share(from)};width:${share(length)}` }) : null;
    replace(
      meterBar,
      piece('given', 0, before),
      piece('mine', before, mine),
      piece('given', before + q.gap, total - before - q.gap),
      Array.from({ length: total / beat }, (_, i) => h('b', { style: `left:${share(i * beat)};width:${share(beat)}` }, i + 1)),
    );
    meterBar.setAttribute('aria-label', `${Math.round(((total - q.gap + mine) / total) * 100)} percent of the bar is full`);
    undo.disabled = !placed.length || done;
  }

  function add(item: RhythmItem): void {
    if (done) return;
    const verdict = judgeFill(q, placed, item);
    if (!verdict.ok) {
      missed = true;
      host.wrong(verdict.message);
      meterBar.classList.add('shake');
      host.scope.after(400, () => meterBar.classList.remove('shake'));
      return;
    }
    placed.push(item);
    const index = q.from + placed.length - 1;
    if (item.rest) effect('scratch');
    else playNote(midi(pitchFor(index)), { length: 0.5 });
    staff.setScore(score());
    drawBeats();
    staff.flash(`0.0.${index}`, 'land');
    if (!verdict.full) return;
    done = true;
    drawBeats();
    host.count(!missed);
    host.right(staff, `0.0.${index}`);
    host.finish({ staff, score: score(), bpm: 96, message: `Full. ${capital(beatsText(q.meter))}, no more and no less.` });
  }

  function takeBack(): void {
    if (done || !placed.pop()) return;
    effect('click');
    staff.setScore(score());
    drawBeats();
  }

  return {
    hint: () => {
      if (done) return;
      missed = true;
      // Whatever is there already may not lead anywhere, so start from the known answer.
      const answer = q.items.slice(q.from, q.to);
      const onTrack = placed.every((p, i) => answer[i]?.rest === p.rest && ticks(p.dur) === ticks((answer[i] as RhythmItem).dur));
      if (!onTrack) {
        placed.length = 0;
        staff.setScore(score());
        drawBeats();
      }
      const next = answer[placed.length] as RhythmItem;
      const button = buttons[q.tray.findIndex((t) => t.rest === next.rest && ticks(t.dur) === ticks(next.dur))];
      button?.classList.add('hinted');
      host.scope.after(1600, () => button?.classList.remove('hinted'));
      host.say(`A ${durationName(next.dur, next.rest ? 'rest' : 'note')} fits next.`, 'think');
    },
  };
}

/** Empty room, cut into legal values so that the bar keeps its true width. */
function gapEvents(length: number): ScoreEvent[] {
  const out: ScoreEvent[] = [];
  let left = length;
  for (const [size, value] of [
    [24, 'quarter'],
    [12, 'eighth'],
    [6, 'sixteenth'],
  ] as const) {
    while (left >= size) {
      out.push({ kind: 'space', dur: { value, dots: 0 } });
      left -= size;
    }
  }
  return out;
}
