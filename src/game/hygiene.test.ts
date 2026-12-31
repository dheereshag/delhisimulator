import assert from 'node:assert/strict';
import test from 'node:test';
import { icons } from './art/icons.ts';
import { render } from './art/pix.ts';
import { washroom } from './art/washroom.ts';
import { hygieneChoice, hygieneMenu, hygienePenalty, hygieneSchema, hygieneSummary, initialHygiene } from './hygiene.ts';
import { advanceMinutes, createInitialState } from './simulation.ts';
import type { SimState } from './types.ts';

function morning(): SimState {
  return { ...createInitialState(), phase: 'exploring', alarmRinging: false, minuteOfDay: 540, hygiene: initialHygiene() };
}

const wash = (state: SimState, id: string) => hygieneChoice(state, 'washroom', id).state;
const buy = (state: SimState, id: string) => hygieneChoice(state, 'store', id).state;

test('brushing, a shower and perfume each address a different cause of smell', () => {
  const start = morning();
  const brushed = wash(start, 'brush');
  const clean = wash(brushed, 'shower');
  const fresh = wash(clean, 'perfume');
  assert.deepEqual([start, brushed, clean, fresh].map(hygienePenalty), [3, 2, 1, 0]);
  assert.equal(fresh.minuteOfDay, start.minuteOfDay + 11);
  assert.equal(fresh.hygiene.water, start.hygiene.water - 11);
  assert.deepEqual(fresh.hygiene.supplies, { brush: 19, toothpaste: 7, gel: 4, shampoo: 3, perfume: 5 });
  assert.deepEqual(start.hygiene, initialHygiene());
  assert.equal(hygienePenalty(wash(fresh, 'shower')), 1);
  const afterWork = advanceMinutes(fresh, 12 * 60);
  assert.equal(hygienePenalty(afterWork), 2);
  assert.match(hygieneSummary(afterWork), /Bad breath/);
});

test('a hair wash keeps Aman fresh longer, consumes shampoo and respects the shared water tank', () => {
  const start = morning();
  const hair = wash(start, 'shampoo');
  assert.equal(hair.hygiene.supplies.shampoo, 2);
  assert.equal(hair.hygiene.supplies.gel, 4);
  assert.ok(hair.hygiene.cleanUntil > wash(start, 'shower').hygiene.cleanUntil);
  const low = wash(hair, 'shampoo');
  assert.equal(wash(low, 'shower'), low);
  const next = wash({ ...low, day: 2 }, 'shampoo');
  assert.equal(next.hygiene.water, 20);
  assert.equal(next.hygiene.supplies.shampoo, 0);
  assert.equal(wash(next, 'shampoo'), next);
});

test('no brush or paste means no brushing until restocked', () => {
  for (const id of ['brush', 'toothpaste'] as const) {
    const empty = morning();
    empty.hygiene.supplies[id] = 0;
    assert.equal(wash(empty, 'brush'), empty);
    const stocked = buy(empty, id);
    assert.ok(stocked.hygiene.supplies[id] > 0);
    assert.equal(hygienePenalty(wash(stocked, 'brush')), 2);
  }
});

test('toiletries respect cash, opening hours, stock limits and next day deliveries', () => {
  const start = morning();
  const purchased = buy(start, 'perfume');
  assert.equal(purchased.balanceInr, start.balanceInr - 120);
  assert.equal(purchased.hygiene.supplies.perfume, 21);
  assert.equal(buy(purchased, 'perfume'), purchased);
  assert.equal(buy({ ...purchased, day: 2 }, 'perfume').hygiene.supplies.perfume, 36);
  for (const unavailable of [{ ...start, balanceInr: 5 }, { ...start, minuteOfDay: 7 * 60 }]) {
    assert.equal(buy(unavailable, 'perfume'), unavailable);
  }
  assert.deepEqual(hygieneSchema.parse(purchased.hygiene), purchased.hygiene);
  assert.equal(hygieneSchema.safeParse({ ...purchased.hygiene, water: -1 }).success, false);
});

test('washroom fits its floor plan and every hygiene option has artwork', () => {
  const pix = render(washroom);
  assert.equal(pix.w, 80);
  assert.equal(pix.h, 112);
  assert.ok(pix.data.every((byte, i) => i % 4 !== 3 || byte === 255));
  for (const page of ['washroom', 'store']) {
    for (const option of hygieneMenu(morning(), page).options) assert.ok(option.icon && icons[option.icon]);
  }
});

test('a shower is counted, with or without the hair, and brushing is not', () => {
  const counted = (id: string) => wash(morning(), id).life.stats.showers ?? 0;
  assert.deepEqual(['shower', 'shampoo', 'brush', 'perfume'].map(counted), [1, 1, 0, 0]);
});
