import assert from 'node:assert/strict';
import test from 'node:test';
import { COURSE, PAR, type Hole, type Point } from './course.ts';
import { angleTo, bounce, distance, fly, lieAt, MOST, needed, peacockAt, putt, roll, type Rest, type Wind } from './rules.ts';

const DT = 1 / 60;
const CALM: Wind = { angle: 0, force: 0 };

function settle(hole: Hole, ball: ReturnType<typeof putt>): Rest {
  let rest: Rest = 'rolling';
  while (rest === 'rolling') rest = roll(hole, ball, DT);
  return rest;
}

/** Somebody who aims at the flag, or a little beside it, and is a little wrong about the power. */
function play(hole: Hole, wrong: number, wind = CALM): number {
  let at: Point = { ...hole.tee };
  for (let stroke = 1; stroke <= MOST; stroke++) {
    const swing = { angle: angleTo(at, hole.cup) + wrong * 0.03, power: Math.min(1, needed(hole, at) * (1 + wrong * 0.06)), timing: wrong * 0.1 };
    const ball = lieAt(hole, at) === 'green' ? putt(at, swing) : bounce(hole, fly(hole, at, swing, wind));
    const rest = settle(hole, ball);
    if (rest === 'cup') return stroke;
    if (rest === 'still') at = { x: ball.x, y: ball.y };
    else stroke++;
  }
  return MOST;
}

test('every hole can be done in par by somebody careful, and not in one by anybody', () => {
  for (const hole of COURSE) {
    const rounds = [0, 0.3, -0.3, 0.7, -0.7].map(wrong => play(hole, wrong));
    assert.ok(Math.min(...rounds) <= hole.par, `${hole.name}: ${rounds.join(' ')}`);
    assert.ok(distance(hole.tee, hole.cup) > 236, hole.name);
  }
  assert.equal(PAR, 9);
});

test('the marker on the bar is right on the green', () => {
  for (const hole of COURSE) for (const [dx, dy] of [[-28, 4], [14, -10], [20, 6]]) {
    const at = { x: hole.cup.x + dx, y: hole.cup.y + dy };
    if (lieAt(hole, at) !== 'green') continue;
    assert.equal(settle(hole, putt(at, { angle: angleTo(at, hole.cup), power: needed(hole, at), timing: 0 })), 'cup', hole.name);
    assert.equal(settle(hole, putt(at, { angle: angleTo(at, hole.cup) + 0.6, power: needed(hole, at), timing: 0 })), 'still');
  }
});

test('wind pushes, bad timing bends, leaves catch and sand holds', () => {
  const [hole] = COURSE;
  const swing = { angle: 0, power: 1, timing: 0 };
  const straight = fly(hole, hole.tee, swing, CALM).to;
  assert.ok(fly(hole, hole.tee, swing, { angle: Math.PI / 2, force: 1 }).to.y > straight.y + 20);
  assert.ok(fly(hole, hole.tee, { ...swing, timing: 1 }, CALM).to.y > straight.y + 30);
  const [tree] = hole.trees;
  const from = { x: tree.x - 30, y: tree.y };
  assert.ok(fly(hole, from, { ...swing, power: 0.4 }, CALM).leaves);
  const [x, y] = hole.sand[0];
  const ball = bounce(hole, { from: hole.tee, to: { x, y }, height: 40, seconds: 1, leaves: false });
  assert.equal(settle(hole, ball), 'still');
  assert.ok(distance(ball, { x, y }) < 1);
});

test('the peacock keeps to his own lawn', () => {
  const { peacock } = COURSE[1];
  for (let t = 0; t < 40; t += 0.5) {
    const { y } = peacockAt(peacock!, t);
    assert.ok(y >= peacock![0].y && y <= peacock![1].y);
  }
});
