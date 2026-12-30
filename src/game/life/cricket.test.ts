import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MinigameResult } from '../minigames/base.ts';
import { SIDES } from '../minigames/cricket/teams.ts';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { skyAt } from '../weather.ts';
import { canBet, CHAI, champion, moveStake, PRIZES, prizeFor, returnBall, settleGame, stakeOf, stopped, teamHere, WINDOW, type Fixture } from './cricket.ts';
import { lifeSchema, patchLife } from './index.ts';
import { stat } from './stats.ts';

const days = Array.from({ length: 112 }, (_, i) => i + 1);
const clear = (day: number, minuteOfDay: number): boolean => !stopped({ day, minuteOfDay });
const DRY = days.find(day => day % 7 === 3 && clear(day, 1020))!;
const start = (change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day: DRY, minuteOfDay: 1020, balanceInr: 1000, ...change });
const match = (change: Partial<Fixture> = {}): Fixture => ({ mode: 'match', tier: 0, bet: false, rules: [], ...change });
const result = (change: Partial<MinigameResult> = {}): MinigameResult => ({ finished: true, won: true, score: 14, extra: { sixes: 1, windows: 0 }, ...change });

test('they play after four on weekdays, all of Sunday, and never in the rain', () => {
  assert.deepEqual([900, 960, 1139, 1140].map(minuteOfDay => teamHere({ day: DRY, minuteOfDay })), [false, true, true, false]);
  const sunday = days.find(day => day % 7 === 0 && clear(day, 600))!;
  assert.ok(teamHere({ day: sunday, minuteOfDay: 600 }));
  const wet = days.find(day => skyAt(day, 1020).rain > 0.3)!;
  assert.ok(!teamHere({ day: wet, minuteOfDay: 1020 }) && stopped({ day: wet, minuteOfDay: 1020 }));
});

test('a win pays once a day, moves him up and is remembered', () => {
  const { state, cash, promoted, best } = settleGame(start(), match(), result());
  assert.deepEqual([cash, promoted, best], [PRIZES[0], true, true]);
  assert.deepEqual([state.life.records.cricketTier, state.life.records.cricketBest], [1, 14]);
  assert.deepEqual((['cricketMatches', 'cricketWins', 'cricketRuns', 'sixes'] as const).map(id => stat(state, id)), [1, 1, 14, 1]);
  assert.ok(state.life.social.friends.rohit.points > 0 && state.minuteOfDay > 1020);
  const again = settleGame(state, match({ tier: 1 }), result());
  assert.equal(again.cash, 0);
  assert.ok(again.promoted, 'the ladder does not wait for tomorrow');
  assert.equal(prizeFor({ ...state, day: DRY + 1 }, match({ tier: 1 })), PRIZES[1]);
});

test('beating somebody again is no promotion, and a chase is worth a third', () => {
  const state = patchLife(start(), 'records', { cricketTier: 4 });
  assert.equal(settleGame(state, match({ tier: 2 }), result()).promoted, false);
  assert.ok(prizeFor(state, match({ mode: 'chase', tier: 4 })) < PRIZES[4] / 2);
  assert.equal(settleGame(state, match({ mode: 'chase', tier: 4 }), result()).promoted, false);
});

test('walking off pays nobody, and still loses the chai', () => {
  const { state, cash } = settleGame(start(), match({ bet: true }), result({ finished: false, won: false, score: 3 }));
  assert.equal(cash, -CHAI);
  assert.equal(stat(state, 'cricketMatches'), 0);
  assert.equal(state.life.records.cricketTaught, false);
});

test('glass is paid for when that was agreed, as far as the money goes', () => {
  const broke = result({ won: false, extra: { windows: 2, sixes: 0 } });
  assert.equal(settleGame(start(), match({ rules: ['window'] }), broke).glass, 2 * WINDOW);
  assert.equal(settleGame(start(), match(), broke).glass, 0);
  const { state, glass } = settleGame(start({ balanceInr: 30 }), match({ rules: ['window'] }), broke);
  assert.deepEqual([glass, state.balanceInr], [30, 0]);
});

test('practice is free, teaches the bat and leaves the board alone', () => {
  const { state, cash } = settleGame(start(), match({ mode: 'practice' }), result({ finished: false, won: false, score: 40, extra: { balls: 12 } }));
  assert.deepEqual([cash, state.balanceInr, state.life.records.cricketBest, state.life.records.cricketTaught], [0, 1000, 0, true]);
  assert.equal(stat(state, 'cricketMatches'), 0);
});

test('a few balls are not practice, and nobody bets twice against the same luck', () => {
  const { state, played } = settleGame(start(), match({ mode: 'practice' }), result({ finished: false, won: false, score: 6, extra: { balls: 2 } }));
  assert.deepEqual([played, state.life.records.cricketTaught], [false, false]);
  assert.ok(state.life.needs.fun <= start().life.needs.fun);
  assert.ok(canBet(start()));
  assert.ok(!canBet(settleGame(start(), match({ bet: true }), result()).state));
});

test('a window is paid for even by somebody who runs away', () => {
  assert.equal(settleGame(start(), match({ rules: ['window'] }), result({ finished: false, won: false, extra: { windows: 1, balls: 3 } })).glass, WINDOW);
});

test('the last team makes him champion', () => {
  const last = SIDES.length - 1;
  const state = patchLife(start(), 'records', { cricketTier: last });
  assert.ok(!champion(state));
  assert.ok(champion(settleGame(state, match({ mode: 'cup', tier: last }), result()).state));
});

test('throwing the ball back is worth something once a day', () => {
  const once = returnBall(start());
  assert.ok(once.life.needs.fun > start().life.needs.fun);
  assert.equal(returnBall(once), once);
});

test('older saves know nothing about cricket and still load', () => {
  const { cricketTaught, cricketTier, cricketBest, ...records } = createInitialState().life.records;
  const loaded = lifeSchema.parse({ ...createInitialState().life, records });
  assert.deepEqual([loaded.records.cricketTaught, loaded.records.cricketTier, loaded.records.cricketBest], [cricketTaught, cricketTier, cricketBest]);
});

test('the stake lies on the grass until the last ball, and is never more than he has', () => {
  const bold = match({ bet: true, rules: ['window'] });
  assert.equal(stakeOf(start(), match()), 0);
  assert.equal(stakeOf(start(), bold), CHAI + WINDOW);
  assert.equal(stakeOf(start({ balanceInr: 30 }), bold), 30);
  const playing = moveStake(start(), -stakeOf(start(), bold));
  assert.equal(playing.balanceInr, 1000 - CHAI - WINDOW, 'whoever walks off leaves it there');
  assert.deepEqual(moveStake(playing, CHAI + WINDOW), start());
});
