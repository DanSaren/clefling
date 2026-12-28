import { effect } from '../../audio/effects.ts';
import { h } from '../../core/dom.ts';
import type { Barline, Mark, Measure, Score } from '../../engraving/score.ts';
import { capital } from '../../exercises/common.ts';
import { BARLINE_OF, judgeMark, type MarkQuestion, type SignId, taskOf } from '../../exercises/mark.ts';
import { dur } from '../../theory/duration.ts';
import { signPicture } from '../components/art.ts';
import { StaffView } from '../components/staff-view.ts';
import { createTray } from '../components/tray.ts';
import type { ExerciseHost, ExerciseView } from './host.ts';

export function mountMark(q: MarkQuestion, host: ExerciseHost): ExerciseView {
  let written: { sign: SignId; index: number; ok: boolean } | null = null;
  let tries = 0;
  let zones: HTMLElement[] = [];

  const tray = createTray(
    'Signs',
    q.tray.map((sign) => ({ value: sign, label: capital(taskOf(sign).name), picture: signPicture(sign) })),
    { optional: true, numbers: true, onChange: () => effect('click') },
  );
  const staff = new StaffView({ score: score(), label: q.prompt, range: [-5, 12] }, host.scope);
  const layer = h('div', { class: 'zones' });
  host.sheet.append(h('div', { class: 'zoned' }, staff.el, layer));
  host.tools.append(tray.el);
  host.scope.on(window, 'keydown', (e) => {
    if (!written?.ok && !e.ctrlKey && !e.metaKey && !e.altKey) tray.key(e);
  });

  function score(): Score {
    const perBar = q.pitches.length / q.bars;
    const bars = Array.from(
      { length: q.bars },
      (_, b): Measure => ({
        events: q.pitches.slice(b * perBar, (b + 1) * perBar).map((p, i) => {
          const here = q.where === 'note' && written?.index === i;
          return {
            kind: 'note',
            pitches: [p],
            dur: dur(q.where === 'bar' ? 'half' : 'quarter'),
            marks: here ? [written?.sign as Mark] : undefined,
            tone: here ? (written?.ok ? 'good' : 'bad') : 'plain',
          };
        }),
        end: q.where === 'bar' ? (written?.index === b ? (BARLINE_OF[written.sign] as Barline) : 'single') : 'none',
      }),
    );
    return { staves: [{ clef: q.clef, measures: bars }], even: q.where === 'note' };
  }

  /** One button per note or barline, laid over the staff: easy to hit, and reachable with Tab. */
  function buildZones(): void {
    const count = q.where === 'bar' ? q.bars : q.pitches.length;
    zones = Array.from({ length: count }, (_, i) =>
      h('button', { type: 'button', class: 'zone', 'aria-label': `${q.where} ${i + 1}`, onclick: () => put(i) }),
    );
    layer.replaceChildren(...zones);
    position();
  }

  function position(): void {
    const frame = layer.getBoundingClientRect();
    if (!frame.width) return;
    const perBar = q.pitches.length / q.bars;
    zones.forEach((zone, i) => {
      const spot = staff.position(q.where === 'bar' ? `0.${i}.${perBar - 1}` : `0.0.${i}`);
      if (!spot) return;
      const next = q.where === 'bar' ? staff.position(`0.${i + 1}.0`) : null;
      const sameLine = next && Math.abs(next.y - spot.y) < 90 && next.x > spot.x;
      const x = q.where === 'bar' ? (sameLine ? (spot.x + next.x) / 2 : frame.right - 14) : spot.x;
      const width = q.where === 'bar' ? 64 : Math.min(76, frame.width / (zones.length + 1.6));
      zone.style.cssText = `left:${x - frame.left - width / 2}px;width:${width}px`;
    });
  }
  buildZones();
  const observer = new ResizeObserver(() => requestAnimationFrame(position));
  observer.observe(staff.el);
  host.scope.add(() => observer.disconnect());

  function put(index: number): void {
    if (written?.ok) return;
    const sign = tray.value();
    if (!sign) {
      host.say('Pick a sign from the tray first.', 'think');
      return;
    }
    const verdict = judgeMark(q, sign, index);
    written = { sign, index, ok: verdict.ok };
    if (++tries === 1) host.count(verdict.ok);
    staff.setScore(score());
    effect('scratch');
    const address = q.where === 'bar' ? `0.${index}.0` : `0.0.${index}`;
    if (verdict.ok) {
      layer.hidden = true;
      host.right(staff, address);
      host.finish({
        staff,
        score: score(),
        bpm: 96,
        order: q.sign === 'barRepeat' ? repeated(index, q.bars) : undefined,
        message: `${capital(taskOf(sign).name)}. Hear what it does.`,
      });
      return;
    }
    staff.flash(address, 'shake');
    host.wrong(verdict.message);
    host.scope.after(1300, () => {
      if (written?.ok) return;
      written = null;
      staff.setScore(score());
    });
  }

  return {
    hint: () => {
      if (written?.ok) return;
      if (tries === 0) host.count(false);
      tries = Math.max(1, tries);
      tray.select(q.sign);
      zones[q.index]?.classList.add('hinted');
      host.say(`It is the ${taskOf(q.sign).name}. Put it on the marked spot.`, 'think');
    },
  };
}

function repeated(end: number, bars: number): number[] {
  const all = Array.from({ length: bars }, (_, i) => i);
  return [...all.slice(0, end + 1), ...all];
}
