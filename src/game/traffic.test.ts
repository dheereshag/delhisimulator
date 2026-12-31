import test from 'node:test';
import assert from 'node:assert/strict';
import { crossedStopLine, lightAt, phaseAt, stopDistance, type Signal } from './traffic.ts';
import { Walker } from './walkers.ts';

const signal: Signal = { x: 200, light: 'red', walk: false };

test('signals cycle at staggered offsets and amber lets committed vehicles clear', () => {
  assert.deepEqual([0, 11, 14, 20].map(t => lightAt(phaseAt(t, 0))), ['green', 'amber', 'red', 'green']);
  assert.equal(lightAt(phaseAt(0, 3)), 'red');
  const amber = { ...signal, light: 'amber' as const };
  assert.equal(stopDistance([amber], 160, 1, 200), Infinity);
  assert.equal(stopDistance([amber], 160, 1, 50), 15);
  assert.equal(stopDistance([signal], 180, 1, 0), Infinity);
});

test('a walker may ignore the horn, step aside, and return to their route', () => {
  const sprite = {
    x: 100, y: 334, visible: true,
    setFrame() { return this; }, setDepth() { return this; },
    setPosition(x: number, y: number) { this.x = x; this.y = y; },
  };
  const walker = new Walker(sprite as never, '250,334 100,334');
  const rider = { x: 50, y: 334, flipX: false };
  walker.hearHorn(rider, () => 0.95);
  walker.update(0.1, rider);
  assert.equal(sprite.y, 334);
  walker.hearHorn({ ...rider, flipX: true }, () => 0);
  walker.update(0.1, rider);
  assert.equal(sprite.y, 334);
  walker.hearHorn(rider, () => 0);
  walker.update(0.1, rider);
  assert.equal(sprite.y, 334);
  walker.update(0.1, rider);
  assert.ok(sprite.y < 334 && sprite.y > 330);
  for (let i = 0; i < 5; i++) walker.update(0.1, rider);
  assert.equal(sprite.y, 316);
  for (let i = 0; i < 18; i++) walker.update(0.1, rider);
  assert.ok(sprite.y > 316);
});

test('a pedestrian decides once per approaching scooter, even without a horn', () => {
  const sprite = {
    x: 100, y: 334, visible: true,
    setFrame() { return this; }, setDepth() { return this; },
    setPosition(x: number, y: number) { this.x = x; this.y = y; },
  };
  const walker = new Walker(sprite as never, '250,334 100,334');
  const rider = { x: 50, y: 334, flipX: false };
  let decisions = 0;
  for (let i = 0; i < 60; i++) walker.noticeScooter(rider, 80, () => { decisions++; return 0.99; });
  assert.equal(decisions, 1);
  walker.noticeScooter({ ...rider, x: 150 }, 80);
  walker.noticeScooter(rider, 80, () => 0);
  for (let i = 0; i < 8; i++) walker.update(0.1, rider);
  assert.equal(sprite.y, 316);
});

test('each stop line triggers once in either direction and excludes the pavement', () => {
  assert.equal(crossedStopLine([signal], 160, 161, 355, 14), signal);
  assert.equal(crossedStopLine([signal], 161, 175, 355, 14), undefined);
  assert.equal(crossedStopLine([signal], 251, 180, 410, 14), signal);
  assert.equal(crossedStopLine([signal], 140, 195, 330, 14), undefined);
});
