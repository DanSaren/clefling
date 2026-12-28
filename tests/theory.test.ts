import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chord } from '../src/theory/chord.ts';
import { CLEFS, type ClefId, describeStep, pitchAt, stepOf } from '../src/theory/clef.ts';
import { dur, ticks } from '../src/theory/duration.ts';
import { interval, semitones, transpose } from '../src/theory/interval.ts';
import { FLAT_ORDER, keyAlter, keyText, SHARP_ORDER, scale, tonic } from '../src/theory/key.ts';
import { beatTicks, isCompound, measureTicks, meter } from '../src/theory/meter.ts';
import { letterFromKey, noteName, setNaming } from '../src/theory/naming.ts';
import { frequency, midi, parsePitch, pitchId } from '../src/theory/pitch.ts';

const p = parsePitch;

test('pitches map to MIDI and frequency', () => {
  assert.equal(midi(p('C4')), 60);
  assert.equal(midi(p('A4')), 69);
  assert.equal(midi(p('B3')), 59);
  assert.equal(midi(p('Cb4')), 59);
  assert.equal(midi(p('B#3')), 60);
  assert.equal(frequency(69), 440);
  for (const id of ['C4', 'F#5', 'Bb2', 'F##4', 'Bbb4']) assert.equal(pitchId(p(id)), id);
});

test('clefs place their landmark notes', () => {
  assert.equal(stepOf(p('E4'), 'treble'), 0);
  assert.equal(stepOf(p('G4'), 'treble'), 2);
  assert.equal(stepOf(p('F5'), 'treble'), 8);
  assert.equal(stepOf(p('C4'), 'treble'), -2);
  assert.equal(stepOf(p('G2'), 'bass'), 0);
  assert.equal(stepOf(p('F3'), 'bass'), 6);
  assert.equal(stepOf(p('A3'), 'bass'), 8);
  assert.equal(stepOf(p('C4'), 'bass'), 10);
  assert.equal(stepOf(p('C4'), 'alto'), 4);
  assert.equal(stepOf(p('C4'), 'tenor'), 6);
});

test('key signature steps carry the right letters in every clef', () => {
  for (const id of Object.keys(CLEFS) as ClefId[]) {
    assert.deepEqual(
      CLEFS[id].sharpSteps.map((s) => pitchAt(s, id).letter),
      SHARP_ORDER,
    );
    assert.deepEqual(
      CLEFS[id].flatSteps.map((s) => pitchAt(s, id).letter),
      FLAT_ORDER,
    );
    // Signatures stay on the staff, apart from the treble G sharp and bass F flat just outside.
    for (const s of [...CLEFS[id].sharpSteps, ...CLEFS[id].flatSteps]) assert.ok(s >= -1 && s <= 9);
  }
});

test('circle of fifths', () => {
  const major = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].map((k) => keyText(tonic(k)));
  assert.deepEqual(major, ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#']);
  const minor = [-7, -3, -1, 0, 1, 2, 3, 7].map((k) => keyText(tonic(k, 'minor')));
  assert.deepEqual(minor, ['Ab', 'C', 'D', 'A', 'E', 'B', 'F#', 'A#']);
  assert.equal(keyAlter(2, 3), 1);
  assert.equal(keyAlter(-1, 3), 0);
});

test('every major scale follows whole whole half whole whole whole half', () => {
  for (let k = -7; k <= 7; k++) {
    const notes = scale(k, 'major', 4).map(midi);
    assert.deepEqual(
      notes.slice(1).map((n, i) => n - (notes[i] as number)),
      [2, 2, 1, 2, 2, 2, 1],
    );
    const minor = scale(k, 'minor', 4).map(midi);
    assert.deepEqual(
      minor.slice(1).map((n, i) => n - (minor[i] as number)),
      [2, 1, 2, 2, 1, 2, 2],
    );
  }
});

test('intervals and chords are spelled correctly', () => {
  assert.equal(pitchId(transpose(p('C4'), interval('m3'))), 'Eb4');
  assert.equal(pitchId(transpose(p('B4'), interval('P5'))), 'F#5');
  assert.equal(pitchId(transpose(p('F4'), interval('P4'))), 'Bb4');
  assert.equal(pitchId(transpose(p('F4'), interval('A4'))), 'B4');
  assert.equal(pitchId(transpose(p('C5'), interval('M2'), -1)), 'Bb4');
  assert.equal(semitones(interval('d5')), 6);
  assert.equal(semitones(interval('d7')), 9);
  assert.throws(() => interval('M5'));
  assert.throws(() => interval('P3'));
  const ids = (n: ReturnType<typeof chord>) => n.map(pitchId).join(' ');
  assert.equal(ids(chord(p('D4'), 'major')), 'D4 F#4 A4');
  assert.equal(ids(chord(p('B3'), 'dim')), 'B3 D4 F4');
  assert.equal(ids(chord(p('C4'), 'aug')), 'C4 E4 G#4');
  assert.equal(ids(chord(p('G4'), 'dom7')), 'G4 B4 D5 F5');
  assert.equal(ids(chord(p('C4'), 'major', 2)), 'G4 C5 E5');
});

test('note values and meters', () => {
  assert.equal(ticks(dur('half', 1)), 72);
  assert.equal(measureTicks(meter('4/4')), ticks(dur('whole')));
  assert.equal(measureTicks(meter('6/8')), measureTicks(meter('3/4')));
  assert.equal(measureTicks(meter('C|')), 96);
  assert.ok(isCompound(meter('6/8')) && !isCompound(meter('3/4')) && !isCompound(meter('3/8')));
  assert.equal(beatTicks(meter('6/8')), ticks(dur('quarter', 1)));
});

test('describes positions in plain words', () => {
  assert.equal(describeStep(0), '1st line');
  assert.equal(describeStep(3), '2nd space');
  assert.equal(describeStep(-1), 'space just below the staff');
  assert.equal(describeStep(-2), '1st ledger line below');
  assert.equal(describeStep(12), '2nd ledger line above');
  assert.equal(describeStep(-3), 'space below the 1st ledger line below');
});

test('German and solfège names', () => {
  setNaming('german');
  assert.equal(noteName(p('B4')), 'H');
  assert.equal(noteName(p('Bb4')), 'B');
  assert.equal(letterFromKey('h'), 6);
  assert.equal(letterFromKey('b'), null);
  setNaming('solfege');
  assert.equal(noteName(p('F#4')), 'Fa♯');
  setNaming('english');
  assert.equal(noteName(p('Bb4')), 'B♭');
  assert.equal(letterFromKey('h'), null);
});
