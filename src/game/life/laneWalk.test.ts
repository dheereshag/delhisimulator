import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGES } from '../places.ts';
import { parseSave, toSave } from '../save.ts';
import { createInitialState } from '../simulation.ts';
import { patchGarage } from './garage.ts';
import { knowsLane, LANE_MINUTES, walkedLane } from './laneWalk.ts';
import { BAYS, bayFor } from './stand.ts';

test('after three different days his feet know the lane', () => {
  let state = createInitialState();
  for (let i = 0; i < 9; i++) state = walkedLane(state);
  assert.equal(knowsLane(state), false, 'up and down on one day is one day');
  for (const day of [2, 3]) state = walkedLane({ ...state, day });
  assert.equal(knowsLane(state), true);
  assert.ok(LANE_MINUTES >= 11 && LANE_MINUTES <= 15);
});

test('the stand has room for his scooter, and for the next one', () => {
  const state = createInitialState();
  assert.deepEqual(bayFor(state, { x: 220, y: 345 }), BAYS[0]);
  assert.equal(bayFor(state, { x: 420, y: 345 }), null);
  const [first] = state.life.garage.owned;
  const two = patchGarage(state, { owned: [first, { ...first, key: 'other', at: { ...BAYS[0] } }] });
  assert.deepEqual(bayFor(two, { x: 190, y: 340 }), BAYS[1]);
});

test('a save from the old lane goes on in the new one, with the scooter at the stand', () => {
  const [left, top] = STAGES.gali.rect;
  const { lane, ...old } = toSave({ ...createInitialState(), day: 9 }, { x: left + 727, y: top + 450 }, { x: left + 158, y: top + 172 });
  assert.equal(lane, 2);
  const now = parseSave(old)!;
  assert.deepEqual(now.scooter, BAYS[0]);
  assert.ok(now.y < top + 300);
  assert.equal(now.life.gali.walks.days, 3);
  assert.deepEqual(parseSave(now), now, 'and is only moved once');
});
