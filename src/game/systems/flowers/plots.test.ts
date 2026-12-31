import assert from 'node:assert/strict';
import { test } from 'node:test';
import { plants } from '../../art/flowers.ts';
import { FLOWERS, KINDS } from '../../life/flowers.ts';
import { CAT_IDS } from '../../life/cats.ts';
import { postNow, ROUNDS } from '../cats/posts.ts';
import { PLOTS } from './plots.ts';

test('every plant has its own name and a picture', () => {
  assert.equal(new Set(PLOTS.map(({ id }) => id)).size, PLOTS.length);
  for (const { id, art } of PLOTS) assert.ok(art in plants, id);
});

test('every kind of flower grows somewhere', () => {
  for (const kind of KINDS) assert.ok(PLOTS.some(plot => plot.kind === kind), FLOWERS[kind].name);
});

test('every cat has a dry place, and goes there when it rains', () => {
  for (const id of CAT_IDS) {
    assert.ok(ROUNDS[id].rain.roof, id);
    assert.equal(postNow(id, 3, 700, 0.5), ROUNDS[id].rain);
    assert.ok(ROUNDS[id].day.includes(postNow(id, 3, 700, 0)));
    assert.ok(ROUNDS[id].night.includes(postNow(id, 3, 1300, 0)));
  }
});
