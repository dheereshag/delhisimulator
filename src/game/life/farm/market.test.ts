import assert from 'node:assert/strict';
import test from 'node:test';
import { YEAR } from '../../calendar.ts';
import { deal, PEANUTS, ROUNDS, settle, type Deal, type Move } from './cards.ts';
import { daysToFair, fairDay, marketDay, marketOpen, ringOpen } from './market.ts';

const YEAR_OF_DAYS = Array.from({ length: YEAR }, (_, i) => i + 1);
const GAMES = Array.from({ length: 200 }, (_, seed) => seed);

/** Peanuts left after a whole game, or after the last one has been eaten. */
const play = (seed: number, choose: (deal: Deal) => Move): number =>
  Array.from({ length: ROUNDS }, (_, i) => deal(seed, i)).reduce((peanuts, now) => peanuts > 0 ? peanuts + settle(now, choose(now)) : peanuts, PEANUTS);
const average = (choose: (deal: Deal) => Move): number => GAMES.reduce((sum, seed) => sum + play(seed, choose), 0) / GAMES.length;

test('there is a market once a week and a fair twice a season, on days that the countdown agrees with', () => {
  assert.equal(YEAR_OF_DAYS.filter(marketDay).length, YEAR / 7);
  assert.equal(YEAR_OF_DAYS.filter(fairDay).length, 10);
  for (const day of YEAR_OF_DAYS) assert.ok(fairDay(day + daysToFair(day)), `no fair ${daysToFair(day)} days after day ${day}`);
});

test('the traders come on market days, and late', () => {
  const day = YEAR_OF_DAYS.find(marketDay)!;
  assert.ok(ringOpen({ day, minuteOfDay: 17 * 60 }));
  assert.ok(!ringOpen({ day, minuteOfDay: 10 * 60 }));
  assert.ok(!ringOpen({ day: day + 1, minuteOfDay: 17 * 60 }));
});

test('reading his face beats staying in, and staying in beats running away', () => {
  const reads = average(({ mine, tell }) => tell === 'toes' ? 'raise' : mine >= 11 ? 'stay' : 'fold');
  const stays = average(() => 'stay');
  assert.ok(reads > stays + 2, `${reads} against ${stays}`);
  assert.ok(stays > average(() => 'fold'));
});

test('a fair on a Wednesday has the ground to itself', () => {
  const noon = (day: number) => ({ day, minuteOfDay: 12 * 60 });
  const both = YEAR_OF_DAYS.filter(day => marketDay(day) && fairDay(day));
  assert.ok(both.length && both.every(day => !marketOpen(noon(day))));
  assert.ok(YEAR_OF_DAYS.some(day => marketOpen(noon(day))));
});
