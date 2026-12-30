import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { RIVALS } from '../minigames/golgappa/rivals.ts';
import { awayOn } from './treats/away.ts';
import { purse, settleContest, STAKE } from './treats/contest.ts';
import { affordable, burn, COURAGE, DISH_IDS, dishOf, dishOfTheDay, order, priceOf, promise, queueAt, regretChance, servedAt, shut, STALL_IDS, STAMPS } from './treats/food.ts';
import { initialTreats, patchTreats, treatsOf, treatsSchema } from './treats.ts';

const DAYS = Array.from({ length: 112 }, (_, i) => i + 1);
/** A dry evening on which everybody is at his stall. */
const EVENING = DAYS.find(day => STALL_IDS.every(id => !shut({ day, minuteOfDay: 19 * 60 }, id)))!;
const hungry = (change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day: EVENING, minuteOfDay: 19 * 60, balanceInr: 5000, health: 40, ...change });

test('there are at least ten dishes on any day, and every stall has something to sell', () => {
  for (const day of DAYS) {
    const menus = STALL_IDS.map(id => servedAt(id, day));
    assert.ok(menus.every(menu => menu.length > 0));
    assert.ok(menus.flat().length >= 10);
  }
});

test('the dish of the day is sold that day, and is cheaper', () => {
  for (const day of DAYS) {
    const dish = dishOfTheDay(day);
    assert.notEqual(dishOf(dish).stall, awayOn(day));
    assert.ok(servedAt(dishOf(dish).stall, day).includes(dish));
    assert.ok(priceOf(dish, day) < dishOf(dish).price);
  }
  assert.ok(new Set(DAYS.map(dishOfTheDay)).size > 8);
});

test('stalls keep their hours, and nobody is away on a Sunday', () => {
  assert.equal(shut({ day: 7, minuteOfDay: 9 * 60 }, 'chole'), 'early');
  assert.equal(shut({ day: 7, minuteOfDay: 23.8 * 60 }, 'chole'), 'late');
  for (const day of DAYS.filter(day => day % 7 === 0)) assert.equal(awayOn(day), null);
});

test('the queue is longest in the evening and never endless', () => {
  const total = (hour: number): number => DAYS.reduce((sum, day) => sum + queueAt({ day, minuteOfDay: hour * 60 }, 'momo'), 0);
  assert.ok(total(20.5) > total(17));
  for (const day of DAYS) assert.ok(queueAt({ day, minuteOfDay: 20.5 * 60 }, 'momo') <= 8);
});

test('a plate costs what it says and does what it promised', () => {
  const state = hungry();
  const { hp } = promise(state, 'soup');
  const { state: next, meal } = order(state, { dish: 'soup' }, 0.9);
  assert.equal(next.balanceInr, state.balanceInr - priceOf('soup', EVENING));
  assert.equal(meal.hp, hp);
  assert.ok(next.health > state.health);
  assert.deepEqual(treatsOf(next).tried, ['soup']);
});

test('the fifth plate does him little good', () => {
  let state = hungry();
  const first = promise(state, 'flatbread').hp;
  for (let i = 0; i < 4; i++) state = order(state, { dish: 'flatbread' }, 0.9).state;
  assert.ok(promise(state, 'flatbread').hp < first / 2);
});

test('each stall stamps once a day, and a full card is one free plate', () => {
  let state = hungry();
  state = order(order(state, { dish: 'momos' }, 0.9).state, { dish: 'crisp' }, 0.9).state;
  assert.equal(treatsOf(state).stamps, 1);
  state = patchTreats(state, { stamps: STAMPS - 1 });
  const { state: full, meal } = order(state, { dish: 'kulfi' }, 0.9);
  assert.equal(meal.card, true);
  assert.deepEqual([treatsOf(full).stamps, treatsOf(full).cards], [0, 1]);
  const free = order(full, { dish: 'bread', free: true }, 0.9).state;
  assert.equal(free.balanceInr, full.balanceInr);
  assert.equal(treatsOf(free).cards, 0);
  assert.equal(affordable(free, { dish: 'bread', free: true }), false);
});

test('chilli hurts until he is used to it', () => {
  let state = hungry();
  const before = burn(state, 2);
  assert.ok(before > 0.55);
  assert.ok(promise(state, 'momos', 2).hp < promise(state, 'momos', 0).hp);
  for (let i = 0; i < 25; i++) state = order({ ...state, day: EVENING + i, minuteOfDay: 19 * 60, balanceInr: 900 }, { dish: 'momos', spice: 2 }, 0.9).state;
  assert.equal(burn(state, 2), 0);
});

test('nobody regrets the first nine', () => {
  assert.equal(regretChance(COURAGE), 0);
  assert.ok(regretChance(COURAGE + 3) > 0.2);
  const one = order(hungry(), { dish: 'puffs' }, 0);
  assert.equal(one.meal.regret, false);
  assert.equal(order(one.state, { dish: 'puffs' }, 0).meal.regret, true);
});

test('tasting everything is noticed once', () => {
  const state = patchTreats(hungry(), { tried: DISH_IDS.filter(id => id !== 'kulfi') });
  const { state: next, meal } = order(state, { dish: 'kulfi' }, 0.9);
  assert.equal(meal.all, true);
  assert.equal(order(next, { dish: 'kulfi' }, 0.9).meal.all, false);
});

test('a contest pays its purse once and costs the bill otherwise', () => {
  const state = hungry();
  const won = settleContest(state, 0, { finished: true, won: true, score: 90, extra: { eaten: 14 } }, 0.9);
  assert.equal(won.result.cash, RIVALS[0].prize);
  assert.equal(treatsOf(won.state).rival, 1);
  assert.equal(won.state.life.records.golgappaBest, 90);
  assert.equal(purse(won.state, 0), 0);
  const lost = settleContest(won.state, 1, { finished: true, won: false, score: 10, extra: { eaten: 5 } }, 0.9);
  assert.equal(lost.result.cash, -STAKE);
  assert.equal(treatsOf(lost.state).rival, 1);
});

test('a life from before all this starts at the beginning', () => {
  assert.deepEqual(treatsSchema.parse({}), initialTreats());
  assert.deepEqual(treatsSchema.parse({ pit: { tier: 2 } }).pit, { tier: 2, met: false, lost: 0, titles: [], entered: 0 });
});
