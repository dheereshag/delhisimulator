import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialLife, lifeSchema } from './index.ts';

test('one damaged value does not take the rest of its slice with it', () => {
  const life = initialLife();
  const saved = { ...life, office: { ...life.office, stage: 'three', health: 31, sundays: [14] } };
  const { office } = lifeSchema.parse(saved);
  assert.deepEqual([office.stage, office.health, office.sundays], [0, 31, [14]]);
});

test('a slice that is not a slice at all starts afresh', () => {
  const life = initialLife();
  for (const office of ['nonsense', null, 7, []]) assert.deepEqual(lifeSchema.parse({ ...life, office }).office, life.office);
});

test('an undamaged life comes back as it was', () => {
  const life = initialLife();
  assert.deepEqual(lifeSchema.parse(JSON.parse(JSON.stringify(life))), JSON.parse(JSON.stringify(life)));
});
