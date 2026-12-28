import assert from 'node:assert/strict';
import test from 'node:test';
import { borrow, gameOver, loanOffers, MONTH, settleMidnight, TERM } from './finance.ts';
import { parseSave, restoreState, toSave } from './save.ts';
import { advanceMinutes, applyWork, burnPetrol, createInitialState, fillPetrol, ringingMinute, scooterPerformance } from './simulation.ts';

const start = { ...createInitialState(), phase: 'exploring' as const, zone: 'office' as const, minuteOfDay: 540 };
const applicant = { ...start, day: 91, salarySlips: [24000, 26000, 26000] };
const point = { x: 60, y: 90 };

test('net pay is credited once and months without work stay missing', () => {
  const worked = applyWork({ ...start, pendingDeductionInr: 40, day: 30 }, 480);
  assert.equal(worked.monthPay, 920);
  assert.deepEqual(worked.lastCredit, { amount: 920, day: 30, minute: 1020 });
  const next = advanceMinutes(worked, 420);
  assert.deepEqual(next.salarySlips, [920]);
  assert.equal(next.balanceInr, start.balanceInr + 920);
  assert.equal(next.monthPay, 0);
  assert.deepEqual(settleMidnight({ ...next, day: 61 }).salarySlips, [0, 920]);
});

test('banks price missed slips into offers and restrict eligibility', () => {
  assert.deepEqual(loanOffers(start), []);
  assert.deepEqual(loanOffers({ ...applicant, balanceInr: 5000 }), []);
  assert.deepEqual(loanOffers({ ...applicant, balanceInr: -1 }), []);
  const full = loanOffers(applicant);
  assert.equal(full.length, 3);
  loanOffers({ ...applicant, salarySlips: [0, 26000, 26000] }).forEach((offer, i) => {
    assert.ok(offer.principal < full[i].principal);
    assert.ok(offer.rate > full[i].rate);
  });
});

test('one loan survives reload, debits every 30 days and closes after 12 EMIs', () => {
  const [offer] = loanOffers(applicant);
  const borrowed = borrow(applicant, offer.bank);
  let state = restoreState(parseSave(toSave(borrowed, point, point))!);
  assert.deepEqual(state.loan, offer);
  assert.equal(state.balanceInr, applicant.balanceInr + offer.principal);
  assert.deepEqual(loanOffers({ ...state, balanceInr: 0 }), []);
  state = { ...state, balanceInr: TERM * offer.emi };
  for (let i = 1; i <= TERM; i++) {
    state = advanceMinutes({ ...state, day: applicant.day + MONTH * i - 1, minuteOfDay: 1439 }, 1);
    assert.equal(state.balanceInr, (TERM - i) * offer.emi);
  }
  assert.equal(state.loan, null);
  assert.equal(gameOver(state), false);
});

test('a missed debit ends a time skip immediately, even on reload', () => {
  const loan = loanOffers(applicant)[0];
  const failed = advanceMinutes({ ...applicant, loan, day: loan.dueDay - 1, minuteOfDay: 1439, balanceInr: 0 }, 120);
  assert.equal(failed.minuteOfDay, 0);
  assert.ok(gameOver(restoreState(toSave(failed, point, point))));
  assert.equal(applyWork({ ...failed, minuteOfDay: 600 }, 60).balanceInr, failed.balanceInr);
});

test('unanswered alarm follows game time and counts missed work', () => {
  const alarm = { ...createInitialState(), minuteOfDay: 540 };
  assert.equal(ringingMinute(alarm).minuteOfDay, 541);
  assert.equal(ringingMinute(alarm).pendingDeductionInr, 1);
  assert.equal(ringingMinute({ ...alarm, day: 7 }).pendingDeductionInr, 0);
});

test('blended XP95 boosts pull and speed proportionally until drained', () => {
  const premium = fillPetrol({ ...start, petrolL: 0 }, 1, 'XP95');
  const mix = fillPetrol(premium, 1);
  assert.equal(restoreState(toSave(mix, point, point)).xpShare, 0.5);
  for (const key of ['speed', 'torque'] as const) {
    assert.ok(scooterPerformance(premium)[key] > scooterPerformance(mix)[key]);
    assert.ok(scooterPerformance(mix)[key] > scooterPerformance(start)[key]);
  }
  assert.equal(burnPetrol(mix, 1e9).xpShare, 0);
});
