import assert from 'node:assert/strict';
import test from 'node:test';
import { Patience } from './patience.ts';

test('hammering a key never answers a question that has just come up', () => {
  const patience = new Patience();
  patience.ask(1000);
  for (let now = 1050; now < 6000; now += 180) assert.equal(patience.hears(now), false);
  assert.equal(patience.hears(6500), true, 'a press after a pause does');
  assert.equal(patience.hears(6550), true, 'and so does everything after it');
});

test('a question nobody hurried is answered by the first press', () => {
  const patience = new Patience();
  assert.equal(patience.hears(0), true, 'nothing has been asked');
  patience.ask(1000);
  assert.equal(patience.hears(1500), true);
  patience.ask(1600);
  assert.equal(patience.hears(1700), false, 'the next question starts again');
});
