import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { askingPrice, boldness, complained, FADES, GIVES_UP, marksOn, MOST_MARKS, payRate, QUIET_DAYS, quiet, refuseRate, reportable, spine } from './rate.ts';

const rich = (day = 1): SimState => ({ ...createInitialState(), day, balanceInr: 100_000 });
const times = (n: number, change: (state: SimState) => SimState, state: SimState): SimState => Array.from({ length: n }).reduce<SimState>(change, state);

test('paying is remembered there and, more quietly, everywhere else', () => {
  const start = rich();
  const paid = payRate(start, 'land', 500);
  assert.equal(start.balanceInr - paid.balanceInr, 500);
  assert.ok(askingPrice(paid, 'land', 500)! > askingPrice(paid, 'registry', 500)!);
  assert.ok(askingPrice(paid, 'registry', 500)! > 500);
  assert.equal(boldness(start, 'land'), 'shy');
  assert.equal(boldness(times(2, state => payRate(state, 'land'), start), 'land'), 'familiar');
});

test('nobody can pay what he does not have', () => {
  const poor = { ...rich(), balanceInr: 499 };
  assert.equal(payRate(poor, 'land', 500), poor);
});

test('refusing with everything in order gets cheaper, and in the end they stop asking', () => {
  const once = refuseRate(rich(), 'land');
  assert.equal(askingPrice(once, 'land', 500), 400);
  const tired = times(GIVES_UP, state => refuseRate(state, 'land'), rich());
  assert.ok(quiet(tired, 'land'));
  assert.equal(askingPrice(tired, 'land'), null);
  assert.equal(spine(tired), GIVES_UP);
  assert.notEqual(askingPrice({ ...tired, day: 1 + QUIET_DAYS }, 'land'), null);
});

test('refusing with a gap in the file changes nothing', () => {
  const state = rich();
  assert.equal(refuseRate(state, 'land', false), state);
});

test('pencil marks have a limit and rub off', () => {
  const known = times(9, state => payRate(state, 'land', 100), rich());
  assert.equal(marksOn(known), MOST_MARKS);
  assert.equal(marksOn({ ...known, day: 1 + FADES * 2 }), MOST_MARKS - 2);
  assert.equal(marksOn({ ...known, day: 1 + FADES * 20 }), 0);
});

test('prices stay inside what anybody would dare to say', () => {
  const known = times(9, state => payRate(state, 'land', 100), rich());
  assert.ok(askingPrice(known, 'land', 500)! <= 1500);
  assert.ok(askingPrice(times(2, state => refuseRate(state, 'x'), rich()), 'x', 100)! >= 20);
});

test('a complaint within a week brings the money back and four quiet weeks', () => {
  const paid = payRate(rich(), 'land', 500);
  const later = { ...paid, day: 5 };
  assert.equal(reportable(later, 'land'), 500);
  const upheld = complained(later, 'land');
  assert.equal(upheld.balanceInr, 100_000);
  assert.ok(quiet(upheld, 'land'));
  assert.equal(marksOn(upheld), 0);
  assert.equal(reportable({ ...paid, day: 20 }, 'land'), 0);
});
