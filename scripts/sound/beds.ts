import { between, buzz, filter, loop, mix, modes, noise, paint, shape, strike, tone, type Sound } from '../../src/game/music/synth.ts';

const SECONDS = 9;
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
const scatter = (n: number, tail: number, make: () => Sound, low: number, high: number): [number, Sound, number][] =>
  times(n, () => [between(0, SECONDS - tail), make(), between(low, high)]);

/** One person muttering: a buzz broken into syllables by slow random loudness. */
function mutter(): Sound {
  const base = between(105, 240);
  const pace = between(2.6, 4.4);
  const [a, b] = [between(0, 6), between(0, 6)];
  const source = buzz(SECONDS, (t) => base * (1 + 0.1 * Math.sin(t * 1.7 + a) + 0.04 * Math.sin(t * 7 + b)));
  const mouth = mix(SECONDS, [[0, filter(source, 'band', (t) => 520 + 240 * Math.sin(t * pace * 2.1 + b), 5), 1], [0, filter(source, 'band', (t) => 1500 + 500 * Math.sin(t * pace * 1.3 + a), 6), 0.5]]);
  return shape(mouth, (t) => Math.max(0, Math.sin(t * pace * 6.28 + a)) ** 1.5 * Math.max(0, Math.sin(t * 0.9 + b)));
}

function murmur(people: number): Sound {
  return filter(mix(SECONDS, times(people, () => [0, mutter(), between(0.4, 1)])), 'low', 2400);
}

function farHorn(): Sound {
  const hz = between(330, 520);
  const long = between(0.12, 0.45);
  return filter(shape(tone(long + 0.05, hz, [1, 0.6, 0.5, 0.3, 0.2]), (t) => Math.min(1, t * 40) * Math.min(1, (long + 0.05 - t) * 30)), 'low', 1500);
}

const cricket = (hz: number, rate: number, phase: number): Sound =>
  paint(SECONDS, (t) => Math.sin(t * hz * 6.283) * Math.max(0, Math.sin(t * rate * 6.283)) ** 3 * (Math.sin(t * 1.9 + phase) > -0.35 ? 1 : 0));

/** Loops for the background, one for every name in the game's bed list. */
export const beds: Record<string, () => Sound> = {
  rain: () => loop(mix(SECONDS, [
    [0, filter(filter(noise(SECONDS), 'high', 900), 'low', 6500), 0.5],
    [0, filter(noise(SECONDS), 'low', 420), 0.5],
    ...scatter(420, 0.05, () => strike(tone(0.05, (t) => between(1200, 1300) * (1 + 6 * t)), 0.006), 0.05, 0.3)])),
  wind: () => loop(shape(filter(noise(SECONDS), 'band', (t) => 330 + 190 * Math.sin(t * 0.9) + 90 * Math.sin(t * 2.3), 1.8), (t) => 0.65 + 0.35 * Math.sin(t * 0.7 + 1))),
  crowd: () => loop(murmur(16)),
  night: () => loop(mix(SECONDS, [[0, cricket(4150, 19, 0), 0.7], [0, cricket(4720, 23, 2), 0.45], [0, cricket(3620, 14, 4), 0.35], [0, filter(noise(SECONDS), 'low', 220), 0.25]])),
  traffic: () => loop(mix(SECONDS, [
    [0, shape(filter(noise(SECONDS), 'low', 240), (t) => 0.8 + 0.2 * Math.sin(t * 1.1)), 2.4],
    [0, filter(buzz(SECONDS, (t) => 46 + 5 * Math.sin(t * 0.8)), 'low', 300), 0.18],
    ...scatter(9, 0.6, farHorn, 0.03, 0.12)])),
  bonfire: () => loop(mix(SECONDS, [
    [0, shape(filter(noise(SECONDS), 'low', 380), (t) => 0.7 + 0.3 * Math.sin(t * 5 + Math.sin(t * 2.2) * 3)), 1.3],
    ...scatter(110, 0.05, () => strike(filter(noise(0.05), 'band', between(900, 3800), 2), between(0.002, 0.008)), 0.3, 1.6)])),
  bazaar: () => loop(mix(SECONDS, [
    [0, murmur(13), 1],
    ...scatter(5, 1.4, () => shape(filter(buzz(1.1, (t) => 250 + 70 * Math.sin(t * 5.2)), 'band', 900, 3), (t) => Math.sin(Math.PI * Math.min(1, t / 1.1))), 0.2, 0.5),
    ...scatter(6, 1, () => modes(0.9, [[1900, 0.6, 0.12], [2870, 0.4, 0.1], [4100, 0.2, 0.06]]), 0.04, 0.12)])),
  birds: () => loop(mix(SECONDS, scatter(46, 0.4, () => {
    const hz = between(2300, 4300);
    return strike(tone(0.16, (t) => hz + 500 * Math.sin(t * between(60, 90))), between(0.03, 0.06), 0.012);
  }, 0.15, 0.8))),
  cabin: () => loop(mix(SECONDS, [[0, filter(noise(SECONDS), 'low', 340), 1.5], [0, filter(noise(SECONDS), 'band', 1100, 1.2), 0.14], [0, filter(buzz(SECONDS, (t) => 84 + 0.6 * Math.sin(t * 2)), 'low', 260), 0.12]])),
  generator: () => loop(mix(SECONDS, [[0, filter(buzz(SECONDS, (t) => 49 + 0.8 * Math.sin(t * 13)), 'low', 420), 1], [0, filter(noise(SECONDS), 'low', 600), 0.3]])),
};
