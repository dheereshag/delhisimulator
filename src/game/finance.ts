import { settleLoans } from './life/loans.ts';
import { settleProperty } from './life/property/living.ts';
import type { SimState } from './types.ts';

export function gameOver(state: SimState): boolean {
  return state.balanceInr < 0;
}

export function netSalary(state: SimState): number {
  return Math.max(0, Math.round(state.monthPay - state.pendingDeductionInr));
}

export function isPayday(day: number): boolean {
  return day % 7 === 0;
}

function payWeek(state: SimState): SimState {
  const amount = netSalary(state);
  return {
    ...state,
    balanceInr: state.balanceInr + amount,
    lastCredit: amount ? { amount, day: state.day, minute: 0 } : state.lastCredit,
    salarySlips: [amount + state.previouslyPaid, ...state.salarySlips.slice(0, 2)],
    pendingDeductionInr: Math.max(0, state.pendingDeductionInr - state.monthPay),
    monthPay: 0,
    previouslyPaid: 0,
  };
}

/** The week's money is in the bank when Sunday starts, and only then do the lenders help themselves. */
export function settleMidnight(state: SimState): SimState {
  return settleProperty(settleLoans(isPayday(state.day) ? payWeek(state) : state));
}
