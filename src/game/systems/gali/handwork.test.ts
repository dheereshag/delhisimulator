import assert from 'node:assert/strict';
import test from 'node:test';
import { ANSWER, begin, callAt, callIndex, IDLE, outcome, READING, SECOND, SWEET, watching, work, type Effort, type Hands, type Outcome, type Work } from './handwork.ts';

const DT = 1 / 60;

/** Plays a task with a rule for what the hands do, and gives up after a minute. */
function play(task: Work, hands: (now: Effort) => Partial<Hands>, seed = 1): { outcome: Outcome | null; seconds: number } {
  let effort = begin();
  while (!outcome(task, effort) && effort.t < 60) effort = work(task, effort, { ...IDLE, ...hands(effort) }, DT, seed);
  return { outcome: outcome(task, effort), seconds: effort.t };
}

test('holding takes as long as it says, and letting go loses ground', () => {
  const { outcome: how, seconds } = play({ verb: 'hold', seconds: 2 }, () => ({ e: true }));
  assert.equal(how, 'clean');
  assert.ok(Math.abs(seconds - 2) < 0.1);
  assert.equal(play({ verb: 'hold', seconds: 2 }, ({ t }) => ({ e: t % 1 < 0.3 })).outcome, null);
});

test('creeping is only for when nobody looks', () => {
  assert.equal(play({ verb: 'creep', seconds: 3 }, ({ t }) => ({ e: !watching(t) && !watching(t + 0.1) })).outcome, 'clean');
  const greedy = play({ verb: 'creep', seconds: 3 }, () => ({ e: true }));
  assert.ok(greedy.outcome !== 'clean');
});

test('turns want a rhythm, not a hurry', () => {
  const steady = ({ t }: Effort): Partial<Hands> => ({ left: t % 0.5 < 0.2, right: t % 0.5 >= 0.25 && t % 0.5 < 0.45 });
  assert.equal(play({ verb: 'turns', count: 8 }, steady).outcome, 'clean');
  const frantic = ({ t }: Effort): Partial<Hands> => ({ left: t % 0.1 < 0.05, right: t % 0.1 >= 0.05 });
  assert.equal(play({ verb: 'turns', count: 8 }, frantic).outcome, 'spoilt');
  assert.equal(play({ verb: 'turns', count: 8 }, () => ({ left: true })).outcome, null);
});

test('balance falls over by itself and can be kept', () => {
  for (const seed of [1, 2, 3, 9, 40]) {
    assert.notEqual(play({ verb: 'balance', seconds: 5 }, () => ({}), seed).outcome, 'clean', `seed ${seed} without hands`);
    const steer = ({ at, speed }: Effort): Partial<Hands> => ({ left: at + speed * 0.3 > 0.12, right: at + speed * 0.3 < -0.12 });
    assert.equal(play({ verb: 'balance', seconds: 5 }, steer, seed).outcome, 'clean', `seed ${seed} with hands`);
  }
});

test('catching counts only in the good part of the bar', () => {
  assert.equal(play({ verb: 'catch', times: 3 }, ({ at }) => ({ e: Math.abs(at) < SWEET / 2 })).outcome, 'clean');
  assert.equal(play({ verb: 'catch', times: 3 }, ({ at, t }) => ({ e: Math.abs(at) > 0.6 && t % 0.4 < 0.2 })).outcome, 'spoilt');
});

test('calls are answered one at a time, in time, and some have to be remembered', () => {
  const task = { verb: 'calls', count: 5 } as const;
  const answer = (seed: number) => (now: Effort): Partial<Hands> => now.t % 0.5 > 0.25 ? { [callAt(seed, callIndex(now, 5))]: true } : {};
  assert.equal(play(task, answer(7), 7).outcome, 'clean');
  const late = play(task, () => ({}), 7);
  assert.equal(late.outcome, 'spoilt');
  assert.ok(late.seconds > ANSWER * 2);
  const known = play({ ...task, memory: true }, answer(7), 7);
  assert.equal(known.outcome, 'clean');
  assert.ok(known.seconds > READING);
});

test('a second try goes more slowly', () => {
  const lean = (pace: number): number => {
    let now = begin(pace);
    for (let i = 0; i < 30; i++) now = work({ verb: 'balance', seconds: 5 }, now, IDLE, 1 / 60, 3);
    return Math.abs(now.at);
  };
  assert.ok(lean(SECOND) < lean(1));
});
