import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { lifeSchema, patchLife } from './index.ts';
import {
  ARC_IDS, ARCS, echoes, echoLine, endingOf, finish, hearEcho, isDone, leeway, MISSION_IDS, missionsDone, missionsOf, nextCall, offerMission, offersOf, onMission, planOf, possible,
  putDown, remember, shelved, standingWith, take, thereFrom, toBeat, type MissionId,
} from './missions.ts';
import { claims } from './pressure.ts';
import { earn, respectIn } from './respect.ts';

const at = (day: number, hour: number, change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day, minuteOfDay: hour * 60, phase: 'exploring', rentDueDay: 99, ...change });
const doneWith = (state: SimState, ids: Partial<Record<MissionId, string>>, day = 1): SimState =>
  patchLife(state, 'missions', { done: Object.fromEntries(Object.entries(ids).map(([id, choice]) => [id, { result: 'clean' as const, day, choice }])) });

test('nobody rings on the first day, while he is carrying something, or twice in four hours', () => {
  assert.equal(nextCall(at(1, 11)), null);
  const state = at(4, 11);
  const first = nextCall(state)!;
  assert.ok(first);
  const rung = offerMission(state, first);
  assert.deepEqual(offersOf(rung), [first]);
  assert.equal(nextCall(rung), null, 'the telephone needs a rest as well');
  assert.ok(nextCall({ ...rung, minuteOfDay: 15.5 * 60 }), 'and has had one');
  assert.equal(nextCall(take(state, first)), null, 'he is busy');
  assert.equal(nextCall({ ...state, phase: 'sleeping' }), null);
});

test('never more than two offers wait', () => {
  let state = at(12, 9);
  for (let hour = 9; hour < 22; hour += 4) {
    state = { ...state, minuteOfDay: hour * 60 };
    const id = nextCall(state);
    if (id) state = offerMission(state, id);
  }
  assert.equal(offersOf(state).length, 2);
});

test('what is put down is kept, beat, memory and all', () => {
  const half = remember(toBeat(take(at(5, 12), 'chairs'), 2), 'left', 4);
  const down = putDown(half);
  assert.equal(onMission(down), null);
  assert.deepEqual(shelved(down), ['chairs']);
  assert.deepEqual(missionsOf(take(down, 'chairs')).active, { id: 'chairs', beat: 2, memo: { left: 4 } });
  assert.deepEqual(missionsOf(take(half, 'fuse')).shelf.chairs, { beat: 2, memo: { left: 4 } }, 'taking another one shelves the first');
});

test('a day in the middle of a mission survives the save', () => {
  const half = remember(toBeat(take(at(5, 12), 'chairs'), 2), 'left', 4);
  assert.deepEqual(lifeSchema.parse(JSON.parse(JSON.stringify(half.life))).missions, half.life.missions);
  const { missions: _missions, pressure: _pressure, respect: _respect, ...older } = half.life;
  assert.equal(lifeSchema.parse(JSON.parse(JSON.stringify(older))).missions.active, null);
});

test('well, sideways, and tomorrow', () => {
  const state = take(at(5, 12), 'chairs');
  const cash = (next: SimState): number => next.balanceInr - state.balanceInr;
  const clean = finish(state, 'clean', 'left').state;
  assert.equal(cash(clean), 250);
  assert.equal(cash(finish(state, 'crooked').state), 150);
  assert.ok(isDone(clean, 'chairs') && standingWith(clean, 'raghu') > 0 && respectIn(clean, 'market') > respectIn(state, 'market'));
  const cooked = finish(state, 'cooked').state;
  assert.equal(cash(cooked), 40);
  assert.equal(missionsDone(cooked), 0);
  assert.equal(possible(cooked, 'chairs'), false, 'not again today');
  assert.equal(possible({ ...cooked, day: 6 }, 'chairs'), true);
  assert.ok(claims(cooked).some(({ id }) => id === 'promise:chairs'), 'and it is in his file until then');
  assert.equal(claims(finish(take(cooked, 'chairs'), 'clean').state).length, 0);
});

test('what he did comes back days later, once, and in his own words', () => {
  const state = finish(take(at(9, 18), 'list'), 'clean', 'told').state;
  assert.deepEqual(echoes(state), []);
  const later = { ...state, day: 9 + planOf('list').echo.after };
  assert.deepEqual(echoes(later), ['list']);
  assert.equal(echoLine(later, 'list'), planOf('list').echo.lines.told);
  const heard = hearEcho(later, 'list');
  assert.deepEqual(echoes(heard), []);
  assert.equal(hearEcho(heard, 'list'), heard);
});

test('the three long stories end as he has been', () => {
  assert.equal(endingOf(doneWith(at(30, 12), { form: 'asked' }), 'trust'), null);
  assert.equal(endingOf(doneWith(at(30, 12), { form: 'asked', metres: 'open', tickets: 'fought' }), 'trust'), 'plain');
  assert.equal(endingOf(doneWith(at(30, 12), { form: 'asked', metres: 'open', tickets: 'owned' }), 'trust'), 'kind');
  assert.equal(endingOf(doneWith(at(30, 12), { form: 'paid', metres: 'quiet', tickets: 'owned' }), 'trust'), 'sharp');
  for (const arc of ARC_IDS) for (const id of ARCS[arc].missions) assert.ok(MISSION_IDS.includes(id));
});

test('all twenty can be reached by saying yes', () => {
  let state = at(1, 9);
  for (let day = 2; day < 90 && missionsDone(state) < 20; day++) for (const hour of [11, 15, 19]) {
    state = { ...state, day, minuteOfDay: hour * 60, balanceInr: 9000 };
    const id = nextCall(state);
    // Rain is not his to arrange.
    const wet = day === 40 ? 'umbrella' : id;
    if (!wet) continue;
    const { lean } = planOf(wet);
    state = finish(take(offerMission(state, wet), wet), 'clean', Object.keys(lean)[0]).state;
  }
  assert.equal(MISSION_IDS.length, 20);
  assert.deepEqual(MISSION_IDS.filter(id => !isDone(state, id)), []);
});

test('every ending has something to say for itself, and pay stays small', () => {
  for (const id of MISSION_IDS) {
    const { lean, echo: { lines }, pay, call } = planOf(id);
    assert.ok(pay <= 400 && call.length >= 2, id);
    assert.ok('any' in lines || Object.keys(lean).some(choice => choice in lines), id);
  }
});

test('two bad evenings buy him a little time, and three good ones cost it', () => {
  const run = (n: number): number => leeway(patchLife(at(5, 12), 'missions', { run: n }));
  assert.ok(run(-2) > run(0) && run(3) < run(0));
});

test('respect earned in the lane is the lane’s own', () => {
  const state = at(5, 12);
  assert.equal(earn(state, 'lane', 4).life.gali.respect, state.life.gali.respect + 4);
});

test('people go home at night, and say when they will be back', () => {
  assert.equal(thereFrom(at(5, 11), 'chairs'), null);
  assert.equal(thereFrom(at(5, 20), 'chairs'), null, 'they wait a little for somebody who said yes');
  assert.equal(thereFrom(at(5, 23), 'chairs'), 9);
  assert.equal(thereFrom(at(5, 0.5), 'fuse'), null, 'also after midnight');
  assert.equal(thereFrom(at(5, 12), 'fuse'), 18.75, 'nobody looks for a fuse by daylight');
});

test('the nurse does not leave the country before he has met her', () => {
  assert.ok(planOf('kilos').after?.includes('fuse'));
});

test('every choice that is weighed has an echo of its own', () => {
  for (const id of MISSION_IDS) {
    const { lean, echo: { lines } } = planOf(id);
    for (const choice of Object.keys(lean ?? {})) assert.ok(choice in lines || 'any' in lines, `${id}: ${choice}`);
  }
});
