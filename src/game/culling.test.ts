import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inView, type Placed } from './culling.ts';

const view = { scrollX: 1000, scrollY: 500, width: 430, height: 270 };
const tree: Placed = { x: 1200, y: 600, scaleX: 1, scaleY: 1, scrollFactorX: 1, scrollFactorY: 1, frame: { realWidth: 40, realHeight: 60 } };

test('only what cannot be on the screen is left out', () => {
  assert.ok(inView(tree, view));
  assert.ok(inView({ ...tree, x: 970 }, view), 'its edge still shows');
  assert.ok(!inView({ ...tree, x: 700 }, view));
  assert.ok(!inView({ ...tree, y: 1200 }, view));
  assert.ok(inView({ ...tree, x: 0, y: 0, frame: { realWidth: 2208, realHeight: 2208 } }, view), 'the ground, drawn from its corner');
  assert.ok(inView({ ...tree, x: 700, scaleX: -9 }, view), 'large ones reach further, mirrored or not');
  assert.ok(inView({ ...tree, x: 200, y: 100, scrollFactorX: 0, scrollFactorY: 0 }, view), 'pinned to the screen');
});
