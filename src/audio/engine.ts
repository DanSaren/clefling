import { PIANO_RATE, renderPiano } from './piano.ts';

/**
 * Owns the audio context. It is created on the first sound, which always
 * follows a click or key press, as browsers require. Without audio support
 * every call quietly does nothing: the app stays fully usable.
 */

const CACHE_SIZE = 40; // about 5 MB of tones

let context: AudioContext | null = null;
let failed = false;
let music: GainNode;
let effects: GainNode;
let volumes = { music: 0.8, effects: 0.6 };
const tones = new Map<number, AudioBuffer>();

export function audio(): AudioContext | null {
  if (context || failed) return context;
  try {
    context = new AudioContext({ latencyHint: 'interactive' });
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.connect(context.destination);
    music = context.createGain();
    effects = context.createGain();
    music.connect(limiter);
    effects.connect(limiter);
    applyVolumes();
  } catch {
    failed = true;
  }
  return context;
}

/** Call from a user gesture; also wakes a context the system has put to sleep. */
export function wake(): void {
  const ctx = audio();
  if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
}

export function setVolumes(musicVolume: number, effectsVolume: number): void {
  volumes = { music: musicVolume, effects: effectsVolume };
  if (context) applyVolumes();
}

function applyVolumes(): void {
  // Ears hear loudness roughly by the square.
  music.gain.value = volumes.music ** 2;
  effects.gain.value = volumes.effects ** 2;
}

/** Where effects are played, or null when they are turned off. */
export function effectsBus(): GainNode | null {
  return volumes.effects > 0 && audio() ? effects : null;
}

/**
 * Seconds on the audio clock. Everything that has to stay with the music must
 * follow this and not the system clock: sound cards start late, and some run
 * several percent slow or fast. If the audio never starts moving, the system
 * clock takes over, so that exercises built on time work in silence too.
 */
export function startClock(): () => number {
  const ctx = volumes.music > 0 || volumes.effects > 0 ? audio() : null;
  const system = (): number => performance.now() / 1000;
  if (!ctx) return system;
  const from = ctx.currentTime;
  const began = system();
  let shift: number | null = null;
  return () => {
    if (shift !== null) return system() + shift;
    if (ctx.currentTime === from && system() - began > 1.5) {
      shift = from - system();
      return from;
    }
    return ctx.currentTime;
  };
}

/** How long a scheduled sound takes to reach the ear. */
export function outputLatency(): number {
  if (!context) return 0;
  return context.outputLatency || context.baseLatency || 0;
}

function tone(ctx: AudioContext, midiNumber: number): AudioBuffer {
  const cached = tones.get(midiNumber);
  if (cached) {
    tones.delete(midiNumber); // re-inserting keeps the map in order of use
    tones.set(midiNumber, cached);
    return cached;
  }
  const samples = renderPiano(midiNumber);
  const buffer = ctx.createBuffer(1, samples.length, PIANO_RATE);
  buffer.copyToChannel(samples, 0);
  tones.set(midiNumber, buffer);
  if (tones.size > CACHE_SIZE) tones.delete(tones.keys().next().value as number);
  return buffer;
}

export interface ToneOptions {
  /** Audio-clock time; now when left out. */
  readonly at?: number;
  /** Seconds until the key is released. */
  readonly length?: number;
  readonly velocity?: number;
}

/** Plays a note and returns a function that silences it. */
export function playNote(midiNumber: number, { at, length = 1.2, velocity = 0.8 }: ToneOptions = {}): () => void {
  const ctx = volumes.music > 0 ? audio() : null;
  if (!ctx) return () => {};
  const start = Math.max(ctx.currentTime, at ?? ctx.currentTime);
  const source = ctx.createBufferSource();
  source.buffer = tone(ctx, midiNumber);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(velocity * 0.7, start);
  gain.gain.setTargetAtTime(0, start + length, 0.07);
  source.connect(gain).connect(music);
  source.start(start);
  source.stop(start + length + 0.5);
  source.onended = () => gain.disconnect();
  return () => {
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    source.stop(ctx.currentTime + 0.2);
  };
}
