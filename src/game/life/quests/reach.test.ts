import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGES, type StageId } from '../../places.ts';
import { createInitialState } from '../../simulation.ts';
import { booked, patchTrip } from '../journey.ts';
import { inReach } from './reach.ts';

const state = createInitialState();
const inside = (id: StageId): { x: number; y: number } => ({ x: STAGES[id].rect[0] + 50, y: STAGES[id].rect[1] + 50 });
const plate = { target: inside('gali'), order: 15 };

test('at the airport and abroad only the journey is on the list', () => {
  const abroad = patchTrip(booked(state, 'japan', 3, 6), { leg: 'there' });
  for (const [now, here] of [[state, 'airport'], [abroad, 'tokyo'], [abroad, null]] as const) {
    assert.equal(inReach('festival-plate', plate, now, here), false);
    assert.equal(inReach('office-plan', { order: 5 }, now, here), false);
    assert.equal(inReach('fly', { order: 0, target: inside('airport') }, now, here), true);
  }
  assert.equal(inReach('garden', { target: inside('tokyo') }, abroad, 'tokyo'), true, 'whatever is in front of him');
});

test('on a day out an errand waits and an appointment does not', () => {
  assert.equal(inReach('festival-plate', plate, state, 'chandni'), false);
  assert.equal(inReach('office-shift', { target: { x: 1896, y: 330 }, order: 1 }, state, 'chandni'), true);
  assert.equal(inReach('letter', { target: inside('chandni'), order: 12 }, state, 'chandni'), true);
  assert.equal(inReach('country-plot', { target: inside('country'), order: 12 }, state, 'farmhouse'), true);
});

test('in the city, the lane and at home everything is in reach', () => {
  for (const here of [null, 'gali', 'flat', 'terrace'] as const) assert.equal(inReach('festival-plate', plate, state, here), true);
});
