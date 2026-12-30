import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patchStall } from '../../life/stall/trade.ts';
import { patchLife } from '../../life/index.ts';
import { createInitialState } from '../../simulation.ts';
import { ownRush, outcomeOf, raghuRush } from './shift.ts';

const owner = (upgrades: string[]) => patchStall(createInitialState(), { owned: true, upgrades });

test('what he bought for the stall is there in the rush', () => {
  assert.ok(!ownRush(owner([])).pantry!.includes('samosa'));
  assert.ok(ownRush(owner(['samosa'])).pantry!.includes('samosa'));
  assert.ok(ownRush(owner(['bench', 'speaker'])).calm! > ownRush(owner([])).calm!);
});

test('the first rush explains itself, and practice makes the crowd fussier', () => {
  const state = createInitialState();
  assert.ok(raghuRush(state).lesson);
  const old = patchLife(state, 'stats', { rushes: 40 });
  assert.ok(!raghuRush(old).lesson);
  assert.ok(raghuRush(old).level! > raghuRush(state).level!);
});

test('walking off brings no cups and no tips', () => {
  assert.deepEqual(outcomeOf({ finished: false, won: false, score: 40 }), { finished: false, score: 40, stars: 0, cups: 0, tips: 0 });
});
