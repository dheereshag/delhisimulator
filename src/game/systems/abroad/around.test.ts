import assert from 'node:assert/strict';
import test from 'node:test';
import type { Rect } from '../../map.ts';
import { blocked, wayRound } from './around.ts';

/** A river with a bridge, a gravel garden behind it, and houses along the top, as in Kyoto. */
const TOWN: readonly Rect[] = [[0, 0, 1040, 160], [596, 160, 116, 28], [608, 240, 92, 60], [726, 168, 176, 56]];
const CLIFF: readonly Rect[] = [[684, 0, 60, 300]];

function walk(solid: readonly Rect[], x: number, y: number, way: 1 | -1): { x: number; wet: boolean } {
  let wet = false;
  for (let i = 0; i < 4000 && x > -20 && x < 1060; i++) {
    const round = wayRound(solid, x, y, way);
    if (round === 'shut') way = way > 0 ? -1 : 1;
    else if (round !== null) y += Math.sign(round - y) * Math.min(Math.abs(round - y), 0.6);
    x += way * 0.5;
    wet ||= solid.some(([left, top, w, h]) => x > left && x < left + w && y > top && y < top + h);
  }
  return { x, wet };
}

test('everybody crosses the river by the bridge and goes round the garden', () => {
  for (const y of [178, 196, 212, 236, 262, 286]) for (const way of [1, -1] as const) {
    const { x, wet } = walk(TOWN, way > 0 ? 0 : 1040, y, way);
    assert.equal(wet, false, `from ${y}, ${way}`);
    assert.ok(way > 0 ? x > 1040 : x < 0);
  }
});

test('nobody walks through a cliff: one turns round', () => {
  assert.ok(walk(CLIFF, 100, 220, 1).x < 0);
  assert.ok(walk(CLIFF, 900, 220, -1).x > 1040);
  assert.ok(blocked(CLIFF, 700, 220) && !blocked(CLIFF, 760, 220));
});
