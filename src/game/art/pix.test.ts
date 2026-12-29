import assert from 'node:assert/strict';
import test from 'node:test';
import { Pix } from './pix.ts';

test('repeated colors preserve RGBA blending, clipping and sprite frame offsets', () => {
  const pix = new Pix(4, 1);
  pix.offset(1);
  pix.rect(0, 0, 4, 1, '#ff0080');
  pix.dot(0, 0, '#ff0080', 0.5);
  pix.dot(1, 0, '#00ff00', 0.5);
  pix.dot(2, 0, '#00ff00');
  assert.deepEqual([...pix.data], [
    0, 0, 0, 0, 255, 0, 128, 255, 128, 128, 64, 255, 0, 255, 0, 255,
  ]);
});
