import assert from 'node:assert/strict';
import test from 'node:test';
import { HOMES, MARKET } from '../../life/property/homes.ts';
import { dwellingOf, standing } from './plan.ts';

test('every home has a place on the floor for each of its guests, and none of them is at the desk', () => {
  for (const home of MARKET) {
    const places = standing(home);
    const { laptop } = dwellingOf(home)!;
    assert.ok(places.length >= HOMES[home].guests, `${home} has ${places.length} places`);
    assert.ok(places.every(({ x, y }) => x - laptop.x > 40 || y < laptop.y), home);
  }
});

test('nobody at a party stands inside the host while there is another place', () => {
  for (const home of MARKET) {
    const [first, ...others] = standing(home);
    assert.deepEqual(standing(home, first).at(-1), first);
    assert.equal(standing(home, first).length, others.length + 1);
  }
});
