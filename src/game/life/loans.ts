import * as z from 'zod';
import { rupees } from '../format.ts';
import { weekday } from '../calendar.ts';
import type { SimState } from '../types.ts';
import { dayRoll } from '../weather.ts';

/**
 * Everything bought on instalments. A year here is eight weeks, so a week does the work of a month: wages come
 * on Saturday at midnight and every instalment is taken right after them.
 */
const kindSchema = z.enum(['personal', 'goods', 'vehicle', 'home']);
export type LoanKind = z.infer<typeof kindSchema>;

const loanSchema = z.object({
  id: z.int().positive(),
  kind: kindSchema,
  /** What the money was for, as the player knows it. */
  label: z.string(),
  /** Key of the thing that secures it, such as `car:3`, or null. */
  asset: z.string().nullable(),
  /** What the thing that secures it was worth when he signed. */
  value: z.number().min(0),
  startDay: z.int(),
  principal: z.number().positive(),
  rate: z.number().min(0),
  emi: z.number().positive(),
  /** Instalments still to pay, the overdue ones included. */
  remaining: z.int().positive(),
  dueDay: z.int(),
  /** Weeks in a row that he could not pay. */
  late: z.int().min(0).default(0),
  /** Penalties waiting to be paid. */
  fees: z.number().min(0).default(0),
  /** The bank lets him skip two weeks once, when he loses his job. */
  paused: z.boolean().default(false),
  /** Set once the thing has been taken away. */
  auctionDay: z.int().nullable().default(null),
});
export type Loan = z.infer<typeof loanSchema>;

const newsSchema = z.object({
  day: z.int(),
  kind: z.enum(['taken', 'paid', 'late', 'agents', 'notice', 'seized', 'redeemed', 'auction', 'closed']),
  label: z.string(),
  amount: z.number(),
});
export type LoanNews = z.infer<typeof newsSchema>;

export const loansSchema = z.object({
  active: z.array(loanSchema).default([]),
  score: z.number().min(300).max(900).default(650),
  /** Keys of things that were auctioned and will not come back. */
  lost: z.array(z.string()).default([]),
  /** Latest first. */
  news: z.array(newsSchema).default([]),
  nextId: z.int().positive().default(1),
});
export type Loans = z.infer<typeof loansSchema>;

export const initialLoans = (): Loans => loansSchema.parse({});

/** The only bank that has ever said yes to him. */
export const BANK = 'Yamuna Bank';

interface Terms {
  /** Percent a year before the credit score has its say. */
  rate: number;
  /** Smallest share of the price he pays himself. */
  down: number;
  weeks: readonly number[];
  /** Largest share of a week's pay that all instalments together may take. */
  share: number;
  /** Unpaid weeks after which the thing is taken away. */
  patience: number;
  /** Share of its worth the thing keeps every week. */
  keeps: number;
}

export const TERMS: Record<LoanKind, Terms> = {
  personal: { rate: 14, down: 0, weeks: [12, 24], share: 0.4, patience: Infinity, keeps: 1 },
  goods: { rate: 12, down: 0.1, weeks: [6, 12], share: 0.4, patience: 3, keeps: 0.95 },
  vehicle: { rate: 10.5, down: 0.2, weeks: [12, 24, 40], share: 0.4, patience: 4, keeps: 0.985 },
  home: { rate: 8.5, down: 0.2, weeks: [60, 120, 200], share: 0.5, patience: 6, keeps: 1.002 },
};

export const LATE = { fee: 100, share: 0.08, weeks: 6, towing: 1500, daysToAuction: 7, score: 45, seizedScore: 120, lowestScore: 450 } as const;

export function patchLoans(state: SimState, change: Partial<Loans>): SimState {
  return { ...state, life: { ...state.life, loans: { ...state.life.loans, ...change } } };
}

function report(state: SimState, kind: LoanNews['kind'], { label }: Pick<Loan, 'label'>, amount: number): SimState {
  return patchLoans(state, { news: [{ day: state.day, kind, label, amount }, ...state.life.loans.news].slice(0, 20) });
}

function changeScore(state: SimState, by: number): SimState {
  return patchLoans(state, { score: Math.max(300, Math.min(900, state.life.loans.score + by)) });
}

function replace(state: SimState, id: number, change: Partial<Loan> | null): SimState {
  const { active } = state.life.loans;
  return patchLoans(state, {
    active: change ? active.map((loan) => loan.id === id ? { ...loan, ...change } : loan) : active.filter((loan) => loan.id !== id),
  });
}

const find = (state: SimState, id: number): Loan | undefined => state.life.loans.active.find((loan) => loan.id === id);

/** Average of the last three weekly slips. A week without one counts as zero. */
export function weeklyPay(state: SimState): number {
  return state.salarySlips.reduce((sum, pay) => sum + pay, 0) / 3;
}

/** What all his running loans take every week. */
export function weeklyDues(state: SimState): number {
  return state.life.loans.active.reduce((sum, loan) => sum + (loan.auctionDay === null ? loan.emi : 0), 0);
}

export function instalment(principal: number, rate: number, weeks: number): number {
  const interest = rate / 1200;
  return Math.max(1, Math.round(interest ? principal * interest / (1 - (1 + interest) ** -weeks) : principal / weeks));
}

/** What closing the loan today would cost, penalties included. */
export function outstanding({ emi, rate, remaining, late, fees }: Loan): number {
  const overdue = Math.min(late, remaining);
  const ahead = remaining - overdue;
  const interest = rate / 1200;
  const rest = interest ? emi * (1 - (1 + interest) ** -ahead) / interest : emi * ahead;
  return Math.round(rest + overdue * emi + fees);
}

/** Overdue instalments and penalties. */
export function arrears({ emi, remaining, late, fees }: Loan): number {
  return Math.min(late, remaining) * emi + fees;
}

function scoreRate(score: number): number {
  return score >= 750 ? -1 : score >= 640 ? 0 : score >= 550 ? 2 : 5;
}

/** Payday, at least four days away, so that nobody pays on the morning after buying. */
function firstDue(day: number): number {
  const due = day + 7 - day % 7;
  return due - day < 4 ? due + 7 : due;
}

export interface Quote {
  weeks: number;
  down: number;
  principal: number;
  rate: number;
  emi: number;
  total: number;
  /** Why the bank says no, or null. */
  refusal: string | null;
}

function refusal(state: SimState, kind: LoanKind, emi: number): string | null {
  const { active, score } = state.life.loans;
  if (state.salarySlips.filter(Boolean).length < 3) return 'Needs three paid weeks in a row';
  if (active.some(({ late }) => late)) return 'Clear your overdue instalments first';
  if (score < LATE.lowestScore) return `Credit score ${score}. The bank wants ${LATE.lowestScore}`;
  const limit = Math.floor(weeklyPay(state) * TERMS[kind].share) - weeklyDues(state);
  if (emi > limit) return `Your salary allows ${rupees(Math.max(0, limit))} a week`;
  return null;
}

/** One quote for each length the bank offers. Paying more up front makes every one of them smaller. */
export function quotes(state: SimState, kind: LoanKind, price: number, upFront = 0): Quote[] {
  const { rate: base, down: share, weeks } = TERMS[kind];
  const down = Math.min(price, Math.max(Math.ceil(price * share), Math.round(upFront)));
  const rate = base + scoreRate(state.life.loans.score);
  return weeks.map((length) => {
    const principal = price - down;
    const emi = instalment(principal, rate, length);
    const no = state.balanceInr < down ? `Needs ${rupees(down)} up front` : refusal(state, kind, emi);
    return { weeks: length, down, principal, rate, emi, total: down + emi * length, refusal: no };
  });
}

export interface Purchase {
  kind: LoanKind;
  price: number;
  weeks: number;
  label: string;
  asset: string | null;
  upFront?: number;
  /** What secures the loan, when that is worth more than what he is buying. */
  worth?: number;
}

/** Signs for a loan and pays the deposit. Returns the state unchanged when the bank refuses. */
export function buyOnLoan(state: SimState, { kind, price, weeks, label, asset, upFront, worth = price }: Purchase): SimState {
  const quote = quotes(state, kind, price, upFront).find((offer) => offer.weeks === weeks);
  if (!quote || quote.refusal || quote.principal <= 0) return state;
  const next = addLoan({ ...state, balanceInr: state.balanceInr - quote.down }, {
    kind, label, asset, value: worth, principal: quote.principal, rate: quote.rate, emi: quote.emi, remaining: weeks,
  });
  return report(next, 'taken', { label }, quote.principal);
}

type NewLoan = Pick<Loan, 'kind' | 'label' | 'asset' | 'value' | 'principal' | 'rate' | 'emi' | 'remaining'>;

export function addLoan(state: SimState, loan: NewLoan): SimState {
  const { active, nextId } = state.life.loans;
  const full = { ...loan, id: nextId, startDay: state.day, dueDay: firstDue(state.day), late: 0, fees: 0, paused: false, auctionDay: null };
  return patchLoans(state, { active: [...active, full], nextId: nextId + 1 });
}

/** Cash in hand against nothing but his salary: two, three or four weeks of it. */
export function personalOffers(state: SimState): (Quote & { cash: number })[] {
  return [2, 3, 4].map((weeksOfPay) => {
    const cash = Math.floor(weeklyPay(state) * weeksOfPay / 100) * 100;
    const [quote] = quotes(state, 'personal', Math.max(100, cash));
    const taken = state.life.loans.active.some(({ kind }) => kind === 'personal');
    return { ...quote, cash, refusal: taken ? 'One personal loan at a time' : cash < 1000 ? 'Salary too small for a loan' : quote.refusal };
  });
}

export function borrowCash(state: SimState, cash: number): SimState {
  const offer = personalOffers(state).find((one) => one.cash === cash);
  if (!offer || offer.refusal) return state;
  const next = buyOnLoan(state, { kind: 'personal', price: cash, weeks: offer.weeks, label: 'Personal loan', asset: null });
  return next === state ? state : { ...next, balanceInr: next.balanceInr + cash };
}

/** Takes what is due now, or adds a penalty when there is not enough. */
function collect(state: SimState, loan: Loan): SimState {
  const overdue = Math.min(loan.late + 1, loan.remaining);
  const owed = overdue * loan.emi + loan.fees;
  const dueDay = loan.dueDay + 7;
  if (state.balanceInr >= owed) {
    const remaining = loan.remaining - overdue;
    const paid = changeScore({ ...state, balanceInr: state.balanceInr - owed }, 6);
    if (!remaining) return report(changeScore(replace(paid, loan.id, null), 20), 'closed', loan, owed);
    return report(replace(paid, loan.id, { remaining, late: 0, fees: 0, dueDay }), 'paid', loan, owed);
  }
  // Enough for this week but not for the backlog: he stays as far behind as he was.
  if (loan.late && loan.remaining > 1 && state.balanceInr >= loan.emi) {
    const paid = { ...state, balanceInr: state.balanceInr - loan.emi };
    return report(replace(paid, loan.id, { remaining: loan.remaining - 1, dueDay }), 'paid', loan, loan.emi);
  }
  return miss(state, { ...loan, dueDay });
}

function miss(state: SimState, loan: Loan): SimState {
  const late = loan.late + 1;
  const { patience } = TERMS[loan.kind];
  // Penalties stop growing once everyone has understood.
  const fees = loan.fees + (late > LATE.weeks ? 0 : Math.round(LATE.fee + loan.emi * LATE.share * late));
  const next = changeScore(replace(state, loan.id, { late, fees, dueDay: loan.dueDay }), -LATE.score);
  if (late >= patience) return seize(next, loan.id);
  const kind = late === 1 ? 'late' : late >= patience - 1 ? 'notice' : 'agents';
  return report(next, kind, loan, arrears({ ...loan, late, fees }));
}

/** At the earliest after a week. The yard sells every second Saturday, so a vehicle waits for the Sunday after its sale. */
function hammerDay({ kind }: Loan, day: number): number {
  const earliest = day + LATE.daysToAuction;
  return kind === 'vehicle' ? Math.ceil(earliest / 14) * 14 : earliest;
}

/** The last day on which paying brings the thing back, such as "Sat, day 27". It is sold at midnight. */
export function redeemBy({ auctionDay }: Loan): string {
  const last = auctionDay! - 1;
  return `${weekday(last)}, day ${last}`;
}

/** The tow truck, or a lock on the door. He has until redeemBy() to pay everything overdue. */
function seize(state: SimState, id: number): SimState {
  const loan = find(state, id)!;
  const taken = replace(state, id, { fees: loan.fees + LATE.towing, auctionDay: hammerDay(loan, state.day) });
  return report(changeScore(taken, -LATE.seizedScore), 'seized', loan, arrears(find(taken, id)!));
}

/** What the thing would fetch from somebody who is not in a hurry. */
export function worth({ kind, value, startDay }: Loan, day: number): number {
  return Math.round(value * TERMS[kind].keeps ** ((day - startDay) / 7));
}

/** Every loan that hangs on the same thing. It can only be sold once. */
const tiedTo = (state: SimState, { id, asset }: Loan): Loan[] =>
  state.life.loans.active.filter((one) => one.id === id || (asset !== null && one.asset === asset));

/** Sold to the loudest bidder. What is left over is his, and what is missing he still owes. */
function auction(state: SimState, loan: Loan): SimState {
  const best = Math.max(...tiedTo(state, loan).map((one) => worth(one, state.day)));
  return soldFor(state, loan, Math.round(best * (0.58 + 0.24 * dayRoll(state.day, 40 + loan.id)) / 100) * 100);
}

function soldFor(state: SimState, loan: Loan, price: number): SimState {
  const tied = tiedTo(state, loan);
  const left = price - tied.reduce((sum, one) => sum + outstanding(one), 0);
  let next = tied.reduce((rest, { id }) => replace(rest, id, null), state);
  if (loan.asset) next = patchLoans(next, { lost: [...next.life.loans.lost, loan.asset] });
  if (left >= 0) next = { ...next, balanceInr: next.balanceInr + left };
  // Banks do not chase small change.
  else if (left <= -500) {
    next = addLoan(next, {
      kind: 'personal', label: `Still owed for ${loan.label}`, asset: null, value: 0,
      principal: -left, rate: 12, emi: instalment(-left, 12, 24), remaining: 24,
    });
  }
  return report(next, 'auction', loan, price);
}

/** His own thing, sold in front of him for what the yard would pay that morning. */
export function sellSeized(state: SimState, asset: string, price: number): SimState {
  const loan = seizedLoan(state, asset);
  return loan ? soldFor(state, loan, price) : state;
}

export const seizedLoan = (state: SimState, asset: string): Loan | undefined =>
  state.life.loans.active.find((loan) => loan.asset === asset && loan.auctionDay !== null);

/** One telephone call to the bank before payday, once in the life of a loan: this instalment moves to the end. */
export function deferInstalment(state: SimState, id: number): SimState {
  const loan = find(state, id);
  return !loan || loan.paused || loan.auctionDay !== null ? state : replace(state, id, { paused: true, dueDay: loan.dueDay + 7 });
}

/** Driving it to the bank himself: no towing, and half of the shame. */
export function handOver(state: SimState, id: number): SimState {
  const loan = find(state, id);
  if (!loan || !loan.late || loan.auctionDay !== null) return state;
  const taken = replace(state, id, { auctionDay: hammerDay(loan, state.day) });
  return report(changeScore(taken, -LATE.seizedScore / 2), 'seized', loan, arrears(find(taken, id)!));
}

/** Runs once at the start of each day, after the wages are in. Never takes the balance below zero. */
export function settleLoans(state: SimState): SimState {
  return state.life.loans.active.reduce((next, { id }) => {
    const loan = find(next, id);
    // Settled a moment ago, with another one on the same thing.
    if (!loan) return next;
    if (loan.auctionDay !== null) return loan.auctionDay <= next.day ? auction(next, loan) : next;
    return loan.dueDay <= next.day ? collect(next, loan) : next;
  }, state);
}

/** Pays everything overdue. Before the auction this also brings the thing back. */
export function payArrears(state: SimState, id: number): SimState {
  const loan = find(state, id);
  if (!loan || !loan.late || state.balanceInr < arrears(loan)) return state;
  const owed = arrears(loan);
  const remaining = loan.remaining - Math.min(loan.late, loan.remaining);
  const paid = { ...state, balanceInr: state.balanceInr - owed };
  const back = loan.auctionDay !== null;
  const dueDay = back ? firstDue(state.day) : loan.dueDay;
  const next = replace(paid, id, remaining ? { remaining, late: 0, fees: 0, auctionDay: null, dueDay } : null);
  return report(changeScore(next, 10), back ? 'redeemed' : remaining ? 'paid' : 'closed', loan, owed);
}

/** Puts something extra on the pile. The instalment stays as it is and there are fewer of them. */
export function prepay(state: SimState, id: number, amount: number): SimState {
  const loan = find(state, id);
  if (!loan || loan.late || loan.auctionDay !== null || amount <= 0 || state.balanceInr < amount) return state;
  const rest = outstanding(loan) - amount;
  if (rest <= 0) return closeLoan(state, id);
  const interest = loan.rate / 1200;
  const share = Math.min(0.999, rest * interest / loan.emi);
  const remaining = Math.max(1, Math.ceil(interest ? -Math.log(1 - share) / Math.log(1 + interest) : rest / loan.emi));
  const paid = replace({ ...state, balanceInr: state.balanceInr - amount }, id, { remaining: Math.min(loan.remaining, remaining) });
  return report(paid, 'paid', loan, amount);
}

/** Smaller instalments for longer, once somebody at the bank has agreed to it. What was overdue goes back into the loan. */
export function stretch(state: SimState, id: number, weeks: number): SimState {
  const loan = find(state, id);
  if (!loan || loan.auctionDay !== null) return state;
  const remaining = loan.remaining + weeks;
  return replace(state, id, { remaining, emi: instalment(outstanding(loan), loan.rate, remaining), late: 0, fees: 0, dueDay: firstDue(state.day) });
}

/** Some weeks without an instalment. They are not forgiven, they are only later. */
export function rest(state: SimState, id: number, weeks: number): SimState {
  const loan = find(state, id);
  return !loan || loan.auctionDay !== null ? state : replace(state, id, { dueDay: loan.dueDay + weeks * 7 });
}

/** Pays the whole loan off early. */
export function closeLoan(state: SimState, id: number): SimState {
  const loan = find(state, id);
  if (!loan || state.balanceInr < outstanding(loan)) return state;
  const owed = outstanding(loan);
  return report(changeScore(replace({ ...state, balanceInr: state.balanceInr - owed }, id, null), 30), 'closed', loan, owed);
}

/** Two weeks off every loan, once each, for somebody who has just lost his job. */
export function pauseLoans(state: SimState): SimState {
  return patchLoans(state, {
    active: state.life.loans.active.map((loan) => loan.paused || loan.auctionDay !== null ? loan : { ...loan, paused: true, dueDay: loan.dueDay + 14 }),
  });
}

/** Whether a thing he bought is still his to use. */
export function holding(state: SimState, asset: string): 'his' | 'seized' | 'lost' {
  const { active, lost } = state.life.loans;
  if (lost.includes(asset)) return 'lost';
  return active.some((loan) => loan.asset === asset && loan.auctionDay !== null) ? 'seized' : 'his';
}

/** Selling needs the bank's consent: the loan goes first. Returns what must be paid off, or 0. */
export function owedOn(state: SimState, asset: string): number {
  const loan = state.life.loans.active.find((one) => one.asset === asset);
  return loan ? outstanding(loan) : 0;
}
