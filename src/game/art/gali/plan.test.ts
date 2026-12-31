import assert from 'node:assert/strict';
import test from 'node:test';
import { DOORS, FLOORS, GATE, inLane, LANE, LENGTH, local, onCityMap, place, ROAD_END, route, RUN, sidestep, wallsAround, wayOut } from './plan.ts';

const reached = (): Set<string> => {
  const walls = wallsAround(FLOORS, [0, 0, LANE.w, LANE.h]);
  const solid = (x: number, y: number): boolean => walls.some(([l, t, w, h]) => x + 5 > l && x - 5 < l + w && y > t && y - 8 < t + h);
  const seen = new Set<string>();
  const queue = [{ x: GATE.x, y: GATE.y }];
  while (queue.length) {
    const { x, y } = queue.pop()!;
    const id = `${x},${y}`;
    if (seen.has(id) || x < 0 || y < 0 || x > LANE.w || y > LANE.h || solid(x, y)) continue;
    seen.add(id);
    for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) queue.push({ x: x + dx, y: y + dy });
  }
  return seen;
};

test('walls fill everything that is not floor, and nothing that is', () => {
  const walls = wallsAround(FLOORS, [0, 0, LANE.w, LANE.h]);
  for (let x = 2; x < LANE.w; x += 9) for (let y = 2; y < LANE.h; y += 9) {
    const covered = walls.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h);
    const open = FLOORS.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h);
    assert.equal(covered, !open, `${x}, ${y}`);
  }
  assert.ok(walls.length < 40);
});

test('the arrow for a pushed scooter points to the turning, from either side', () => {
  assert.deepEqual([{ x: 150, y: 170 }, { x: 600, y: 166 }, { x: 746, y: 180 }, { x: 900, y: 173 }, { x: 740, y: 230 }].map(wayOut), ['→', '→', '↓', '←', '↓']);
});

test('one turning, wide enough for two people and a scooter, and not far', () => {
  assert.ok(RUN[3] >= 56);
  assert.ok(FLOORS.every(([, , w]) => w >= 56));
  assert.equal(route(GATE, ROAD_END).length, 4);
  assert.ok(LENGTH < 760, String(LENGTH));
});

test('a corner he presses against lets him round, and a wall does not', () => {
  const walls = wallsAround(FLOORS, [0, 0, LANE.w, LANE.h]);
  const side = (x: number, y: number, dx: number, dy: number, solids = walls) => sidestep([x - 8, y - 9, 16, 8], { x: dx, y: dy }, solids);
  assert.deepEqual(side(716, 207, 0, 1), { x: 1, y: 0 });
  assert.deepEqual(side(776, 207, 0, 1), { x: -1, y: 0 });
  assert.deepEqual(side(746, 207, 0, 1), { x: 0, y: 0 });
  assert.deepEqual(side(300, 207, 0, 1), { x: 0, y: 0 });
  assert.deepEqual(side(716, 207, 1, 1), { x: 0, y: 0 });
  const board = [...walls, [618, 149, 31, 10]] as const;
  assert.deepEqual(side(610, 166, 1, 0, [...board]), { x: 0, y: 1 }, 'round the ironing board');
});

test('he can walk from his gate to the main road', () => {
  const seen = [...reached()].map(id => id.split(',').map(Number));
  assert.ok(seen.some(([x, y]) => Math.hypot(x - ROAD_END.x, y - ROAD_END.y) < 8));
});

test('everybody walks inside the lane, corners included', () => {
  const doors = Object.values(DOORS).map(({ x, y }) => ({ x, y: y + 10 }));
  for (const from of doors) for (const to of [...doors, ROAD_END]) {
    const points = [from, ...route(from, to)];
    assert.deepEqual(points.at(-1), to);
    for (const [i, b] of points.slice(1).entries()) for (let t = 0; t <= 1; t += 0.1) {
      const a = points[i];
      const at = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      assert.ok(inLane(at), `${Math.round(at.x)}, ${Math.round(at.y)}`);
    }
  }
});

test('the plan and the map agree', () => {
  assert.deepEqual(local(place({ x: 12, y: 34 })), { x: 12, y: 34 });
  const mouth = onCityMap(place(ROAD_END));
  assert.ok(Math.abs(mouth.x - 136) < 2 && Math.abs(mouth.y - 316) < 2);
});
