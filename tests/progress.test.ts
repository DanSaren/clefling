import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentStreak, dayBefore, need, restore, starsFor, withLesson, withNote, withPractice } from '../src/progress/rules.ts';
import { EMPTY_SAVE } from '../src/progress/types.ts';

test('stars', () => {
  assert.deepEqual([1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5].map(starsFor), [3, 3, 2, 2, 1, 1, 0]);
  const save = withLesson(withLesson(EMPTY_SAVE, 'a', 1), 'a', 0.5);
  assert.deepEqual(save.lessons.a, { stars: 3, best: 1, plays: 2 });
});

test('streaks grow by day and break after a missed one', () => {
  let save = withPractice(EMPTY_SAVE, '2026-02-28');
  save = withPractice(save, '2026-02-28');
  save = withPractice(save, '2026-03-01');
  assert.equal(save.streak.days, 2);
  assert.equal(currentStreak(save, '2026-03-02'), 2);
  assert.equal(currentStreak(save, '2026-03-03'), 0);
  save = withPractice(save, '2026-03-05');
  assert.deepEqual(save.streak, { last: '2026-03-05', days: 1, best: 2 });
  assert.equal(dayBefore('2027-01-01'), '2026-12-31');
});

test('missed notes come back more often than known ones', () => {
  let good = EMPTY_SAVE;
  let bad = EMPTY_SAVE;
  for (let i = 0; i < 6; i++) {
    good = withNote(good, 'treble:4', true);
    bad = withNote(bad, 'treble:4', false);
  }
  assert.ok(need(good, 'treble:4') < need(EMPTY_SAVE, 'treble:4'));
  assert.ok(need(bad, 'treble:4') > need(EMPTY_SAVE, 'treble:4'));
});

test('damaged saves never break the app', () => {
  for (const data of [null, 3, 'x', {}, { version: 2 }, { version: 1, lessons: null, streak: 5, placed: 'x' }]) {
    const save = restore(data);
    assert.equal(typeof save.placed, 'number');
    assert.deepEqual(Object.keys(save.settings), Object.keys(EMPTY_SAVE.settings));
  }
});
