import { filter, mix, modes, noise, paint, pluck, shape, strike, tone, type Sound } from './synth.ts';

/** Each draws one note at a pitch in hertz, held for some seconds. */
type Player = (hz: number, seconds: number) => Sound;

const held = (sound: Sound, seconds: number, rise: number, release: number): Sound =>
  shape(sound, (t) => Math.min(1, t / rise) * Math.min(1, Math.max(0, seconds - t) / release));

const click = (low: number, high: number, fall: number): Sound => strike(filter(filter(noise(0.06), 'high', low), 'low', high), fall, 0.001);

const flute: Player = (hz, seconds) => {
  const pitch = (t: number): number => hz * (1 - 0.035 * Math.exp(-t * 16)) * (1 + 0.006 * Math.min(1, t * 1.6) * Math.sin(t * 33));
  const breath = filter(noise(seconds), 'band', hz * 2, 2.5);
  return held(mix(seconds, [[0, tone(seconds, pitch, [1, 0.3, 0.13, 0.04]), 0.75], [0, breath, 0.22]]), seconds, 0.07, 0.14);
};

const harmonium: Player = (hz, seconds) => {
  const reed = [1, 0.75, 0.5, 0.42, 0.28, 0.2, 0.12];
  const pair = mix(seconds, [[0, tone(seconds, hz, reed), 0.3], [0, tone(seconds, hz * 1.004, reed), 0.3]]);
  return held(filter(pair, 'low', 2500), seconds, 0.035, 0.07);
};

const santoor: Player = (hz) => mix(1.7, [
  [0, pluck(1.7, hz, { damping: 0.9965, bright: 0.75 }), 0.5], [0, pluck(1.7, hz * 1.003, { damping: 0.996, bright: 0.7 }), 0.45], [0, click(1500, 6000, 0.005), 0.3]]);

const sitar: Player = (hz) => {
  const string = pluck(1.9, hz, { damping: 0.998, bright: 0.62 });
  // The flat bridge keeps feeding high overtones into the note as it dies away.
  const bridge = filter(string.map((value) => Math.tanh(value * 4)), 'band', (t) => 1700 + 1500 * Math.exp(-t * 3), 1.4);
  return shape(mix(1.9, [[0, string, 0.6], [0, bridge, 0.42]]), (t) => Math.min(1, (1.9 - t) * 4));
};

const tanpura: Player = (hz) => {
  const string = pluck(4.2, hz, { damping: 0.9993, bright: 0.55 });
  const shimmer = filter(string, 'band', (t) => hz * (5 + 7 * Math.abs(Math.sin(t * 1.5))), 3);
  return shape(mix(4.2, [[0, filter(string, 'low', 1300), 0.55], [0, shimmer, 1.2]]), (t) => Math.min(1, t * 25) * Math.min(1, (4.2 - t) * 0.9));
};

const na: Player = (hz) => mix(0.45, [[0, modes(0.45, [[hz, 0.35, 0.1], [hz * 2, 1, 0.1], [hz * 3.02, 0.55, 0.06], [hz * 4.03, 0.25, 0.035]]), 0.7], [0, click(1200, 6000, 0.004), 0.7]]);
const tin: Player = (hz) => mix(0.35, [[0, modes(0.35, [[hz * 1.5, 0.8, 0.06], [hz * 2.5, 0.5, 0.05], [hz * 3.6, 0.2, 0.03]]), 0.5], [0, click(700, 3500, 0.006), 0.6]]);
const ge: Player = () => mix(0.6, [[0, strike(tone(0.6, (t) => 74 + 50 * Math.exp(-t * 28) + 16 * Math.min(1, t * 5), [1, 0.2]), 0.17), 1], [0, click(80, 900, 0.008), 0.4]]);
const dha: Player = (hz, seconds) => mix(0.6, [[0, na(hz, seconds), 0.65], [0, ge(hz, seconds), 0.8]]);

const dhol: Player = () => mix(0.5, [[0, strike(tone(0.5, (t) => 66 + 74 * Math.exp(-t * 34), [1, 0.3]), 0.13), 1.1], [0, click(60, 1400, 0.012), 0.8]]);
const tilli: Player = () => mix(0.16, [[0, modes(0.16, [[420, 0.7, 0.025], [760, 0.5, 0.018]]), 0.7], [0, click(1400, 7500, 0.007), 0.9]]);
const clap: Player = () => mix(0.2, [0, 0.011, 0.023].map((at): [number, Sound, number] => [at, strike(filter(noise(0.16), 'band', 1500, 1.1), at ? 0.045 : 0.008, 0.001), 0.9]));

const tumbi: Player = (hz) => shape(filter(pluck(0.5, hz, { damping: 0.985, bright: 0.85 }), 'band', 1900, 0.7), (t) => 1.7 * Math.min(1, (0.5 - t) * 10));
const bass: Player = (hz, seconds) => held(filter(tone(seconds, hz, [1, 0.45, 0.25, 0.1]), 'low', 620), seconds, 0.012, 0.08).map((value) => value * 0.7);

const keys: Player = (hz) => shape(mix(2.4, [[0, strike(tone(2.4, hz, [1, 0.06, 0.14]), 0.75, 0.004), 0.7], [0, strike(tone(0.5, hz * 7), 0.05), 0.1]]), (t) => (1 + 0.16 * Math.sin(t * 27)) * Math.min(1, (2.4 - t) * 3));
const pad: Player = (hz, seconds) => held(filter(mix(seconds, [0.996, 1, 1.005].map((off): [number, Sound, number] => [0, tone(seconds, hz * off, [1, 0.5, 0.33, 0.25, 0.2, 0.17, 0.14]), 0.16])), 'low', (t) => 500 + 500 * Math.min(1, t)), seconds, 0.35, 0.5);

const kick: Player = () => strike(tone(0.35, (t) => 47 + 90 * Math.exp(-t * 38)), 0.1);
const snare: Player = () => mix(0.25, [[0, strike(filter(noise(0.25), 'band', 2100, 0.6), 0.055), 0.8], [0, strike(tone(0.2, 190), 0.04), 0.5]]);
const hat: Player = () => strike(filter(noise(0.08), 'high', 6000), 0.016, 0.001);
const crackle: Player = (_hz, seconds) => paint(seconds, () => Math.random() < 0.0007 ? Math.random() * 2 - 1 : (Math.random() - 0.5) * 0.012);

export const instruments = {
  flute, harmonium, santoor, sitar, tanpura, na, tin, ge, dha, dhol, tilli, clap, tumbi, bass, keys, pad, kick, snare, hat, crackle,
};
export type Instrument = keyof typeof instruments;

/** Where each one sits between the ears, -1 to 1. */
export const PAN: Partial<Record<Instrument, number>> = { santoor: -0.3, sitar: 0.28, flute: 0.1, tanpura: -0.12, na: 0.2, tin: 0.2, ge: -0.1, tumbi: 0.35, hat: 0.3, keys: -0.15 };
