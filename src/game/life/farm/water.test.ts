import assert from 'node:assert/strict';
import test from 'node:test';
import { YEAR } from '../../calendar.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { farmOf, farmSchema } from '../farm.ts';
import { eggsToday, waterHens, waterHer } from './beasts.ts';
import { respectIn } from '../respect.ts';
import {
  BUCKET_LITRES, bucketsCarried, burden, drew, drinkUp, fillPot, inRhythm, litresCarried, MOST_LITRES, potsFor, potWaiting, practised, PRACTICE, pullsFor,
  RETURN, rinse, shoulder, sloshed, spillWhile, swing, tide, useWater, wellLevel,
} from './water.ts';

const on = (day: number): SimState => ({ ...createInitialState(), day, minuteOfDay: 600 });

test('the well is low before the rains, full after them, and never dry', () => {
  const levels = Array.from({ length: YEAR * 2 }, (_, i) => wellLevel(i + 1));
  assert.ok(levels.every(level => level > 0.1 && level < 1));
  assert.equal(tide(45), 'low');
  assert.equal(tide(1), 'high');
  assert.equal(wellLevel(3), wellLevel(3 + YEAR));
  assert.ok(wellLevel(52) > wellLevel(47));
  assert.ok(pullsFor(45) > pullsFor(1));
});

test('no jump of the water from one day to the next, not even at the new year', () => {
  for (let day = 1; day <= YEAR + 1; day++) assert.ok(Math.abs(wellLevel(day + 1) - wellLevel(day)) < 0.11, String(day));
});

test('two buckets go on the pole, and are poured out one after the other', () => {
  const laden = shoulder(on(2), 1);
  assert.equal(litresCarried(laden), MOST_LITRES);
  assert.equal(bucketsCarried(laden), 2);
  const one = useWater(laden);
  assert.equal(litresCarried(one), BUCKET_LITRES);
  assert.ok(burden(one) < 1);
  assert.equal(litresCarried(useWater(useWater(one))), 0);
  assert.equal(burden(on(2)), 1);
});

test('a steady walk with a rest now and then loses nothing, and hurrying does', () => {
  let [state, swung] = [shoulder(on(2), 1), 0];
  for (let t = 0; t < 2.5; t += 0.1) { swung = swing(swung, { moving: true, turned: false }, 0.1); state = spillWhile(state, swung, 0.1); }
  assert.equal(litresCarried(state), MOST_LITRES);
  for (let t = 0; t < 4; t += 0.1) { swung = swing(swung, { moving: true, turned: t % 1 < 0.1 }, 0.1); state = spillWhile(state, swung, 0.1); }
  assert.ok(litresCarried(state) < MOST_LITRES && litresCarried(state) > MOST_LITRES / 2);
  for (let t = 0; t < 1; t += 0.1) swung = swing(swung, { moving: false, turned: false }, 0.1);
  assert.equal(swung, 0);
});

test('hurried hands spill, but never everything', () => {
  assert.ok(inRhythm(0.4) && !inRhythm(0.1) && !inRhythm(2));
  let full = 1;
  for (let i = 0; i < 30; i++) full = sloshed(full);
  assert.ok(full >= 0.4);
});

test('after a few buckets his hands know the rope', () => {
  let state = on(2);
  for (let i = 0; i < PRACTICE; i++) { assert.ok(!practised(state)); state = drew(state, i ? 0.7 : 1); }
  assert.ok(practised(state));
  assert.equal(farmOf(state).water.clean, 1);
});

test('the first drink of the day does the most, and it costs nothing', () => {
  const tiredOut = { ...on(2), life: { ...on(2).life, needs: { energy: 40, fun: 40 } } };
  const once = drinkUp(tiredOut);
  const twice = drinkUp(once);
  assert.ok(once.life.needs.energy - 40 > twice.life.needs.energy - once.life.needs.energy);
  assert.equal(twice.balanceInr, tiredOut.balanceInr);
});

test('a rinse takes the dust off for a few hours and never shortens a bath', () => {
  const start = on(2);
  const dusty = { ...start, hygiene: { ...start.hygiene, soiled: 'rain' as const, cleanUntil: 0 } };
  const clean = rinse(dusty);
  assert.equal(clean.hygiene.soiled, null);
  assert.ok(clean.hygiene.cleanUntil > 1440 + 600);
  const bathed = { ...start, hygiene: { ...start.hygiene, cleanUntil: 99999 } };
  assert.equal(rinse(bathed).hygiene.cleanUntil, 99999);
});

test('a pot a day for each of them, and the third is answered', () => {
  let state = on(2);
  const before = state.groceries;
  for (let i = 0; i < RETURN; i++) {
    state = fillPot({ ...state, day: 2 + i }, 'kamla');
    assert.ok(!potWaiting(state, 'kamla') && potWaiting(state, 'bimla'));
    assert.equal(fillPot(state, 'kamla'), state);
  }
  assert.equal(potsFor(state, 'kamla'), RETURN);
  assert.equal(state.groceries, before + 2);
  assert.ok(respectIn(state, 'village') > respectIn(on(2), 'village'));
});

test('a farm from before the wells loads with empty hands', () => {
  assert.deepEqual(farmSchema.parse({}).water, { litres: 0, drawn: 0, clean: 0, pots: {} });
});

test('hens with water lay one each by the next morning, and Madam remembers a bucket', () => {
  const state = shoulder(on(2), 1);
  const owner = { ...state, life: { ...state.life, farm: { ...farmOf(state), beasts: { ...farmOf(state).beasts, buffalo: 1, trust: 1, hens: 4 } } } };
  const wet = waterHens(waterHer(owner));
  assert.equal(farmOf(wet).beasts.trust, 2);
  assert.ok(litresCarried(wet) < MOST_LITRES && litresCarried(wet) > 0);
  assert.equal(eggsToday(wet), 2);
  assert.equal(eggsToday({ ...wet, day: 3 }), 4);
  assert.equal(waterHer(wet), wet);
});
