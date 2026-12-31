import assert from 'node:assert/strict';
import test from 'node:test';
import { Contest, FULL, LENGTH, STILL, worthOf, type Moves, type PotId } from './contest.ts';
import { LEGEND, RIVALS, rivalAt } from './rivals.ts';

const FRAME = 1 / 60;

/** Repeatable rolls, so that a strategy can be measured. */
function dice(seed: number): () => number {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

interface Player { lag: number; fill: number; pot: (contest: Contest) => PotId; glass?: boolean }

/** Plays a whole minute with a reaction time between any two things. */
function play(tier: number, { lag, fill, pot, glass = false }: Player, seed: number): Contest {
  const contest = new Contest({ rival: rivalAt(tier), heat: 30, roll: dice(seed) });
  let ready = 0;
  let choice: PotId = 'mint';
  while (!contest.over) {
    const { me, time } = contest;
    const moves: Moves = { ...STILL };
    if (me.frozen > 0) moves.fan = Math.floor(time / FRAME) % 10 === 0;
    else if (glass && contest.glass && me.heat > 0.8) moves.drink = true;
    else if (me.hand.doing === 'dipping' && me.fill < fill) moves.dip = me.hand.pot;
    else if (time >= ready) {
      if (me.hand.doing === 'holding') moves.dip = choice = pot(contest);
      else if (me.hand.doing !== 'chewing' && me.hand.doing !== 'dipping') moves.bite = true;
      ready = time + lag;
    }
    contest.step(FRAME, moves);
  }
  assert.ok(choice);
  return contest;
}

const careful: Player = { lag: 0.2, fill: 0.8, pot: ({ me }) => me.heat > 0.55 ? 'sweet' : 'mint' };
const bold: Player = { lag: 0.12, fill: 0.85, glass: true, pot: ({ me }) => me.heat > 0.72 ? 'sweet' : 'chilli' };
const wins = (tier: number, player: Player): number => [11, 22, 33, 44, 55].filter(seed => {
  const { me, them } = play(tier, player, seed);
  return me.score > them.score;
}).length;

test('a contest lasts a minute', () => {
  const contest = play(0, careful, 7);
  assert.ok(Math.abs(contest.time - LENGTH) < 0.1);
  assert.ok(contest.me.eaten > 15);
});

test('somebody who does nothing loses to a boy of nine', () => {
  const contest = new Contest({ rival: rivalAt(0), heat: 0, roll: dice(3) });
  while (!contest.over) contest.step(FRAME, STILL);
  assert.equal(contest.me.score, 0);
  assert.ok(contest.them.score > 10);
});

test('the first rivals can be beaten calmly, and the legend only with chilli', () => {
  assert.equal(wins(0, careful), 5);
  assert.equal(wins(1, careful), 5);
  assert.ok(wins(LEGEND, careful) <= 1);
  assert.ok(wins(LEGEND, bold) >= 4);
});

test('every rival is harder than the one before', () => {
  const average = RIVALS.map((_, tier) => [5, 15, 25].reduce((sum, seed) => sum + play(tier, careful, seed).them.score, 0));
  for (let tier = 1; tier < average.length; tier++) assert.ok(average[tier] > average[tier - 1], `${RIVALS[tier].name} is easier`);
});

test('too much water ends on the shirt', () => {
  const contest = new Contest({ rival: rivalAt(0), heat: 0, roll: () => 0.5 });
  for (let i = 0; i < 200; i++) contest.step(FRAME, { ...STILL, dip: 'mint' });
  assert.ok(contest.moments.some(({ who, what }) => who === 'me' && what === 'burst'));
  assert.equal(contest.me.score, 0);
});

test('nothing but chilli freezes him, and fanning helps', () => {
  const frozen = (fan: boolean): number => {
    const contest = new Contest({ rival: rivalAt(0), heat: 0, roll: () => 0.5 });
    [contest.me.heat, contest.me.frozen] = [1, 3];
    while (contest.me.frozen > 0) contest.step(FRAME, { ...STILL, fan: fan && Math.floor(contest.time / FRAME) % 8 === 0 });
    return contest.time;
  };
  assert.ok(frozen(true) < frozen(false) * 0.6);
  const reckless = play(3, { ...bold, glass: false, pot: () => 'chilli' }, 9);
  assert.ok(reckless.moments.some(({ who, what }) => who === 'me' && what === 'freeze'));
});

test('a full one counts more, and the end counts twice', () => {
  assert.equal(worthOf('mint', FULL - 0.1, false, false), 1);
  assert.equal(worthOf('chilli', FULL, false, true), 6);
});
