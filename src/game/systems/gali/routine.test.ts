import assert from 'node:assert/strict';
import test from 'node:test';
import { inLane } from '../../art/gali/plan.ts';
import { people } from '../../art/gali/neighbours.ts';
import type { NeighbourId } from '../../art/gali/neighbours.ts';
import { outlook } from '../../life/lane.ts';
import { inClass, ON_THE_STEPS, postAt, ROUTINE } from './routine.ts';
import { lineFor, NEIGHBOURS, type Now } from './talk.ts';

const everybody = Object.keys(ROUTINE) as NeighbourId[];

test('everybody has a name, something to say and somewhere to be', () => {
  for (const who of everybody) {
    assert.ok(who in people, who);
    assert.ok(NEIGHBOURS[who]!.lines.length >= 3, who);
    for (const { x, y, from, to } of [...ROUTINE[who]!, ...(ON_THE_STEPS[who] ? [ON_THE_STEPS[who]] : [])]) {
      assert.ok(inLane({ x, y }), `${who} at ${x}, ${y}`);
      assert.ok(from < to, who);
    }
  }
});

test('three friendly faces are on the way on the first morning, and nobody is in two places', () => {
  const out = everybody.filter(who => postAt(who, 1, 480));
  for (const who of ['kanta', 'harbans', 'qadir'] as const) assert.ok(out.includes(who), who);
  for (const who of everybody) for (let m = 0; m < 1440; m += 5) {
    const late = m < 240 ? m + 1440 : m;
    const posts = ROUTINE[who]!.filter(({ from, to, sundays }) => late >= from && late < to && !sundays);
    assert.ok(posts.length <= 1, `${who} at ${m}`);
  }
});

test('children are at school, except on Sundays, and the watchman keeps his hours past midnight', () => {
  assert.equal(postAt('pinky', 3, 700), null);
  assert.ok(postAt('pinky', 7, 700) && postAt('pinky', 3, 1000));
  assert.ok(postAt('omprakash', 4, 1430) && postAt('omprakash', 5, 120) && !postAt('omprakash', 5, 700));
  assert.ok(postAt('lovely', 3, 1270, true) && !postAt('lovely', 3, 1270));
});

test('school nights end with a lesson, and the watchman goes round once', () => {
  assert.ok(inClass(3, 1150) && !inClass(7, 1150) && !inClass(3, 1210));
  for (const who of ['pinky', 'gudiya', 'sonu', 'baldev'] as const) assert.ok(Math.abs(postAt(who, 3, 1150)!.y - 394) < 12, who);
  assert.notDeepEqual(postAt('omprakash', 4, 1340), postAt('omprakash', 4, 1300));
  assert.deepEqual(postAt('omprakash', 4, 1400)?.x, postAt('omprakash', 4, 1300)?.x);
});

test('there is always a line, and it changes from day to day', () => {
  const now: Now = { ...outlook(5, 10), minute: 500, wet: false, dark: false, loan: false, hot: false, solved: 0 };
  for (const who of everybody) {
    assert.ok(lineFor(who, now, 0), who);
    const said = new Set([5, 6, 7, 8, 9].map(day => lineFor(who, { ...now, day }, 1)));
    assert.ok(said.size > 1, who);
  }
});
