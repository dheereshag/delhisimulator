import assert from 'node:assert/strict';
import test from 'node:test';
import { weave, type Weave } from './slalom.ts';

const row = [0, 40, 80, 120].map(x => ({ x, y: 100 }));

/** Rides past the row, choosing a side of every cone. */
function through(sides: number[], order = row): Weave | null {
  const step = Math.sign(order[1].x - order[0].x) * 20;
  let run: Weave | null = null;
  let at = { x: order[0].x - step, y: 100 };
  order.forEach(({ x }, i) => {
    for (const next of [{ x: x + step / 2, y: 100 + sides[i] * 12 }, { x: x + step, y: 100 }]) {
      run = weave(run, row, at, next, 0.1);
      at = next;
    }
  });
  return run;
}

test('weaving through the whole row counts, from either end', () => {
  assert.equal(through([1, -1, 1, -1])?.passed, 4);
  assert.equal(through([-1, 1, -1, 1], [...row].reverse())?.passed, 4);
});

test('staying on one side or starting in the middle does not', () => {
  assert.notEqual(through([1, 1, 1, 1])?.passed, 4);
  assert.equal(weave(null, row, { x: 30, y: 105 }, { x: 50, y: 105 }, 0.1), null);
});

test('riding past far away is not weaving', () => {
  assert.equal(weave(null, row, { x: -10, y: 190 }, { x: 10, y: 190 }, 0.1), null);
});
