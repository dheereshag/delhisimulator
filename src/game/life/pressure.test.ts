import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { patchLife } from './index.ts';
import { clamp, claims, counter, missCall, missedFrom, MOST, pressing, pressureOf, promise, reckoned, reckoningDue, refresh, ring, ringing, settleClaim, shakeOff, trouble } from './pressure.ts';
import { respectIn } from './respect.ts';

const at = (day: number, change: Partial<SimState> = {}): SimState => refresh({ ...createInitialState(), day, minuteOfDay: 600, phase: 'exploring', rentDueDay: 99, balanceInr: 20_000, ...change });
const later = (state: SimState, days: number): SimState => refresh({ ...state, day: state.day + days });
/** Five matters, so that the file is full. */
const deep = (day = 20): SimState => ['a', 'b', 'c', 'd'].reduce((state, id) => promise(state, id, 'Raghu', id), at(day, { rentDueDay: day - 1 }));

test('nobody is after anybody in the first two days', () => {
  assert.equal(trouble(at(2, { rentDueDay: 1 })), 0);
  assert.equal(trouble(at(3, { rentDueDay: 1 })), 1);
});

test('what is left alone grows, and one matter never fills the file', () => {
  const state = at(10, { rentDueDay: 9 });
  assert.equal(trouble(state), 1);
  assert.equal(trouble(later(state, 2)), 2);
  assert.equal(trouble(later(later(later(later(state, 2), 2), 2), 2)), 3);
});

test('paying the landlady empties the file, and she is paid only once', () => {
  const state = at(10, { rentDueDay: 9 });
  const [rent] = claims(state);
  const paid = settleClaim(state, 'rent', 100);
  assert.equal(paid.balanceInr, state.balanceInr - rent.sum! - 100);
  assert.equal(trouble(paid), 0);
  const poor = { ...state, balanceInr: rent.sum! - 1 };
  assert.equal(settleClaim(poor, 'rent'), poor, 'never below zero');
});

test('one call buys a day, and the second one costs respect', () => {
  const state = at(10, { rentDueDay: 9 });
  const once = ring(state, 'rent');
  assert.equal(trouble(once), 0);
  assert.equal(respectIn(once, 'lane'), respectIn(state, 'lane'));
  const again = ring({ ...once, day: 11 }, 'rent');
  assert.ok(respectIn(again, 'lane') < respectIn(once, 'lane') || respectIn(once, 'lane') === 0);
});

test('walking away works until four, and then it is a counter that does', () => {
  const state = later(at(10, { rentDueDay: 9 }), 2);
  assert.equal(trouble(shakeOff(state)), 0);
  assert.equal(trouble({ ...shakeOff(state), day: 13 }), 1, 'and he has one slip less in the morning');
  const four = ['a', 'b', 'c'].reduce((now, id) => promise(now, id, 'Raghu', id), at(20, { rentDueDay: 19 }));
  assert.equal(shakeOff(four), four);
  const booted = clamp(four);
  assert.ok(pressureOf(booted).clamped);
  assert.equal(trouble(counter(booted)), 2);
  assert.equal(pressureOf(counter(booted)).clamped, false);
});

test('an evening on plastic chairs ends at zero, and whoever was persuaded waits a week', () => {
  const state = deep();
  assert.equal(trouble(state), MOST);
  assert.ok(reckoningDue(state));
  const after = reckoned(state, ['rent']);
  assert.equal(trouble(after), 0);
  assert.equal(pressing({ ...after, day: 23 }).some(({ id }) => id === 'rent'), false);
  assert.equal(pressing({ ...after, day: 23 }).length, 4);
  assert.equal(pressing({ ...after, day: 28 }).length, 5);
});

test('a loan that is late has somebody from the bank behind it', () => {
  const loan = { id: 1, kind: 'personal' as const, label: 'cash', asset: null, value: 0, startDay: 1, principal: 5000, rate: 14, emi: 450, remaining: 10, dueDay: 14, late: 1, fees: 100, paused: false, auctionDay: null };
  const state = refresh(patchLife(at(15), 'loans', { active: [loan] }));
  assert.equal(claims(state)[0].sum, 550);
  assert.equal(claims(settleClaim(state, 'loan:1')).length, 0);
});

test('in a week in which nobody answers, everybody rings once a day at most, and is only counted', () => {
  let state = deep();
  const calls: string[] = [];
  for (let minute = 0; minute < 7 * 1440; minute += 10) {
    state = refresh({ ...state, day: 20 + Math.floor(minute / 1440), minuteOfDay: minute % 1440 });
    const caller = ringing(state);
    if (!caller) continue;
    calls.push(`${state.day} ${caller.who}`);
    state = missCall(state, caller.id);
  }
  assert.equal(new Set(calls).size, calls.length);
  assert.ok(calls.length >= 12 && calls.length <= 14, `the landlady and Raghu, who has four matters: ${calls.length}`);
  assert.equal(missedFrom(state, 'rent'), 7);
  assert.equal(missedFrom(ring(state, 'rent'), 'rent'), 0);
});

test('nobody rings at night, and whoever is late in the queue waits for the next day', () => {
  const state = { ...deep(), minuteOfDay: 1250 };
  const { id } = ringing(state)!;
  const after = missCall(state, id);
  assert.equal(ringing({ ...after, minuteOfDay: 1259 }), null);
  assert.equal(ringing({ ...after, minuteOfDay: 1400 }), null);
  const next = ringing({ ...after, day: after.day + 1, minuteOfDay: 545 });
  assert.ok(next);
});
