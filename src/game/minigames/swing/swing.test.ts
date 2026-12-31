import assert from 'node:assert/strict';
import test from 'node:test';
import { PARK } from '../../art/treats/swing.ts';
import { CHAIN, CLEAR, JUMPS, METRE, Swing, TURN, type Moves } from './swing.ts';

const FRAME = 1 / 60;
const STILL: Moves = { push: 0, jump: false, land: false };

/** Swings with its legs for some seconds, lets go at an angle, and puts its feet down in time. */
function jump(how: { seconds: number; at: number; pump?: (swing: Swing) => -1 | 0 | 1; feet?: number }): Swing {
  const { seconds, at, feet = 60, pump = ({ speed }) => speed > 0 ? 1 : -1 } = how;
  const swing = new Swing();
  while (!swing.jumps.length && swing.time < 60) {
    const go = swing.phase === 'swing' && swing.time > seconds && swing.speed > 0 && swing.angle > at && swing.angle < at + 0.08;
    swing.step(FRAME, { push: pump(swing), jump: go, land: swing.phase === 'air' && swing.vy < 0 && swing.y < feet });
  }
  return swing;
}

test('the painted bar hangs as high as the sums say', () => {
  assert.equal(PARK.bar, CHAIN + CLEAR);
});

test('left alone it is a pendulum, and slows down', () => {
  const swing = new Swing();
  const turns: number[] = [];
  while (turns.length < 5) {
    swing.step(FRAME, STILL);
    if (swing.moments.splice(0).includes('turn')) turns.push(swing.time);
  }
  const period = turns[4] - turns[2];
  assert.ok(Math.abs(period - 2 * Math.PI * Math.sqrt(CHAIN / (9.8 * METRE))) < 0.1, `${period}`);
  assert.ok(swing.reach < 0.16);
});

test('legs only help in time with the swing', () => {
  const reach = (pump: (swing: Swing) => -1 | 0 | 1): number => {
    const swing = new Swing();
    while (swing.time < 14) swing.step(FRAME, { ...STILL, push: pump(swing) });
    return swing.reach;
  };
  const good = reach(({ speed }) => speed > 0 ? 1 : -1);
  assert.ok(good > 0.9, `${good}`);
  assert.ok(reach(() => 1) < good / 2);
  assert.ok(reach(({ speed }) => speed > 0 ? -1 : 1) < good / 2);
});

test('the best jump leaves before the top, and a good one is about four metres', () => {
  const [early, right, late] = [0.1, 0.65, 1.15].map(at => jump({ seconds: 20, at }).best);
  assert.ok(right > early && right > late, `${early} ${right} ${late}`);
  assert.ok(right > 340 && right < 520, `${right}`);
});

test('feet that come down too early or not at all cost him something', () => {
  const [good, never] = [60, -1].map(feet => jump({ seconds: 14, at: 0.6, feet }));
  assert.equal(good.stood, true);
  assert.equal(never.stood, false);
  assert.ok(good.best > never.best);
});

test('his turn ends, and so does the queue’s patience', () => {
  const swing = new Swing();
  while (swing.time < TURN + 12) swing.step(FRAME, { ...STILL, push: swing.speed > 0 ? 1 : -1 });
  assert.ok(swing.moments.includes('hurry'));
  assert.ok(swing.reach < 1.2);
  while (!swing.over) swing.step(FRAME, { ...STILL, jump: true });
  assert.equal(swing.jumps.length, JUMPS);
});
