import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderPiano } from '../src/audio/piano.ts';
import { perform } from '../src/audio/player.ts';
import { beamGroups } from '../src/engraving/beams.ts';
import { layoutScore } from '../src/engraving/layout.ts';
import { music } from '../src/engraving/notation.ts';
import { accidentalColumns, displacedHeads, stemDirection } from '../src/engraving/note.ts';
import type { NoteEvent, Score } from '../src/engraving/score.ts';
import { meter } from '../src/theory/meter.ts';

const score = (text: string, extra: Partial<Score> = {}): Score => ({ staves: [{ clef: 'treble', measures: music(text) }], ...extra });
const groups = (text: string, m: string, start = 0) => beamGroups(music(text)[0]?.events ?? [], meter(m), start);

test('stems follow the note farthest from the middle line', () => {
  assert.equal(stemDirection([3]), 1);
  assert.equal(stemDirection([4]), -1);
  assert.equal(stemDirection([0, 9]), -1);
  assert.equal(stemDirection([-2, 5]), 1);
});

test('beams show the beat', () => {
  assert.deepEqual(groups('C4:e C4 C4 C4 C4 C4 C4 C4', '4/4'), [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
  ]);
  assert.deepEqual(groups('C4:e C4 C4 C4 C4 C4', '6/8'), [
    [0, 1, 2],
    [3, 4, 5],
  ]);
  assert.deepEqual(groups('C4:e C4 C4 C4 C4 C4', '3/4'), [[0, 1, 2, 3, 4, 5]]);
  assert.deepEqual(groups('C4:e. C4:s C4:e C4 C4:h', '4/4'), [
    [0, 1],
    [2, 3],
  ]);
  assert.deepEqual(groups('C4:q. C4:e C4:h', '4/4'), []);
  assert.deepEqual(groups('C4:e r:e C4:e C4:e', '2/4'), [[2, 3]]);
  assert.deepEqual(groups('C4:s C4', '3/8', 24), [[0, 1]]);
});

test('seconds in a chord sit on both sides of the stem, accidentals do not collide', () => {
  assert.deepEqual(displacedHeads([0, 1], 1), [false, true]);
  assert.deepEqual(displacedHeads([0, 1], -1), [true, false]);
  assert.deepEqual(displacedHeads([0, 2, 4], 1), [false, false, false]);
  assert.deepEqual(accidentalColumns([0, 6]), [0, 0]);
  assert.deepEqual(accidentalColumns([0, 2]), [1, 0]);
});

const count = (markup: string, needle: string) => markup.split(needle).length - 1;

test('accidentals are printed once per bar and cancelled by naturals', async () => {
  const { GLYPHS } = await import('../src/engraving/glyphs.ts');
  const { markup } = layoutScore(score('F#4:q F#4 F4 F#5 | F#4:w'), { width: 900 });
  assert.equal(count(markup, GLYPHS.accidentalSharp.d), 3); // first F#4, F#5 in its own octave, and the new bar
  assert.equal(count(markup, GLYPHS.accidentalNatural.d), 1);
  const inKey = layoutScore(score('F#4:q F#4 F4:h', { key: 1 }), { width: 900 }).markup;
  assert.equal(count(inKey, GLYPHS.accidentalSharp.d), 1); // the signature itself
  assert.equal(count(inKey, GLYPHS.accidentalNatural.d), 1);
});

test('long scores break into systems, and every event keeps its place inside the page', () => {
  const long = score(Array.from({ length: 12 }, () => 'C4:q D4 E4 F4').join(' | '), { meter: meter('4/4') });
  const wide = layoutScore(long, { width: 1200 });
  const narrow = layoutScore(long, { width: 340 });
  assert.ok(narrow.systems.length > wide.systems.length);
  for (const l of [wide, narrow]) {
    assert.equal(l.events.length, 48);
    for (const e of l.events) assert.ok(e.x >= 0 && e.x < l.width, `x ${e.x}`);
    l.events.slice(1).forEach((e, i) => assert.ok(e.system > (l.events[i]?.system ?? 0) || e.x > (l.events[i]?.x ?? 0)));
    assert.ok(!l.markup.includes('NaN') && !l.markup.includes('undefined'));
  }
});

test('playback: ties, staccato, dynamics and repeats', () => {
  const tied = perform(score('G4:h~ G4:h | A4:w'), 60);
  assert.equal(tied.notes.length, 2);
  assert.ok((tied.notes[0]?.length ?? 0) > 3.9);
  const short = perform(score('G4:q(staccato) G4:q'), 60);
  assert.ok((short.notes[0]?.length ?? 1) < (short.notes[1]?.length ?? 0) / 2);
  const louder = perform(score('C4:q(p,crescStart) D4 E4 F4(f,hairpinEnd)'), 60).notes.map((n) => n.velocity);
  assert.deepEqual(
    louder,
    [...louder].sort((a, b) => a - b),
  );
  assert.equal(perform(score('C4:w | D4:w'), 60, [0, 1, 0, 1]).length, 16);
  const chordNote = music('C4+E4+G4:q')[0]?.events[0] as NoteEvent;
  assert.equal(chordNote.pitches.length, 3);
});

test('piano tones are clean: right pitch, full scale, silent ends', () => {
  for (const key of [36, 60, 69, 84]) {
    const rate = 22050;
    const tone = renderPiano(key, rate);
    let peak = 0;
    for (const v of tone) {
      assert.ok(Number.isFinite(v));
      peak = Math.max(peak, Math.abs(v));
    }
    assert.ok(peak > 0.7 && peak <= 1);
    assert.ok(Math.abs(tone[0] as number) < 0.01 && Math.abs(tone.at(-1) as number) < 0.01);
    // Autocorrelation at the expected period beats the one a half step away.
    const f = 440 * 2 ** ((key - 69) / 12);
    const match = (freq: number): number => {
      const lag = rate / freq;
      let sum = 0;
      for (let i = 2000; i < 6000; i++) {
        const at = i + lag * 4;
        const whole = Math.floor(at);
        sum += (tone[i] as number) * ((tone[whole] as number) * (1 - at + whole) + (tone[whole + 1] as number) * (at - whole));
      }
      return sum;
    };
    assert.ok(match(f) > match(f * 1.0595) && match(f) > match(f / 1.0595), `key ${key}`);
  }
});

test('hairpins and ties go on in the next system', () => {
  const long = score('C4:q(crescStart) D4 E4 F4 | G4:q A4 B4 C5~ | C5:q B4 A4 G4(hairpinEnd)', { meter: meter('4/4') });
  const one = layoutScore(long, { width: 900 });
  const three = layoutScore(long, { width: 230 });
  assert.equal(one.systems.length, 1);
  assert.equal(three.systems.length, 3);
  assert.equal(count(one.markup, 'class="hairpin"'), 1);
  assert.equal(count(three.markup, 'class="hairpin"'), 3);
  assert.equal(count(three.markup, 'class="tie"'), 2);
});

test('ornaments use the neighbouring notes of the key', () => {
  const midis = (text: string, key = 0) => [...new Set(perform(score(text, { key }), 60).notes.map((n) => n.midi))].sort();
  assert.deepEqual(midis('B4:h(trill)'), [71, 72]); // B and C
  assert.deepEqual(midis('B4:h(trill)', 2), [71, 73]); // B and C sharp in D major
  assert.deepEqual(midis('C5:h(mordent)'), [71, 72]);
  assert.deepEqual(midis('G4:h(turn)'), [65, 67, 69]);
});
