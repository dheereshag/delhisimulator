import assert from 'node:assert/strict';
import test from 'node:test';
import { ARRIVE, CLOSED, doorAt, FRONTS, local, PLOTS, SHEET, SOLIDS, type FrontId, type Spot } from '../../art/enclave/plan.ts';
import type { Rect } from '../../map.ts';
import { advance, STORIES, type StoryId } from '../../life/enclave/stories.ts';
import { did, ROOMS } from '../../life/enclave.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { CAST, GARDENER, postOf } from './cast.ts';
import { INSIDE } from './roomPlans.ts';
import { BEATS, beatOf, openLeads, readyWith } from './stories/index.ts';
import type { Beat, Who } from './stories/types.ts';
import { NAMES_NEEDED, SIGNERS } from './stories/union.ts';

const CELL = 4;
const [COLUMNS, LINES] = [SHEET.w / CELL, Math.ceil(SHEET.h / CELL)];
const TAGGED = /^([a-z]+): /;

const hits = ([x, y, w, h]: Rect, at: Spot): boolean => at.x + 5 > x && at.x - 5 < x + w && at.y > y && at.y - 6 < y + h;

/** Everywhere he can walk to from the road. */
function reach(closed: readonly Rect[]): (at: Spot) => boolean {
  const blocked = (i: number): boolean => [...SOLIDS, ...closed].some(rect => hits(rect, { x: (i % COLUMNS) * CELL, y: Math.floor(i / COLUMNS) * CELL }));
  const cell = ({ x, y }: Spot): number => Math.round(y / CELL) * COLUMNS + Math.round(x / CELL);
  const seen = new Set([cell(ARRIVE)]);
  for (const i of seen) for (const next of [i - 1, i + 1, i - COLUMNS, i + COLUMNS]) {
    if (next < 0 || next >= COLUMNS * LINES || Math.abs(next % COLUMNS - i % COLUMNS) > 1 || seen.has(next) || blocked(next)) continue;
    seen.add(next);
  }
  return at => seen.has(cell(at));
}

test('every door and every plot can be reached by either gate, and none of them past both', () => {
  const doors = (Object.keys(FRONTS) as FrontId[]).map(doorAt);
  for (const closed of [[CLOSED.gate], [CLOSED.service]]) {
    const there = reach(closed);
    for (const door of doors) assert.ok(there(door), JSON.stringify(door));
    for (const { door } of PLOTS) assert.ok(there(local(door)));
  }
  const outside = reach([CLOSED.gate, CLOSED.service]);
  for (const door of doors) assert.ok(!outside(door));
});

test('nobody stands inside a hedge, and everybody can be walked up to', () => {
  const there = reach([]);
  for (const [who, { posts = [] }] of Object.entries(CAST)) for (const { x, y } of posts) {
    assert.ok([[0, 0], [16, 0], [-16, 0], [0, 12], [0, -12]].some(([dx, dy]) => there({ x: x + dx, y: y + dy })), `${who} at ${x}, ${y}`);
  }
  assert.ok(postOf(GARDENER, { ...createInitialState(), minuteOfDay: 400 }));
});

test('the stories have as many scenes as the rules say, with people who exist', () => {
  for (const [id, beats] of Object.entries(BEATS) as [StoryId, readonly Beat[]][]) {
    assert.equal(beats.length, STORIES[id], id);
    for (const { who, says, after = [], ask } of beats) {
      assert.ok(who in CAST);
      const lines = [...says, ...after, ...(ask?.options.flatMap(option => option.says) ?? [])];
      for (const line of lines) assert.ok((TAGGED.exec(line)?.[1] ?? who) in CAST, line);
    }
  }
});

test('whoever has something to say can be met somewhere', () => {
  const indoors = new Set(Object.values(INSIDE).flatMap(({ people }) => people.map(({ who }) => who)));
  for (const beats of Object.values(BEATS)) for (const { who } of beats) assert.ok(CAST[who].posts || indoors.has(who), who);
  for (const who of Object.keys(SIGNERS) as Who[]) assert.ok(CAST[who].posts, who);
  assert.ok(Object.keys(SIGNERS).length >= NAMES_NEEDED);
  assert.deepEqual(Object.keys(INSIDE).sort(), Object.keys(ROOMS).sort());
});

test('a story goes on the next day, and shows up among the leads', () => {
  const day = (state: SimState, by = 1): SimState => ({ ...state, day: state.day + by });
  let state = createInitialState();
  assert.deepEqual(openLeads(state), []);
  assert.equal(readyWith(state, 'hemlata'), 'union');
  state = advance(state, 'union');
  assert.equal(openLeads(state)[0].id, 'union');
  assert.equal(readyWith(day(state), 'hemlata'), null);
  for (const who of Object.keys(SIGNERS)) state = did(state, 'sign-' + who);
  assert.equal(readyWith(state, 'hemlata'), null);
  assert.equal(readyWith(day(state), 'hemlata'), 'union');
  assert.equal(beatOf(state, 'union')!.who, 'hemlata');
});
