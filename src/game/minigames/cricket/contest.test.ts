import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runLikeHim, plan } from './batter.ts';
import { Contest, type CricketOptions } from './contest.ts';
import type { Delivery } from './delivery.ts';
import { LENGTHS } from './delivery.ts';
import type { Outcome } from './rally.ts';
import { RULE_IDS, type RuleId } from './rules.ts';
import { SIDES } from './teams.ts';

const CALM = { wind: 0, wet: 0 };
const options = (change: Partial<CricketOptions> = {}): CricketOptions => ({ mode: 'match', tier: 0, rules: [], lesson: false, strength: 0, name: 'Aman', ...change });
const contest = (change: Partial<CricketOptions> = {}, roll = Math.random): Contest => new Contest(options(change), CALM, roll);
const ball = (runs: number): Outcome => ({ runs, out: null, who: null, boundary: 0, wide: false, window: false, note: '', way: null });
const DELIVERY: Delivery = { kind: 'pace', line: 0, length: LENGTHS.good, pace: 1 };

/** The same dice every time. */
function dice(seed: number): () => number {
  let n = seed;
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296;
    return n / 4294967296;
  };
}

function bowlOut(game: Contest, runs: number): void {
  for (let i = 0; !game.over; i++) game.settle(DELIVERY, ball(i ? 0 : runs));
}

/** Both sides are played by the people who would be playing. */
function simulate(game: Contest, roll: () => number): void {
  do {
    while (!game.over) {
      const { delivery } = game.usBatting ? game.plan() : { delivery: { ...DELIVERY, length: LENGTHS.full + roll() * 3 } };
      const { striker, innings, rules, weather, recent } = game;
      const rally = game.rally(delivery, { x: 7, z: 18 });
      const mind = plan({ player: striker, delivery, before: recent, innings, rules, fielders: rally.team.fielders.map(({ p }) => p), weather, roll });
      rally.standing = mind.attempt.stance;
      for (let t = 0; t < 22 && !rally.outcome; t += 1 / 60) {
        if (mind.at !== null && t >= mind.at) rally.swing(mind.attempt);
        rally.update(1 / 60);
        runLikeHim(rally, striker.risk, false);
      }
      assert.ok(rally.outcome, `${game.side.name} never finished a ball`);
      game.settle(delivery, rally.outcome);
    }
  } while (game.changeOver());
}

test('whoever bats second chases one more than the first side made', () => {
  const game = contest();
  game.open(true);
  bowlOut(game, 7);
  assert.ok(game.changeOver());
  assert.deepEqual([game.usBatting, game.innings.target], [false, 8]);
  bowlOut(game, 5);
  assert.equal(game.changeOver(), false);
  assert.deepEqual([game.won, game.by, game.ourRuns], [true, 'by 2 runs', 7]);
});

test('a level match is settled by one ball each, as often as it takes', () => {
  const game = contest();
  game.open(false);
  bowlOut(game, 6);
  game.changeOver();
  bowlOut(game, 6);
  assert.ok(game.changeOver() && game.decider);
  const first = game.usBatting;
  bowlOut(game, 1);
  assert.ok(game.changeOver() && game.decider && game.usBatting !== first);
  bowlOut(game, 0);
  assert.equal(game.changeOver(), false);
  assert.equal(game.won, first);
  assert.equal(game.ourRuns, 6, 'a decider does not count towards his best');
});

test('a chase is one over against a target, and practice never ends', () => {
  const chase = contest({ mode: 'chase', tier: 3 });
  assert.ok(chase.innings.target! >= 10 && chase.innings.limit === 6);
  chase.settle(DELIVERY, ball(chase.innings.target!));
  assert.ok(chase.over && !chase.changeOver() && chase.won);
  const practice = contest({ mode: 'practice' });
  practice.settle(DELIVERY, ball(4));
  practice.settle(DELIVERY, ball(2));
  practice.settle(DELIVERY, { ...ball(0), out: 'bowled', who: 0 });
  assert.deepEqual([practice.over, practice.streak, practice.bestStreak], [false, 0, 6]);
});

test('there are eight teams with their own colours, and each asks for rules that exist', () => {
  assert.equal(SIDES.length, 8);
  assert.equal(new Set(SIDES.map(({ batters }) => batters[0].kit.shirt)).size, 8);
  for (const { wants } of SIDES) assert.ok(wants.every(id => RULE_IDS.includes(id)));
});

test('every team can be played to the end under every rule', () => {
  SIDES.forEach((_, tier) => {
    const rules = RULE_IDS.filter((_id, i) => i % SIDES.length === tier || i === tier + 4) as RuleId[];
    const roll = dice(tier + 1);
    simulate(contest({ tier, rules }, roll), roll);
  });
});

test('nobody goes on bowling balls that bounce twice, however wet it is', () => {
  SIDES.forEach((side, tier) => {
    const game = new Contest(options({ tier }), { wind: 0, wet: 1 }, dice(tier + 40));
    game.open(true);
    let again = 0;
    for (let i = 0; i < 60; i++) {
      const rally = game.rally(game.plan().delivery, { x: 7, z: 18 });
      while (!rally.outcome) rally.update(1 / 60);
      if (rally.outcome.note.includes('twice')) again++;
      game.innings.balls++;
    }
    assert.ok(again < 12, `${side.name}: ${again} of 60`);
  });
});

test('the children are beaten far more often than Sector 9', () => {
  const wins = (tier: number): number => Array.from({ length: 24 }, (_, i) => {
    const roll = dice(100 + i);
    const game = contest({ tier }, roll);
    game.open(i % 2 === 0);
    simulate(game, roll);
    return Number(game.won);
  }).reduce((a, b) => a + b, 0);
  const [children, champions] = [wins(0), wins(SIDES.length - 1)];
  assert.ok(children > champions + 5, `${children} against ${champions}`);
});

test('the children bat worst and the last side bats best', () => {
  const batting = SIDES.map(({ batters }) => batters.reduce((sum, { eye }) => sum + eye, 0) / batters.length);
  assert.ok(batting[1] > batting[0] + 0.1);
  assert.ok(batting[7] > batting[0] + 0.3);
});
