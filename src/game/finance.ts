import { RENT } from './config.ts';
import type { SimState } from './types.ts';

export const MONTH = 30;
export const TERM = 12;

// Fictional lenders. Rates stay within the published Indian personal loan range.
// https://cug.axisbank.com/loans/personal-loan/interest-rates-charges
const banks = [
  { bank: 'Yamuna Bank', multiple: 1, base: 10.5 },
  { bank: 'Capital Nagar Bank', multiple: 1.5, base: 12 },
  { bank: 'Metro Trust Bank', multiple: 2, base: 14 },
];

export interface Loan {
  bank: string;
  principal: number;
  rate: number;
  emi: number;
  remaining: number;
  dueDay: number;
}

export function gameOver(state: SimState): boolean {
  return state.balanceInr < 0;
}

export function loanOffers(state: SimState): Loan[] {
  if (gameOver(state) || state.loan || state.balanceInr > RENT.amountInr) return [];
  // Missing slips count as zero even when fewer than three months have passed.
  const average = state.salarySlips.reduce((sum, pay) => sum + pay, 0) / 3;
  if (average < 1000) return [];
  const premium = average >= 25000 ? 0 : average >= 15000 ? 2 : average >= 8000 ? 5 : 8;
  return banks.map(({ bank, multiple, base }) => {
    const principal = Math.floor(average * multiple / 100) * 100;
    const rate = base + premium;
    const monthly = rate / 1200;
    const emi = Math.round(principal * monthly / (1 - (1 + monthly) ** -TERM));
    return { bank, principal, rate, emi, remaining: TERM, dueDay: state.day + MONTH };
  });
}

export function borrow(state: SimState, bank: string): SimState {
  const loan = loanOffers(state).find((offer) => offer.bank === bank);
  return loan ? { ...state, loan, balanceInr: state.balanceInr + loan.principal } : state;
}

export function creditSalary(state: SimState, amount: number): SimState {
  if (!amount || gameOver(state)) return state;
  return {
    ...state,
    balanceInr: state.balanceInr + amount,
    monthPay: state.monthPay + amount,
    lastCredit: { amount, day: state.day, minute: state.minuteOfDay },
  };
}

export function settleMidnight(state: SimState): SimState {
  if ((state.day - 1) % MONTH === 0) {
    state = { ...state, salarySlips: [state.monthPay, ...state.salarySlips.slice(0, 2)], monthPay: 0 };
  }
  const { loan } = state;
  if (!loan || loan.dueDay > state.day) return state;
  const remaining = loan.remaining - 1;
  return {
    ...state,
    balanceInr: state.balanceInr - loan.emi,
    loan: remaining ? { ...loan, remaining, dueDay: loan.dueDay + MONTH } : null,
  };
}
