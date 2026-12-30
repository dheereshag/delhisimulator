import assert from 'node:assert/strict';
import test from 'node:test';
import { JOB } from './config.ts';
import { gameOver, settleMidnight } from './finance.ts';
import { borrowCash, personalOffers } from './life/loans.ts';
import { parseSave, restoreState, toSave } from './save.ts';
import { advanceMinutes, applyWork, burnPetrol, createInitialState, fillPetrol, ringingMinute, scooterPerformance } from './simulation.ts';

const start = { ...createInitialState(), phase: 'exploring' as const, zone: 'office' as const, minuteOfDay: 540 };
const applicant = { ...start, balanceInr: 340, day: 91, salarySlips: [6000, 6500, 6500] };
/** A day of eight hours at the lowest rung, less the forty he was docked. */
const WEEK = 480 * JOB.wageInrPerMin - 40;
const point = { x: 60, y: 90 };

test('net pay is credited once a week and weeks without work stay missing', () => {
  const worked = applyWork({ ...start, pendingDeductionInr: 40, day: 6 }, 480);
  assert.equal(worked.monthPay, 480 * JOB.wageInrPerMin);
  assert.equal(worked.balanceInr, start.balanceInr);
  assert.equal(worked.lastCredit, null);
  const next = advanceMinutes(worked, 420);
  assert.deepEqual(next.lastCredit, { amount: WEEK, day: 7, minute: 0 });
  assert.deepEqual(next.salarySlips, [WEEK]);
  assert.equal(advanceMinutes(next, 1).balanceInr, next.balanceInr);
  assert.equal(next.balanceInr, start.balanceInr + WEEK);
  assert.equal(next.monthPay, 0);
  assert.deepEqual(settleMidnight({ ...next, day: 14 }).salarySlips, [0, WEEK]);
});

test('a loan from before the Bank app becomes weekly instalments for the same debt', () => {
  const loan = { principal: 20000, rate: 10.5, emi: 1763, remaining: 5, dueDay: 100 };
  const [moved] = restoreState(parseSave({ ...toSave(start, point, point), loan })!).life.loans.active;
  assert.deepEqual([moved.principal, moved.emi, moved.remaining], [20000, 441, 20]);
});

test('loans survive a reload, and a missed instalment no longer ends the run', () => {
  const [offer] = personalOffers(applicant);
  const borrowed = restoreState(parseSave(toSave(borrowCash(applicant, offer.cash), point, point))!);
  assert.equal(borrowed.life.loans.active[0].emi, offer.emi);
  const { dueDay } = borrowed.life.loans.active[0];
  const missed = advanceMinutes({ ...borrowed, day: dueDay - 1, minuteOfDay: 1439, balanceInr: 0 }, 120);
  assert.equal(missed.minuteOfDay, 119);
  assert.equal(missed.life.loans.active[0].late, 1);
  assert.equal(gameOver(missed), false);
});

test('unanswered alarm follows game time and counts missed work', () => {
  const alarm = { ...createInitialState(), minuteOfDay: 540 };
  assert.equal(ringingMinute(alarm).minuteOfDay, 541);
  assert.equal(ringingMinute(alarm).pendingDeductionInr, JOB.outsidePenaltyInr);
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

test('old saves keep cash and previously paid income without a second deposit', () => {
  const old = { ...toSave(start, point, point), version: 3, monthPay: 900, rentDueDay: 6 };
  const migrated = restoreState(parseSave(old)!);
  assert.equal(migrated.rentDueDay, 31);
  const paid = settleMidnight({ ...migrated, day: 14, monthPay: 200 });
  assert.equal(paid.balanceInr, old.balanceInr + 200);
  assert.equal(paid.salarySlips[0], 1100);
});

test('excess deductions carry forward and salary clears before the instalment on payday', () => {
  const skipped = settleMidnight({ ...applicant, day: 98, pendingDeductionInr: 800, monthPay: 100 });
  assert.equal(skipped.balanceInr, applicant.balanceInr);
  assert.equal(skipped.pendingDeductionInr, 700);
  const borrowed = borrowCash(applicant, personalOffers(applicant)[0].cash);
  const { emi } = borrowed.life.loans.active[0];
  const paid = settleMidnight({ ...skipped, life: borrowed.life, day: 126, monthPay: 5000, balanceInr: 0 });
  assert.equal(paid.balanceInr, 4300 - emi);
  assert.equal(paid.pendingDeductionInr, 0);
  assert.equal(paid.salarySlips[0], 4300);
});
