import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { lifeSchema } from './index.ts';
import {
  abroadIn, arrived, booked, cancelled, carries, CLOCKS, dayThere, departed, dueHome, ended, handle, homeAt, homeward, journeyOf, landsAt, onTrip, patchTrip, stow, takeOut,
  things, tripDays, tripOf, visits, weightOf, LEAVES,
} from './journey.ts';
import { COUNTRIES, papersOf, patchPapers } from './papers.ts';

const traveller = (): SimState => patchPapers({ ...createInitialState(), day: 10 }, { stage: 'issued' });
const flying = (): SimState => departed(booked(traveller(), 'japan', 10, 13));

test('a trip goes out, stays, comes back and is remembered', () => {
  let state = booked(traveller(), 'japan', 10, 13);
  assert.equal(onTrip(state), false);
  assert.equal(tripDays(state), 4);
  state = arrived(departed(state));
  assert.equal(abroadIn(state), 'japan');
  assert.equal(dayThere({ ...state, day: 12 }), 3);
  state = ended(homeward({ ...state, day: 13 }));
  assert.equal(onTrip(state), false);
  assert.equal(tripOf(state), null);
  assert.equal(visits(state, 'japan'), 1);
  assert.deepEqual(papersOf(state).stamps.map(({ place, way }) => `${place} ${way}`), ['india out', 'japan in', 'japan out', 'india in']);
});

test('nothing happens out of turn', () => {
  const state = booked(traveller(), 'japan', 10, 13);
  for (const step of [arrived, homeward, ended]) assert.equal(step(state), state);
  const away = departed(state);
  for (const step of [departed, homeward, ended, cancelled]) assert.equal(step(away), away);
  assert.equal(booked(away, 'britain', 20, 22), away);
  assert.equal(tripOf(cancelled(state)), null);
});

test('time never runs backwards, whichever way he flies, and nobody lands after midnight', () => {
  for (const country of COUNTRIES) {
    assert.ok(landsAt(country) > LEAVES + 60, country);
    assert.ok(landsAt(country) < 1200, country);
    assert.ok(homeAt(country) > CLOCKS[country].home + 60 && homeAt(country) < 1440, country);
  }
});

test('he is due home on the last day in time for the plane, and on every day after it', () => {
  const there = arrived(flying());
  assert.equal(dueHome({ ...there, day: 12, minuteOfDay: 1200 }), false);
  assert.equal(dueHome({ ...there, day: 13, minuteOfDay: 400 }), false);
  assert.equal(dueHome({ ...there, day: 13, minuteOfDay: 520 }), true);
  assert.equal(dueHome({ ...there, day: 14, minuteOfDay: 10 }), true);
  assert.equal(dueHome(homeward({ ...there, day: 14 })), false);
});

test('what is in a lost suitcase is not with him, and comes home all the same', () => {
  let state = stow(stow(flying(), { id: 'pickle', name: 'Pickle', kg: 2 }), { id: 'camera', name: 'Camera', kg: 0.5, in: 'cabin' });
  assert.equal(weightOf(state, 'case'), 2);
  state = patchTrip(state, { caseDue: 12 });
  assert.equal(carries(state, 'pickle'), false);
  assert.equal(carries(state, 'camera'), true);
  state = takeOut(handle(patchTrip(state, { caseDue: null }), 'pickle', { spoilt: true }), 'camera');
  assert.equal(carries(state, 'pickle'), true);
  assert.deepEqual(journeyOf(ended(homeward(arrived(state)))).brought.map(({ id, spoilt }) => [id, spoilt]), [['pickle', true]]);
});

test('presents that nobody has unpacked survive the next journey', () => {
  const home = (id: string, gift: string | null): SimState => ended(homeward(arrived(stow(flying(), { id, name: id, kg: 1, gift }))));
  const first = home('fan', 'mom');
  const second = ended(homeward(arrived(departed(booked(first, 'britain', 20, 22)))));
  assert.deepEqual(journeyOf(second).brought.map(({ id }) => id), ['fan']);
  const socks = ended(homeward(arrived(departed(booked(home('socks', null), 'britain', 20, 22)))));
  assert.deepEqual(journeyOf(socks).brought, [], 'his own things are only things');
});

test('two things of the same kind are two things', () => {
  const state = stow(stow(flying(), { id: 'magnet', name: 'Magnet', kg: 0.1 }), { id: 'magnet', name: 'Magnet', kg: 0.1 });
  assert.equal(things(takeOut(state, 'magnet')).length, 1);
  assert.equal(things(handle(state, 'magnet', { in: 'worn' })).filter(one => one.in === 'worn').length, 1);
});

test('a save from before there were journeys still loads', () => {
  const { journey: _, ...older } = createInitialState().life;
  assert.deepEqual(lifeSchema.parse(older).journey, { trip: null, past: [], brought: [] });
});
