import assert from 'node:assert/strict';
import test from 'node:test';
import { Fleet, halves, KINDS, rush, type KindId, type Obstacle, type Sight, type Vehicle } from './drivers.ts';
import { ring } from './district.ts';
import { roads, type Lane } from './roadNetwork.ts';
import { surfaceAt } from './surface.ts';
import { CROSSINGS, lightAt, phaseAt } from './traffic.ts';

const DT = 1 / 60;

function sight(overrides: Partial<Sight> = {}): Sight {
  const focus = overrides.focus ?? { x: ring.x, y: 1100 };
  const view = { x: focus.x - 213, y: focus.y - 133, width: 427, height: 267 };
  return { minute: 780, focus, view, signals: [], obstacles: [], ...overrides };
}

function dice(seed: number): () => number {
  let last = seed;
  return () => (last = last * 16807 % 2147483647) / 2147483647;
}

const lane = (id: string): Lane => roads.lanes.find(each => each.id === id)!;

/** A road with nothing on it but these. */
function road(...cars: [KindId, Lane, number][]): { fleet: Fleet; cars: Vehicle[] } {
  const fleet = new Fleet(dice(7));
  const made = cars.map(([kind, on, s]) => fleet.create(kind, on, s));
  fleet.vehicles.push(...made);
  return { fleet, cars: made };
}

/** Drives without letting anybody new onto the road. */
function run(fleet: Fleet, view: Sight, seconds: number, each: () => void = () => {}): void {
  const still = { ...view, view: { x: -9999, y: -9999, width: 99999, height: 99999 } };
  for (let i = 0; i < seconds * 60; i++) {
    fleet.update(DT, still);
    each();
  }
}

const overlap = (a: Vehicle, b: Vehicle): boolean => {
  const [al, aw] = halves(a);
  const [bl, bw] = halves(b);
  const [cos, sin, dx, dy] = [Math.cos(a.heading), Math.sin(a.heading), b.x - a.x, b.y - a.y];
  return Math.abs(dx * cos + dy * sin) < (al + bl) * 0.7 && Math.abs(dy * cos - dx * sin) < (aw + bw) * 0.7;
};

test('every lane keeps to the left, stays on tarmac and leads somewhere', () => {
  for (const each of [...roads.lanes, ...roads.turns]) {
    for (let s = 0; s <= each.length; s += 20) {
      const { x, y } = each.at(s);
      assert.equal(surfaceAt(x, y), 'road', `${each.id} at ${Math.round(x)}, ${Math.round(y)}`);
    }
    if (each.to) assert.ok(each.exits.length, each.id);
  }
  const north = lane('avenue1-').at(0);
  assert.ok(north.x < ring.x && Math.sin(north.heading) < 0);
});

test('a jam keeps moving: nobody waits a minute and hardly anybody touches', () => {
  const fleet = new Fleet(dice(11));
  let [clock, touching] = [0, 0];
  const now = (): Sight => sight({ minute: 1080, signals: CROSSINGS.map((x, i) => ({ x, light: lightAt(phaseAt(clock, i)), walk: false })) });
  fleet.fill(now());
  assert.ok(fleet.vehicles.length > 40);
  for (let i = 0; i < 150 * 60; i++) {
    clock += DT;
    fleet.update(DT, now());
    assert.ok(fleet.vehicles.every(v => v.idle < 60), 'gridlock');
    if (i % 60 === 0) fleet.vehicles.forEach((a, n) => fleet.vehicles.slice(n + 1).forEach(b => touching += Number(overlap(a, b))));
  }
  assert.ok(touching < 60, `${touching} overlaps in 150 looks at ${fleet.vehicles.length} vehicles`);
});

test('drivers stop for a cow and for a person, and honk about it', () => {
  const { fleet, cars: [car] } = road(['car', lane('upper1+'), 60]);
  const home = car.lane.at(330);
  const wall: Obstacle[] = [-32, -16, 0, 16, 32].map(y => ({ x: home.x, y: home.y + y, width: 26 }));
  let honks = 0;
  run(fleet, sight({ obstacles: wall }), 12, () => honks += fleet.honks.length);
  assert.ok(car.speed < 3 && car.s < 330 - KINDS.car.length / 2);
  assert.ok(honks > 0);
});

test('a queue forms at a red light and moves off on green', () => {
  const { fleet, cars: [first, second] } = road(['car', lane('market0+'), 180], ['auto', lane('market0+'), 100]);
  const x = CROSSINGS.find(crossing => crossing > first.x)!;
  const focus = { x, y: 377 };
  run(fleet, sight({ focus, signals: [{ x, light: 'red', walk: true }] }), 9);
  assert.ok(first.speed < 2 && first.x < x - 25 && x - first.x < 80, `${first.x}`);
  assert.ok(second.speed < 2 && first.x - second.x < 80 && !overlap(first, second));
  run(fleet, sight({ focus, signals: [{ x, light: 'green', walk: false }] }), 3);
  assert.ok(first.x > x);
});

test('a car goes round a hand cart and comes back to its own side', () => {
  const { fleet, cars: [car, cart] } = road(['car', lane('ring0+'), 60], ['cart', lane('ring0+'), 160]);
  let [widest, touched] = [0, false];
  run(fleet, sight({ focus: cart }), 5.5, () => {
    widest = Math.max(widest, car.side);
    touched ||= overlap(car, cart);
  });
  assert.ok(car.s > cart.s, 'still behind');
  assert.ok(widest > 8 && !touched);
  assert.ok(Math.abs(car.side - car.home) < 2);
});

test('vehicles slow down for a breaker', () => {
  const { fleet, cars: [car] } = road(['car', lane('upper1+'), 150]);
  let slowest = Infinity;
  run(fleet, sight(), 3, () => { if (Math.abs(car.x - 1500) < 40) slowest = Math.min(slowest, car.speed); });
  assert.ok(slowest < 100, `${slowest}`);
});

test('the roads are full at nine and six and quiet after ten', () => {
  const [nine, noon, six, late] = [9, 12, 18, 23].map(hour => rush(hour * 60));
  assert.ok(nine.count > noon.count && six.count > noon.count && late.count < noon.count / 2);
  assert.ok(nine.flow < noon.flow && noon.flow < late.flow);
});

test('nothing appears in front of the camera', () => {
  const fleet = new Fleet(dice(5));
  const seen = new Set<number>();
  const now = sight({ minute: 540 });
  for (let i = 0; i < 20 * 60; i++) {
    fleet.update(DT, now);
    for (const { id, x, y } of fleet.vehicles.filter(v => !seen.has(v.id))) {
      seen.add(id);
      assert.ok(x < now.view.x || x > now.view.x + now.view.width || y < now.view.y || y > now.view.y + now.view.height);
    }
  }
  assert.ok(seen.size > 30);
});

test('somebody stuck behind people does not keep the junction from those who can go', () => {
  const { fleet, cars: [held, free] } = road(['car', lane('avenue1-'), 366], ['auto', lane('ring0-'), 500]);
  const pick = (v: Vehicle, id: string): void => { v.way = v.lane.exits.find(way => way.id === id)!; };
  pick(held, 'avenue1->ring0+');
  pick(free, 'ring0->ring5-');
  const crowd: Obstacle[] = [-14, 0, 14].map(x => ({ x: held.x + x, y: 640, width: 16 }));
  held.idle = 20;
  run(fleet, sight({ focus: { x: 1110, y: 620 }, obstacles: crowd }), 12);
  assert.ok(held.idle > 20, 'nobody drives through the crowd');
  assert.ok(free.lane.id !== 'ring0-', `still waiting at ${free.lane.id}`);
});
