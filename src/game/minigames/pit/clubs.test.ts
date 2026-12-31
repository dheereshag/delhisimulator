import assert from 'node:assert/strict';
import test from 'node:test';
import { Clubs, DROPS, GOAL, type Side } from './clubs.ts';

const FRAME = 1 / 60;

/** Pulls every club, some seconds after the right moment. */
function swing(late: number, wrong = false): Clubs {
  const clubs = new Clubs({ ease: 1 });
  let done = -1;
  while (!clubs.over && clubs.time < 120) {
    const half = Math.floor(clubs.turn * 2);
    const due = half !== done && (clubs.near - 0.5) * clubs.period / 2 >= late;
    const side: Side = wrong ? clubs.next === 'left' ? 'right' : 'left' : clubs.next;
    if (due) done = half;
    clubs.step(FRAME, due ? [side] : []);
  }
  return clubs;
}

test('forty clean circles are a set, in about half a minute', () => {
  const clubs = swing(0);
  assert.equal(clubs.circles, GOAL);
  assert.equal(clubs.drops, 0);
  assert.ok(clubs.form > 0.98);
  assert.ok(clubs.time > 24 && clubs.time < 45, `${clubs.time} seconds`);
});

test('a little late is good, and nothing more', () => {
  const clubs = swing(0.1);
  assert.equal(clubs.circles, GOAL);
  assert.ok(clubs.form < 0.8);
});

test('the clubs are taken away from somebody who does not pull, or pulls the wrong one', () => {
  for (const clubs of [swing(9), swing(0, true)]) {
    assert.equal(clubs.drops, DROPS);
    assert.equal(clubs.circles, 0);
    assert.equal(clubs.over, true);
  }
});
