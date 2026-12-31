import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { dawnOfGym } from './gym/dawn.ts';
import { arrive, bill, freeze, freezeProblem, join, joinOnLoan, keepRead, memberOf, object, patchGym, standing, strike, sweep, yearQuotes } from './gym/membership.ts';
import { answer, canCall, canTransfer, FORM, handIn, quoteClause, refundOf, ring, tacticOf, takeNumber, TACTICS, transfer, wrongBoxes } from './gym/leaving.ts';
import { firstLoad, onPlan, planDay, repsFor, rested, sentHome, startPlan, STATION_IDS, STATIONS, strainOf, train, valueOf, type SetDone } from './gym/training.ts';
import { gymSchema } from './gym.ts';
import { closeLoan, patchLoans } from './loans.ts';
import { setFriend } from './social.ts';

const rich = (day = 10): SimState => ({ ...createInitialState(), day, balanceInr: 20_000 });
const on = (state: SimState, day: number, minuteOfDay = 720): SimState => ({ ...state, day, minuteOfDay });
const nights = (state: SimState, count: number): SimState => {
  for (let i = 0; i < count; i++) state = dawnOfGym(on(state, state.day + 1)).state;
  return state;
};
const set = (change: Partial<SetDone> = {}): SetDone => ({ house: 'popular', station: 'bench', load: 40, form: 0.95, share: 1, reps: 7, ...change });

test('an older save without a gym in it still loads', () => {
  assert.deepEqual(gymSchema.parse({}).members, {});
});

test('a membership opens the door for exactly the days it says', () => {
  const state = join(rich(), 'popular', 'month');
  assert.equal(state.balanceInr, 19_750);
  assert.equal(standing(nights(state, 6), 'popular'), 'member');
  assert.equal(standing(nights(state, 7), 'popular'), 'none');
});

test('joining never takes him below zero', () => {
  const poor = { ...rich(), balanceInr: 40 };
  assert.equal(join(poor, 'popular', 'day'), poor);
});

test('a second month is added to the first one', () => {
  const state = join(join(rich(), 'fittown', 'month'), 'fittown', 'month');
  assert.equal(memberOf(state, 'fittown')!.until, 10 + 13);
});

test('TwentyFour renews itself, unless the line was crossed out or he objected in time', () => {
  const signed = join(rich(), 'twentyfour', 'month');
  const later = dawnOfGym(on(signed, 17));
  assert.equal(later.state.balanceInr, signed.balanceInr - 1300);
  assert.equal(later.news.length, 1);
  assert.equal(standing(nights(join(strike(rich(), 'renews'), 'twentyfour', 'month'), 7), 'twentyfour'), 'none');
  assert.equal(standing(nights(object(signed, 'twentyfour'), 7), 'twentyfour'), 'none');
  const late = on(signed, 11);
  assert.equal(object(late, 'twentyfour'), late);
});

test('it lapses rather than overdraw him', () => {
  const broke = { ...join(rich(), 'twentyfour', 'month'), balanceInr: 100 };
  const next = nights(broke, 7);
  assert.equal(next.balanceInr, 100);
  assert.equal(standing(next, 'twentyfour'), 'none');
});

test('friends, lies on the wall and standing up make it cheaper', () => {
  const full = bill(rich(), 'fittown', 'month').total;
  const friend = setFriend(rich(), 'rohit', { points: 300 });
  assert.equal(bill(friend, 'fittown', 'month').total, full * 0.9);
  assert.equal(bill(keepRead(keepRead(friend, 'today'), 'machines'), 'fittown', 'month').total, full * 0.8);
  assert.equal(bill(patchGym(rich(), { haggled: true }), 'twentyfour', 'month').joining, 0);
});

test('a broom buys one day, once a day', () => {
  const state = sweep(rich());
  assert.equal(standing(state, 'popular'), 'member');
  assert.equal(state.balanceInr, 20_000);
  assert.equal(standing(on(state, 11), 'popular'), 'none');
});

test('freezing moves the end and shuts the door', () => {
  const state = join(rich(), 'twentyfour', 'quarter');
  assert.match(freezeProblem(state, 'twentyfour')!, /letter/);
  const cold = freeze(keepRead(state, 'letter'), 'twentyfour');
  assert.equal(memberOf(cold, 'twentyfour')!.until, memberOf(state, 'twentyfour')!.until + 7);
  assert.equal(standing(cold, 'twentyfour'), 'frozen');
  assert.equal(standing(on(cold, 17), 'twentyfour'), 'member');
});

test('a year on instalments blocks the card once the bank has had enough', () => {
  const earning = { ...rich(), salarySlips: [9000, 9000, 9000] } as SimState;
  const state = joinOnLoan(earning, 'twentyfour', 12);
  assert.equal(standing(state, 'twentyfour'), 'member');
  const { loans } = state.life;
  const seized = { ...state, life: { ...state.life, loans: { ...loans, active: loans.active.map(loan => ({ ...loan, auctionDay: 20 })) } } };
  assert.equal(standing(seized, 'twentyfour'), 'blocked');
});

test('going in and out all day is one visit', () => {
  const twice = arrive(arrive(rich(), 'fittown'), 'fittown');
  assert.equal(twice.life.gym.visits.fittown, 1);
  assert.equal(arrive(on(twice, twice.day + 1), 'fittown').life.gym.visits.fittown, 2);
});

test('a day pass is a ticket and not a way round the small print', () => {
  const ticket = join(rich(), 'twentyfour', 'day');
  assert.equal(bill(ticket, 'twentyfour', 'month').joining, 999);
  const month = join(rich(), 'twentyfour', 'month');
  const { plan, renews, until } = memberOf(join(month, 'twentyfour', 'day'), 'twentyfour')!;
  assert.deepEqual([plan, renews, until], ['month', true, memberOf(month, 'twentyfour')!.until + 1]);
});

test('no broom and no day pass thaws a frozen month', () => {
  const cold = freeze(join(rich(), 'popular', 'month'), 'popular');
  assert.equal(sweep(cold), cold);
  assert.equal(standing(join(cold, 'popular', 'day'), 'popular'), 'frozen');
});

test('a year that belongs to the bank cannot be handed back for cash', () => {
  const earning = { ...rich(), salarySlips: [9000, 9000, 9000] } as SimState;
  const state = joinOnLoan(earning, 'twentyfour', 12);
  assert.ok(!canCall(state, 'twentyfour') && !canTransfer(state, 'twentyfour'));
  assert.deepEqual(yearQuotes(state, 'twentyfour'), []);
  const free = closeLoan({ ...state, balanceInr: 20_000 }, state.life.loans.active[0].id);
  assert.ok(canCall(free, 'twentyfour') && canTransfer(free, 'twentyfour'));
});

// --- Leaving ---

test('a number is forgotten once somebody else has the days', () => {
  const given = transfer(takeNumber(join(rich(8), 'twentyfour', 'quarter')), 'twentyfour');
  const next = dawnOfGym(on(given, 9));
  assert.equal(next.state.life.gym.leaving, null);
  assert.deepEqual(next.news, []);
});

test('every objection has one answer that works and one that she was hoping for', () => {
  for (const { id, replies } of TACTICS) assert.deepEqual(replies.map(({ gets }) => gets).sort(), [-1, 0, 1], id);
});

test('three good answers win the call, three bad ones lose it, and the clause ends it', () => {
  const play = (want: number) => {
    let call = ring(() => 0.5);
    for (let i = 0; i < 3; i++) call = answer(call, tacticOf(call).replies.findIndex(({ gets }) => gets === want));
    return call.state;
  };
  assert.equal(play(1), 'won');
  assert.equal(play(-1), 'lost');
  assert.equal(quoteClause(ring(() => 0.5)).state, 'won');
});

test('the form is accepted at the desk, and the money takes three days', () => {
  const signed = keepRead(join(rich(8), 'twentyfour', 'quarter'), 'refund');
  assert.ok(canCall(signed, 'twentyfour'));
  const called = takeNumber(signed);
  const night = on(called, 9, 1300);
  assert.equal(handIn(night), night);
  const owed = refundOf(on(called, 9), 'twentyfour');
  assert.ok(owed > 0.6 * 0.7 * memberOf(signed, 'twentyfour')!.paid);
  const gone = handIn(on(called, 9));
  assert.equal(standing(gone, 'twentyfour'), 'none');
  assert.equal(nights(gone, 2).balanceInr, called.balanceInr);
  assert.equal(nights(gone, 3).balanceInr, called.balanceInr + owed);
});

test('without the clause it is less, and a number nobody uses expires', () => {
  const state = join(rich(8), 'twentyfour', 'quarter');
  assert.ok(refundOf(state, 'twentyfour') < refundOf(keepRead(state, 'refund'), 'twentyfour'));
  assert.equal(nights(takeNumber(state), 4).life.gym.leaving, null);
});

test('the form has exactly one right answer', () => {
  assert.deepEqual(wrongBoxes(new Set(FORM.filter(({ tick }) => tick).map(({ id }) => id))), []);
  assert.equal(wrongBoxes(new Set(FORM.map(({ id }) => id))).length, 2);
});

// --- Training ---

test('good form with little weight beats bad form with a lot', () => {
  assert.ok(valueOf(0.95, 1, 0.5) > valueOf(0.5, 1, 1.05) * 1.8);
});

test('every station offers him something he can do on his first day', () => {
  const state = createInitialState();
  for (const id of STATION_IDS) {
    const strain = strainOf(state, id, firstLoad(state, id));
    assert.ok(strain < 1.05, `${id} ${strain}`);
    assert.ok(STATIONS[id].loads.some(load => strainOf(state, id, load) > 0.9), `${id} has nothing heavy`);
  }
});

test('heavier means fewer', () => {
  const counts = [0.4, 0.7, 0.9, 1, 1.2].map(repsFor);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
});

test('the fourth set of a day counts a quarter', () => {
  let state = rich();
  const first = train(state, set()).report;
  for (const station of ['bench', 'cable', 'battle'] as const) state = train(state, set({ station, load: 25 })).state;
  const fourth = train(state, set()).report;
  assert.ok(fourth.extra);
  assert.ok(Math.abs(fourth.worth - first.worth / 4) < 0.01);
});

test('heavy and careless costs a day of soreness, and is not a record', () => {
  const { state, report } = train(rich(), set({ load: 60, form: 0.3 }));
  assert.ok(report.ache && !report.record);
  assert.ok(state.life.body.sore > train(rich(), set({ load: 60 })).state.life.body.sore);
});

test('a record needs a clean set of his own', () => {
  assert.ok(train(rich(), set()).report.record);
  assert.ok(!train(rich(), set({ spotted: true })).report.record);
  const before = train(rich(), set()).state;
  assert.ok(!train(before, set()).report.record);
  assert.ok(train(before, set({ load: 50 })).report.record);
});

test('a day off after a day on is worth something, and the fifth day running is not allowed', () => {
  assert.ok(rested(patchGym(rich(), { days: [8] })));
  assert.ok(!rested(patchGym(rich(), { days: [9] })));
  assert.ok(sentHome(patchGym(rich(), { days: [6, 7, 8, 9] })));
  assert.ok(!sentHome(patchGym(rich(), { days: [5, 7, 8, 9] })));
});

test('the plan moves on when the day was done, and on rest days by resting', () => {
  let state = startPlan(rich());
  assert.ok(onPlan(state, 'bench') && !onPlan(state, 'squat'));
  assert.equal(planDay(nights(state, 1)), 'push');
  for (const station of ['bench', 'deadlift', 'squat'] as const) state = nights(train(state, set({ station })).state, 1);
  assert.equal(planDay(state), 'rest');
  assert.equal(planDay(nights(state, 1)), 'push');
});

test('cash is refused while the bank holds the year, and begins a new contract once it is gone', () => {
  const state = joinOnLoan({ ...rich(), salarySlips: [9000, 9000, 9000] } as SimState, 'popular', 12);
  const seized = patchLoans(state, { active: state.life.loans.active.map(loan => ({ ...loan, auctionDay: 20 })) });
  assert.equal(join(seized, 'popular', 'month'), seized);
  const paid = join(patchLoans(state, { active: [], lost: ['gym:popular'] }), 'popular', 'month');
  assert.equal(standing(paid, 'popular'), 'member');
  assert.equal(memberOf(paid, 'popular')!.until, paid.day + 6);
  assert.equal(memberOf(join(paid, 'popular', 'month'), 'popular')!.until, paid.day + 13);
});
