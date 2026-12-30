import assert from 'node:assert/strict';
import test from 'node:test';
import { campuses } from '../../district.ts';
import { STAGES } from '../../places.ts';
import { openAir } from './openAir.ts';

test('it rains on the street and the terrace, and not in anybody’s office, room or corridor', () => {
  assert.equal(openAir(700, 334), true);
  const [x, y] = STAGES.terrace.rect;
  assert.equal(openAir(x + 100, y + 200), true);
  for (const campus of campuses) {
    assert.equal(openAir(campus.x + 150, campus.y + 100), false, campus.id);
    assert.equal(openAir(campus.x + 150, campus.y + 175), true, `in front of ${campus.id}`);
  }
  assert.equal(openAir(100, 120), false);
  assert.equal(openAir(100, 240), false);
  assert.equal(openAir(1900, 200), false);
});
