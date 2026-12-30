import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Coach, type CoachEvent } from './coach.ts';

const DT = 1 / 60;

function ride(crush: number, hold: (coach: Coach) => number, on: (event: CoachEvent, coach: Coach) => void = () => {}): Coach {
  const coach = new Coach(crush);
  for (let i = 0; i < 60 * 60 && !coach.over; i++) for (const event of coach.step(DT, hold(coach))) on(event, coach);
  assert.ok(coach.over);
  return coach;
}

test('whoever leans against it stays on his own feet', () => {
  const steady = ride(1, ({ lean }) => Math.abs(lean) > 0.12 ? -Math.sign(lean) : 0);
  assert.equal(steady.counts.fell, 0);
  const asleep = ride(1, () => 0);
  assert.ok(asleep.counts.fell >= 2 && asleep.counts.fell < 12, String(asleep.counts.fell));
});

test('a seat can be had, and given away', () => {
  const kind = ride(0.6, () => 0, (event, coach) => {
    if (event === 'seat') assert.equal(coach.act(), 'sat');
    if (event === 'lady') assert.equal(coach.act(), 'gave');
    if (event === 'sight') assert.ok(coach.look());
  });
  assert.deepEqual({ ...kind.counts, fell: 0 }, { kind: 1, seen: 3, fell: 0, sat: 1 });
  assert.equal(kind.act(), null);
});

test('standing, he can still find her one', () => {
  const coach = ride(1, () => 0, (event, each) => { if (event === 'lady') assert.equal(each.act(), 'asked'); });
  assert.equal(coach.counts.sat, 0);
  assert.equal(coach.counts.kind, 1);
});

test('nothing outside waits for him', () => {
  const missed: CoachEvent[] = [];
  const coach = ride(0, () => 0, (event) => { missed.push(event); });
  assert.equal(missed.filter(event => event === 'missed').length, 3);
  assert.ok(missed.includes('ladySits'));
  assert.equal(coach.look(), false);
});
