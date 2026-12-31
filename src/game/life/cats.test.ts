import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { CAT_IDS, catKnown, clumsy, feedCat, FOODS, housemate, knockedOver, mayStroke, moveIn, MOVES_IN, moveOut, profile, strokeCat } from './cats.ts';

const start = (cash = 500): SimState => ({ ...createInitialState(), balanceInr: cash });

test('a hand is accepted once there is some trust, and counts once a day', () => {
  assert.equal(mayStroke(start(), 'postmaster'), false);
  const once = strokeCat(start(), 'custard');
  assert.equal(catKnown(once, 'custard').trust, 1);
  assert.equal(strokeCat(once, 'custard'), once);
});

test('food costs money before it takes time, and never money he does not have', () => {
  const before = start();
  const after = feedCat(before, 'tax', 'fish');
  assert.equal(before.balanceInr - after.balanceInr, FOODS.fish.price);
  assert.ok(after.minuteOfDay > before.minuteOfDay);
  assert.equal(feedCat(after, 'tax', 'fish'), after);
  const poor = start(5);
  assert.equal(feedCat(poor, 'tax', 'fish'), poor);
});

test('every cat can be won with what it likes, within four days', () => {
  for (const id of CAT_IDS) {
    let state = start(5000);
    for (let day = 1; day <= 4; day++) state = strokeCat(feedCat({ ...state, day }, id, profile(id).likes), id);
    assert.ok(catKnown(state, id).trust >= MOVES_IN, id);
    assert.equal(housemate(moveIn(state, id)), id);
  }
});

test('one cat at home, and it can always go back', () => {
  let state = start(5000);
  for (let day = 1; day <= 4; day++) for (const id of ['custard', 'auditor'] as const) state = feedCat({ ...state, day }, id, 'milk');
  const home = moveIn(state, 'custard');
  assert.equal(housemate(moveIn(home, 'auditor')), 'custard');
  assert.equal(housemate(moveOut(home)), null);
  assert.equal(catKnown(moveOut(home), 'custard').trust, catKnown(home, 'custard').trust);
});

test('things fall now and then, and never on two days in a row', () => {
  let state = start(5000);
  for (let day = 1; day <= 4; day++) state = feedCat({ ...state, day }, 'custard', 'milk');
  state = moveIn(state, 'custard');
  const falls: number[] = [];
  for (let day = 5; day < 65; day++) {
    state = { ...state, day };
    if (!clumsy(state)) continue;
    falls.push(day);
    state = knockedOver(state);
  }
  assert.ok(falls.length > 5 && falls.length < 21, String(falls.length));
  assert.ok(falls.every((day, i) => !i || day - falls[i - 1] >= 3));
});
