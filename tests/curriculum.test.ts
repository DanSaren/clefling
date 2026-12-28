import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRng } from '../src/core/rng.ts';
import { SIGNS } from '../src/curriculum/glossary.ts';
import { CHAPTERS, LESSONS } from '../src/curriculum/index.ts';
import { SONGS, songMeasures, songScore } from '../src/curriculum/songs.ts';
import { layoutScore } from '../src/engraving/layout.ts';
import type { MakeContext } from '../src/exercises/common.ts';
import { judgeFill } from '../src/exercises/fill.ts';
import { makeQuestion, type Question } from '../src/exercises/index.ts';
import { judgeKeysig } from '../src/exercises/keysig.ts';
import { judgeMark } from '../src/exercises/mark.ts';
import { judgePlace } from '../src/exercises/place.ts';
import { rhythmTicks } from '../src/exercises/rhythm.ts';
import { judgeStack } from '../src/exercises/stack.ts';
import { judgeTaps } from '../src/exercises/tap.ts';
import { type ClefId, stepOf } from '../src/theory/clef.ts';
import { ticks } from '../src/theory/duration.ts';
import { keyAlter } from '../src/theory/key.ts';
import { measureTicks, meter } from '../src/theory/meter.ts';
import type { Pitch } from '../src/theory/pitch.ts';

const context = (seed: number, level: number): MakeContext => ({ rng: createRng(seed), level, need: () => 1 });

/** Solves a question the way a perfect learner would; throws when that is impossible. */
function solve(question: Question): void {
  switch (question.view) {
    case 'place': {
      const { q } = question;
      const tasks = q.measures.flat().filter((t) => !t.given);
      assert.ok(tasks.length > 0, 'nothing to do');
      for (const bar of q.measures) {
        const earlier: Pitch[] = [];
        for (const t of bar) {
          const step = stepOf(t.pitch, q.clefs[t.staff] as ClefId);
          if (!t.given && t.kind === 'note') assert.ok(step >= q.range[0] && step <= q.range[1], 'note out of reach');
          const sign =
            keyAlter(q.key, t.pitch.letter) === t.pitch.alter &&
            !earlier.some((e) => e.letter === t.pitch.letter && e.alter !== t.pitch.alter)
              ? null
              : t.pitch.alter;
          if (sign) assert.ok(q.accidentals, 'needs a sign the palette lacks');
          if (q.values.length) assert.ok(q.values.some((v) => v.value === t.dur.value && v.dots === t.dur.dots));
          const verdict = judgePlace(q, t, { kind: t.kind, staff: t.staff, step, sign, dur: t.dur }, earlier);
          assert.ok(verdict.ok, `${JSON.stringify(t.pitch)}: ${verdict.message}`);
          if (t.kind === 'note') earlier.push(t.pitch);
          const wrong = judgePlace(q, t, { kind: 'note', staff: t.staff, step: step + 1, sign: null, dur: t.dur }, []);
          assert.ok(!wrong.ok && wrong.message);
        }
      }
      break;
    }
    case 'read':
      if (/lasts/.test(question.q.prompt))
        assert.equal(question.q.notes.filter((n) => n.alter !== 0 && n.letter === question.q.notes[0]?.letter).length, 2);
      assert.ok(question.q.notes.length >= 3);
      break;
    case 'fill': {
      const { q } = question;
      const missing = q.items.slice(q.from, q.to);
      assert.equal(rhythmTicks(q.items), measureTicks(q.meter));
      missing.forEach((item, i) => {
        assert.ok(
          q.tray.some((t) => t.rest === item.rest && ticks(t.dur) === ticks(item.dur)),
          'sign missing from the tray',
        );
        const v = judgeFill(q, missing.slice(0, i), item);
        assert.ok(v.ok && v.full === (i === missing.length - 1), v.message);
      });
      break;
    }
    case 'tap': {
      const { q } = question;
      for (const m of q.measures) assert.equal(rhythmTicks(m), measureTicks(q.meter));
      const late = judgeTaps(
        q.onsets,
        q.onsets.map((o) => o + 0.09),
      );
      assert.ok(late.grades.every((g) => g === 'good') && late.extra === 0, 'steady delay must not matter');
      break;
    }
    case 'mark':
      assert.ok(question.q.tray.includes(question.q.sign) && new Set(question.q.tray).size === question.q.tray.length);
      assert.ok(judgeMark(question.q, question.q.sign, question.q.index).ok);
      break;
    case 'choice': {
      const { q } = question;
      assert.equal(q.options.filter((o) => o.id === q.answer).length, 1);
      assert.equal(new Set(q.options.map((o) => o.id)).size, q.options.length);
      const labels = q.options.map((o) => o.label).filter(Boolean);
      assert.equal(new Set(labels).size, labels.length, `two equal answers: ${labels}`);
      assert.ok(q.options.length >= 3, 'too few options');
      break;
    }
    case 'keysig':
      question.q.steps.forEach((s, i) => assert.ok(judgeKeysig(question.q, i, s, question.q.alter).ok));
      break;
    case 'stack': {
      const { q } = question;
      for (const p of q.notes.slice(1)) assert.ok(judgeStack(q, [q.notes[0] as Pitch], stepOf(p, q.clef), p.alter || null).ok);
      break;
    }
  }
}

for (const chapter of CHAPTERS) {
  test(`every question in "${chapter.title}" is valid and can be solved`, () => {
    for (const lesson of chapter.lessons) {
      assert.ok(lesson.cards.length > 0 && lesson.rounds.length > 0);
      lesson.rounds.forEach((round, i) => {
        for (let seed = 1; seed <= 40; seed++) {
          const question = makeQuestion(round, context(seed * 31 + i, i / Math.max(1, lesson.rounds.length - 1)));
          try {
            solve(question);
          } catch (error) {
            throw new Error(`${lesson.id}, round ${i}, seed ${seed}: ${(error as Error).message}`);
          }
        }
      });
      for (const card of lesson.cards) if (card.score) assert.ok(!layoutScore(card.score, { width: 400 }).markup.includes('NaN'));
    }
  });
}

test('lesson and sign ids are unique', () => {
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  assert.equal(new Set(SIGNS.map((s) => s.id)).size, SIGNS.length);
});

test('every bar of every song and example adds up', () => {
  for (const song of SONGS) {
    const full = measureTicks(meter(song.meter));
    const bars = songMeasures(song).map((m) => m.events.reduce((sum, e) => sum + ticks(e.dur), 0));
    if (song.pickup) {
      const last = bars.pop() as number;
      assert.equal((bars.shift() as number) + last, full, `${song.id}: pickup and last bar`);
    }
    assert.ok(
      bars.every((b) => b === full),
      `${song.id}: ${bars}`,
    );
    assert.ok(layoutScore(songScore(song), { width: 600 }).systems.length > 0);
  }
  for (const s of SIGNS) {
    const example = s.example?.score;
    if (!example?.meter) continue;
    const full = measureTicks(example.meter);
    for (const m of example.staves[0]?.measures ?? [])
      assert.equal(
        m.events.reduce((sum, e) => sum + ticks(e.dur), 0),
        full,
        s.id,
      );
  }
  for (const lesson of LESSONS) {
    for (const { score, title } of lesson.cards) {
      if (!score?.meter) continue;
      for (const m of score.staves[0]?.measures ?? [])
        assert.equal(
          m.events.reduce((sum, e) => sum + ticks(e.dur), 0),
          measureTicks(score.meter),
          `${lesson.id}: ${title}`,
        );
    }
  }
});

test('tapping: early, late, missed and extra taps are told apart', () => {
  const onsets = [0, 1, 2, 3, 4];
  const r = judgeTaps(onsets, [0, 1, 2.18, 3, 3.5]);
  assert.deepEqual(r.grades, ['good', 'good', 'late', 'good', 'missed']);
  assert.equal(r.extra, 1);
  assert.deepEqual(judgeTaps(onsets, []).grades, Array(5).fill('missed'));
});
