import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { engaged } from './attention.ts';

const base = createInitialState();
const life = (change: Partial<SimState['life']>): SimState => ({ ...base, life: { ...base.life, ...change } });

test('on the street and at home he has time, at a counter or a gym he has not', () => {
  assert.deepEqual([null, 'gali', 'flat', 'passport', 'gym', 'airport', 'hall'].map(stage => engaged(base, stage as never)), [false, false, false, true, true, true, true]);
});

test('a house visit, a move and a date come first', () => {
  const { property, dating } = base.life;
  assert.equal(engaged(life({ property: { ...property, visit: 'any' } }), null), true);
  assert.equal(engaged(life({ property: { ...property, packed: true } }), 'gali'), true);
  const meeting = life({ dating: { ...dating, plan: { who: 'anjali', kind: 'tea', day: 3, minute: 1080, late: false } } });
  assert.deepEqual([900, 1060, 1200].map(minuteOfDay => engaged({ ...meeting, day: 3, minuteOfDay }, null)), [false, true, false]);
  assert.equal(engaged({ ...meeting, day: 2, minuteOfDay: 1080 }, null), false);
});
