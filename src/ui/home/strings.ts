import { Howler } from 'howler';
import { pluck, RATE, type Sound } from '../../game/music/synth.ts';
import type { Touch } from '../../game/life/flat/guitar.ts';

const LOUD = 0.32;
const notes = new Map<string, AudioBuffer>();

function buffer(context: AudioContext, name: string, make: () => Sound): AudioBuffer {
  const known = notes.get(name);
  if (known) return known;
  const samples = make();
  const made = context.createBuffer(1, samples.length, RATE);
  made.getChannelData(0).set(samples);
  notes.set(name, made);
  return made;
}

/** A clean note rings, a dull one is a finger in the wrong place, and both ring longer the better he gets. */
export function strike(hz: number, touch: Touch, tier: number, muted: boolean): void {
  const context = Howler.ctx;
  if (muted || !context) return;
  const clean = touch === 'clean';
  const seconds = clean ? 1 + tier * 0.35 : 0.16;
  const pitch = clean ? hz : hz * 0.985;
  const source = context.createBufferSource();
  source.buffer = buffer(context, [touch, tier, hz].join(), () => pluck(seconds, pitch, { damping: clean ? 0.99 + tier * 0.0025 : 0.93, bright: clean ? 0.42 + tier * 0.03 : 0.8 }));
  const volume = context.createGain();
  volume.gain.value = clean ? LOUD : LOUD * 0.6;
  source.connect(volume).connect(context.destination);
  source.start();
}
