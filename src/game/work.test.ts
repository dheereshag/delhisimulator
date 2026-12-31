import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPANIES, companies, companyFor, COMPANY_IDS, type CompanyId } from './companies.ts';
import { nextPart } from './life/office/day.ts';
import { patchToday, todayOf } from './life/office/state.ts';
import { available } from './jobs.ts';
import { advanceMinutes, applyWork, createInitialState, isWorkTime, qualifiesToday } from './simulation.ts';
import type { SimState } from './types.ts';
import { GRADES } from './life/office/tickets.ts';
import { finishTicket, IDLE_SHARE, idle, inTray, mayStay, nextTicket, overtime, overtimePay, skip, TICKET_MINUTES, waitForWork } from './work.ts';

function atDesk(company: CompanyId = 'base', day = 1): SimState {
  const state = createInitialState();
  return { ...state, zone: 'office', phase: 'exploring', day, minuteOfDay: COMPANIES[company].startMinute, career: { ...state.career, company } };
}

test('every employer has a shift, a culture and a duty of its own', () => {
  for (const key of ['culture', 'duty', 'perk', 'smallPrint'] as const) {
    assert.equal(new Set(COMPANY_IDS.map((id) => COMPANIES[id][key])).size, COMPANY_IDS.length);
  }
  assert.ok(COMPANY_IDS.length >= 8 + 1);
  for (const id of COMPANY_IDS) assert.ok(COMPANIES[id].endMinute - COMPANIES[id].startMinute >= COMPANIES[id].targetMinutes, id);
});

test('shift boundaries govern meetings, missed minutes, reviews and Sundays', () => {
  for (const id of Object.keys(companies) as (keyof typeof companies)[]) {
    const state = { ...atDesk(id), arrivedAt: companies[id].startMinute };
    const { startMinute, endMinute, targetMinutes, lateMinute } = companies[id];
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
    assert.equal(nextTicket({ ...state, day: 7 }), -1);
  }
});

test('three tickets pay in full, two more pay little, and a sixth does not exist', () => {
  let state = atDesk('base', 2);
  const pays: number[] = [];
  for (let i = 0; i < 5; i++) {
    const result = finishTicket(state, 1, 30)!;
    assert.equal(result.grade, 'fine');
    assert.equal(result.state.monthPay - state.monthPay, applyWork(state, TICKET_MINUTES).monthPay - state.monthPay + result.pay);
    pays.push(result.pay);
    state = result.state;
  }
  assert.equal(pays[0], pays[2]);
  assert.ok(pays[3] < pays[0] / 2);
  assert.equal(state.workedToday, 5 * TICKET_MINUTES);
  assert.equal(finishTicket(state, 0, 10), null);
  assert.ok(inTray({ ...state, day: 3 }).every(({ done }) => !done), 'a new day, a new tray');
});

test('clean work pays more than rough work, and the rung raises both', () => {
  const pay = (state: SimState, mistakes: number) => finishTicket(state, mistakes, 10)!.pay;
  assert.ok(pay(atDesk(), 0) > pay(atDesk(), 1));
  assert.ok(pay(atDesk(), 1) > pay(atDesk(), 4));
  const lead = atDesk();
  assert.ok(pay({ ...lead, career: { ...lead.career, rank: 2 } }, 1) > pay(lead, 1) * 1.5);
});

test('skipping earns visibly less, stops at the next part of the day and at collapse, but not for a fine', () => {
  const state = patchToday({ ...atDesk('bharat', 2), arrivedAt: 660 }, {});
  const hour = idle(state, 60);
  assert.equal(hour.monthPay, Math.round(applyWork(state, 60).monthPay * IDLE_SHARE));
  assert.equal(todayOf(hour).idled, 60);
  const first = skip(state).state;
  assert.equal(first.minuteOfDay, nextPart(state));
  assert.equal(skip({ ...state, health: 0.001 }).state.workedToday, 1);
  const fined = skip({ ...state, balanceInr: 1, cameraDue: [1440 + state.minuteOfDay + 5] }).state;
  assert.equal(fined.balanceInr, 0);
  assert.equal(fined.minuteOfDay, nextPart(state));
  const street = { ...state, zone: 'street' as const };
  assert.equal(skip(street).state, street);
});

test('skip pauses for a scheduled interview once so the player can still travel there', () => {
  const state = atDesk('base', 2);
  state.career = { ...state.career, applications: [{ company: 'chai', rank: 0, route: 'portal', result: 'invite', day: 2, minute: 660, raise: 0, settled: false }] };
  const until = skip(state);
  assert.equal(until.state.minuteOfDay, 600);
  assert.match(until.message!, /ChaiCart, 11:00 AM/);
  assert.ok(skip(until.state).state.minuteOfDay > 600);
});

test('one more ticket after hours, once, and only for somebody who came', () => {
  const evening = { ...atDesk('base', 2), minuteOfDay: 1085, arrivedAt: 560 };
  assert.ok(mayStay(evening));
  const late = overtime(evening, 0, 10)!;
  assert.equal(late.state.minuteOfDay, 1085 + TICKET_MINUTES);
  assert.equal(late.pay, Math.round(overtimePay(evening) * GRADES[late.grade].share));
  assert.equal(mayStay({ ...late.state, minuteOfDay: 1100 }), false);
  assert.equal(mayStay({ ...evening, arrivedAt: null }), false);
  assert.equal(companyFor(evening).endMinute, 1080);
});

test('any open ticket may be next, and a closed one stays closed', () => {
  const picked = finishTicket(atDesk('base', 2), 0, 10, 3)!.state;
  assert.deepEqual(inTray(picked).map(({ done }) => done), [false, false, false, true, false]);
  assert.equal(finishTicket(picked, 0, 10, 3), null);
  assert.equal(nextTicket(picked), 0);
  const older = patchToday(atDesk('base', 2), { tickets: 2 });
  assert.deepEqual(inTray(older).map(({ done }) => done), [true, true, false, false, false]);
});

test('early at his desk he can let the clock run until the system wakes up, and only there', () => {
  const { startMinute } = COMPANIES.base;
  const early = { ...atDesk(), minuteOfDay: startMinute - 25 };
  const started = waitForWork(early);
  assert.equal(started.minuteOfDay, startMinute);
  assert.equal(waitForWork(started), started);
  for (const elsewhere of [{ ...early, zone: 'street' as const }, { ...early, day: 7 }]) assert.equal(waitForWork(elsewhere), elsewhere);
});
