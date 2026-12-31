import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGES } from '../places.ts';
import { mix, type Hearing } from './ambience.ts';

const market = (change: Partial<Hearing>): Hearing => ({ day: 3, minuteOfDay: 12 * 60, zone: 'street', x: 700, y: 330, ...change });

test('rain is loud in the street and muffled in his room', () => {
  const burst = { day: 5, minuteOfDay: 18 * 60 + 15 };
  const outside = mix(market(burst)).rain!;
  const inside = mix(market({ ...burst, zone: 'room', x: 100, y: 120 })).rain!;
  assert.ok(outside > inside && inside > 0);
  assert.equal(mix(market({})).rain, 0);
});

test('a roofed stage is on the street but hears it through the roof', () => {
  const burst = { day: 5, minuteOfDay: 18 * 60 + 15 };
  const [x, y] = STAGES.gym.rect;
  const roofed = mix(market({ ...burst, x: x + 20, y: y + 20 })).rain!;
  assert.ok(roofed > 0 && roofed < mix(market(burst)).rain! / 2);
});

test('birds sing at dawn and crickets at night', () => {
  const dawn = mix(market({ minuteOfDay: 6 * 60 + 20 }));
  const night = mix(market({ minuteOfDay: 23 * 60 }));
  assert.ok(dawn.birds! > 0 && !night.birds);
  assert.ok(night.night! > 0 && !mix(market({})).night);
});

test('crickets do not stop for midnight', () => {
  const late = [23 * 60, 23 * 60 + 59, 0, 60].map(minuteOfDay => mix(market({ minuteOfDay })).night!);
  assert.ok(late.every(level => level === late[0]));
});

test('the bazaar is only heard on Sundays, near the bazaar', () => {
  const bazaar = { x: 1240, y: 760, minuteOfDay: 12 * 60 };
  assert.ok(mix(market({ ...bazaar, day: 7 })).bazaar! > 0);
  assert.equal(mix(market({ ...bazaar, day: 8 })).bazaar, 0);
  assert.equal(mix(market({ day: 7 })).bazaar, 0);
});

test('no bed ever goes over its limit', () => {
  for (let day = 1; day <= 56; day++) {
    for (let minuteOfDay = 0; minuteOfDay < 1440; minuteOfDay += 60) {
      for (const volume of Object.values(mix(market({ day, minuteOfDay })))) assert.ok(volume >= 0 && volume <= 0.11);
    }
  }
});

test('an office has a murmur of its own, and only while people are in', () => {
  const [x, y] = STAGES.hall.rect;
  const floor = (minuteOfDay: number, day = 3): number => mix({ day, minuteOfDay, zone: 'office', x: x + 300, y: y + 200 }).crowd!;
  assert.ok(floor(11 * 60) > 0.01);
  assert.ok(floor(21 * 60) < 0.001);
  assert.ok(floor(11 * 60, 7) < 0.001);
});
