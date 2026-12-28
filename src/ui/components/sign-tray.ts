import { ACCIDENTAL_GLYPH } from '../../engraving/note.ts';
import type { Alter } from '../../theory/pitch.ts';
import { glyphPicture } from './art.ts';
import { createTray, type Tray, type TrayItem } from './tray.ts';

const ITEMS: readonly Omit<TrayItem<Alter>, 'picture'>[] = [
  { value: 1, label: 'Sharp', keys: ['#', '+'] },
  { value: -1, label: 'Flat', keys: ['b', '-'] },
  { value: 0, label: 'Natural', keys: ['n'] },
];

export function accidentalTray(options: { natural?: boolean; optional?: boolean; onChange?: () => void }): Tray<Alter> {
  const items = ITEMS.filter((i) => i.value !== 0 || options.natural).map((i) => ({
    ...i,
    picture: glyphPicture(ACCIDENTAL_GLYPH[i.value], 11),
  }));
  return createTray('Accidentals', items, options);
}
