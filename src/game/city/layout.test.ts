import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pieces } from '../art/landmarks/index.ts';
import { campuses, campusWalls, districtWalls } from '../district.ts';
import type { Rect } from '../map.ts';
import { PLACES } from '../places.ts';
import { surfaceAt } from '../surface.ts';
import type { Point } from '../systems/world.ts';
import { CITY, cityWalls, solids } from './layout.ts';

/** Half the width and height of someone's feet. */
const BODY = { x: 5, y: 4 };
const STEP = 4;

function blockedBy(walls: Rect[]): (x: number, y: number) => Rect | undefined {
  return (x, y) => walls.find(([left, top, w, h]) => x > left - BODY.x && x < left + w + BODY.x && y > top - BODY.y && y < top + h + BODY.y);
}

function canWalk(from: Point, to: Point, blocked: (x: number, y: number) => unknown): boolean {
  const seen = new Set<string>();
  const queue = [from];
  for (const { x, y } of queue) {
    if (Math.hypot(x - to.x, y - to.y) <= STEP * 1.5) return true;
    for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const next = { x: x + dx, y: y + dy };
      const key = next.x + ',' + next.y;
      if (seen.has(key) || Math.hypot(next.x - from.x, next.y - from.y) > 420 || blocked(next.x, next.y)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return false;
}

test('every piece in the layout has been drawn', () => {
  for (const { piece } of CITY) assert.ok(pieces[piece], piece);
});

for (const sunday of [false, true]) {
  test(`doors and kerbs are clear and joined by a path (${sunday ? 'Sunday' : 'weekday'})`, () => {
    const blocked = blockedBy([...cityWalls(sunday), ...campuses.flatMap(campusWalls), ...districtWalls()]);
    for (const { name, door, curb } of Object.values(PLACES)) {
      for (const [dx, dy] of [[0, 0], [8, 0], [-8, 0], [0, 6], [0, -6]]) {
        assert.equal(blocked(door.x + dx, door.y + dy), undefined, `${name} door`);
        assert.equal(blocked(curb.x + dx, curb.y + dy), undefined, `${name} kerb`);
      }
      assert.ok(canWalk(curb, door, blocked), `no way into ${name}`);
    }
  });
}

test('nothing solid stands on a road or in an office', () => {
  for (const put of CITY) {
    for (const [x, y, w, h] of solids(put)) {
      for (const [px, py] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2]]) {
        assert.notEqual(surfaceAt(px, py), 'road', `${put.piece} at ${put.x},${put.y}`);
        assert.ok(!campuses.some(c => px > c.x && px < c.x + 320 && py > c.y && py < c.y + 224), `${put.piece} at ${put.x},${put.y} is in an office`);
      }
    }
  }
});
