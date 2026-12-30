import assert from 'node:assert/strict';
import test from 'node:test';
import { machineOf, parkedAt, ride, type Controls } from '../../riding.ts';
import { createInitialState } from '../../simulation.ts';
import { bestBag, chalkAt, changeOfPace, CLIMB, climb, duel, faceOff, inView, joins, loaded, lookout, onLanding, shy, step, sway, wavering, type Climb } from './verbs.ts';

const FRAME = 1 / 60;

/** Rides with one set of keys after another, each for some seconds, and says how many chairs are left. */
function deliver(...legs: ReadonlyArray<readonly [seconds: number, keys: Partial<Controls>]>): number {
  let [stack, motion] = [loaded(6), parkedAt(0)];
  const machine = machineOf(createInitialState());
  for (const [seconds, keys] of legs) for (let t = 0; t < seconds; t += FRAME) {
    const next = ride(motion, { x: 0, y: 0, brake: false, ...keys }, machine, { surface: 'road', roads: [] }, FRAME);
    stack = sway(stack, { x: next.vx - motion.vx, y: next.vy - motion.vy }, FRAME);
    motion = next;
  }
  return stack.left;
}

test('six chairs survive somebody who eases off before a bend, whichever way it goes', () => {
  for (const y of [1, -1]) assert.equal(deliver([0.35, { x: 1 }], [0.6, {}], [0.7, { y }], [0.5, {}], [0.3, { brake: true }], [2, {}]), 6);
});

test('full throttle, a bend at full speed and the front brake leave less than half of them', () => {
  for (const y of [1, -1]) assert.ok(deliver([2, { x: 1 }], [2, { y }], [2, { x: -1 }], [1, { x: 1 }], [2, {}]) < 3);
});

test('nothing falls off somebody who stands still, gets off or is asked something', () => {
  let still = loaded(6);
  for (let i = 0; i < 600; i++) still = sway(still, { x: 0, y: 0 }, FRAME);
  assert.equal(still.left, 6);
  const fast = { x: 0, y: 0, vx: 200, vy: 0, saddled: true, at: 0 };
  const stopped = { ...fast, vx: 0, at: 16 };
  assert.deepEqual(changeOfPace(fast, stopped), { x: -200, y: 0 });
  for (const held of [{ saddled: false }, { at: 900 }, { x: 400 }]) assert.deepEqual(changeOfPace(fast, { ...stopped, ...held }), { x: 0, y: 0 });
});

test('reading the wheels beats him, and leaning on the horn does not', () => {
  const play = (inch: (t: number) => boolean): { his: number; mine: number } => {
    let now = duel();
    while (now.his > 0 && now.mine > 0 && now.t < 60) now = faceOff(now, inch(now.t), FRAME, 3);
    return now;
  };
  assert.ok(play(t => wavering(t, 3)).his <= 0);
  assert.ok(play(() => true).mine <= 0);
  assert.ok(play(() => false).his > 0.9);
});

test('a steady pair reaches the fourth floor by resting on the landings', () => {
  let now: Climb = climb();
  let t = 0;
  while (now.steps < CLIMB.steps && t < 90) {
    const tired = now.wind < (onLanding(now) ? 0.95 : 0.16);
    now = step(now, !tired && now.since > 0.4 ? now.next : null, FRAME);
    t += FRAME;
  }
  assert.equal(now.dropped, 0);
  assert.ok(now.steps >= CLIMB.steps && t > 15 && t < 60, `${t} s`);
});

test('running up the stairs drops it', () => {
  let now: Climb = climb();
  for (let i = 0; i < 40; i++) now = step(step(now, now.next, FRAME), null, 0.08);
  assert.ok(now.dropped > 0);
});

test('a guard sees what is in front of him and warns before he turns', () => {
  assert.ok(inView({ x: 0, y: 0 }, 1, 90, { x: 50, y: 10 }));
  assert.ok(!inView({ x: 0, y: 0 }, -1, 90, { x: 50, y: 10 }));
  assert.ok(!inView({ x: 0, y: 0 }, 1, 90, { x: 50, y: 60 }));
  assert.equal(lookout(1, 3).side, 1);
  assert.equal(lookout(4, 3).side, -1);
  assert.ok(lookout(2.8, 3).warned);
});

test('the buffalo leaves whoever stands behind her, and sits tight when pushed', () => {
  assert.equal(shy({ x: 0, y: 0 }, { x: 10, y: 0 }, 1).moved, 'balks');
  const moved = shy({ x: 0, y: 0 }, { x: 40, y: 0 }, 1);
  assert.ok(moved.moved === 'away' && moved.x < 0);
  assert.equal(shy({ x: 0, y: 0 }, { x: 200, y: 0 }, 1).moved, 'no');
});

test('seven doors open in one order only as far as five', () => {
  const doors = [1, 1, 2, 3, 4, 5, 7].map(needs => ({ needs }));
  let promised = 0;
  for (const door of doors.slice(0, 6)) {
    assert.ok(joins(door, promised));
    promised++;
  }
  assert.ok(!joins({ needs: 7 }, 5));
  assert.ok(!joins({ needs: 3 }, 0));
});

test('a bag has a best way to be packed', () => {
  assert.equal(bestBag([{ kilos: 10, love: 1 }, { kilos: 13, love: 5 }, { kilos: 12, love: 4 }]), 6);
});

test('the chalk line bends, and never faster than he can walk sideways', () => {
  assert.equal(chalkAt(0), 0);
  assert.equal(chalkAt(99), 0);
  let widest = 0;
  for (let metre = 0; metre < 16; metre += 0.25) {
    widest = Math.max(widest, Math.abs(chalkAt(metre)));
    // Fourteen pixels to a metre.
    assert.ok(Math.abs(chalkAt(metre + 0.25) - chalkAt(metre)) <= 14 * 0.25, String(metre));
  }
  assert.ok(widest > 10, 'or holding one key would do');
});
