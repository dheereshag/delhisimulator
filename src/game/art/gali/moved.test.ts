import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGES } from '../../places.ts';
import { inLane, local } from './plan.ts';
import { rehoused } from './moved.ts';

const [LEFT, TOP] = STAGES.gali.rect;

test('wherever he stood in the old lane, he stands in the new one', () => {
  for (let x = 0; x <= 1000; x += 20) for (let y = 0; y <= 620; y += 10) {
    const now = local(rehoused({ x: LEFT + x, y: TOP + y }));
    assert.ok(inLane(now), `${x}, ${y} went to ${now.x}, ${now.y}`);
  }
});

test('his own gate has not moved, and nor has the city', () => {
  assert.deepEqual(local(rehoused({ x: LEFT + 118, y: TOP + 163 })), { x: 118, y: 163 });
  assert.deepEqual(local(rehoused({ x: LEFT + 516, y: TOP + 366 })), { x: 516, y: 170 });
  assert.deepEqual(rehoused({ x: 900, y: 360 }), { x: 900, y: 360 });
});
