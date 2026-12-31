import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACTS, type Pose } from './acts.ts';
import { SCENES } from './cast.ts';
import { open, wayOut } from './ground.ts';

test('nobody walks or rides over the pond and the temple pool', () => {
  for (const [x, y] of [[1535, 1342], [1500, 1342], [1570, 1342], [1535, 1326], [1229, 1928], [1190, 1910], [1270, 1945]]) assert.ok(!open({ x, y }, 0), `${x},${y}`);
  assert.ok(open({ x: 1535, y: 1375 }, 4));
});

test('when a scene ends, everybody in it can walk away without going through a wall', () => {
  const stuck = SCENES.flatMap(({ id, cast }) => cast.flatMap(([who, x, y, act], n) => {
    const { dx = 0, dy = 0 }: Pose = ACTS[act](0, n);
    return wayOut({ x: x + dx, y: y + dy }) ? [] : [`${who} in ${id}`];
  }));
  assert.deepEqual(stuck, []);
});
