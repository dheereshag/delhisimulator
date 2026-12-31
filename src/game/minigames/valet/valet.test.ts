import assert from 'node:assert/strict';
import test from 'node:test';
import type { Rect } from '../../map.ts';
import { BAY, bayAt, footprint, headingFor, planShift, START, WALLS, type Errand, type Shift } from './lot.ts';
import { corners, drive, gapTo, inside, parking, SIZE, touches, type Car } from './rules.ts';

const DT = 1 / 60;
const roller = (seed: number) => (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
const solids = ({ parked }: Shift): Rect[] => [...WALLS, ...parked.map(footprint)];

const PEDALS = [1, -1];
const WHEEL = [-1, 0, 1];
const key = ({ x, y, heading }: Car, pedal: number): string => [Math.round(x / 5), Math.round(y / 5), Math.round(heading / 0.13), pedal].join();

/** Held for a third of a second, or null when something was in the way. */
function hold(car: Car, pedal: number, turn: number, walls: readonly Rect[]): Car | null {
  for (let t = 0; t < 6; t++) {
    car = drive(car, { pedal, turn }, DT * 3);
    if (walls.some(wall => touches(car, wall))) return null;
  }
  return car;
}

/** Tries everything, best first, the way nobody has time to. */
function findWay(errand: Errand, walls: readonly Rect[]): boolean {
  const bay = bayAt(errand.index);
  const heading = headingFor(errand.index, errand.nose);
  const goal = { x: bay[0] + BAY.w / 2, y: bay[1] + BAY.h / 2 };
  const far = (car: Car): number => Math.hypot(car.x - goal.x, car.y - goal.y) + 45 * (1 - Math.cos(car.heading - heading));
  const open: Car[] = [START];
  const seen = new Set<string>();
  for (let tries = 0; open.length && tries < 6000; tries++) {
    const [car] = open.splice(open.reduce((best, each, i) => far(each) < far(open[best]) ? i : best, 0), 1);
    if (parking({ ...car, speed: 0 }, bay, heading) === 'yes') return true;
    for (const pedal of PEDALS) for (const turn of WHEEL) {
      const next = hold(car, pedal, turn, walls);
      if (!next || seen.has(key(next, pedal))) continue;
      seen.add(key(next, pedal));
      open.push(next);
    }
  }
  return false;
}

test('a car goes where its front wheels point, and backwards the other way round', () => {
  let car: Car = { x: 0, y: 0, heading: 0, speed: 0, wheel: 0 };
  for (let i = 0; i < 60; i++) car = drive(car, { pedal: 1, turn: 1 }, DT);
  assert.ok(car.x > 20 && car.y > 0 && car.heading > 0);
  let back: Car = { x: 0, y: 0, heading: 0, speed: 0, wheel: 0 };
  for (let i = 0; i < 60; i++) back = drive(back, { pedal: -1, turn: 1 }, DT);
  assert.ok(back.x < 0 && back.heading < 0);
  for (let i = 0; i < 240; i++) car = drive(car, { pedal: 0, turn: 0 }, DT);
  assert.equal(car.speed, 0);
});

test('corners touch, and a hand of air does not', () => {
  const car: Car = { x: 100, y: 100, heading: Math.PI / 4, speed: 0, wheel: 0 };
  assert.equal(corners(car).length, 4);
  assert.ok(touches(car, [120, 120, 40, 40]));
  assert.ok(!touches(car, [150, 60, 20, 20]));
  assert.equal(gapTo(car, { x: 100, y: 100 }), 0);
  assert.ok(gapTo({ ...car, heading: 0 }, { x: 100 + SIZE.l / 2 + 9, y: 100 }) - 9 < 0.01);
});

test('straight, still and the right way round', () => {
  const bay = bayAt(2);
  const heading = headingFor(2, 'in');
  const car: Car = { x: bay[0] + BAY.w / 2, y: bay[1] + BAY.h / 2, heading, speed: 0, wheel: 0 };
  assert.ok(inside(car, bay));
  assert.equal(parking(car, bay, heading), 'yes');
  assert.equal(parking(car, bay, headingFor(2, 'out')), 'turned');
  assert.equal(parking({ ...car, speed: 20 }, bay, heading), 'no');
  assert.equal(parking({ ...car, heading: heading + 0.4 }, bay, heading), 'no');
});

test('the bay is free, its neighbours are not, and there is a way in', () => {
  for (const [turn, seed] of [[0, 7], [1, 11]]) {
    const shift = planShift(turn, roller(seed));
    assert.equal(shift.errands.length, 2);
    assert.ok(!solids(shift).some(rect => touches(START, rect)));
    for (const errand of shift.errands) {
      assert.ok(!shift.parked.some(({ index }) => index === errand.index));
      assert.ok(shift.parked.some(({ index }) => index === errand.index + 1));
    }
    const [first, last] = shift.errands;
    assert.ok(findWay(turn ? last : first, solids(shift)), `turn ${turn}, seed ${seed}`);
  }
});
