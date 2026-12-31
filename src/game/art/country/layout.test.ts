import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rect } from '../../map.ts';
import { CARRIAGEWAYS, LAYOUT, pieces, solidsOf } from './layout.ts';
import { route, STRETCHES } from './paths.ts';
import { ACRE_IDS, ACRES, PLACES } from './acres.ts';
import { BANKS, HOLES, inRect, LAND, SPOTS, STRIP } from './plan.ts';

const overlap = ([ax, ay, aw, ah]: Rect, [bx, by, bw, bh]: Rect): boolean => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;

test('every piece exists and stands on the land', () => {
  for (const { piece, x, y } of LAYOUT) {
    assert.ok(pieces[piece], piece);
    assert.ok(x >= 0 && x <= LAND.w && y >= 0 && y <= LAND.h, `${piece} at ${x}, ${y}`);
  }
});

test('nothing solid stands in a road, except the toll booths, which were built there', () => {
  for (const put of LAYOUT) {
    if (put.piece === 'booth') continue;
    for (const rect of solidsOf(put)) for (const road of CARRIAGEWAYS) assert.ok(!overlap(rect, road), `${put.piece} at ${put.x}, ${put.y}`);
  }
});

test('he can stand wherever somebody sends him, and work his strips', () => {
  const solids = [...BANKS, ...LAYOUT.flatMap(solidsOf)];
  const stands = [SPOTS.gate, SPOTS.stand, SPOTS.busStop, ...HOLES];
  for (const spot of stands) assert.ok(!solids.some(rect => inRect(rect, spot, 5)), JSON.stringify(spot));
  for (const { x, y } of PLACES) for (const put of LAYOUT) {
    if (put.piece === 'scarecrow') continue;
    for (const rect of solidsOf(put)) assert.ok(!overlap(rect, [x, y, STRIP.w, STRIP.h]), `${put.piece} on the strip at ${x}, ${y}`);
  }
  for (const id of ACRE_IDS) for (const spot of [ACRES[id].pump, ACRES[id].board]) assert.ok(!solids.some(rect => inRect(rect, { x: spot.x, y: spot.y + 8 }, 5)), `${id} ${JSON.stringify(spot)}`);
});

test('every path in the villages can be walked, whatever is standing there today', () => {
  const solids = [...BANKS, ...LAYOUT.filter(({ when }) => when !== 'fair' && when !== 'market').flatMap(solidsOf)];
  for (const [from, to] of STRETCHES) for (let t = 0; t <= 1; t += 0.02) {
    const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    assert.ok(!solids.some(rect => inRect(rect, at, 1)), `${JSON.stringify(from)} to ${JSON.stringify(to)} at ${Math.round(at.x)}, ${Math.round(at.y)}`);
  }
});

test('there is a way from everybody to everybody', () => {
  const ends = STRETCHES.flat();
  for (const to of ends) assert.ok(route(ends[0], to).length >= 1 && route(to, ends[0]).at(-1) === ends[0]);
});
