import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARRIVES, GONE, HEADWAY, REACH, running, trainAt } from './metro.ts';

test('a train glides in, stands at the platform and leaves on the other side', () => {
  assert.equal(trainAt(0).at, -REACH);
  assert.deepEqual(trainAt(ARRIVES + 1), { at: 0, speed: 0, stopped: true });
  assert.ok(Math.abs(trainAt(GONE).at - REACH) < 1);
});

test('it never jumps or jerks', () => {
  for (let t = 0.05; t < GONE; t += 0.05) {
    const [before, now] = [trainAt(t - 0.05), trainAt(t)];
    assert.ok(now.at >= before.at - 1e-9);
    assert.ok(now.at - before.at < 11, `jump at ${t}`);
    assert.ok(Math.abs(now.speed - before.speed) < 4, `jerk at ${t}`);
  }
});

test('one train is gone before the next one comes', () => assert.ok(GONE < HEADWAY));

test('nothing runs in the small hours', () => {
  assert.ok(!running(180));
  assert.ok(running(480));
  assert.ok(!running(1425));
});
