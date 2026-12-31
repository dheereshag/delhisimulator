import assert from 'node:assert/strict';
import { test } from 'node:test';
import { foresee, moveBall, newBall, type Weather } from './ball.ts';
import { DELIVERIES, LENGTHS, release, type Delivery, type DeliveryId } from './delivery.ts';
import { GROUND, WINDOW, type Vec } from './field.ts';
import { FIELDS, newFielder } from './fielding.ts';
import { Rally, type Outcome, type RallySetup } from './rally.ts';
import type { RuleId } from './rules.ts';
import { newRunner, Running } from './running.ts';
import { DOWNSWING, SHOTS, strike, type Attempt, type ShotId } from './strike.ts';

const CALM: Weather = { wind: 0, wet: 0 };
const FULL: Delivery = { kind: 'pace', line: 0, length: LENGTHS.full, pace: 1 };
const SKILL = { legs: 0.5, hands: 0.5, arm: 0.5 };
/** Neither lucky nor unlucky. */
const even = (): number => 0.5;

function play(change: Partial<RallySetup> = {}, rules: RuleId[] = []): Rally {
  return new Rally({
    delivery: FULL, weather: CALM, rules: new Set(rules), handy: false, dogAt: { x: 7, z: 18 }, dogAwake: false, roll: even,
    fielders: FIELDS.spread.map(([x, z], id) => newFielder(id, { x, z }, SKILL)), runners: [newRunner(0, 0, 6), newRunner(1, 1, 6)], ...change,
  });
}

function finish(rally: Rally, seconds = 20): Outcome {
  for (let t = 0; t < seconds && !rally.outcome; t += 1 / 60) rally.update(1 / 60);
  assert.ok(rally.outcome, 'the ball is still going');
  return rally.outcome;
}

/** As if the ball had just left the bat like this. */
function hit(rally: Rally, v: Vec): Rally {
  rally.stage = 'live';
  Object.assign(rally.ball, newBall({ x: 0, y: 0.5, z: 1.5 }, v));
  rally.team.hear();
  return rally;
}

/** The moment at which a delivery reaches a bat that starts moving now. */
function timed(delivery: Delivery, shot: ShotId, late = 0): { ball: ReturnType<typeof release>; attempt: Attempt } {
  const ball = release(delivery);
  while ((ball.p.z - SHOTS[shot].at) / -ball.v.z > -late) moveBall(ball, 1 / 480, CALM);
  return { ball, attempt: { shot, aim: 0, stance: ball.p.x, power: 1, eye: 1 } };
}

test('every delivery pitches where it was meant to', () => {
  for (const kind of Object.keys(DELIVERIES) as DeliveryId[]) for (const length of Object.values(LENGTHS)) {
    const bounce = foresee(release({ kind, line: 0.2, length, pace: 1 }), 5, CALM, 1 / 480).find(({ bounces }) => bounces === 1)!;
    assert.ok(Math.abs(bounce.z - length) < 0.15 && Math.abs(bounce.x - 0.2) < 0.1, `${kind} ${length}: ${bounce.x.toFixed(2)}, ${bounce.z.toFixed(2)}`);
  }
});

test('spin turns the way it says, short balls climb and water keeps them low', () => {
  const at = (delivery: Delivery, weather = CALM): Vec => foresee(release(delivery), 4, weather, 1 / 240).find(({ z }) => z <= 1.5)!;
  assert.ok(at({ ...FULL, kind: 'offbreak', length: LENGTHS.good }).x > 0.3);
  assert.ok(at({ ...FULL, kind: 'legbreak', length: LENGTHS.good }).x < -0.3);
  assert.ok(at({ ...FULL, length: LENGTHS.short }).y > at(FULL).y + 0.3);
  assert.ok(at({ ...FULL, length: LENGTHS.short }, { wind: 0, wet: 1 }).y < at({ ...FULL, length: LENGTHS.short }).y);
});

test('good timing is rewarded, bad timing finds the edge and then nothing', () => {
  const quality = (late: number): number => {
    const { ball, attempt } = timed(FULL, 'swing', late);
    return strike(ball, attempt, [0, 0]).quality;
  };
  assert.ok(quality(0) > 0.85);
  assert.ok(quality(0.05) < quality(0) && quality(0.05) > 0);
  assert.equal(quality(0.09), 0);
  assert.equal(quality(-0.09), 0);
});

test('an early swing goes to the left and a late one to the right', () => {
  const side = (late: number): number => {
    const { ball, attempt } = timed(FULL, 'push', late);
    return strike(ball, attempt, [0, 0]).v.x;
  };
  assert.ok(side(-0.05) < -1 && side(0.05) > 1);
});

test('a clean swing at a full ball is six, and a straight ball left alone hits the stumps', () => {
  const rally = play();
  const { ball } = timed(FULL, 'swing', -DOWNSWING);
  const start = foresee(release(FULL), 3, CALM, 1 / 480).find(({ z }) => z <= ball.p.z)!.t;
  while (rally.time < start) rally.update(1 / 480);
  rally.swing({ shot: 'swing', aim: 0, stance: 0, power: 1.05, eye: 1 });
  assert.equal(finish(rally).boundary, 6);
  assert.equal(finish(play()).out, 'bowled');
});

test('the wall is four, unless it is alive', () => {
  const along = { x: 1.2, y: 2, z: 25 };
  assert.equal(finish(hit(play({ fielders: [] }), along)).runs, 4);
  assert.equal(finish(hit(play({ fielders: [] }, ['alive']), along)).runs, 0);
});

test('over the wall is six runs, and with six and out it is also the end of him', () => {
  const up = { x: 2, y: 16, z: 21 };
  assert.deepEqual([finish(hit(play(), up)).runs, finish(hit(play(), up)).out], [6, null]);
  assert.deepEqual([finish(hit(play({}, ['sixout']), up)).runs, finish(hit(play({}, ['sixout']), up)).out], [6, 'six and out']);
});

test('the window of 402 costs nothing but glass, until it has been agreed', () => {
  const middle = { x: (WINDOW.x1 + WINDOW.x2) / 2, y: (WINDOW.y1 + WINDOW.y2) / 2, z: GROUND.front };
  const through = (rules: RuleId[]): Outcome => {
    const rally = hit(play({ fielders: [] }, rules), { x: 0, y: 0, z: 0 });
    Object.assign(rally.ball, newBall({ ...middle, z: middle.z - 1 }, { x: 0, y: 1, z: 20 }));
    return finish(rally);
  };
  assert.deepEqual([through([]).window, through([]).runs, through([]).out], [true, 6, null]);
  assert.deepEqual([through(['window']).runs, through(['window']).out], [0, 'broke 402']);
});

test('one bounce, one hand only counts when it was agreed', () => {
  const loop = { x: 4, y: 6, z: 10 };
  const under = [newFielder(0, { x: 7.8, z: 20 }, { legs: 1, hands: 1, arm: 1 })];
  const sure = { roll: () => 0 };
  assert.equal(finish(hit(play({ ...sure, fielders: structuredClone(under) }), loop)).out, null);
  assert.equal(finish(hit(play({ ...sure, fielders: structuredClone(under) }, ['tip']), loop)).out, 'caught');
});

test('Third Man is worth four when that was agreed, and nothing on the left counts beside the tent', () => {
  const gentle = { x: 2.6, y: 1, z: 8 };
  const dogAt = { x: 3.4, z: 12 };
  assert.equal(finish(hit(play({ fielders: [], dogAt, dogAwake: true }, ['dog']), gentle)).runs, 4);
  const rally = play({}, ['leg']);
  const { attempt } = timed(FULL, 'swing');
  while (rally.stage === 'flight') {
    if ((rally.ball.p.z - SHOTS.swing.at) / -rally.ball.v.z <= DOWNSWING) rally.swing({ ...attempt, aim: -0.5 });
    rally.update(1 / 480);
  }
  assert.equal(finish(rally).runs, 0);
});

test('two run together, one alone runs there and back, and nobody goes back from too far', () => {
  const pair = new Running([newRunner(0, 0, 6), newRunner(1, 1, 6)]);
  pair.follow = 0;
  pair.call();
  for (let t = 0; t < 4; t += 1 / 60) pair.update(1 / 60);
  assert.equal(pair.runs, 1);
  const alone = new Running([newRunner(3, 0, 6)]);
  alone.follow = 0;
  alone.call();
  for (let t = 0; t < 2.6; t += 1 / 60) alone.update(1 / 60);
  assert.equal(alone.runs, 0);
  for (let t = 0; t < 4; t += 1 / 60) alone.update(1 / 60);
  assert.deepEqual([alone.runs, alone.moving], [2, false]);
  pair.call();
  for (let t = 0; t < 1.6; t += 1 / 60) pair.update(1 / 60);
  assert.equal(pair.back(), false);
});

test('running when the ball is in safe hands is a run out', () => {
  const quick = { legs: 1, hands: 1, arm: 1 };
  const rally = hit(play({ fielders: [newFielder(0, { x: 0.5, z: 8 }, quick), newFielder(1, { x: 0.6, z: 16 }, quick), newFielder(2, { x: 1, z: 0 }, quick)] }), { x: 0.2, y: 0.5, z: 7 });
  rally.running.follow = 0;
  while (!rally.team.holder && !rally.outcome) rally.update(1 / 60);
  rally.running.call();
  assert.equal(finish(rally).out, 'run out');
});

test('a ball that nobody runs for is soon dead, wherever it stopped', () => {
  for (const v of [{ x: 5, y: 1, z: -4 }, { x: -9, y: 3, z: 3 }, { x: 12, y: 2, z: 6 }, { x: 0.5, y: 3, z: 14 }]) {
    const rally = hit(play({ dogAwake: true, roll: Math.random }), v);
    finish(rally);
    assert.ok(rally.time < 9, `${JSON.stringify(v)} took ${rally.time.toFixed(1)} seconds`);
  }
});

test('a ball that water stops short of the batter is a wide, and not the end of the match', () => {
  const wet: Weather = { wind: 0, wet: 0.6 };
  const outcome = finish(play({ weather: wet, delivery: { kind: 'offbreak', line: -1.1, length: 10.5, pace: 0.88 } }));
  assert.ok(outcome.wide && outcome.note.includes('never arrived'));
  for (const kind of Object.keys(DELIVERIES) as DeliveryId[]) for (const line of [-1.7, -0.6, 0, 0.6, 1.7]) for (let length = 0.5; length <= 11; length += 1.5) {
    finish(play({ weather: { wind: 0, wet: 1 }, delivery: { kind, line, length, pace: 0.88 } }));
  }
});
