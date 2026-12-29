import assert from 'node:assert/strict';
import test from 'node:test';
import { companies, companyFor, type CompanyId } from './companies.ts';
import { careerChoice, careerMenu, type Career } from './career.ts';
import { available } from './jobs.ts';
import { parseSave, restoreState, toSave } from './save.ts';
import { advanceMinutes, applyWork, createInitialState, isWorkTime, qualifiesToday } from './simulation.ts';
import type { SimState } from './types.ts';
import { workChoice, workMenu } from './work.ts';

const jobs: [CompanyId, Career['rank'], Career['employer']][] = [
  ['base', 0, null], ['chai', 1, 'portal'], ['metro', 1, 'email'], ['sector', 2, 'portal'], ['bharat', 2, 'email'],
];

function atDesk([id, rank, employer]: typeof jobs[number], day = 1): SimState {
  const state = createInitialState();
  return {
    ...state, zone: 'office', phase: 'exploring', day, minuteOfDay: companies[id].startMinute,
    career: { ...state.career, rank, employer },
  };
}

function reload(state: SimState): SimState {
  const point = { x: 2000, y: 220 };
  return restoreState(parseSave(toSave(state, point, point))!);
}

test('every employer has a distinct shift, culture and assignment, including on a saved switch day', () => {
  for (const key of ['startMinute', 'culture', 'duty'] as const) {
    assert.equal(new Set(Object.values(companies).map(company => company[key])).size, jobs.length);
  }
  const metro = atDesk(jobs[2]);
  metro.career.portal = { result: 'offer', day: 1 };
  const offer = careerMenu(metro, 'sign-portal');
  assert.match(offer.title, /Sector 9 Logistics.*8:00 AM/);
  assert.match(offer.options[0].label, /truck/);
  const signed = reload(careerChoice(metro, 'sign-portal', 'accept').state);
  assert.equal(companyFor(signed).id, 'metro');
  assert.equal(applyWork(signed, 60).monthPay, 180);
  const next = { ...signed, day: 2, minuteOfDay: 480 };
  assert.equal(companyFor(next).id, 'sector');
  assert.equal(applyWork(next, 60).monthPay, 300);
});

test('shift boundaries govern meetings, missed minutes, reviews and Sundays', () => {
  for (const job of jobs) {
    const state = atDesk(job);
    const { startMinute, endMinute, targetMinutes, lateMinute } = companies[job[0]];
    assert.ok(isWorkTime(state));
    assert.equal(isWorkTime({ ...state, minuteOfDay: startMinute - 1 }), false);
    assert.equal(isWorkTime({ ...state, minuteOfDay: endMinute }), false);
    assert.ok(available({ ...state, minuteOfDay: endMinute - 30 }, 'notes'));
    assert.equal(available({ ...state, minuteOfDay: endMinute - 29 }, 'notes'), false);
    const asleep = advanceMinutes({ ...state, phase: 'sleeping', minuteOfDay: startMinute - 5 }, 20);
    assert.equal(asleep.outsideMinutes, 15);
    const done = { ...state, workedToday: targetMinutes, arrivedAt: lateMinute };
    assert.ok(qualifiesToday(done));
    assert.equal(qualifiesToday({ ...done, arrivedAt: lateMinute + 1 }), false);
    assert.equal(workMenu({ ...state, day: 7 }).options.length, 0);
  }
});

test('daily engineering patches run both cases, cost paid time and only award a bonus once', () => {
  for (const job of jobs) {
    for (const day of [1, 2, 3]) {
      const state = atDesk(job, day);
      const patch = workChoice(state, 'desk', 'patch');
      assert.equal(patch.page, 'patch');
      const menu = workMenu(state, patch.page!);
      const runs = menu.options.map(option => workChoice(state, 'patch', option.id));
      const successes = runs.filter(run => run.state.ticketBonus);
      assert.equal(successes.length, 1, menu.title);
      if (day === 3) assert.match(successes[0].message!, /Bug reproduced/);
      for (const run of runs) {
        assert.equal(run.state.workedToday, 30);
        assert.equal(run.state.balanceInr, state.balanceInr);
        assert.equal(run.state.monthPay, applyWork(state, 30).monthPay + run.state.ticketBonus);
        if (!run.state.ticketBonus) assert.match(run.message!, /expected/);
      }
      const solved = reload(successes[0].state);
      assert.equal(workChoice(solved, 'desk', 'patch').page, null);
      assert.equal(advanceMinutes(solved, 1440 - solved.minuteOfDay).ticketBonus, 0);
    }
  }
});

test('fast-forward matches routine pay, stops at collapse or insolvency and cannot be used on the street', () => {
  const state = atDesk(jobs[4]);
  assert.ok(workChoice(state, 'desk', 'routine').routine);
  const finish = (s: SimState) => workChoice(s, 'desk', 'finish').state;
  assert.deepEqual(finish(state), applyWork(state, 540));
  assert.equal(finish(state).minuteOfDay, 1200);
  assert.equal(finish({ ...state, health: 0.01 }).workedToday, 1);
  const fined = finish({ ...state, balanceInr: 1, cameraDue: [state.minuteOfDay + 5] });
  assert.equal(fined.workedToday, 5);
  assert.equal(fined.monthPay, 25);
  const street = { ...state, zone: 'street' as const };
  assert.equal(finish(street), street);
});

test('skip pauses for a scheduled interview once so the player can still travel there', () => {
  const state = atDesk(jobs[0]);
  state.career.portal = { day: 1, result: 'invite' };
  const until = workChoice(state, 'desk', 'finish');
  assert.equal(until.state.minuteOfDay, 600);
  assert.match(until.message!, /11 AM/);
  assert.equal(workChoice(until.state, 'desk', 'finish').state.minuteOfDay, companies.base.endMinute);
});
