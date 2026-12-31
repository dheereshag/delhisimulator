import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lifeSchema } from '../life/index.ts';
import { createInitialState } from '../simulation.ts';
import { pet, petted, PETTING } from './pets.ts';

const fresh = createInitialState();
const bored = { ...fresh, life: { ...fresh.life, needs: { energy: 50, fun: 40 } } };

test('each animal counts once a day, and a reload does not make it forget', () => {
  const once = pet(bored, 'Biscuit');
  assert.equal(once.life.needs.fun, 40 + PETTING);
  const reloaded = { ...once, life: lifeSchema.parse(JSON.parse(JSON.stringify(once.life))) };
  assert.ok(petted(reloaded, 'Biscuit'));
  assert.equal(pet(reloaded, 'Biscuit'), reloaded);
  assert.equal(pet(reloaded, 'Naan').life.stats.petted, 2);
  assert.equal(pet({ ...reloaded, day: reloaded.day + 1 }, 'Biscuit').life.stats.petted, 2);
});

test('a save from before any of this still loads', () => {
  const { city, ...older } = bored.life;
  assert.deepEqual(lifeSchema.parse(older).city, city);
});
