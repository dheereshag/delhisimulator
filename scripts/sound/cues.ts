import {
  between, buzz, filter, mix, modes, noise, pluck, room, shape, strike, tone, type Sound,
} from '../../src/game/music/synth.ts';

const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
/** Steps of the scale above a low Sa. */
const note = (steps: number, sa = 293.7): number => sa * 2 ** (steps / 12);

/** A mouth: the same buzz through a few resonances. */
function voice(source: Sound, formants: [hz: number, loud: number][]): Sound {
  return mix(source.length / 22050, formants.map(([hz, loud]) => [0, filter(source, 'band', hz, 7), loud]));
}

function burst(seconds: number, low: number, high: number, fall: number): Sound {
  return strike(filter(filter(noise(seconds), 'high', low), 'low', high), fall, 0.001);
}

function clap(): Sound {
  return burst(0.05, between(700, 1100), between(2200, 3600), between(0.006, 0.014));
}

/** Many people at once, each with their own pitch and timing. */
function crowd(seconds: number, people: number, pitch: (t: number, base: number) => number, formants: [number, number][], loud: (t: number) => number): Sound {
  return shape(mix(seconds, times(people, () => {
    const base = between(150, 330);
    const wobble = between(4, 7);
    const source = buzz(seconds, (t) => pitch(t, base) * (1 + 0.02 * Math.sin(wobble * 6.28 * t)));
    return [between(0, 0.12), voice(source, formants.map(([hz, gain]) => [hz * between(0.9, 1.15), gain])), between(0.5, 1)] as [number, Sound, number];
  })), loud);
}

function chime(steps: number[], gap: number, ring: number): Sound {
  return room(mix(gap * steps.length + ring, steps.map((step, i) => [
    i * gap,
    modes(ring, [[note(step + 12), 1, ring * 0.35], [note(step + 24), 0.35, ring * 0.2], [note(step + 12) * 2.76, 0.12, ring * 0.08]]),
  ])), 0.2);
}

function dholBar(): Sound {
  const low = (): Sound => mix(0.4, [[0, strike(tone(0.4, (t) => 78 + 60 * Math.exp(-t * 40)), 0.12), 1], [0, burst(0.05, 60, 900, 0.01), 0.5]]);
  const high = (): Sound => mix(0.2, [[0, modes(0.2, [[310, 0.7, 0.04], [505, 0.5, 0.03], [780, 0.3, 0.02]]), 1], [0, burst(0.06, 900, 5000, 0.012), 0.8]]);
  const beat = 0.115;
  return room(mix(beat * 16, [0, 3, 6, 8, 11, 14].map((at): [number, Sound, number] => [at * beat, low(), 1])
    .concat([0, 2, 4, 6, 7, 8, 10, 12, 13, 14, 15].map((at): [number, Sound, number] => [at * beat, high(), at % 4 ? 0.5 : 0.8]))), 0.15);
}

function crackle(seconds: number, perSecond: number, low: number, high: number): Sound {
  return mix(seconds, times(Math.round(seconds * perSecond), () => [between(0, seconds - 0.03), burst(0.03, low, high, between(0.001, 0.005)), between(0.2, 1)]));
}

function bubbles(seconds: number, count: number, low: number, high: number): Sound {
  return mix(seconds, times(count, (i) => {
    const base = low + (high - low) * (i / count) * between(0.8, 1.2);
    return [i / count * (seconds - 0.08) + between(0, 0.02), strike(tone(0.08, (t) => base * (1 + 5 * t)), 0.018), between(0.4, 1)];
  }));
}

const metal: [number, number, number][] = [[523, 1, 0.16], [1187, 0.8, 0.12], [1764, 0.6, 0.1], [2590, 0.5, 0.07], [3811, 0.35, 0.05]];

/** One recipe for every name in the game's cue list. */
export const cues: Record<string, () => Sound> = {
  // The page
  coin: () => mix(0.45, [[0, modes(0.12, [[988, 1, 0.05], [1976, 0.3, 0.03]])], [0.075, modes(0.37, [[1319, 1, 0.12], [2638, 0.35, 0.07], [3957, 0.12, 0.04]])]]),
  'level-up': () => room(mix(1.5, [0, 4, 7, 12, 16, 19].map((step, i) => [i * 0.085, pluck(1.1, note(step), { damping: 0.997 }), 0.6 + i * 0.08])), 0.35, 1.4),
  quest: () => mix(1.7, [[0, chime([0, 4, 7], 0.09, 1.1), 0.8], [0.27, chime([12], 0.1, 1.3), 1], [0.27, pluck(1.2, note(0), { damping: 0.997 }), 0.35]]),
  toast: () => strike(tone(0.16, (t) => 520 + 260 * Math.min(1, t * 18), [1, 0.2]), 0.05, 0.004),
  phone: () => mix(0.2, [[0, strike(tone(0.09, 660, [1, 0.15]), 0.03)], [0.06, strike(tone(0.12, 990, [1, 0.15]), 0.04)]]),
  message: () => mix(0.5, [[0, chime([7], 0.05, 0.3)], [0.13, chime([12], 0.05, 0.35)]]),
  tap: () => mix(0.05, [[0, burst(0.03, 800, 4200, 0.004)], [0, strike(tone(0.04, 420), 0.008), 0.6]]),
  error: () => mix(0.32, [[0, strike(tone(0.13, 196, [1, 0.5, 0.35, 0.2]), 0.08, 0.004)], [0.13, strike(tone(0.18, 155, [1, 0.5, 0.35, 0.2]), 0.09, 0.004)]]),
  whoosh: () => shape(filter(noise(0.38), 'band', (t) => 400 + 2600 * Math.sin(Math.PI * t / 0.38), 1.6), (t) => Math.sin(Math.PI * Math.min(1, t / 0.38)) ** 2),
  pop: () => strike(tone(0.09, (t) => 280 + 900 * t / 0.06), 0.022),
  tick: () => mix(0.03, [[0, burst(0.02, 1500, 6000, 0.002)], [0, strike(tone(0.03, 1800), 0.004), 0.5]]),
  stamp: () => mix(0.3, [[0, strike(tone(0.25, (t) => 110 + 60 * Math.exp(-t * 60)), 0.05)], [0, burst(0.12, 200, 2400, 0.018), 0.9], [0.05, burst(0.1, 1200, 5000, 0.02), 0.15]]),
  shutter: () => mix(0.22, [[0, burst(0.04, 900, 6000, 0.006)], [0.02, modes(0.05, [[2400, 0.4, 0.01], [3300, 0.3, 0.008]])], [0.11, burst(0.05, 500, 4500, 0.009), 0.8]]),

  // Cricket and kites
  'bat-hit': () => mix(0.28, [[0, burst(0.03, 300, 6000, 0.004), 1.2], [0, modes(0.25, [[430, 1, 0.035], [980, 0.8, 0.025], [1720, 0.55, 0.016], [2650, 0.3, 0.01]])]]),
  'bat-miss': () => shape(filter(noise(0.26), 'band', (t) => 700 + 1900 * Math.sin(Math.PI * t / 0.26), 2.2), (t) => Math.sin(Math.PI * t / 0.26) ** 3),
  wicket: () => mix(0.8, times(9, (i): [number, Sound, number] => [i === 0 ? 0 : 0.03 + i * between(0.03, 0.07), modes(0.2, [[between(700, 1100), 1, 0.03], [between(1500, 2300), 0.7, 0.02], [between(2800, 3900), 0.4, 0.012]]), i === 0 ? 1.2 : between(0.25, 0.7)])),
  bounce: () => mix(0.14, [[0, strike(tone(0.12, (t) => 130 + 110 * Math.exp(-t * 70)), 0.03)], [0, burst(0.03, 400, 2500, 0.005), 0.35]]),
  cheer: () => mix(2.1, [
    [0, crowd(2, 13, (t, base) => base * (1.15 + 0.35 * Math.min(1, t * 3) - 0.12 * t), [[760, 1], [1250, 0.8], [2700, 0.35]], (t) => Math.min(1, t * 9) * Math.exp(-Math.max(0, t - 0.9) * 2.4))],
    [0.1, mix(2, times(60, () => [between(0, 1.8), clap(), between(0.2, 0.9)])), 0.6]]),
  groan: () => crowd(1.5, 11, (t, base) => base * 0.85 * (1.08 - 0.3 * t), [[430, 1], [820, 0.7], [2300, 0.12]], (t) => Math.min(1, t * 8) * Math.exp(-Math.max(0, t - 0.55) * 3)),
  applause: () => shape(mix(2.4, times(230, () => [between(0, 2.3), clap(), between(0.25, 1)])), (t) => Math.min(1, t * 5) * Math.min(1, (2.4 - t) * 1.1)),
  'kite-cut': () => mix(0.8, [[0, strike(pluck(0.5, 900, { damping: 0.99, bright: 0.7 }), 0.12)], [0.03, shape(filter(noise(0.7), 'band', (t) => 2600 * Math.exp(-t * 2.2) + 300, 2), (t) => Math.sin(Math.PI * Math.min(1, t / 0.7))), 0.8]]),
  wings: () => shape(filter(noise(0.9), 'low', (t) => 1500 + 900 * Math.sin(t * 82)), (t) => (0.35 + 0.65 * Math.max(0, Math.sin(t * 82)) ** 2) * Math.exp(-t * 2.6)),

  // Weather and festivals
  thunder: () => shape(filter(mix(4, [[0, filter(noise(4), 'low', (t) => 900 * Math.exp(-t * 2) + 70)], [0, noise(0.16), 0.5]]), 'low', (t) => 2600 * Math.exp(-t * 7) + 160),
    (t) => Math.min(1, t * 40) * Math.exp(-t * 0.95) * (0.65 + 0.35 * Math.sin(t * 9 + 2 * Math.sin(t * 3.1)))),
  rocket: () => shape(mix(1, [[0, filter(noise(1), 'band', (t) => 1100 + 2400 * t, 5), 1], [0, tone(1, (t) => 900 + 1700 * t * t), 0.16]]), (t) => Math.min(1, t * 14) * (1 - t) ** 0.6),
  burst: () => mix(1.8, [[0, strike(filter(noise(1.2), 'low', (t) => 3200 * Math.exp(-t * 9) + 120), 0.26)], [0, strike(tone(0.6, (t) => 52 + 60 * Math.exp(-t * 20)), 0.18), 0.9], [0.14, shape(crackle(1.6, 75, 1800, 8000), (t) => Math.exp(-t * 2)), 0.5]]),
  sparkler: () => shape(mix(1.6, [[0, filter(noise(1.6), 'high', 5200), 0.18], [0, crackle(1.6, 130, 3000, 9000), 0.8]]), (t) => Math.min(1, t * 8) * Math.min(1, (1.6 - t) * 3)),
  dhol: dholBar,
  bell: () => modes(1.8, [[880, 1, 0.55], [880 * 2.0, 0.6, 0.4], [880 * 2.76, 0.45, 0.28], [880 * 4.07, 0.25, 0.16], [880 * 5.4, 0.18, 0.1], [884, 0.5, 0.6]]),

  // The city
  'metro-chime': () => chime([7, 4, 0], 0.32, 0.9),
  metro: () => shape(mix(5, [
    [0, filter(noise(5), 'low', (t) => 260 + 420 * Math.sin(Math.PI * t / 5)), 1.4], [0, filter(noise(5), 'band', 1900, 3), 0.18],
    ...times(26, (i): [number, Sound, number] => [0.15 + i * 0.185 + (i % 2) * 0.05, strike(filter(noise(0.12), 'band', 210, 2), 0.03), 2.2])]), (t) => Math.sin(Math.PI * t / 5) ** 1.3),
  plane: () => shape(mix(7, [
    [0, filter(noise(7), 'low', (t) => 180 + 700 * Math.exp(-((t - 3.2) ** 2) / 1.6)), 1.5], [0, filter(noise(7), 'band', (t) => 1500 - 170 * t, 2), 0.3],
    [0, tone(7, (t) => 640 - 46 * t), 0.05]]), (t) => Math.sin(Math.PI * t / 7) ** 1.6),
  skid: () => shape(mix(0.6, [[0, voice(buzz(0.6, (t) => 760 - 260 * t + 26 * Math.sin(t * 210)), [[1150, 1], [2300, 0.6]]), 1], [0, filter(noise(0.6), 'band', 1500, 1.2), 0.6]]), (t) => Math.min(1, t * 30) * Math.min(1, (0.6 - t) * 5)),
  crash: () => mix(1.1, [[0, burst(0.4, 60, 3200, 0.07), 1.3], [0, strike(tone(0.3, (t) => 70 + 70 * Math.exp(-t * 30)), 0.08), 1], [0.01, modes(0.6, metal), 0.6],
    ...times(8, (i): [number, Sound, number] => [0.12 + i * between(0.05, 0.1), modes(0.2, [[between(1900, 5200), 1, 0.02], [between(2600, 7000), 0.6, 0.012]]), between(0.1, 0.35)])]),
  cone: () => mix(0.35, [0, 0.1, 0.17].map((at, i): [number, Sound, number] => [at, modes(0.18, [[230 + i * 22, 1, 0.03], [410 + i * 30, 0.7, 0.02], [860, 0.35, 0.01]]), 1 - i * 0.32])),
  clank: () => mix(0.7, [[0, modes(0.6, metal), 1], [0.09, modes(0.5, metal.map(([hz, loud, fall]) => [hz * 1.09, loud, fall * 0.7])), 0.45]]),
  bark: () => mix(0.5, [0, 0.24].map((at): [number, Sound] => [at, shape(mix(0.17, [[0, voice(buzz(0.17, (t) => 420 - 1000 * t * t * 6), [[720, 1], [1350, 0.8], [2600, 0.3]])], [0, burst(0.1, 500, 3000, 0.03), 0.25]]), (t) => Math.min(1, t * 90) * Math.exp(-t * 14))])),
  moo: () => shape(voice(buzz(1.7, (t) => 118 + 26 * Math.sin(Math.PI * Math.min(1, t / 1.5)) - 10 * t), [[270, 1], [620, 0.55], [1700, 0.08]]), (t) => Math.min(1, t * 5) * Math.min(1, (1.7 - t) * 2.6)),
  meow: () => shape(voice(buzz(0.62, (t) => 480 + 330 * Math.sin(Math.PI * Math.min(1, t / 0.5)) ** 1.4 - 160 * t), [[620, 0.5], [1150, 1], [2500, 0.45], [3900, 0.12]]), (t) => Math.min(1, t * 14) * Math.min(1, (0.62 - t) * 5)),
  purr: () => shape(filter(noise(1.9), 'low', 420), (t) => (0.25 + 0.75 * Math.max(0, Math.sin(t * 2 * Math.PI * 25)) ** 2) * (t % 0.95 < 0.5 ? 1 : 0.6) * Math.min(1, t * 5) * Math.min(1, (1.9 - t) * 4)),
  grunt: () => shape(voice(buzz(0.28, (t) => 128 - 110 * t), [[520, 1], [980, 0.6], [2300, 0.15]]), (t) => Math.min(1, t * 40) * Math.exp(-t * 11)),

  // Food
  crunch: () => mix(0.32, times(14, (i): [number, Sound, number] => [i < 3 ? i * 0.012 : between(0.03, 0.26), burst(0.03, 1300, between(4000, 8500), 0.004), i < 3 ? 1.2 : between(0.2, 0.8)])),
  slurp: () => shape(filter(noise(0.5), 'band', (t) => 600 + 2600 * t + 260 * Math.sin(t * 95), 4), (t) => Math.min(1, t * 20) * (0.7 + 0.3 * Math.sin(t * 95)) * Math.min(1, (0.5 - t) * 14)),
  sizzle: () => shape(mix(1.4, [[0, filter(noise(1.4), 'high', 3800), 0.4], [0, crackle(1.4, 90, 2000, 8000), 0.7]]), (t) => Math.min(1, t * 20) * Math.exp(-t * 1.6)),
  pour: () => shape(mix(0.95, [[0, bubbles(0.95, 34, 380, 1150), 1], [0, filter(noise(0.95), 'band', (t) => 1200 + 900 * t, 1.4), 0.22]]), (t) => Math.min(1, t * 16) * Math.min(1, (0.95 - t) * 8)),
  // A dry wooden wheel with a rope over it
  creak: () => shape(mix(0.42, [[0, voice(buzz(0.42, (t) => 310 + 190 * Math.sin(Math.PI * t / 0.42) + 14 * Math.sin(t * 170)), [[880, 1], [1720, 0.7], [3100, 0.25]]), 1], [0, filter(noise(0.42), 'band', 1400, 2), 0.18]]), (t) => Math.min(1, t * 18) * (0.65 + 0.35 * Math.sin(t * 120)) * Math.min(1, (0.42 - t) * 8)),
  // The washroom
  scrub: () => shape(filter(noise(0.17), 'band', (t) => 2600 + 9000 * t, 1.6), (t) => Math.sin(Math.PI * t / 0.17) ** 1.5),
  shower: () => shape(mix(1.5, [[0, filter(noise(1.5), 'high', 2400), 0.45], [0, filter(noise(1.5), 'band', 900, 0.8), 0.35], [0, bubbles(1.5, 40, 900, 2600), 0.3]]), (t) => Math.min(1, t * 4) * Math.min(1, (1.5 - t) * 3)),
  spray: () => shape(filter(noise(0.3), 'high', 4200), (t) => Math.min(1, t * 60) * Math.exp(-t * 11)),
  hum: () => mix(2.6, [0, 2, 4, 7, 4, 5, 2].map((step, i): [number, Sound, number] => [i * 0.34, shape(voice(buzz(0.42, (t) => note(step, 147) * (1 + 0.012 * Math.sin(t * 34))), [[260, 1], [620, 0.12]]), (t) => Math.min(1, t * 14) * Math.min(1, (0.42 - t) * 9)), 0.9])),
  splash: () => mix(0.7, [[0, strike(filter(noise(0.5), 'band', (t) => 2300 * Math.exp(-t * 4) + 350, 0.9), 0.1)], [0.08, bubbles(0.5, 13, 700, 1800), 0.35]]),

  birds: () => mix(1.2, times(7, (i): [number, Sound, number] => [i * 0.15 + between(0, 0.05), strike(tone(0.09, (t) => 3100 + 900 * Math.sin(t * 70 + i)), 0.03, 0.01), between(0.4, 1)])),
};
