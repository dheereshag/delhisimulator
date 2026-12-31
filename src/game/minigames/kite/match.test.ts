import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KITES, LINES } from '../../life/kites.ts';
import { Brain, type Temper } from './brain.ts';
import { counter } from './duel.ts';
import { UP, Wind, type Random, type Stick } from './flight.ts';
import { Match, type MatchEvent, type Rules } from './match.ts';
import { asRival, FLYERS } from './rivals.ts';

const DT = 1 / 60;
const IDLE: Stick = { turn: 0, line: 'hold' };
const patang = { kite: KITES.patang, design: 'patang' };

function dice(seed: number): Random {
  let state = seed;
  return () => (state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

const rules = (change: Partial<Rules> = {}): Rules =>
  ({ rack: [patang, patang, patang], line: LINES.saddi, target: 3, seconds: 180, atOnce: () => 1, next: () => asRival(FLYERS[0]), birds: false, ...change });

const STUDENT: Temper = { read: 0.6, react: 0.35, habit: { pull: 1, run: 0.6, hold: 0.1 }, beat: [0.5, 1], tell: 0, height: 0.6, patience: 1.5, nerve: 0 };

/** Plays a round with a decent pair of hands and returns everything that happened. */
function play(match: Match, random: Random): MatchEvent[] {
  const hands = new Brain(STUDENT, random);
  const events: MatchEvent[] = [];
  match.truce = false;
  while (!match.over) {
    const foe = match.foes.find(({ rising }) => rising <= 0) ?? null;
    events.push(...match.step(DT, hands.think(DT, { me: match.me, left: match.me.left, foe, touching: match.tangles.length > 0 })));
  }
  return events;
}

const wins = (index: number, rounds: number): number => Array.from({ length: rounds }, (_, i) => {
  const random = dice(i * 7919 + 13);
  const match = new Match(rules({ next: () => asRival(FLYERS[index]) }), new Wind(20, random), random);
  return play(match, random).some(event => event.type === 'end' && event.won);
}).filter(Boolean).length;

/** Cuts and losses of somebody who steers like a student and answers each tangle in his own way. */
function duels(answer: (match: Match) => Stick['line'], index: number): number {
  let won = 0;
  for (let i = 0; i < 6; i++) {
    const random = dice(i * 7919 + 13);
    const match = new Match(rules({ next: () => asRival(FLYERS[index]) }), new Wind(20, random), random);
    const hands = new Brain(STUDENT, random);
    match.truce = false;
    while (!match.over) {
      const foe = match.foes.find(({ rising }) => rising <= 0) ?? null;
      const stick = hands.think(DT, { me: match.me, left: match.me.left, foe, touching: false });
      match.step(DT, match.tangles.length ? { turn: 0, line: answer(match) } : stick);
    }
    won += Number(match.won);
  }
  return won;
}

test('whoever reads the other one wins, and whoever just hammers the keys does not', () => {
  for (const index of [2, 5]) {
    assert.ok(duels(({ tangles }) => counter(tangles[0].foe), index) >= 5);
    assert.ok(duels(({ time }) => time % 1 < 0.5 ? 'pull' : 'run', index) <= 2);
  }
});

test('the ladder starts kind and ends hard', () => {
  assert.ok(wins(0, 8) >= 7);
  assert.ok(wins(9, 8) <= 2);
});

test('a round always ends, and its counts agree with what happened', () => {
  const random = dice(5);
  const match = new Match(rules(), new Wind(-18, random), random);
  const events = play(match, random);
  const count = (type: MatchEvent['type']): number => events.filter(event => event.type === type).length;
  assert.equal(count('end'), 1);
  assert.equal(count('cut'), match.cuts);
  assert.equal(count('lost'), match.lost);
  assert.ok(match.cuts === 3 || match.lost === 3 || match.secondsLeft === 0);
  assert.deepEqual(match.step(DT, IDLE), []);
});

test('nobody is cut, and no time runs out, while he is still learning', () => {
  const match = new Match(rules({ seconds: 5 }), new Wind(20, dice(4)), dice(4));
  for (let t = 0; t < 40; t += DT) match.step(DT, { turn: 1, line: 'hold' });
  assert.deepEqual([match.tangles.length, match.lost, match.secondsLeft, match.over], [0, 0, 5, false]);
});

test('being ahead when time is up wins a round but not a cup', () => {
  const late = (lead: boolean): boolean => {
    const match = new Match(rules({ lead, seconds: 1, target: 5, next: () => null }), new Wind(20, dice(2)), dice(2));
    match.truce = false;
    match.cuts = 1;
    for (let t = 0; t < 2; t += DT) match.step(DT, IDLE);
    assert.ok(match.over);
    return match.won;
  };
  assert.deepEqual([late(true), late(false)], [true, false]);
});

test('each lost kite brings up the next one in the rack', () => {
  const match = new Match(rules({ rack: [patang, { kite: KITES.addha, design: 'addha' }], next: () => null }), new Wind(20, dice(2)), dice(2));
  match.me.left = -1;
  match.step(DT, IDLE);
  assert.deepEqual([match.me.design, match.me.craft.spec, match.me.left], ['addha', KITES.addha, 1]);
  match.me.left = -1;
  const [, end] = match.step(DT, IDLE);
  assert.deepEqual(end, { type: 'end', won: false });
});

test('a cut kite can be caught in the air', () => {
  const match = new Match(rules({ next: () => null }), new Wind(20, dice(2)), dice(2));
  for (let t = 0; t < 2; t += DT) match.step(DT, IDLE);
  const { craft } = match.me;
  match.loose.push({ x: craft.x, y: craft.y, vx: 0, vy: 0, angle: UP, spin: 0, age: 1, design: 'homework', mine: false });
  assert.deepEqual(match.step(DT, IDLE).map(({ type }) => type), ['caught']);
  assert.equal(match.caught, 1);
});

test('birds that meet the line cost something once, and an illegal line ends the evening', () => {
  const flyInto = (snags: boolean): [MatchEvent[], Match] => {
    const match = new Match(rules({ next: () => null, birds: true, snags }), new Wind(20, dice(3)), dice(3));
    for (let t = 0; t < 2; t += DT) match.step(DT, IDLE);
    const { x, y } = match.me.craft;
    match.flock = { x, y, vx: 60, size: 5, scared: false };
    return [[...match.step(DT, IDLE), ...match.step(DT, IDLE)], match];
  };
  const [cotton, first] = flyInto(false);
  assert.deepEqual(cotton.map(({ type }) => type), ['scared']);
  assert.ok(first.me.left < 1 && !first.over);
  const [shiny, second] = flyInto(true);
  assert.deepEqual(shiny.map(({ type }) => type), ['snagged', 'end']);
  assert.ok(second.over);
});
