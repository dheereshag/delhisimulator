import assert from 'node:assert/strict';
import test from 'node:test';
import { instruments, type Instrument } from './instruments.ts';
import { Melody, ragaFor } from './ragas.ts';
import { STATIONS } from './stations.ts';

function dice(seed: number): () => number {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

test('the raga follows the clock, the rain and the spring', () => {
  assert.equal(ragaFor(6, 'smog', false).name, 'Bhairav');
  assert.equal(ragaFor(19, 'smog', false).name, 'Yaman');
  assert.equal(ragaFor(19, 'monsoon', true).name, 'Megh');
  assert.equal(ragaFor(12, 'spring', false).name, 'Bahar');
  for (let hour = 0; hour < 24; hour++) assert.ok(ragaFor(hour, 'winter', false));
});

test('a melody never leaves its raga and rests on a note of its own', () => {
  for (let hour = 0; hour < 24; hour += 2) {
    const raga = ragaFor(hour, 'smog', false);
    const allowed = new Set([...raga.up, ...raga.down, ...raga.phrases.flat()]);
    const melody = new Melody(raga, dice(hour + 3));
    for (let i = 0; i < 400; i++) assert.ok(allowed.has(i % 9 === 8 ? melody.rest() : melody.next()), raga.name);
  }
});

test('every bar of every station fits its length and names real instruments', () => {
  for (const { compose } of Object.values(STATIONS)) {
    for (let seed = 1; seed < 6; seed++) {
      const song = compose({ hour: seed * 4, season: 'smog', raining: seed === 2 }, dice(seed));
      for (let index = 0; index < song.bars; index++) {
        for (const { at, instrument, pitch, beats, gain } of song.bar(index)) {
          assert.ok(at >= 0 && at < song.beatsPerBar && beats > 0 && gain > 0 && gain < 1);
          assert.ok(instrument in instruments && Math.abs(pitch) <= 36, instrument + ' ' + pitch);
        }
      }
    }
  }
});

test('no instrument is silent, distorted or infinite', () => {
  for (const name of Object.keys(instruments) as Instrument[]) {
    const sound = instruments[name](277, 1);
    const peak = sound.reduce((loudest, value) => Math.max(loudest, Math.abs(value)), 0);
    assert.ok(sound.every(Number.isFinite), name);
    assert.ok(peak > 0.05 && peak < 2, name + ' ' + peak);
  }
});
