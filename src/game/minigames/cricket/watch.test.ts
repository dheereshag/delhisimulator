import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Flat } from './field.ts';
import { FIELDS } from './fielding.ts';
import type { Outcome } from './rally.ts';
import { Watch } from './watch.ts';

const spots: Flat[] = FIELDS.spread.map(([x, z]) => ({ x, z }));
const hit = (way: number, runs = 4): Outcome => ({ runs, out: null, who: null, boundary: runs === 4 || runs === 6 ? runs : 0, wide: false, window: false, note: '', way });
/** Degrees between a direction and whoever stands closest to it. */
const gapAt = (way: number, field: readonly Flat[]): number => Math.min(...field.map(({ x, z }) => Math.abs(Math.atan2(x, z - 1.3) * 180 / Math.PI - way)));

test('the same shot twice puts somebody in its way, and nobody else moves', () => {
  const watch = new Watch(2);
  watch.remember(hit(70));
  assert.deepEqual([watch.moved, watch.place(spots)], [false, spots]);
  watch.remember(hit(66));
  const placed = watch.place(spots);
  assert.ok(watch.moved && gapAt(66, placed) < 6);
  assert.equal(placed.filter((spot, i) => spot !== spots[i]).length, 1);
  watch.remember(hit(68));
  assert.equal(watch.moved, false, 'he is there already');
});

test('dots teach a captain nothing, and he goes back when the hitting stops', () => {
  const watch = new Watch(2);
  for (let i = 0; i < 4; i++) watch.remember(hit(-60, 0));
  assert.deepEqual(watch.place(spots), spots);
  watch.remember(hit(-60, 1));
  watch.remember(hit(-60, 1));
  assert.ok(gapAt(-60, watch.place(spots)) < 6);
  for (const way of [40, 0, 75, -20, 20]) watch.remember(hit(way));
  assert.deepEqual(watch.place(spots), spots);
});

test('sixes send somebody deep, and singles bring him in', () => {
  const far = (runs: number): number => {
    const watch = new Watch(1);
    watch.remember(hit(0, runs));
    return Math.max(...watch.place(spots).filter(spot => !spots.includes(spot)).map(({ z }) => z));
  };
  assert.ok(far(6) > 22 && far(1) < 12);
});
