import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countrySurface, LAND, place, roadworks } from '../../art/country/plan.ts';
import { drive, enter, pick, ROLLING, WAYS, type Mover, type WayId } from './convoy.ts';

const clear = (): number => Infinity;

test('every lane stays on a road for its whole length', () => {
  roadworks.mended = true;
  for (const way of Object.values(WAYS)) for (let s = 0; s <= way.length; s += 10) {
    const { x, y } = way.at(s);
    if (x < 0 || x > LAND.w) continue;
    const at = place({ x, y });
    assert.ok(['road', 'track'].includes(countrySurface(at.x, at.y)), `${way.id} at ${Math.round(x)}, ${Math.round(y)}`);
  }
  roadworks.mended = false;
});

test('a queue forms behind a tractor, nobody drives through anybody, and everybody gets there', () => {
  const tractor = ROLLING.find(({ tows }) => tows)!;
  const car = ROLLING.find(({ kind }) => kind === 'car')!;
  const all: Mover[] = [enter(WAYS.east, tractor, 300), enter(WAYS.east, car, 150), enter(WAYS.east, car, 20)];
  let closest = Infinity;
  for (let t = 0; t < 60; t += 1 / 30) {
    for (const mover of all) drive(mover, all, clear, 1 / 30);
    closest = Math.min(closest, all[0].s - 87 - all[1].s - 25, all[1].s - 25 - all[2].s - 25);
  }
  assert.ok(closest > 0, String(closest));
  assert.ok(all.every(({ s, way }) => s > way.length * 0.95), all.map(({ s }) => Math.round(s)).join());
});

test('everybody pays once and waits for whoever stands in the road', () => {
  const car = ROLLING.find(({ kind }) => kind === 'car')!;
  const mover = enter(WAYS.west, car, 0);
  let stood = 0;
  for (let t = 0; t < 20; t += 1 / 30) {
    drive(mover, [mover], ({ s }) => 1900 - s, 1 / 30);
    if (mover.waits > 0) stood += 1 / 30;
  }
  assert.ok(mover.paid && stood > 1 && stood < 1.6, String(stood));
  assert.ok(mover.s < 1900 && mover.s > 1800);
});

test('cars stay off the village road unless they live there', () => {
  for (const way of ['in', 'out'] as WayId[]) for (let roll = 0; roll < 1; roll += 0.01) assert.ok(pick(way, roll).local > 0);
});
