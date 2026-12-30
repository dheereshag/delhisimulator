import { netSalary } from '../../game/finance.ts';
import { arrears, BANK, outstanding, personalOffers, redeemBy, TERMS, weeklyDues, weeklyPay, type Loan, type LoanNews } from '../../game/life/loans.ts';
import type { SimState } from '../../game/types.ts';
import { bar, button, el, heading, row, rupees } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

function scoreWord(score: number): { word: string; color: string } {
  if (score >= 750) return { word: 'Excellent', color: '#6db878' };
  if (score >= 640) return { word: 'Good', color: '#a5bf5a' };
  if (score >= 550) return { word: 'Shaky', color: '#f0a13c' };
  return { word: 'Poor', color: '#e0604f' };
}

/** Something on the left and its amount on the right. */
function pair(look: string, left: string, right: string): HTMLElement {
  return el('div', 'flex justify-between gap-2 ' + look, el('span', '', left), el('span', 'shrink-0 tabular-nums', right));
}

function account(state: SimState): HTMLElement {
  const { score } = state.life.loans;
  const { word, color } = scoreWord(score);
  return el('section', 'grid gap-1.5 rounded-xl bg-[#23425c] p-3 text-white',
    pair('text-[11px] text-white/75', 'Savings account', `${rupees(netSalary(state))} on Saturday`),
    el('div', 'font-hud text-2xl font-normal', rupees(state.balanceInr)),
    el('div', 'flex items-center gap-2 text-[11px]', 'Credit score', bar((score - 300) / 600, color), `${score} · ${word}`),
    el('div', 'text-[11px] text-white/75', `Average week ${rupees(weeklyPay(state))} · Instalments ${rupees(weeklyDues(state))}`));
}

const inDays = (n: number): string => n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;

function standing(loan: Loan, day: number): string {
  if (loan.auctionDay !== null) return `Taken by the bank. Pay ${rupees(arrears(loan))} by ${redeemBy(loan)}, or it is auctioned`;
  if (!loan.late) return `Next instalment ${inDays(loan.dueDay - day)}`;
  const { patience } = TERMS[loan.kind];
  const left = patience === Infinity ? '' : loan.late >= patience - 1 ? ' · Next miss and it is taken away' : ` · Taken away after ${patience}`;
  return `${loan.late} ${loan.late === 1 ? 'week' : 'weeks'} behind${left}`;
}

function loanCard(loan: Loan, { state, run }: AppContext): HTMLElement {
  const overdue = arrears(loan);
  const rest = outstanding(loan);
  const pay = loan.late > 0 && button(`${loan.auctionDay === null ? 'Pay overdue' : 'Get it back'} · ${rupees(overdue)}`,
    () => run('bank:pay', String(loan.id)), { primary: true, disabled: state.balanceInr < overdue });
  const close = loan.auctionDay === null && button(`Pay it all · ${rupees(rest)}`, () => run('bank:close', String(loan.id)), { disabled: state.balanceInr < rest });
  return el('section', `grid gap-1 rounded-xl p-2 ${loan.late ? 'bg-[#ffe1d6]' : 'bg-white/60'}`,
    pair('text-xs font-bold', loan.label, `${rupees(loan.emi)} a week`),
    el('div', 'text-[11px] font-normal', `${BANK} · ${loan.rate}% · ${loan.remaining} ${loan.remaining === 1 ? 'week' : 'weeks'} left`),
    el('div', `text-[11px] ${loan.late ? 'text-[#a3281c]' : 'font-normal text-ink/75'}`, standing(loan, state.day)),
    el('div', 'mt-1 flex flex-wrap gap-1.5', pay, close));
}

function cashOffers({ state, run }: AppContext): HTMLElement[] {
  const offers = personalOffers(state);
  const [{ refusal }] = offers;
  // The same reason three times is one reason.
  if (refusal && offers.every((offer) => offer.refusal === refusal)) return [el('p', 'px-1 text-[11px] font-normal', refusal + '.')];
  return offers.map(({ cash, emi, weeks, rate, refusal: no }) => row('cash', `${rupees(cash)} in hand`, no ?? `${rupees(emi)} a week for ${weeks} weeks · ${rate}%`,
    button('Borrow', () => run('bank:borrow', String(cash)), { disabled: !!no })));
}

const NEWS: Record<LoanNews['kind'], string> = {
  taken: 'Loan started', paid: 'Instalment paid', late: 'Missed', agents: 'Recovery agents sent', notice: 'Final notice',
  seized: 'Taken away', redeemed: 'Brought back', auction: 'Auctioned', closed: 'Paid off',
};

function history(state: SimState): HTMLElement[] {
  return state.life.loans.news.slice(0, 8).map(({ day, kind, label, amount }) =>
    pair('px-1 text-[11px] font-normal', `Day ${day} · ${NEWS[kind]} · ${label}`, rupees(amount)));
}

export const bankApp: PhoneApp = {
  id: 'bank',
  name: BANK,
  icon: 'bank',
  color: '#23425c',
  badge: (state) => state.life.loans.active.filter(({ late }) => late).length,
  render: (context) => {
    const { state } = context;
    const { active, news } = state.life.loans;
    return el('div', 'grid gap-1.5 p-2.5', account(state),
      heading('Loans'),
      ...(active.length ? active.map((loan) => loanCard(loan, context)) : [el('p', 'px-1 text-[11px] font-normal', 'None. Sleep well.')]),
      heading('Personal loan'), ...cashOffers(context),
      news.length > 0 && heading('Statement'), ...history(state));
  },
};
