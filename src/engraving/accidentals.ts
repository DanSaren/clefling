import { type Fifths, keyAlter } from '../theory/key.ts';
import { type Alter, diatonic, type Pitch } from '../theory/pitch.ts';

/**
 * Remembers which accidentals are in force. An accidental counts for its own
 * line or space until the bar ends; before that, the key signature decides.
 */
export class AccidentalState {
  private readonly bar = new Map<number, Alter>();

  private readonly key: Fifths;

  constructor(key: Fifths) {
    this.key = key;
  }

  /** What a note without any accidental sounds as here. */
  inForce(p: Pitch): Alter {
    return this.bar.get(diatonic(p)) ?? keyAlter(this.key, p.letter);
  }

  /** The sign that has to be printed, or null when none is needed. */
  signFor(p: Pitch): Alter | null {
    return this.inForce(p) === p.alter ? null : p.alter;
  }

  note(p: Pitch): void {
    this.bar.set(diatonic(p), p.alter);
  }

  newBar(): void {
    this.bar.clear();
  }
}
