import assert from 'node:assert/strict';
import test from 'node:test';
import { cityWalls } from './city/layout.ts';
import { LITTER, NATURE, sideOf, ROWS, struck } from './knockables.ts';
import { PLACES } from './places.ts';
import { BREAKERS, surfaceAt } from './surface.ts';

const gentle = { vx: 40, vy: 0 };
const fast = { vx: 220, vy: 0 };

test('a hit at speed throws a cone up and onwards, and a nudge only slides it', () => {
  const [flying, nudged] = [struck('cone', fast, { x: 0, y: 1 }, 0.5), struck('cone', gentle, { x: 0, y: 1 }, 0.5)];
  assert.ok(flying.vx > 130 && flying.vy > 0 && flying.climb > 100);
  assert.equal(nudged.climb, 0);
});

test('a football leaves faster than what kicked it', () => {
  assert.ok(struck('football', gentle, { x: 1, y: 0 }, 0.5).vx > gentle.vx);
});

test('nothing slips between two frames of riding', () => {
  const { far, y } = sideOf({ x: 0, y: 100 }, { x: 60, y: 100 }, { x: 30, y: 102 });
  assert.ok(far < NATURE.cone.size && y > 0);
  assert.ok(sideOf({ x: 0, y: 100 }, { x: 60, y: 100 }, { x: 80, y: 100 }).far > 15);
});

test('everything stands in the open, clear of walls and doorways', () => {
  const walls = [...cityWalls(false), ...cityWalls(true)];
  for (const { kind, x, y } of LITTER) {
    const spot = `${kind} at ${x}, ${y}`;
    assert.ok(!walls.some(([left, top, w, h]) => x > left - 5 && x < left + w + 5 && y > top - 3 && y < top + h + 3), spot);
    assert.ok(Object.values(PLACES).every(({ door }) => Math.hypot(door.x - x, door.y - y) > 24), spot);
  }
});

test('the slaloms are on the road, even, and away from the breakers', () => {
  for (const row of ROWS) {
    const gaps = row.slice(1).map((cone, i) => Math.hypot(cone.x - row[i].x, cone.y - row[i].y));
    assert.ok(gaps.every(gap => gap > 60 && gap < 80));
    assert.ok(row.every(({ x, y }) => surfaceAt(x, y) === 'road' && BREAKERS.every(hump => Math.hypot(hump.x - x, hump.y - y) > 45)));
    const loose = LITTER.filter(litter => litter.row === undefined);
    assert.ok(row.every(({ x, y }) => loose.every(litter => Math.hypot(litter.x - x, litter.y - y) > 50)));
  }
});
