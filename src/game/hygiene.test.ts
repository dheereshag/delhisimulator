import assert from 'node:assert/strict';
import test from 'node:test';
import { icons } from './art/icons.ts';
import { render } from './art/pix.ts';
import { washroom } from './art/washroom.ts';
import {
  bathed, buyToiletry, hygienePenalty, hygieneSchema, hygieneSummary, initialHygiene, minutesFor, rainedOn, soil, toiletries, washed, usualWash, washroomMenu, type WashId,
} from './hygiene.ts';
import { advanceMinutes, createInitialState } from './simulation.ts';
import type { SimState } from './types.ts';

function morning(): SimState {
  return { ...createInitialState(), phase: 'exploring', alarmRinging: false, minuteOfDay: 540, hygiene: initialHygiene() };
}

const offered = (state: SimState): string[] => washroomMenu(state).options.map(({ id }) => id);
const labelOf = (state: SimState, id: WashId): string => washroomMenu(state).options.find(option => option.id === id)?.label ?? '';
const everything = (state: SimState): SimState => (['brush', 'shower', 'perfume'] as const).reduce((next, id) => washed(next, id), state);
const at = (state: SimState, day: number, minuteOfDay: number): SimState => ({ ...state, day, minuteOfDay });

test('brushing, a shower and perfume each address a different cause of smell', () => {
  const start = morning();
  const brushed = washed(start, 'brush');
  const clean = washed(brushed, 'shower');
  const fresh = washed(clean, 'perfume');
  assert.deepEqual([start, brushed, clean, fresh].map(hygienePenalty), [3, 2, 1, 0]);
  assert.equal(fresh.minuteOfDay, start.minuteOfDay + 11);
  assert.equal(fresh.hygiene.water, start.hygiene.water - 11);
  assert.deepEqual(fresh.hygiene.supplies, { kit: 11, gel: 4, shampoo: 3, perfume: 5 });
  assert.deepEqual(start.hygiene, initialHygiene());
});

test('what he has done today is not offered again, and a bath is a bath', () => {
  const start = morning();
  assert.deepEqual(offered(start), ['brush', 'shower', 'shampoo', 'perfume']);
  assert.deepEqual(offered(washed(start, 'brush')), ['shower', 'shampoo', 'perfume']);
  for (const id of ['shower', 'shampoo'] as const) assert.deepEqual(offered(washed(start, id)), ['brush', 'perfume']);
  const done = everything(start);
  assert.deepEqual(offered(done), []);
  assert.equal(washed(done, 'shower'), done);
  assert.equal(bathed(done), true);
});

test('the usual is one of each that is due, as far as soap and water go', () => {
  const start = morning();
  assert.deepEqual(usualWash(start), ['brush', 'shower', 'perfume']);
  assert.deepEqual(usualWash(washed(start, 'shampoo')), ['brush', 'perfume']);
  assert.deepEqual(usualWash({ ...start, hygiene: { ...start.hygiene, supplyDay: start.day, water: 10 } }), ['brush', 'perfume']);
  assert.deepEqual(usualWash({ ...start, hygiene: { ...start.hygiene, supplies: { kit: 0, gel: 1, shampoo: 0, perfume: 0 } } }), ['shower']);
  assert.deepEqual(usualWash(everything(start)), []);
});

test('one wash lasts the whole day, and the next morning everything is back', () => {
  const done = everything(morning());
  const lateNight = at(done, 2, 90);
  assert.deepEqual([offered(at(done, 1, 1430)), offered(lateNight)], [[], []]);
  assert.equal(hygienePenalty(lateNight), 0);
  assert.deepEqual(offered(at(done, 2, 240)), ['brush', 'shower', 'shampoo', 'perfume']);
});

test('mud, colours and rain bring the shower back, and say why', () => {
  const done = everything(morning());
  const muddy = soil(done, 'field');
  assert.deepEqual(offered(muddy), ['shower', 'shampoo']);
  assert.match(labelOf(muddy, 'shower'), /again · half the field/);
  assert.match(labelOf(soil(done, 'colours'), 'shower'), /four colours/);
  assert.deepEqual(offered(washed(muddy, 'shower')), []);
  const wet = { ...done, hygiene: rainedOn(done) };
  assert.deepEqual(offered(wet), []);
  assert.equal(hygienePenalty(wet), 0);
});

test('nothing smells without the washroom having an answer to it', () => {
  let state = everything(morning());
  for (let hour = 0; hour < 48; hour++) {
    state = advanceMinutes({ ...state, health: 100, incident: null }, 60);
    const options = offered(state);
    if (state.day * 1440 + state.minuteOfDay >= state.hygiene.cleanUntil + 1440) assert.ok(options.includes('shower'));
    if (/Bad breath/.test(hygieneSummary(state))) assert.ok(options.includes('brush'));
    if (/No perfume/.test(hygieneSummary(state))) assert.ok(options.includes('perfume'));
  }
});

test('part of the time may already have gone by while he was at it', () => {
  const start = morning();
  const half = washed(advanceMinutes(start, 4), 'shower', minutesFor('shower') - 4);
  assert.equal(half.minuteOfDay, washed(start, 'shower').minuteOfDay);
});

test('a hair wash lasts longer, consumes shampoo and respects the shared water tank', () => {
  const start = morning();
  const hair = washed(start, 'shampoo');
  assert.deepEqual([hair.hygiene.supplies.shampoo, hair.hygiene.supplies.gel, hair.hygiene.water], [2, 4, 20]);
  assert.ok(hair.hygiene.cleanUntil > washed(start, 'shower').hygiene.cleanUntil);
  const dry = { ...start, hygiene: { ...start.hygiene, water: 9 } };
  assert.equal(washed(dry, 'shower'), dry);
  assert.equal(washed({ ...dry, day: 2 }, 'shower').hygiene.water, 26);
});

test('an empty brushing kit says where to get the next one', () => {
  const empty = morning();
  empty.hygiene.supplies.kit = 0;
  assert.equal(washed(empty, 'brush'), empty);
  assert.match(labelOf(empty, 'brush'), /no brushing kit left, ₹60 at the store/);
  const stocked = buyToiletry(empty, 'kit');
  assert.equal(stocked.hygiene.supplies.kit, 30);
  assert.match(labelOf(stocked, 'brush'), /Brushing kit · 30 uses/);
});

test('brushes and toothpaste of an old save become one kit', () => {
  const { done, soiled, ...rest } = initialHygiene();
  const old = { ...rest, supplies: { brush: 19, toothpaste: 7, gel: 4, shampoo: 3, perfume: 5 }, shop: { brush: 2, toothpaste: 2, gel: 2, shampoo: 3, perfume: 1 } };
  const loaded = hygieneSchema.parse(old);
  assert.deepEqual(loaded.supplies, { kit: 19, gel: 4, shampoo: 3, perfume: 5 });
  assert.equal(loaded.shop.kit, 2);
  assert.deepEqual([loaded.done, loaded.soiled], [done, soiled]);
  assert.deepEqual(hygieneSchema.parse(loaded), loaded);
});

test('toiletries respect cash, opening hours, stock limits and next day deliveries', () => {
  const start = morning();
  const purchased = buyToiletry(start, 'perfume');
  assert.equal(purchased.balanceInr, start.balanceInr - 120);
  assert.equal(purchased.hygiene.supplies.perfume, 21);
  assert.equal(buyToiletry(purchased, 'perfume'), purchased);
  assert.equal(buyToiletry({ ...purchased, day: 2 }, 'perfume').hygiene.supplies.perfume, 36);
  for (const unavailable of [{ ...start, balanceInr: 5 }, { ...start, minuteOfDay: 7 * 60 }]) {
    assert.equal(buyToiletry(unavailable, 'perfume'), unavailable);
  }
  assert.equal(hygieneSchema.safeParse({ ...purchased.hygiene, water: -1 }).success, false);
});

test('washroom fits its floor plan and every hygiene option has artwork', () => {
  const pix = render(washroom);
  assert.deepEqual([pix.w, pix.h], [80, 112]);
  assert.ok(pix.data.every((byte, i) => i % 4 !== 3 || byte === 255));
  for (const { options } of [washroomMenu(morning()), toiletries(morning())]) {
    for (const option of options) assert.ok(option.icon && icons[option.icon]);
  }
});

test('a shower is counted, with or without the hair, and brushing is not', () => {
  const counted = (id: WashId) => washed(morning(), id).life.stats.showers ?? 0;
  assert.deepEqual((['shower', 'shampoo', 'brush', 'perfume'] as const).map(counted), [1, 1, 0, 0]);
});
