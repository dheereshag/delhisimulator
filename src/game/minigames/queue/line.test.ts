import assert from 'node:assert/strict';
import test from 'node:test';
import { evenly } from '../counter/pose.ts';
import { Line, PLACES, REACH } from './line.ts';

const DT = 1 / 60;
const line = (seed: number, rain = false): Line => new Line({ roll: evenly(seed * 41 + 3), rain, friend: 'student', ahead: PLACES });

/** Steps up after half a second, says the right thing to the right person, and covers the file when a bus comes. */
function wellMannered(one: Line): void {
  while (!one.over && one.time < 90) {
    const { visitor } = one;
    if (one.gap && one.open > 0.5) one.forward();
    if (visitor && !visitor.gone && visitor.far < REACH - 0.1) visitor.kind === 'uncle' || visitor.kind === 'file' ? one.block() : one.let();
    one.step(DT, one.water !== null);
  }
}

test('somebody who pays attention keeps his place, his papers and his manners', () => {
  for (let seed = 0; seed < 20; seed++) {
    const one = line(seed, seed % 2 > 0);
    wellMannered(one);
    assert.ok(one.over && one.time < 50, `${one.time}`);
    assert.equal(one.lost, 0);
    assert.equal(one.damp, 0);
    assert.ok(one.manners > 1);
  }
});

test('a dreamer is overtaken, splashed and never arrives', () => {
  const one = line(1);
  for (let t = 0; t < 40; t += DT) one.step(DT, false);
  assert.ok(!one.over && one.lost > 5 && one.damp > 2);
});

test('nobody can cover a file for ever', () => {
  const one = line(2);
  for (let t = 0; t < 4; t += DT) one.step(DT, true);
  assert.ok(!one.shield);
});

test('an old woman is not an uncle', () => {
  const one = line(3);
  one.visitor = { kind: 'grandma', far: 0.1, gone: false };
  assert.deepEqual(one.block(), ['refused']);
  assert.ok(one.manners < 0);
  one.visitor = { kind: 'uncle', far: 0.1, gone: false };
  assert.deepEqual(one.let(), ['squeezed']);
});
