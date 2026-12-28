import { effectsBus } from './engine.ts';

/** Small synthesised sounds, all of ink, paper and wood. Add one by adding a line to EFFECTS. */

type Effect = (ctx: AudioContext, bus: GainNode, at: number) => void;

function blip(
  ctx: AudioContext,
  bus: GainNode,
  at: number,
  from: number,
  to: number,
  length: number,
  level: number,
  type: OscillatorType = 'sine',
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.7);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(bus);
  osc.start(at);
  osc.stop(at + length + 0.02);
  osc.onended = () => gain.disconnect();
}

let noiseBuffer: AudioBuffer | null = null;

function noise(ctx: AudioContext, bus: GainNode, at: number, length: number, level: number, from: number, to: number): void {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, 11025, 22050);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + length * 0.25);
  gain.gain.linearRampToValueAtTime(0, at + length);
  source.connect(filter).connect(gain).connect(bus);
  source.start(at);
  source.stop(at + length);
  source.onended = () => gain.disconnect();
}

function bell(ctx: AudioContext, bus: GainNode, at: number, f: number, level: number): void {
  blip(ctx, bus, at, f, f, 0.9, level);
  blip(ctx, bus, at, f * 2.76, f * 2.76, 0.35, level * 0.3);
}

const EFFECTS = {
  /** A drop of ink landing. */
  drop: (c, b, t) => blip(c, b, t, 700, 1500, 0.09, 0.16),
  /** A dull knock on the desk. */
  knock: (c, b, t) => blip(c, b, t, 190, 90, 0.16, 0.4, 'triangle'),
  scratch: (c, b, t) => noise(c, b, t, 0.09, 0.22, 3200, 5200),
  page: (c, b, t) => noise(c, b, t, 0.28, 0.25, 900, 3600),
  click: (c, b, t) => blip(c, b, t, 1100, 900, 0.03, 0.12, 'triangle'),
  beatStrong: (c, b, t) => blip(c, b, t, 1700, 1500, 0.06, 0.5, 'triangle'),
  beat: (c, b, t) => blip(c, b, t, 1150, 1000, 0.05, 0.35, 'triangle'),
  star: (c, b, t) => bell(c, b, t, 1318.5, 0.2),
  streak: (c, b, t) => {
    bell(c, b, t, 1046.5, 0.12);
    bell(c, b, t + 0.07, 1568, 0.12);
  },
  fanfare: (c, b, t) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(c, b, t + i * 0.09, f, 0.2));
  },
} satisfies Record<string, Effect>;

export type EffectName = keyof typeof EFFECTS;

export function effect(name: EffectName, at?: number): void {
  const bus = effectsBus();
  if (!bus) return;
  const ctx = bus.context as AudioContext;
  EFFECTS[name](ctx, bus, Math.max(ctx.currentTime, at ?? 0));
}
