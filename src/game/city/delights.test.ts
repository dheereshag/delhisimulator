import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pieces } from '../art/landmarks/index.ts';
import { campuses } from '../district.ts';
import { PLACES } from '../places.ts';
import { surfaceAt } from '../surface.ts';
import { COWS, DOGS, ROAM_DEPTH } from './animals.ts';
import { PERCHES, perchOn } from './cat.ts';
import { open } from './ground.ts';
import { cityWalls } from './layout.ts';
import { lookId, LOOKS, LOOKS_IN_ALL, onShow, rumour } from './looks.ts';
import { NOTES, noteOn, wallMark, wallSeen } from './story.ts';

test('the wall says something new most days and ends with a heart', () => {
  assert.equal(NOTES.length, pieces.chalk.frames);
  const state = { learned: [wallMark(1)] };
  assert.deepEqual([1, 2, 5, 7, 9, 26].map(day => noteOn(state, day)), [0, 1, 4, 6, 7, 15]);
  assert.equal(noteOn(state, 90), 7);
});

test('the story starts in the week he first sees it and Sunday stays a Sunday', () => {
  assert.equal(wallSeen({ learned: ['walking'] }), false);
  for (const day of [1, 6, 24, 51]) {
    const state = { learned: ['walking', wallMark(day)] };
    assert.ok(noteOn(state, day) < 7);
    const sunday = day + (7 - day % 7) % 7;
    assert.equal(noteOn(state, sunday), 6);
  }
});

test('the cat is never in the same place two days running and visits every place', () => {
  const week = Array.from({ length: PERCHES.length }, (_, i) => perchOn(i + 1));
  assert.equal(new Set(week).size, PERCHES.length);
});

test('everything worth a look can be reached and has its own place', () => {
  assert.equal(new Set(LOOKS.map(({ id }) => id)).size, LOOKS.length);
  assert.ok(LOOKS_IN_ALL > 18);
  for (const { id, x, y } of [...LOOKS, ...PERCHES.map((perch, i) => ({ id: 'cat ' + i, ...perch }))]) {
    const around = Array.from({ length: 24 }, (_, i) => ({ x: x + Math.cos(i * Math.PI / 12) * 18, y: y + Math.sin(i * Math.PI / 12) * 18 }));
    assert.ok(around.some(at => open(at, 5)), id);
    for (const { door, curb } of Object.values(PLACES)) for (const at of [door, curb]) assert.ok(Math.hypot(at.x - x, at.y - y) > 26, `${id} is too close to a door`);
  }
});

test('there is a rumour about the nearest thing he has not found, until he has found everything', () => {
  const [kite, khanna] = ['stuck-kite', 'khanna'].map(id => LOOKS.find(look => look.id === id)!);
  assert.equal(rumour({ learned: [] }, kite), kite.hint);
  assert.notEqual(rumour({ learned: [lookId(kite.id)] }, kite), kite.hint);
  assert.equal(rumour({ learned: [] }, khanna), khanna.hint);
  assert.equal(rumour({ learned: [...LOOKS.map(({ id }) => id), 'wall', 'cat'].map(lookId) }, kite), null);
});

test('the bench has company only on Sunday evenings', () => {
  const bench = LOOKS.find(({ id }) => id === 'two-plates')!;
  assert.ok(onShow(bench, { day: 7, minuteOfDay: 18 * 60 }));
  assert.ok(!onShow(bench, { day: 7, minuteOfDay: 12 * 60 }));
  assert.ok(!onShow(bench, { day: 8, minuteOfDay: 18 * 60 }));
});

test('cows and dogs keep off doors, roads and walls', () => {
  const walls = cityWalls(false);
  for (const [coat, x, y, roam] of COWS) {
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      const at = { x: x + dx * (roam + 14), y: y + dy * roam * ROAM_DEPTH };
      assert.notEqual(surfaceAt(at.x, at.y), 'road', `${coat} at ${at.x},${at.y}`);
      assert.ok(!walls.some(([left, top, w, h]) => at.x > left && at.x < left + w && at.y > top && at.y < top + h), `${coat} at ${at.x},${at.y}`);
      for (const { door, curb } of Object.values(PLACES)) for (const point of [door, curb]) assert.ok(Math.hypot(point.x - at.x, point.y - at.y) > 40);
      assert.ok(!campuses.some(c => at.x > c.x - 4 && at.x < c.x + 324 && at.y > c.y - 4 && at.y < c.y + 228), `${coat} in an office`);
    }
  }
  for (const [, name, x, y] of DOGS) assert.ok(open({ x, y }, 4), name);
});
