import assert from 'node:assert/strict';
import test from 'node:test';
import { bikes } from '../../../art/gali/bikes.ts';
import { animals, passers, people } from '../../../art/gali/neighbours.ts';
import { inLane } from '../../../art/gali/plan.ts';
import { things } from '../../../art/gali/things.ts';
import { MORNING_IDS, STUBBORN } from '../../../life/lane.ts';
import { SCENES } from './index.ts';
import { NEWS } from './news.ts';

const frames: Record<string, { frames?: number }> = { ...people, ...passers, ...animals, ...things, ...bikes, rickshaw: { frames: 4 } };

function exists(frame: string): boolean {
  const [name, index] = frame.split(':');
  return name in frames && Number(index) < (frames[name].frames ?? 1);
}

test('every morning can be met, and is drawn with things that exist', () => {
  for (const id of MORNING_IDS) {
    const { at, props } = SCENES[id];
    assert.ok(inLane(at), id);
    assert.ok(NEWS[id], id);
    for (const { frame, also = frame, x, y, layer } of props) {
      assert.ok(exists(frame) && exists(also), `${id}: ${frame}`);
      assert.ok(layer || inLane({ x, y }), `${id}: ${frame} at ${x}, ${y}`);
    }
  }
});

test('every morning has a way through, on foot and on wheels', () => {
  for (const id of MORNING_IDS.filter(each => each !== 'nothing')) {
    const { work, ask, wheels, solid } = SCENES[id];
    assert.ok(work || ask, id);
    assert.ok(wheels || solid, id);
    for (const day of [1, 2, 3, 4, 5, 6, 7]) if (ask) assert.ok(ask(day).choices.some(({ no }) => !no), id);
  }
});

test('nobody loses more than small change over a morning', () => {
  for (const id of MORNING_IDS) assert.ok((SCENES[id].cost?.cash ?? 0) >= -50, id);
});

test('what friends can move out of the way, they say so', () => {
  for (const id of MORNING_IDS) if (!STUBBORN.has(id) && id !== 'gate') assert.ok(SCENES[id].eased, id);
});

test('whoever is walked across starts and ends in the lane', () => {
  for (const id of MORNING_IDS) for (const end of SCENES[id].across ?? []) assert.ok(inLane(end), id);
});
