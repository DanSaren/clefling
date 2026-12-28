import { LETTERS, type Letter, type Pitch } from './pitch.ts';

/**
 * How note names are shown. The same seven notes have different names around
 * the world: Germany and the Nordic countries call B "H" (and B flat "B"), and
 * the Romance languages count from Do.
 */
export type NamingId = 'english' | 'german' | 'solfege';

export interface Naming {
  readonly id: NamingId;
  readonly label: string;
  readonly letters: readonly string[];
}

export const NAMINGS: Readonly<Record<NamingId, Naming>> = {
  english: { id: 'english', label: 'C D E F G A B', letters: LETTERS },
  german: { id: 'german', label: 'C D E F G A H', letters: ['C', 'D', 'E', 'F', 'G', 'A', 'H'] },
  solfege: { id: 'solfege', label: 'Do Re Mi Fa Sol La Si', letters: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'] },
};

const SIGNS: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };

let current: Naming = NAMINGS.english;

export function setNaming(id: NamingId): void {
  current = NAMINGS[id] ?? NAMINGS.english;
}

export function letterName(letter: Letter): string {
  return current.letters[letter] as string;
}

/** "F♯", or "B" for B flat in the German system. */
export function noteName(p: Pick<Pitch, 'letter' | 'alter'>): string {
  if (current.id === 'german' && p.letter === 6 && p.alter === -1) return 'B';
  if (current.id === 'german' && p.letter === 6 && p.alter === -2) return 'B♭';
  return letterName(p.letter) + SIGNS[p.alter];
}

export function noteNameWithOctave(p: Pitch): string {
  return noteName(p) + p.octave;
}

/** Which letter a key press means in the current naming, or null. */
export function letterFromKey(key: string): Letter | null {
  const upper = key.toUpperCase();
  if (current.id === 'german') {
    if (upper === 'H') return 6;
    if (upper === 'B') return null; // B flat there: ambiguous, so ask for a click instead
  }
  const index = (LETTERS as readonly string[]).indexOf(upper);
  return index < 0 ? null : (index as Letter);
}
