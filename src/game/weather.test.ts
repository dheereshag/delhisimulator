import assert from 'node:assert/strict';
import test from 'node:test';
import { festivalOn } from './calendar.ts';
import {
  outdoorAqi, powerCut, powerCutOn, puddles, raining, rainOn, rainStrength, skyAt, skyOver, temperatureAt, weatherOn, wetness,
} from './weather.ts';

const YEARS = Array.from({ length: 56 * 6 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 144 }, (_, i) => i * 10);
const GREY = ['smog', 'haze', 'fog', 'cloudy', 'rain', 'storm'];

test('the story opens in severe smog and its first cloudburst catches him on the way home on day 5', () => {
  assert.equal(weatherOn(1).kind, 'smog');
  assert.equal(outdoorAqi(1, 12 * 60), 414);
  assert.deepEqual([1, 2, 3, 4].filter(day => rainOn(day).length), []);
  assert.equal(weatherOn(5).kind, 'storm');
  assert.equal(rainStrength(wetness(5, 18 * 60 + 15)), 'cloudburst');
  assert.equal(raining(5, 12 * 60), false);
});

test('no fourth grey day running, and no fourth of the same kind', () => {
  let grey = 0;
  let same = 0;
  for (const day of YEARS) {
    const { kind } = weatherOn(day);
    grey = GREY.includes(kind) ? grey + 1 : 0;
    same = day > 1 && weatherOn(day - 1).kind === kind ? same + 1 : 1;
    assert.ok(grey <= 3 && same <= 3, `day ${day}: ${kind}`);
  }
});

test('asking twice, or in another order, gives the same day', () => {
  const later = weatherOn(200);
  assert.deepEqual([weatherOn(3), weatherOn(200)], [weatherOn(3), later]);
});

test('every share of the sky stays between nothing and everything', () => {
  for (const day of YEARS.slice(0, 112)) {
    for (const minute of MINUTES) {
      const { wind, thunder, ...shares } = skyAt(day, minute);
      assert.ok(Number.isFinite(wind) && typeof thunder === 'boolean');
      for (const [name, share] of Object.entries(shares)) assert.ok(share >= 0 && share <= 1, `${name} ${share} on day ${day} at ${minute}`);
    }
  }
});

test('fog hides the road at eight and has gone by half past ten', () => {
  assert.equal(weatherOn(12).kind, 'fog');
  assert.ok(skyAt(12, 7 * 60 + 30).fog > 0.7);
  assert.equal(skyAt(12, 10 * 60 + 30).fog, 0);
});

test('nothing about the weather jumps at midnight', () => {
  for (const day of YEARS.slice(0, 112)) {
    const [late, early] = [skyAt(day, 1439), skyAt(day + 1, 0)];
    for (const part of ['rain', 'fog', 'smog', 'overcast', 'clouds', 'sun', 'puddles'] as const) {
      assert.ok(Math.abs(late[part] - early[part]) < 0.06, `${part} on day ${day}: ${late[part]} to ${early[part]}`);
    }
    assert.ok(Math.abs(temperatureAt(day, 1439) - temperatureAt(day + 1, 0)) <= 1);
    assert.ok(Math.abs(outdoorAqi(day, 1439) - outdoorAqi(day + 1, 0)) <= 6);
  }
});

test('showers come in the order of the clock', () => {
  for (const day of YEARS) {
    const starts = rainOn(day).map(({ from }) => from);
    assert.deepEqual(starts, starts.toSorted((a, b) => a - b), `day ${day}`);
  }
});

test('Delhi’s weather stays in Delhi', () => {
  const burst = [5, 18 * 60 + 15] as const;
  assert.deepEqual(skyOver('sky', ...burst), skyAt(...burst));
  assert.deepEqual(skyOver('roof', ...burst), skyAt(...burst));
  const abroad = skyOver('elsewhere', ...burst);
  assert.deepEqual([abroad.rain, abroad.fog, abroad.smog, abroad.dust, abroad.puddles], [0, 0, 0, 0, 0]);
});

test('puddles fill in the rain, outlast it and are gone the next evening', () => {
  assert.equal(puddles(4, 20 * 60), 0);
  assert.ok(puddles(5, 18 * 60 + 30) > 0.8);
  assert.equal(raining(5, 21 * 60), false);
  assert.ok(puddles(5, 21 * 60) > 0.4);
  assert.equal(puddles(6, 18 * 60), 0);
});

test('rain cools and cleans the air', () => {
  assert.ok(temperatureAt(5, 18 * 60 + 15) < temperatureAt(5, 17 * 60));
  assert.ok(outdoorAqi(5, 18 * 60 + 15) < outdoorAqi(5, 16 * 60));
});

test('the power fails on some hot evenings and in storms, never in the first week or on a festival', () => {
  const cuts = YEARS.filter(powerCutOn);
  assert.ok(cuts.length > 20);
  assert.ok(cuts.every(day => day > 7 && !festivalOn(day)));
  const { from, length } = powerCutOn(34)!;
  assert.equal(powerCut(34, from + 1), true);
  assert.equal(powerCut(34, from + length + 1), false);
});
