import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { arrears, borrowCash, buyOnLoan, closeLoan, holding, LATE, outstanding, pauseLoans, payArrears, personalOffers, quotes, redeemBy, settleLoans,
  TERMS, weeklyDues, worth } from './loans.ts';

const employed: SimState = { ...createInitialState(), phase: 'exploring', day: 22, balanceInr: 40000, salarySlips: [7000, 7000, 7000] };
const car = { kind: 'vehicle', price: 80000, weeks: 40, label: 'Used hatchback', asset: 'car:1' } as const;
const bought = buyOnLoan(employed, car);
const loanOf = (state: SimState) => state.life.loans.active[0];

/** Lives through the days up to and including `day`, with the same cash every payday. */
function live(state: SimState, day: number, cash: number): SimState {
  while (state.day < day) {
    state = { ...state, day: state.day + 1 };
    if (state.day % 7 === 0) state = { ...state, balanceInr: cash };
    state = settleLoans(state);
  }
  return state;
}

test('what a bank lends depends on the salary slips, the score and other loans', () => {
  const [short, , long] = quotes(employed, 'vehicle', 80000);
  assert.equal(short.down, 16000);
  assert.match(short.refusal!, /salary allows ₹2,800/);
  assert.equal(long.refusal, null);
  assert.match(quotes({ ...employed, salarySlips: [7000, 7000] }, 'vehicle', 80000)[2].refusal!, /three paid weeks/);
  assert.match(quotes({ ...employed, balanceInr: 100 }, 'vehicle', 80000)[2].refusal!, /up front/);
  assert.match(quotes(bought, 'vehicle', 80000)[2].refusal!, /salary allows/);
  assert.ok(quotes(employed, 'vehicle', 80000, 50000)[2].emi < long.emi);
});

test('buying takes the deposit and starts on a payday at least four days away', () => {
  assert.equal(bought.balanceInr, 24000);
  assert.equal(loanOf(bought).dueDay, 28);
  assert.equal(loanOf(buyOnLoan({ ...employed, day: 25 }, car)).dueDay, 35);
  assert.equal(buyOnLoan({ ...employed, balanceInr: 10 }, car).life.loans.active.length, 0);
});

test('paying every week closes the loan, raises the score and keeps the car', () => {
  const { emi } = loanOf(bought);
  const paid = live(bought, 22 + 7 * 41, 50000);
  assert.deepEqual(paid.life.loans.active, []);
  assert.ok(paid.life.loans.score > employed.life.loans.score);
  assert.equal(holding(paid, 'car:1'), 'his');
  assert.equal(live(bought, 28, 50000).balanceInr, 50000 - emi);
});

test('missed instalments cost more each week, then the car is towed and auctioned', () => {
  const stages: string[] = [];
  let state = bought;
  for (const day of [28, 35, 42, 49]) {
    state = live(state, day, 0);
    stages.push(state.life.loans.news[0].kind);
    assert.equal(state.balanceInr, 0);
  }
  assert.deepEqual(stages, ['late', 'agents', 'notice', 'seized']);
  assert.equal(holding(state, 'car:1'), 'seized');
  assert.equal(weeklyDues(state), 0);
  assert.equal(loanOf(state).auctionDay, 49 + LATE.daysToAuction);
  assert.equal(redeemBy(loanOf(state)), 'Sat, day 55');
  assert.equal(holding(payArrears({ ...live(state, 55, 0), balanceInr: 60000 }, 1), 'car:1'), 'his', 'and that day still counts');

  const sold = live(state, 56, 0);
  assert.equal(holding(sold, 'car:1'), 'lost');
  assert.equal(sold.life.loans.news[0].kind, 'auction');
  const price = sold.life.loans.news[0].amount;
  const owed = outstanding(loanOf(state));
  assert.ok(price < worth(loanOf(state), 56));
  if (price >= owed) assert.equal(sold.balanceInr, price - owed);
  else assert.equal(loanOf(sold).principal, owed - price);
  assert.ok(sold.life.loans.score < 450);
  assert.match(quotes({ ...sold, balanceInr: 50000 }, 'vehicle', 80000)[2].refusal!, /score|overdue/);
});

test('he can catch up before the tow truck, and buy the car back before the auction', () => {
  const behind = live(bought, 35, 0);
  const owed = arrears(loanOf(behind));
  assert.ok(owed > 2 * loanOf(behind).emi);
  assert.equal(payArrears(behind, 1), behind);
  const caught = payArrears({ ...behind, balanceInr: owed }, 1);
  assert.equal(caught.balanceInr, 0);
  assert.equal(loanOf(caught).late, 0);

  const towed = live(bought, 50, 0);
  const redeemed = payArrears({ ...towed, balanceInr: 60000 }, 1);
  assert.equal(holding(redeemed, 'car:1'), 'his');
  assert.equal(redeemed.life.loans.news[0].kind, 'redeemed');
  assert.ok(loanOf(redeemed).dueDay > 50);
});

test('a personal loan has nothing to seize, and never pushes him below zero', () => {
  const [offer] = personalOffers(employed);
  assert.equal(offer.cash, 14000);
  const borrowed = borrowCash(employed, 14000);
  assert.equal(borrowed.balanceInr, employed.balanceInr + 14000);
  assert.equal(personalOffers(borrowed)[0].refusal, 'One personal loan at a time');
  const broke = live(borrowed, 22 + 7 * 10, 0);
  assert.equal(broke.balanceInr, 0);
  assert.equal(loanOf(broke).auctionDay, null);
});

test('paying one week while behind stops the clock without clearing the backlog', () => {
  const behind = live(bought, 35, 0);
  const { emi, fees, remaining } = loanOf(behind);
  const held = live(behind, 42, emi);
  assert.equal(held.balanceInr, 0);
  assert.deepEqual([loanOf(held).late, loanOf(held).fees, loanOf(held).remaining], [2, fees, remaining - 1]);
});

test('overdue instalments never outnumber the ones that are left', () => {
  const short = { ...bought, life: { ...bought.life, loans: { ...bought.life.loans, active: [{ ...loanOf(bought), remaining: 1 }] } } };
  const late = live(short, 35, 0);
  assert.equal(arrears(loanOf(late)), loanOf(late).emi + loanOf(late).fees);
  assert.deepEqual(live({ ...late }, 42, 50000).life.loans.active, []);
});

test('early closing is cheaper than paying to the end, and a lay-off buys two weeks once', () => {
  assert.ok(outstanding(loanOf(bought)) < loanOf(bought).emi * 40);
  assert.equal(closeLoan({ ...bought, balanceInr: 90000 }, 1).life.loans.active.length, 0);
  const paused = pauseLoans(bought);
  assert.equal(loanOf(paused).dueDay, 42);
  assert.equal(loanOf(pauseLoans(paused)).dueDay, 42);
  assert.ok(TERMS.home.patience > TERMS.vehicle.patience);
});
