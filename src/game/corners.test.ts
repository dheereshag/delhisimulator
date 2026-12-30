import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aroundCorner } from './corners.ts';

const down = { x: 0, y: 1 };
/** A wall below him with a gap that he fits through from `from` to `to` pixels to his side. */
const gap = (from: number, to: number) => (dx: number, dy: number): boolean => dy <= 0 || (dx >= from && dx <= to);

test('a doorway missed by a few pixels is still walked through', () => {
  assert.equal(aroundCorner(down, gap(-20, -3)), -1);
  assert.equal(aroundCorner(down, gap(4, 20)), 1);
});

test('nobody is pushed aside where the way is free, the wall is whole or the gap is far', () => {
  assert.equal(aroundCorner(down, gap(-5, 5)), 0);
  assert.equal(aroundCorner(down, gap(1, 0)), 0);
  assert.equal(aroundCorner(down, gap(9, 20)), 0);
});

test('it works sideways, and leaves diagonal steps and standing still alone', () => {
  assert.equal(aroundCorner({ x: -80, y: 0 }, (dx, dy) => gap(2, 9)(dy, -dx)), 1);
  assert.equal(aroundCorner({ x: 1, y: 1 }, () => false), 0);
  assert.equal(aroundCorner({ x: 0, y: 0 }, () => false), 0);
});

test('he does not slip along a wall into something beside him', () => {
  assert.equal(aroundCorner(down, (dx, dy) => dx === 0 ? dy <= 0 : dy > 0), 0);
});

test('nobody is drawn into a niche that he cannot walk through', () => {
  const niche = (deep: number) => (dx: number, dy: number): boolean => dy <= 0 || (dx >= 3 && dx <= 9 && dy <= deep);
  assert.equal(aroundCorner(down, niche(4)), 0);
  assert.equal(aroundCorner(down, niche(20)), 1);
});
