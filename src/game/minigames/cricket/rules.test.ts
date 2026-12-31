import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Outcome } from './rally.ts';
import { clashes, propose, RULE_IDS, settle, type RuleId } from './rules.ts';
import { Innings, margin } from './score.ts';

const names = ['Aman', 'Rohit', 'Golu', 'Imran'];
const agreed = (...ids: RuleId[]): ReadonlySet<RuleId> => new Set(ids);
const ball = (change: Partial<Outcome> = {}): Outcome => ({ runs: 0, out: null, who: null, boundary: 0, wide: false, window: false, note: '', way: null, ...change });
const bowled = (who: number): Outcome => ball({ out: 'bowled', who });

test('three different rules are always agreed, and none of them cancels another', () => {
  for (const mine of RULE_IDS) for (let i = 0; i < 40; i++) {
    const rules = settle(mine, RULE_IDS.slice(i % 9, i % 9 + 3), Math.random);
    assert.equal(rules.length, 3);
    assert.equal(rules[0], mine);
    for (const [at, id] of rules.entries()) for (const other of rules.slice(at + 1)) assert.ok(!clashes(id, other), `${id} with ${other}`);
  }
  assert.equal(new Set(propose([], 3, Math.random)).size, 3);
});

test('odd runs and the end of an over change who is facing', () => {
  const innings = new Innings({ names });
  innings.add(ball({ runs: 1 }), agreed());
  assert.equal(innings.striker, 1);
  innings.add(ball({ runs: 2 }), agreed());
  assert.equal(innings.striker, 1);
  for (let i = 0; i < 4; i++) innings.add(ball(), agreed());
  assert.equal(innings.striker, 0, 'a new over starts from the other end');
  assert.equal(innings.overs, '1.0');
});

test('a wide costs a run and no ball', () => {
  const innings = new Innings({ names });
  innings.add(ball({ runs: 1, wide: true }), agreed());
  assert.deepEqual([innings.runs, innings.balls, innings.striker], [1, 0, 0]);
});

test('three wickets end it, unless the last one bats alone', () => {
  const [usual, alone] = [new Innings({ names }), new Innings({ names })];
  for (const [innings, rules] of [[usual, agreed()], [alone, agreed('lastman')]] as const) {
    for (let i = 0; i < 3; i++) innings.add(bowled(innings.striker), rules);
  }
  assert.ok(usual.over(agreed()));
  assert.ok(!alone.over(agreed('lastman')));
  assert.equal(alone.partner, null);
  alone.add(bowled(alone.striker), agreed('lastman'));
  assert.ok(alone.over(agreed('lastman')));
});

test('a trial ball forgives a new batter once, and keeps his runs', () => {
  const innings = new Innings({ names });
  assert.equal(innings.add(bowled(0), agreed('trial')).spared, 'trial');
  assert.equal(innings.wickets, 0);
  assert.equal(innings.add(bowled(0), agreed('trial')).out, 'bowled');
  assert.equal(innings.wickets, 1);
});

test('the owner of the bat has to be got out twice', () => {
  const innings = new Innings({ names });
  assert.equal(innings.add(bowled(0), agreed('owner')).spared, 'owner');
  assert.equal(innings.add(bowled(0), agreed('owner')).out, 'bowled');
});

test('three dots in a row are out, and a run starts the count again', () => {
  const innings = new Innings({ names });
  const rules = agreed('dots');
  innings.add(ball(), rules);
  innings.add(ball(), rules);
  innings.add(ball({ runs: 2 }), rules);
  innings.add(ball(), rules);
  assert.equal(innings.add(ball(), rules).out, null);
  assert.equal(innings.add(ball(), rules).out, 'three dots');
});

test('the target ends a chase at once, and the margin is told from the winner’s side', () => {
  const first = new Innings({ names });
  first.add(ball({ runs: 4, boundary: 4 }), agreed());
  const second = new Innings({ names, target: 5 });
  second.add(ball({ runs: 6, boundary: 6 }), agreed());
  assert.ok(second.won && second.over(agreed()));
  assert.equal(margin(first, second), 'with 11 balls to spare');
  const short = new Innings({ names, target: 5 });
  short.add(ball({ runs: 3 }), agreed());
  assert.equal(margin(first, short), 'by 1 run');
});
