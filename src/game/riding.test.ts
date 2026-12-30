import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from './simulation.ts';
import { aim, airborne, bounced, driftPoints, jolted, machineOf, parkedAt, ride, speedOf, TOP_SPEED, type Controls, type Ground, type Machine, type Motion } from './riding.ts';
import { crossedBreaker, potholeAt, roadsUnder, surfaceAt } from './surface.ts';

const DT = 1 / 60;
const dry: Machine = { top: TOP_SPEED, pull: 500, grip: 1, wet: 0 };
const road: Ground = { surface: 'road', roads: [] };
const keys = (x: number, y: number, brake = false): Controls => ({ x, y, brake });

function hold(m: Motion, controls: Controls, seconds: number, machine = dry, ground = road, each: (m: Motion) => void = () => {}): Motion {
  let now = m;
  for (let i = 0; i < seconds * 60; i++) each(now = ride(now, controls, machine, ground, DT));
  return now;
}

const flatOut = (): Motion => hold(parkedAt(0), keys(1, 0), 3);

/** Seconds until he stands. */
function stopping(controls: Controls, machine = dry, ground = road): number {
  let [m, seconds] = [flatOut(), 0];
  while (speedOf(m) > 45 && seconds < 9) [m, seconds] = [ride(m, controls, machine, ground, DT), seconds + DT];
  return seconds;
}

test('it is quick off the line, and the last few km/h take a while', () => {
  const half = hold(parkedAt(0), keys(1, 0), 0.5);
  assert.ok(speedOf(half) > 170 && speedOf(half) < 230);
  assert.ok(speedOf(hold(half, keys(1, 0), 0.5)) < TOP_SPEED * 0.85);
  assert.equal(Math.round(speedOf(flatOut())), TOP_SPEED);
});

test('the front brake stops shortest, then the back one, then nothing at all', () => {
  const [front, rear, coast] = [stopping(keys(-1, 0)), stopping(keys(0, 0, true)), stopping(keys(0, 0))];
  assert.ok(front < 0.6 && front < rear && rear < coast && coast < 2.2, `${front} ${rear} ${coast}`);
});

test('a dry corner holds, the back brake slides it, and rain slides it without asking', () => {
  const worst = (controls: Controls, machine = dry): number => {
    let slip = 0;
    hold(flatOut(), controls, 0.6, machine, road, m => { slip = Math.max(slip, Math.abs(m.slip)); });
    return slip;
  };
  assert.equal(worst(keys(0, 1)), 0);
  assert.ok(worst(keys(0, 1, true)) > 150);
  assert.ok(worst(keys(0, 1), { ...dry, wet: 1 }) > 60);
});

test('letting go of the brake ends a slide with most of the speed', () => {
  const slide = hold(flatOut(), keys(0, 1, true), 0.25);
  const caught = hold(slide, keys(0, 1), 0.35);
  assert.ok(Math.abs(caught.slip) < 5);
  assert.ok(speedOf(caught) > speedOf(slide) * 0.8);
});

test('mud is slower and longer to stop on than tarmac', () => {
  const field: Ground = { surface: 'grass', roads: [] };
  assert.ok(speedOf(hold(parkedAt(0), keys(1, 0), 3, dry, field)) < TOP_SPEED * 0.7);
  assert.ok(stopping(keys(-1, 0), { ...dry, wet: 1 }, field) > stopping(keys(-1, 0)));
});

test('on a road the nearest key follows it, both ways, and a diagonal changes lanes gently', () => {
  const along = 0.3;
  const road = [{ along, across: 0 }];
  assert.ok(Math.abs(aim(keys(1, 0), along, 300, road)! - along) < 0.1);
  const back = aim(keys(-1, 0), along + Math.PI, 300, road)!;
  assert.ok(Math.abs(Math.sin(back - along)) < 0.1 && Math.cos(back) < 0);
  const drift = aim(keys(1, 1), 0, 380, [{ along: 0, across: 0 }])!;
  assert.ok(drift > 0.2 && drift < 0.6);
  assert.equal(aim(keys(1, 1), 0, 380, []), Math.PI / 4);
  assert.equal(aim(keys(0, 0), 0, 380, []), null);
});

test('at speed a diagonal stops at the kerb, either way along the road, and slowly it crosses', () => {
  const kerb = [{ along: 0, across: 36 }];
  assert.equal(aim(keys(1, 1), 0, 300, kerb), 0);
  assert.equal(aim(keys(-1, 1), Math.PI, 300, kerb), Math.PI);
  assert.ok(aim(keys(1, -1), 0, 300, kerb)! < -0.2);
  assert.ok(aim(keys(1, 1), 0, 90, kerb)! > 0.6);
  assert.equal(aim(keys(0, 1), 0, 300, kerb), Math.PI / 2);
});

test('through a junction the key nearest to one of the roads stays on it', () => {
  const junction = [{ along: 0.35, across: 0 }, { along: 1.9, across: 0 }];
  assert.ok(Math.abs(aim(keys(1, 0), 0.35, 300, junction)! - 0.35) < 0.1);
  assert.equal(aim(keys(1, 1), 0.35, 300, junction), Math.PI / 4);
});

test('a pothole costs speed, a breaker throws him, and neither does anything at walking pace', () => {
  const fast = flatOut();
  const hole = jolted(fast, 'pothole');
  assert.ok(hole.jolt > 0.8 && speedOf(hole.motion) < speedOf(fast) * 0.7);
  const hop = jolted(fast, 'breaker');
  assert.ok(airborne(hop.motion) && speedOf(hop.motion) > speedOf(fast) * 0.9);
  assert.equal(jolted(parkedAt(0), 'breaker').jolt, 0);
  let highest = 0;
  const landed = hold(hop.motion, keys(0, 1), 1, dry, road, m => { highest = Math.max(highest, m.height); });
  assert.ok(highest > 6 && highest < 16 && !airborne(landed));
});

test('hitting a wall sends him back slower than he came', () => {
  const fast = flatOut();
  const back = bounced(fast, -1, 0, fast.vx);
  assert.ok(back.vx < 0 && -back.vx < fast.vx / 2);
});

test('a slide has to last to count, and pays more the longer it lasts', () => {
  assert.equal(driftPoints(0.2), 0);
  assert.ok(driftPoints(0.5) > 0 && driftPoints(2) > driftPoints(0.5) && driftPoints(60) === driftPoints(5));
});

test('good petrol makes it faster and a broken mirror makes him careful', () => {
  const state = createInitialState();
  const plain = machineOf(state);
  const premium = machineOf({ ...state, xpShare: 1 });
  assert.ok(premium.top > plain.top && premium.pull > plain.pull);
  assert.ok(machineOf({ ...state, brokenMirror: true }).top < plain.top);
});

test('the ground under the wheels', () => {
  assert.equal(surfaceAt(900, 360), 'road');
  assert.equal(surfaceAt(900, 430), 'paving');
  assert.equal(surfaceAt(1104, 700), 'road');
  assert.equal(surfaceAt(1842, 1328), 'road');
  assert.equal(surfaceAt(1000, 1500), 'grass');
  assert.deepEqual(roadsUnder(900, 360), [{ along: 0, across: -17 }]);
  assert.equal(roadsUnder(1104, 1100).length, 2);
  assert.equal(roadsUnder(1000, 1500).length, 0);
  assert.ok(Math.abs(Math.sin(roadsUnder(1842, 1328)[0].along)) > 0.99);
  assert.ok(potholeAt(690, 372) && !potholeAt(690, 400));
  assert.ok(crossedBreaker({ x: 716, y: 1090 }, { x: 723, y: 1090 }));
  assert.ok(!crossedBreaker({ x: 723, y: 1090 }, { x: 730, y: 1090 }));
});
