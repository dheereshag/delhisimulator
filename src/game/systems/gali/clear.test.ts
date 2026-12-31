import assert from 'node:assert/strict';
import test from 'node:test';
import { MOUTH, POSTS, RUN } from '../../art/gali/plan.ts';
import { PARKED, STANDING } from './standing.ts';

/** The rows of the lane that somebody with a scooter beside him keeps to. */
const LINE = { from: 164, to: 194 } as const;

const parked = PARKED.map(({ x, y, heading }) => heading % 2 ? { x, top: y - 8, bottom: y + 8 } : { x, top: y - 3.5, bottom: y + 3.5 });
const standing = STANDING.flatMap(({ x, y, solid }) => solid ? [{ x, top: y - solid[1], bottom: y }] : []);

test('nobody has parked or put anything down where people walk', () => {
  const inRun = [...parked, ...standing].filter(({ x, top }) => x > RUN[0] && top < RUN[1] + RUN[3]);
  const west = inRun.filter(({ x }) => x < 780);
  for (const { x, top, bottom } of west) assert.ok(bottom <= LINE.from || top >= LINE.to, `something at ${x}, ${top} to ${bottom}`);
  for (const { x, top, bottom } of inRun) assert.ok(bottom <= LINE.from || top >= LINE.to - 6, `something at ${x}, ${top} to ${bottom}`);
});

test('nothing stands in the turning but its two posts, and those are wide enough apart', () => {
  const inside = [...parked, ...standing].filter(({ x, top }) => x > MOUTH[0] && x < MOUTH[0] + MOUTH[2] && top >= MOUTH[1]);
  assert.equal(inside.length, POSTS.length);
  assert.ok(POSTS[1].x - POSTS[0].x >= 38);
});
