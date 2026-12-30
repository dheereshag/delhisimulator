import assert from 'node:assert/strict';
import test from 'node:test';
import { restyle } from '../../life/body.ts';
import { HEIGHTS, SKINS } from '../../life/look.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { familyTalk } from './family.ts';

const everyone = SKINS.flatMap((_, skin) => HEIGHTS.map((_, height) => restyle(createInitialState(), { skin, height })));
const heard = (state: SimState) => Array.from({ length: 90 }, (_, i) => familyTalk({ ...state, day: i + 1 })).filter(talk => talk !== null);

test('the family talks about once a week, and never in the first three days', () => {
  assert.ok([1, 2, 3].every(day => familyTalk({ ...createInitialState(), day }) === null));
  assert.equal(heard(createInitialState()).length, 15);
});

test('whatever he looks like, there are several topics, and Rekha never gets the last word on him', () => {
  for (const state of everyone) {
    const topics = new Set(heard(state));
    assert.ok(topics.size >= 4);
    for (const talk of topics) assert.notEqual(talk.at(-1)![0], 'Aunt Rekha');
  }
});
