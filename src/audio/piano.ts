import { frequency } from '../theory/pitch.ts';

export const PIANO_RATE = 22050;

/**
 * Renders one piano-like tone. Each partial is a decaying resonator that costs
 * two multiplications per sample, so a tone takes a few milliseconds to make
 * and nothing but a buffer to play.
 */
export function renderPiano(midiNumber: number, rate = PIANO_RATE): Float32Array<ArrayBuffer> {
  const f0 = frequency(midiNumber);
  // Low strings ring longer than high ones.
  const ring = Math.max(0.5, Math.min(2.6, 1.9 * (261.6 / f0) ** 0.45));
  const length = Math.ceil(rate * Math.min(3.2, ring * 1.6 + 0.3));
  const out = new Float32Array(length);

  const stiffness = 0.0004; // real strings are slightly sharp in their upper partials
  for (let n = 1; n <= 14; n++) {
    const f = n * f0 * Math.sqrt(1 + stiffness * n * n);
    if (f > rate * 0.42) break;
    // The hammer strikes an eighth of the way along the string and mutes the partials that rest there.
    const strike = Math.abs(Math.sin((n * Math.PI) / 8.3));
    const level = (strike * Math.exp(-0.18 * n)) / n ** 0.85;
    const decay = ring / (1 + 0.32 * (n - 1));
    addPartial(out, f, level, decay * 0.35, rate);
    addPartial(out, f * 1.0007, level * 0.55, decay, rate);
  }

  // A trace of felt on string.
  let noise = 0;
  let seed = midiNumber * 7919;
  const thump = Math.floor(rate * 0.018);
  for (let i = 0; i < thump; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    noise += (seed / 0x3fffffff - 1 - noise) * 0.12;
    out[i] = (out[i] as number) + noise * 0.25 * (1 - i / thump);
  }

  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const attack = Math.floor(rate * 0.003);
  const fade = Math.floor(rate * 0.08);
  for (let i = 0; i < length; i++) {
    const shape = Math.min(1, i / attack, (length - 1 - i) / fade);
    out[i] = ((out[i] as number) / peak) * shape;
  }
  return out;
}

function addPartial(out: Float32Array, f: number, level: number, decay: number, rate: number): void {
  const w = (2 * Math.PI * f) / rate;
  const r = Math.exp(-1 / (decay * rate));
  const a = 2 * r * Math.cos(w);
  const b = -r * r;
  let y2 = 0;
  let y1 = level * Math.sin(w);
  for (let i = 1; i < out.length; i++) {
    out[i] = (out[i] as number) + y1;
    const y = a * y1 + b * y2;
    y2 = y1;
    y1 = y;
  }
}
