import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { blooming, buyBunch, choices, FLOWERS, flowersOf, flowersSchema, gaveToday, glassWilt, HANDFUL, KINDS, mayTie, novelty, pickFrom, putInWater, takeOut, tie, wilt, worthGiving } from './flowers.ts';
import { ANYBODY, TASTES } from './flowers/people.ts';
import { giveFlower, type Person } from './flowers/giving.ts';
import { lifeSchema } from './index.ts';
import { friendOf } from './social.ts';
import { bondOf, setBond } from './dating/state.ts';

const WINTER = 14;
const on = (day: number, state: SimState = createInitialState()): SimState => ({ ...state, day });
const rose = { id: 'bed', kind: 'rose' } as const;
const aunty: Person = { circle: 'friend', id: 'aunty' };

const holding = (state: SimState, ...kinds: (typeof KINDS)[number][]): SimState =>
  kinds.reduce((now, kind, i) => ({ ...now, life: { ...now.life, flowers: { ...now.life.flowers, bunch: [...now.life.flowers.bunch, { kind, day: state.day - i * 0 }] } } }), state);

test('a picked plant has nothing until its days are over', () => {
  const picked = pickFrom(on(WINTER), rose);
  assert.equal(flowersOf(picked).bunch.length, 1);
  assert.equal(blooming(picked, rose), false);
  assert.equal(blooming(on(WINTER + FLOWERS.rose.regrows - 1, picked), rose), false);
  assert.equal(blooming(on(WINTER + FLOWERS.rose.regrows, picked), rose), true);
});

test('nothing grows out of season, and something grows in every season', () => {
  assert.equal(blooming(on(WINTER), { id: 'x', kind: 'sunflower' }), false);
  for (const day of [3, 14, 25, 36, 48]) assert.ok(KINDS.filter(kind => blooming(on(day), { id: 'x', kind })).length >= 3);
});

test('two hands hold only so many', () => {
  let state = on(WINTER);
  for (let i = 0; i < 20; i++) state = pickFrom(state, { id: 'bed-' + i, kind: 'rose' });
  assert.equal(flowersOf(state).bunch.length, HANDFUL);
});

test('a flower is over after a day or two, and water keeps it longer', () => {
  for (const kind of KINDS) {
    assert.equal(wilt({ kind, day: 5 }, 5), 0);
    assert.equal(wilt({ kind, day: 5 }, 8), 2);
  }
  const home = putInWater(pickFrom(on(WINTER), rose));
  assert.equal(flowersOf(home).bunch.length, 0);
  assert.equal(glassWilt(on(WINTER + 2, home)), 0);
  assert.equal(glassWilt(on(WINTER + 4, home)), 2);
  assert.equal(worthGiving(takeOut(on(WINTER + 2, home))).length, 1);
  assert.equal(worthGiving(takeOut(on(WINTER + 4, home))).length, 0);
});

test('a string needs three stems of more than one kind', () => {
  assert.equal(mayTie(holding(on(WINTER), 'rose', 'rose', 'rose')), false);
  const tied = tie(holding(on(WINTER), 'rose', 'rose', 'marigold'));
  assert.equal(flowersOf(tied).tied, true);
  const { state, taken } = giveFlower(tied, aunty, 'bunch');
  assert.ok(taken);
  assert.equal(flowersOf(state).bunch.length, 0);
});

test('one a day each, and less every day in a row', () => {
  const start = holding(on(WINTER), 'marigold', 'marigold');
  const { state } = giveFlower(start, aunty, 'marigold');
  assert.ok(gaveToday(state, 'aunty'));
  assert.equal(choices(state).length, 1);
  const first = friendOf(state, 'aunty').points - friendOf(start, 'aunty').points;
  const next = on(WINTER + 1, state);
  const second = friendOf(giveFlower(next, aunty, 'marigold').state, 'aunty').points - friendOf(next, 'aunty').points;
  assert.ok(first > second && second > 0, `${first} then ${second}`);
  assert.equal(novelty(on(WINTER + 20, state), 'aunty'), 1);
});

test('somebody who refuses leaves him with the flower', () => {
  const { state, taken } = giveFlower(holding(on(WINTER), 'rose'), { circle: 'enclave', id: 'mahipal' }, 'rose');
  assert.equal(taken, false);
  assert.equal(flowersOf(state).bunch.length, 1);
});

test('a flower settles no quarrel and wins no stranger', () => {
  const start = holding(on(WINTER), 'jasmine');
  const stranger = giveFlower(start, { circle: 'woman', id: 'noor' }, 'jasmine').state;
  assert.equal(bondOf(stranger, 'noor').interest, bondOf(start, 'noor').interest);
  const angry = setBond(start, 'noor', { stage: 'together', quarrel: 'late', interest: 50, comfort: 50 });
  const { state, taken } = giveFlower(angry, { circle: 'woman', id: 'noor' }, 'jasmine');
  assert.equal(taken, false);
  assert.equal(bondOf(state, 'noor').comfort, 50);
  assert.equal(bondOf(state, 'noor').quarrel, 'late');
});

test('the nursery takes money only from somebody who has it', () => {
  assert.equal(buyBunch({ ...on(WINTER), balanceInr: 20 }).balanceInr, 20);
  assert.equal(flowersOf(buyBunch({ ...on(WINTER), balanceInr: 500 })).tied, true);
});

test('everybody has words, nobody has the same ones, and old saves have empty hands', () => {
  const words = [...Object.values(TASTES).flatMap(({ love, thanks }) => love ? [love, thanks] : [thanks]), ...ANYBODY];
  assert.equal(new Set(words).size, words.length);
  for (const [id, { loves, love }] of Object.entries(TASTES)) assert.equal(!!loves, !!love, id);
  const { flowers: _flowers, cats: _cats, ...old } = createInitialState().life;
  const loaded = lifeSchema.parse(old);
  assert.deepEqual(loaded.flowers, flowersSchema.parse({}));
  assert.equal(loaded.cats.home, null);
});
