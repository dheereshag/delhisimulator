import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import { badNews, deliverNews, DISTRICTS, districts, earn, kept, respectIn, SAMOSA, takeKept, tierIn, treat } from './respect.ts';

const state = { ...createInitialState(), day: 5, balanceInr: 500 };

test('a quarter of anything large is next door by the morning', () => {
  const told = earn(state, 'market', 8);
  assert.equal(respectIn(told, 'market'), 18);
  assert.equal(respectIn(told, 'offices'), 10, 'the boy has not left yet');
  const morning = deliverNews({ ...told, day: 6 });
  assert.equal(respectIn(morning.state, 'offices'), 12);
  assert.equal(morning.state.life.respect.news.length, 0);
  assert.equal(earn(state, 'market', 4).life.respect.news.length, 0);
});

test('a samosa makes bad news late and half as bad, once', () => {
  const bad = earn(state, 'market', -8);
  assert.ok(badNews(bad));
  const fed = treat(bad);
  assert.equal(fed.balanceInr, 500 - SAMOSA);
  assert.equal(treat(fed), fed);
  assert.equal(deliverNews({ ...fed, day: 6 }).told.length, 0);
  assert.equal(respectIn(deliverNews({ ...fed, day: 7 }).state, 'offices'), 9);
});

test('news goes round the whole city, and nobody is thought of as less than nothing', () => {
  assert.equal(new Set(districts.map(id => DISTRICTS[id].next)).size, districts.length);
  assert.equal(respectIn(earn(state, 'permit', -50), 'permit'), 0);
  assert.equal(tierIn(earn(state, 'permit', 40), 'permit'), 2);
});

test('what is kept for him comes back after its days', () => {
  const taken = takeKept({ ...state, day: 10 }, 'sack');
  assert.ok(!kept(taken, 'sack', 7));
  assert.ok(kept({ ...taken, day: 17 }, 'sack', 7));
  assert.ok(kept(taken, 'cup'), 'one thing does not use up another');
});
