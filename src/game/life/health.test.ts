import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import type { Body, DayLog } from './body.ts';
import { advice, ENOUGH, pictures, PLAN, planOf, settlePlan, reminder, startPlan, weekOf } from './health.ts';
import { restyle } from './body.ts';

const QUIET: DayLog = { rich: 0.5, protein: 1, meals: 2, street: 0, lift: 0, cardio: 0.3, effort: 0.3, steps: 7000, slept: 450 };
const withBody = (state: SimState, change: Partial<Body>): SimState =>
  ({ ...state, life: { ...state.life, body: { ...state.life.body, ...change } } });
const after = (days: Partial<DayLog>[], from = 1): SimState =>
  withBody({ ...createInitialState(), day: from + days.length }, { week: days.map((entry, i) => ({ ...QUIET, ...entry, day: from + i })) });

test('advice waits for two days, praises quietly and never lists more than two things', () => {
  assert.match(advice(createInitialState())[0], /^Nothing to report/);
  assert.match(advice(after([{}, {}]))[0], /^Nothing to fix/);
  const wreck = withBody(after([{ rich: 5, meals: 0, slept: 200, steps: 0, cardio: 0 }, { rich: 5, meals: 0, slept: 200, steps: 0, cardio: 0 }]), { sore: 90 });
  assert.equal(advice(wreck).length, 2);
  assert.match(advice(wreck)[0], /aches/);
});

test('a plan is judged by what the days were like', () => {
  const kept = PLAN.map(id => id === 'sweat' ? { cardio: 1, effort: 1 } : id === 'rest' ? { effort: 0 } : { steps: 9000 });
  const done = withBody({ ...after(kept, 3), minuteOfDay: 420 }, { plan: 3, stamina: 40, sore: 60, today: { ...QUIET, slept: 480 } });
  assert.ok(planOf(done).every(({ mark }) => mark === 'kept'));
  const { state, kept: count } = settlePlan(done);
  assert.equal(count, 7);
  assert.deepEqual([state.life.body.stamina, state.life.body.sore, state.life.body.plan], [45, 0, 0]);
});

test('a plan nobody followed ends without a reward', () => {
  const lazy = withBody({ ...after(PLAN.map(() => ({ effort: 1, steps: 0, cardio: 0, slept: 200 })), 1), minuteOfDay: 420 }, { plan: 1, stamina: 40 });
  const { state, kept } = settlePlan(lazy);
  assert.ok(kept! < ENOUGH);
  assert.equal(state.life.body.stamina, 40);
});

test('a rest day is over when he gets up, not at midnight', () => {
  const rested = withBody({ ...after(PLAN.map(() => ({ effort: 0, cardio: 1, steps: 9000, slept: 450 })), 1), minuteOfDay: 20 }, { plan: 1 });
  assert.equal(settlePlan(rested).kept, null);
  const slept = (minutes: number) => withBody({ ...rested, minuteOfDay: 420 }, { today: { ...QUIET, slept: minutes } });
  assert.equal(settlePlan(slept(430)).kept, 7);
  assert.equal(settlePlan(slept(300)).kept, 6);
});

test('today is on the plan until it is over', () => {
  const walking = withBody(startPlan(createInitialState()), { plan: 1 });
  assert.equal(reminder(walking)?.title, 'Rest day');
  const second = withBody({ ...walking, day: 2 }, { today: { ...QUIET, steps: 6500 } });
  assert.deepEqual(reminder(second), { title: 'Walk day', detail: '6,000 of 6,000 steps', done: true });
  assert.equal(settlePlan(second).kept, null);
  assert.equal(reminder(createInitialState()), null);
});

test('the week ends with today, and the album with how he looks now', () => {
  const state = after([{}, {}, {}]);
  assert.deepEqual(weekOf(state).map(({ day }) => day), [1, 2, 3, 4]);
  assert.equal(pictures(state).length, 1);
  const first = { day: 1, build: 'regular', look: state.life.body.look } as const;
  const pictured = withBody(state, { album: [first] });
  assert.equal(pictures(pictured).length, 1);
  assert.equal(pictures(restyle(pictured, { hair: 'curls' })).length, 2);
});
