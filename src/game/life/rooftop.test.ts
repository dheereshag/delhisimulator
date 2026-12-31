import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seasonOf } from '../calendar.ts';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { rainOn, skyAt } from '../weather.ts';
import {
  auntyTakesIn, bucket, canSleepOut, chat, dryFor, dryingRate, findStars, hangUp, isDry, letFly, pick, recovered, ripe, sitFor, sleepOut, SUNUP, takeDown, takeIn,
  tendByWeather, terraceOf, tinOf, waterTin, WASHING,
} from './rooftop.ts';
import { FIGURE_IDS, upTonight } from './stars.ts';
import { friendOf, setFriend } from './social.ts';

const DRY_DAY = 24;
const at = (day: number, minuteOfDay: number): SimState => ({ ...createInitialState(), day, minuteOfDay });
const all = (state: SimState, change: (state: SimState) => SimState): SimState => WASHING.reduce(next => change(next), state);

test('a load is hung piece by piece, dries by the weather and leaves the bucket empty for three days', () => {
  const noon = at(DRY_DAY, 660);
  assert.equal(rainOn(DRY_DAY).length, 0);
  const hung = all(noon, hangUp);
  assert.deepEqual([bucket(hung).length, terraceOf(hung).wet], [0, 100]);
  assert.equal(takeDown(hung), hung, 'wet things stay where they are');
  const later = dryFor({ ...hung, minuteOfDay: 960 }, 296);
  assert.ok(isDry(later));
  const done = all(later, takeDown);
  assert.deepEqual([terraceOf(done).hung, terraceOf(done).folded, terraceOf(done).washedOn], [[], [], DRY_DAY]);
  assert.ok(done.hygiene.cleanUntil > later.hygiene.cleanUntil);
  assert.equal(bucket({ ...done, day: DRY_DAY + 2 }).length, 0);
  assert.equal(bucket({ ...done, day: DRY_DAY + 3 }).length, 4);
});

test('rain wets what the sun had dried, and a winter morning dries slower than a summer noon', () => {
  const wetDay = Array.from({ length: 112 }, (_, i) => i + 1).find(day => rainOn(day).some(({ from, length, peak }) => from > 480 && from + length < 1300 && peak > 0.6))!;
  const { from, length } = rainOn(wetDay).find(({ peak }) => peak > 0.6)!;
  const dry = { ...all(at(wetDay, 400), hangUp), minuteOfDay: Math.round(from + length) };
  const soaked = dryFor({ ...dry, life: { ...dry.life, terrace: { ...terraceOf(dry), wet: 0 } } }, Math.round(length));
  assert.ok(terraceOf(soaked).wet > 50);
  assert.ok(dryingRate(36, 780) > dryingRate(14, 420));
});

test('tins grow a stage a day with water, are picked when ripe, and wilt when forgotten', () => {
  let state = at(DRY_DAY, 480);
  state = waterTin(waterTin(state, 'chilli'), 'chilli');
  assert.equal(tinOf(state, 'chilli').grown, 1, 'one can a day');
  for (const day of [25, 26]) state = waterTin({ ...state, day }, 'chilli');
  assert.ok(ripe(state, 'chilli'));
  const picked = pick(state, 'chilli');
  assert.deepEqual([picked.groceries, tinOf(picked, 'chilli').grown], [state.groceries + 1, 1]);
  assert.equal(pick(picked, 'chilli'), picked);
  assert.equal(tinOf(tendByWeather({ ...state, day: 27 }, true), 'chilli').grown, 3);
  const forgotten = Array.from({ length: 40 }, (_, i) => i + 30).find(day => skyAt(day, state.minuteOfDay).rain === 0)!;
  assert.equal(tinOf(tendByWeather({ ...state, day: forgotten }, true), 'chilli').grown, 2);
});

test('sitting, talking and stars all have an end', () => {
  let state = { ...at(DRY_DAY, 1000), life: { ...createInitialState().life, needs: { energy: 50, fun: 10 } } };
  for (let i = 0; i < 40; i++) state = sitFor(state, 1);
  assert.equal(state.life.needs.fun, 24);
  assert.ok(sitFor({ ...state, day: DRY_DAY + 1 }, 1).life.needs.fun > 24);
  const talked = chat(state, 'neha');
  assert.ok(friendOf(talked, 'neha').points > friendOf(state, 'neha').points);
  assert.equal(chat(talked, 'neha'), talked);
  assert.equal(findStars(findStars(state, 'mriga'), 'mriga').life.terrace.stars.length, 1);
});

test('every figure in the sky can be seen in some season', () => {
  const seen = new Set(Array.from({ length: 56 }, (_, i) => upTonight(i + 1)).flat());
  assert.equal(seen.size, FIGURE_IDS.length);
});

test('a warm night on the roof ends with the sun and rests him more than it costs', () => {
  const summer = Array.from({ length: 12 }, (_, i) => i + 34).find(day => seasonOf(day).id === 'summer' && !canSleepOut(at(day, 1320)))!;
  assert.ok(canSleepOut(at(14, 1320)), 'never in winter');
  assert.ok(canSleepOut(at(summer, 900)), 'never in the afternoon');
  const tired = at(summer, 1320);
  const morning = sleepOut({ ...tired, life: { ...tired.life, needs: { energy: 20, fun: 40 } } });
  assert.deepEqual([morning.day, morning.minuteOfDay, morning.phase, morning.alarmRinging], [summer + 1, SUNUP, 'exploring', false]);
  assert.ok(morning.life.needs.energy > 90);
  assert.ok(morning.life.body.today.slept > 420, 'a night on the roof is a night of sleep');
});

test('the pigeon needs one night', () => {
  const evening = takeIn(at(DRY_DAY, 1000));
  assert.equal(recovered(evening), false);
  const morning = { ...evening, day: DRY_DAY + 1 };
  assert.ok(recovered(morning));
  assert.equal(recovered(letFly(morning)), false);
});

test('a landlady who likes him saves dry washing from the rain, and nobody saves wet washing', () => {
  const hung = all(at(DRY_DAY, 660), hangUp);
  const dry = { ...hung, life: { ...hung.life, terrace: { ...terraceOf(hung), wet: 0 } } };
  const liked = (state: SimState): SimState => setFriend(state, 'aunty', { points: 1000 });
  assert.equal(auntyTakesIn(dry), dry);
  assert.deepEqual(terraceOf(auntyTakesIn(liked(dry))).hung, []);
  assert.equal(terraceOf(auntyTakesIn(liked(hung))).hung.length, 4);
});
