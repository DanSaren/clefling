import { h } from '../../core/dom.ts';
import type { Art } from '../../curriculum/glossary.ts';
import { GLYPHS, type GlyphName } from '../../engraving/glyphs.ts';
import { SP } from '../../engraving/metrics.ts';
import { drawNote, drawRest, type PlacedNote } from '../../engraving/note.ts';
import { Pen } from '../../engraving/pen.ts';
import type { Mark } from '../../engraving/score.ts';
import { noteEvent } from '../../engraving/score.ts';
import type { SignId } from '../../exercises/mark.ts';
import type { RhythmItem } from '../../exercises/rhythm.ts';
import { pitch } from '../../theory/pitch.ts';
import { staffPicture } from './staff-view.ts';

/** Small pictures of musical signs for buttons, quizzes and the Signs page. */

export function glyphPicture(name: GlyphName, space = 10, label = ''): HTMLElement {
  const [l, t, r, b] = GLYPHS[name].box;
  const pad = 1;
  const w = r - l + 2 * pad;
  const height = b - t + 2 * pad;
  const px = space / SP;
  return h('span', {
    class: 'glyph',
    html: `<svg ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} viewBox="${l - pad} ${t - pad} ${w} ${height}" width="${(w * px).toFixed(1)}" height="${(height * px).toFixed(1)}"><path d="${GLYPHS[name].d}"/></svg>`,
  });
}

export function artPicture(art: Art, label: string, space = 14): HTMLElement {
  if ('glyph' in art) return glyphPicture(art.glyph, space, label);
  if ('text' in art) return h('span', { class: 'art-word' }, art.text);
  return staffPicture(art.score, label, space);
}

/** A note or rest on its own, always drawn at the same scale so that sizes can be compared. */
export function valuePicture(item: RhythmItem, space = 9): HTMLElement {
  const pen = new Pen();
  if (item.rest) {
    // The line it hangs from or sits on is part of recognising a long rest.
    if (item.dur.value === 'whole') pen.rect(-3, SP - 0.65, 17, 1.3);
    if (item.dur.value === 'half') pen.rect(-3, 2 * SP - 0.65, 17, 1.3);
    drawRest(pen, item.dur, 0, 0);
  } else {
    const event = noteEvent(pitch(6, 4), item.dur);
    const note: PlacedNote = { event, steps: [1], x: 0, staffTop: 0, stem: 1 };
    drawNote(pen, note, [null]);
  }
  const px = space / SP;
  const [left, top, width, height] = [-5, -4, 32, 46];
  return h('span', {
    class: 'glyph',
    html: `<svg aria-hidden="true" viewBox="${left} ${top} ${width} ${height}" width="${width * px}" height="${height * px}">${pen}</svg>`,
  });
}

const SIGN_ART: Partial<Record<SignId, GlyphName>> = {
  staccato: 'articStaccatoAbove',
  tenuto: 'articTenutoAbove',
  accent: 'articAccentAbove',
  marcato: 'articMarcatoAbove',
  fermata: 'fermataAbove',
  trill: 'ornamentTrill',
  mordent: 'ornamentMordent',
  shortTrill: 'ornamentShortTrill',
  turn: 'ornamentTurn',
  pp: 'dynamicPP',
  p: 'dynamicPiano',
  mp: 'dynamicMP',
  mf: 'dynamicMF',
  f: 'dynamicForte',
  ff: 'dynamicFF',
  sfz: 'dynamicSforzato',
  fp: 'dynamicFortePiano',
  breath: 'breathMarkComma',
  pedal: 'keyboardPedalPed',
};

export function signPicture(sign: SignId): HTMLElement {
  const glyph = SIGN_ART[sign];
  if (glyph) {
    const loud = (sign as Mark) in { pp: 1, p: 1, mp: 1, mf: 1, f: 1, ff: 1, sfz: 1, fp: 1 };
    return glyphPicture(glyph, sign === 'staccato' ? 18 : loud ? 13 : 14);
  }
  const end = { barDouble: 'double', barFinal: 'final', barRepeat: 'repeat' }[sign as 'barDouble'];
  const bar = { staves: [{ clef: 'treble', hideClef: true, measures: [{ events: [], end }] }] } as const;
  return staffPicture(bar as never, '', 9);
}
