import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../../simulation.ts';
import { finish, take } from '../missions.ts';
import { raise } from './raise.ts';

test('the riders get ten rupees more for four weeks, and only after that evening', () => {
  const before = { ...createInitialState(), day: 20 };
  assert.equal(raise(before), 0);
  const { state } = finish(take(before, 'logout'), 'clean', 'stayed');
  assert.equal(raise(state), 10);
  assert.equal(raise({ ...state, day: 47 }), 10);
  assert.equal(raise({ ...state, day: 48 }), 0);
});
