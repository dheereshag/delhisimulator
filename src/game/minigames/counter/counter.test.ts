import assert from 'node:assert/strict';
import test from 'node:test';
import { Beat } from './beat.ts';
import { Calls, SECONDS } from './calls.ts';
import { Heap } from './heap.ts';
import { Level, NEEDED, window } from './level.ts';
import { evenly, Pose, ROOM } from './pose.ts';

const DT = 1 / 60;

/** Somebody who follows the frame, and is serious only while the lamp is on. */
function careful(pose: Pose): void {
  while (!pose.taken) {
    const { x, y } = pose.order;
    pose.step(DT, { x: Math.sign(x - pose.x) * Number(Math.abs(x - pose.x) > 0.08), y: Math.sign(y - pose.y) * Number(Math.abs(y - pose.y) > 0.08), hold: pose.lamp || pose.smile > 0.4 });
  }
}

test('a careful man gets a normal photograph, and nobody else does', () => {
  const faces = Array.from({ length: 30 }, (_, seed) => {
    const pose = new Pose(evenly(seed * 97 + 5));
    careful(pose);
    return pose.taken;
  });
  assert.ok(faces.filter(face => face === 'calm').length >= 27, faces.join(' '));
  const idle = Array.from({ length: 30 }, (_, seed) => {
    const pose = new Pose(evenly(seed * 97 + 5));
    while (!pose.taken) pose.step(DT, { x: 0, y: 0, hold: false });
    return pose.taken;
  });
  assert.ok(!idle.includes('calm'));
  const stern = new Pose(evenly(3));
  while (!stern.taken) stern.step(DT, { x: 0, y: 0, hold: true });
  assert.equal(stern.taken, 'blink');
  assert.ok(ROOM < 1);
});

/** Leans against the tilt, and answers a sigh after a human pause. */
function patient(level: Level, reaction: number, press = true): void {
  let since = 0;
  while (!level.over) {
    since = level.open ? since + DT : 0;
    level.step(DT, Math.abs(level.tilt) > 0.12 ? -Math.sign(level.tilt) : 0, press && since > reaction);
  }
}

test('silence can be won by anybody with patience and lost by anybody without', () => {
  for (let seed = 1; seed < 25; seed++) {
    const good = new Level(evenly(seed * 31), window(0));
    patient(good, 0.35);
    assert.equal(good.clean, NEEDED);
    assert.ok(good.slips <= 1, `seed ${seed}: ${good.slips}`);
    assert.ok(good.time < 30);
    const still = new Level(evenly(seed * 31), window(0));
    while (!still.over) still.step(DT, 0, false);
    assert.ok(still.slips > 0 && still.clean === 0);
  }
  const eager = new Level(evenly(2), window(0));
  assert.deepEqual(eager.step(DT, 0, true), ['early']);
});

test('stamps are counted on the beat', () => {
  const machine = new Beat(0);
  while (!machine.over) machine.step(DT, machine.marks.some(({ hit, at }) => !hit && Math.abs(at - machine.time) < DT));
  assert.ok(machine.share > 0.97, String(machine.share));
  const asleep = new Beat(1);
  while (!asleep.over) asleep.step(DT, false);
  assert.equal(asleep.share, 0);
  const drummer = new Beat(2);
  let i = 0;
  while (!drummer.over) drummer.step(DT, i++ % 7 === 0);
  assert.ok(drummer.share < 0.75, String(drummer.share));
});

test('a heap falls on whoever only pulls, and yields to whoever also looks', () => {
  for (let seed = 1; seed < 20; seed++) {
    const heap = new Heap(evenly(seed * 53));
    let seconds = 0;
    for (; !heap.out && seconds < 60; seconds += DT) heap.step(DT, Math.abs(heap.lean) > 0.1 ? -Math.sign(heap.lean) : 0, Math.abs(heap.lean) < 0.4);
    assert.ok(heap.out && heap.falls <= 1, `seed ${seed}: ${heap.falls} falls`);
    const greedy = new Heap(evenly(seed * 53));
    for (let t = 0; t < 12 && !greedy.falls; t += DT) greedy.step(DT, 0, true);
    assert.ok(greedy.falls > 0);
  }
});

test('one question, one sleeve, and an honest shrug', () => {
  const asked = [{ need: 'identity', words: '', answers: ['card'] }, { need: 'photos', words: '', answers: ['photos'] }] as const;
  const calls = new Calls(asked, ['agreement', 'card']);
  assert.deepEqual(calls.slide(), ['wrong']);
  calls.flip(1);
  assert.deepEqual(calls.slide(), ['right']);
  assert.deepEqual(calls.shrug(), ['none', 'done']);
  assert.ok(calls.over && calls.gaps === 1 && calls.wrong === 1);
  const slow = new Calls(asked, ['card']);
  let events: string[] = [];
  for (let t = 0; t < SECONDS * 2 + 1; t += DT) events = [...events, ...slow.step(DT)];
  assert.deepEqual(events, ['late', 'late', 'done']);
});
