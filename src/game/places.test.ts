import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { stageAt, STAGES, TOTAL_HEIGHT, viewBounds, type StageId } from './places.ts';

test('stages stay inside the world and far enough apart for any window', () => {
  const rows = Object.values(STAGES).map(({ rect }) => rect).sort((a, b) => a[1] - b[1]);
  let bottom: number = WORLD_HEIGHT;
  for (const [x, y, w, h] of rows) {
    assert.ok(x >= 0 && x + w <= WORLD_WIDTH);
    assert.ok(y - bottom >= 400, `only ${y - bottom} px above y ${y}`);
    bottom = y + h;
  }
  assert.ok(TOTAL_HEIGHT - bottom >= 400);
});

test('a point on a stage finds that stage and frames it', () => {
  for (const [id, { rect }] of Object.entries(STAGES)) {
    const [x, y, w, h] = rect;
    assert.equal(stageAt(x + w / 2, y + h / 2), id as StageId);
    assert.deepEqual(viewBounds(x + w / 2, y + h / 2), rect);
  }
  assert.equal(stageAt(600, 300), null);
  assert.deepEqual(viewBounds(600, 300), [0, 0, WORLD_WIDTH, WORLD_HEIGHT]);
});
