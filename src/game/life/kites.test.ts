import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { skyAt } from '../weather.ts';
import {
  breezeOn, burySpool, buyKite, buyLine, chosenKite, chosenLine, eveningPool, grounded, inStock, KITES, kitesForSale, LINES, linesForSale, paidToday,
  poolOf, rackOf, settleCup, settleEvening, settleRound, spoolOffered, stockUp, windNews, type Outcome,
} from './kites.ts';
import { lifeSchema, patchLife } from './index.ts';
import { friendOf } from './social.ts';

const days = Array.from({ length: 112 }, (_, i) => i + 1);
const CALM_DAY = days.find(day => breezeOn(day) === 'fair' && !grounded({ ...createInitialState(), day, minuteOfDay: 960 }))!;
const rich = (change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day: CALM_DAY, minuteOfDay: 960, balanceInr: 5000, ...change });
const tier = (state: SimState, kiteTier: number): SimState => patchLife(state, 'records', { kiteTier });
const won: Outcome = { finished: true, won: true, cuts: 3, caught: 1, lost: 1 };
const lost: Outcome = { finished: true, won: false, cuts: 1, caught: 0, lost: 3 };

test('there is always a newspaper kite, and better ones fly first while they last', () => {
  assert.deepEqual(rackOf(rich()), ['akhbar', 'akhbar', 'akhbar']);
  const two = buyKite(buyKite(rich(), 'addha'), 'addha');
  assert.equal(two.balanceInr, 5000 - 2 * KITES.addha.price);
  assert.deepEqual(rackOf(two), ['addha', 'addha', 'akhbar']);
  const torn = settleRound(two, 0, lost);
  assert.equal(inStock(torn, 'addha'), 0);
  assert.equal(chosenKite(torn), 'akhbar');
});

test('nothing is sold to somebody without the money, or twice', () => {
  const poor = rich({ balanceInr: 5 });
  assert.equal(buyKite(poor, 'patang'), poor);
  assert.equal(buyLine(poor, 'nautar'), poor);
  const owner = buyLine(rich(), 'nautar');
  assert.equal(chosenLine(owner), 'nautar');
  assert.equal(buyLine(owner, 'nautar'), owner);
  assert.ok(!linesForSale(owner).includes('nautar'));
});

test('the kite maker sells his own work only to whoever has beaten him', () => {
  assert.ok(!kitesForSale(tier(rich(), 8)).includes('ustadi'));
  assert.ok(kitesForSale(tier(rich(), 9)).includes('ustadi'));
  assert.ok(linesForSale(tier(rich(), 9)).includes('kalaf'));
});

test('the pool pays once a day, and winning always moves him up', () => {
  const first = settleRound(rich(), 0, won);
  assert.equal(first.balanceInr, 5000 + poolOf(0, CALM_DAY));
  assert.deepEqual([first.life.records.kiteTier, first.life.stats.kitesCut, first.life.stats.kiteWins, inStock(first, 'patang')], [1, 3, 1, 1]);
  assert.ok(paidToday(first));
  const second = settleRound(first, 1, won);
  assert.equal(second.balanceInr, first.balanceInr);
  assert.equal(second.life.records.kiteTier, 2);
  assert.equal(settleRound(second, 0, won).life.records.kiteTier, 2, 'beating Pappu again is not a career');
});

test('a lost round costs no money and an abandoned one gives nothing', () => {
  const after = settleRound(rich(), 3, lost);
  assert.deepEqual([after.balanceInr, after.life.records.kiteTier, paidToday(after)], [5000, 0, false]);
  assert.ok(after.life.needs.fun > rich().life.needs.fun);
  const left = settleRound(rich(), 0, { ...won, finished: false });
  assert.deepEqual([left.balanceInr, left.life.records.kiteTier], [5000, 0]);
});

test('losing on purpose all day makes no friends, no muscles and little fun after the first round', () => {
  const good = (state: SimState): unknown => [friendOf(state, 'neha'), state.life.skills.fitness];
  const start = rich();
  const first = settleRound(start, 7, lost, 'neha');
  assert.notDeepEqual(good(first), good(start));
  assert.deepEqual(good(settleRound(first, 7, lost, 'neha')), good(first));
  assert.equal(settleRound(first, 7, won, 'neha').balanceInr, 5000 + poolOf(7, CALM_DAY), 'a win after a lost round still takes the pool');
});

test('an evening against everybody keeps the best streak and pays by the cut', () => {
  const evening = settleEvening(rich(), { finished: true, won: true, cuts: 6, caught: 0, lost: 3 });
  assert.equal(evening.balanceInr, 5000 + eveningPool(6));
  assert.equal(evening.life.records.kiteStreak, 6);
  assert.equal(settleEvening(evening, { ...lost, cuts: 2 }).life.records.kiteStreak, 6);
  assert.ok(eveningPool(99) <= 400);
});

test('pools stay between 30 and 220 and grow up the ladder', () => {
  for (const day of days) {
    const pools = Array.from({ length: 10 }, (_, i) => poolOf(i, day));
    assert.ok(pools.every((pool, i) => pool >= 30 && pool <= 220 && (i === 0 || pool >= pools[i - 1])));
  }
});

test('the shiny spool is offered once, cuts better than anything, and does not stay', () => {
  assert.equal(spoolOffered(tier(rich(), 1)), false);
  const winner = tier(rich(), 2);
  assert.ok(spoolOffered(winner));
  const held = buyLine(winner, 'chamak');
  assert.equal(chosenLine(held), 'chamak');
  assert.ok(Object.entries(LINES).every(([id, line]) => id === 'chamak' || line.bite < LINES.chamak.bite));
  const gone = burySpool(held);
  assert.deepEqual([chosenLine(gone), spoolOffered(gone), linesForSale(gone).includes('chamak')], ['saddi', false, false]);
});

test('nobody flies in the dark or the rain, and good wind is announced once', () => {
  assert.ok(grounded(rich({ minuteOfDay: 1300 })));
  assert.equal(grounded(rich()), null);
  const wet = days.flatMap(day => [600, 900, 1000].map(minuteOfDay => ({ day, minuteOfDay }))).find(({ day, minuteOfDay }) => skyAt(day, minuteOfDay).rain > 0.4)!;
  assert.ok(grounded(rich(wet)));
  const windy = days.find(day => windNews(rich({ day })))!;
  assert.equal(breezeOn(windy), 'fine');
});

test('a trunk from an older or damaged save opens empty instead of failing', () => {
  const { life } = createInitialState();
  const { kites: _missing, ...older } = life.records;
  const parsed = lifeSchema.parse({ ...life, records: older, terrace: undefined });
  assert.equal(parsed.records.kites.kite, 'patang');
  assert.equal(parsed.terrace.open, false);
  assert.equal(lifeSchema.parse({ ...life, records: { ...life.records, kiteTier: 4, kites: { stock: 'all' } } }).records.kiteTier, 4);
  assert.deepEqual(stockUp(createInitialState(), 'patang', 40).life.records.kites.stock, { patang: 9 });
});

test('the cup pays its pool once a day and never moves him up the ladder', () => {
  const state = tier(rich(), 9);
  const first = settleCup(state, won);
  assert.equal(first.balanceInr - state.balanceInr, 220);
  assert.equal(first.life.records.kiteTier, 9);
  assert.equal(settleCup(first, won).balanceInr, first.balanceInr);
});
