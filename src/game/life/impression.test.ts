import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { restyle } from './body.ts';
import { BORN_WITH, impression, JUDGES, LOOKS_AFTER, looksBias, presence } from './impression.ts';
import { HEIGHTS, SKINS } from './look.ts';

const him = (skin: number, height: number): SimState => restyle(createInitialState(), { skin, height });
const everyone = SKINS.flatMap((_, skin) => HEIGHTS.map((_, height) => him(skin, height)));

test('the prejudice stays small, and only exists in people who have it', () => {
  assert.equal(looksBias(him(0, 0), JUDGES.app), -1);
  assert.equal(looksBias(him(7, 3), JUDGES.app), 1);
  assert.ok(everyone.every(state => looksBias(state, JUDGES.nobody) === 0));
});

test('no face in the game is worth as much as a little decency', () => {
  const [kind, careless] = [0.7, 0.55];
  const worst = Math.min(...everyone.map(state => impression(state, JUDGES.app, kind)));
  const best = Math.max(...everyone.map(state => impression(state, JUDGES.app, careless)));
  assert.ok(worst > best);
  assert.ok(LOOKS_AFTER > 2 * BORN_WITH);
});

test('a wash and an ironed shirt count for more than height and skin together', () => {
  const scruffy = him(5, 1);
  const later = 3 * 24 * 60;
  const neat = { ...scruffy, outfit: 'formal' as const, hygiene: { ...scruffy.hygiene, cleanUntil: later, scentUntil: later, breathUntil: later } };
  const effort = LOOKS_AFTER * (presence(neat) - presence(scruffy));
  assert.ok(effort > BORN_WITH * looksBias(him(7, 3), JUDGES.app));
});
