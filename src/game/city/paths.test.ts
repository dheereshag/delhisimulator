import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campuses, campusWalls, districtWalls } from '../district.ts';
import { LITTER } from '../knockables.ts';
import { surfaceAt } from '../surface.ts';
import type { Rect } from '../map.ts';
import { BOULEVARD } from './boulevard.ts';
import { cityWalls } from './layout.ts';
import { isZebra, LINKS, NODES, route, steps } from './paths.ts';

const trunks = BOULEVARD.map(({ x, y }): Rect => [x - 5, y - 6, 10, 6]);
const walls = [...trunks, ...cityWalls(false), ...cityWalls(true), ...campuses.flatMap(campusWalls), ...districtWalls()];

test('no path runs through a wall, or along a road', () => {
  const wrong = new Set<string>();
  for (const [from, links] of Object.entries(LINKS)) {
    for (const { to, zebra } of links) {
      for (const { x, y } of steps(NODES[from], NODES[to])) {
        const wall = walls.find(([left, top, w, h]) => x > left - 4 && x < left + w + 4 && y > top - 1 && y < top + h + 3);
        if (wall) wrong.add(`${from}-${to} at ${Math.round(x)},${Math.round(y)} hits ${wall}`);
        if (!zebra && surfaceAt(x, y) === 'road') wrong.add(`${from}-${to} is on the road at ${Math.round(x)},${Math.round(y)}`);
      }
    }
  }
  assert.deepEqual([...wrong], []);
});

test('nobody has to walk through what stands loose on the footpath', () => {
  const wrong = new Set<string>();
  for (const [from, links] of Object.entries(LINKS)) {
    for (const { to, zebra } of links) {
      if (zebra) continue;
      for (const at of steps(NODES[from], NODES[to])) {
        const thing = LITTER.find(({ x, y }) => Math.abs(x - at.x) < 9 && Math.abs(y - at.y) < 7);
        if (thing) wrong.add(`${from}-${to} meets the ${thing.kind} at ${thing.x},${thing.y}`);
      }
    }
  }
  assert.deepEqual([...wrong], []);
});

test('everybody can get everywhere', () => {
  for (const id of Object.keys(NODES)) assert.ok(route('mw', id).length || id === 'mw', id);
});

test('a walk from the metro to the gurudwara crosses only on the stripes', () => {
  const way = route('gate', 'temple');
  assert.deepEqual([way[0], way.at(-1)], ['gate', 'temple']);
  const zebras = way.filter((id, i) => i > 0 && isZebra(way[i - 1], id));
  assert.ok(zebras.length >= 3 && zebras.length <= 4);
});
