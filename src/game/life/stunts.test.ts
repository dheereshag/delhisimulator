import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { lifeSchema } from './index.ts';
import { DAILY_STUNTS, showOff } from './stunts.ts';

const repeat = (state: SimState, times: number): SimState => {
  let next = state;
  for (let i = 0; i < times; i++) next = showOff(next, 6, 1);
  return next;
};

test('the first stunt pays in full and an evening of doughnuts does not', () => {
  const start = createInitialState();
  assert.equal(showOff(start, 6, 1).life.skills.riding, 6);
  const evening = repeat(start, 500);
  assert.ok(evening.life.stunts.points <= DAILY_STUNTS);
  assert.ok(evening.life.skills.riding <= DAILY_STUNTS * 1.25);
  assert.ok(evening.life.needs.fun < start.life.needs.fun + 10);
});

test('tomorrow it is new again', () => {
  const tired = repeat(createInitialState(), 500);
  const [before, after] = [tired.life.skills.riding, showOff({ ...tired, day: tired.day + 1 }, 6, 1).life.skills.riding];
  assert.ok(after - before >= 6);
});

test('a save from before there were stunts still loads', () => {
  const { stunts: _, ...older } = createInitialState().life;
  assert.deepEqual(lifeSchema.parse(older).stunts, { day: 0, points: 0 });
});
