import assert from 'node:assert/strict';
import test from 'node:test';
import { contactOf, type Rider } from './contact.ts';

const car = { x: 0, y: 0, heading: 0, speed: 100, kind: 'car' } as const;
const rider = (change: Partial<Rider>): Rider => ({ x: 0, y: 0, vx: 0, vy: 0, heading: 0, long: 12, wide: 4, ...change });

test('riding into the back of a car pushes him back the way he came', () => {
  const { gap, nx, ny, closing } = contactOf(car, rider({ x: -34, vx: 300 }));
  assert.ok(gap < 0);
  assert.deepEqual([Math.round(nx), Math.abs(Math.round(ny))], [-1, 0]);
  assert.equal(Math.round(closing), 200);
});

test('scraping along the side pushes him sideways, gently', () => {
  const { gap, ny, closing } = contactOf(car, rider({ y: 6, vx: 300, vy: -20 }));
  assert.ok(gap < 0 && ny > 0.99);
  assert.equal(Math.round(closing), 20);
});

test('the gap is what is left to ride before they touch, whichever way the road runs', () => {
  for (const [x, y, heading] of [[0, 20, 0], [30, 0, Math.PI / 2], [24, 24, Math.PI / 4 + Math.PI / 2]]) {
    const beside = contactOf({ ...car, heading }, rider({ x, y, heading }));
    const closer = rider({ x: x - beside.nx * beside.gap, y: y - beside.ny * beside.gap, heading });
    assert.ok(beside.gap > 5);
    assert.ok(Math.abs(contactOf({ ...car, heading }, closer).gap) < 0.01);
  }
});
