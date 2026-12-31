import { WEEKDAYS } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { buyOnLoan, holding, patchLoans, quotes, type Quote } from '../loans.ts';
import { payRate, refuseRate } from '../rate.ts';
import { everDid, FARM_ASSET, farmOf, patchPart, since, type PlotCase } from '../farm.ts';
import { HOUSE_STAGES } from './house.ts';

/** From a rented strip to a title deed. */
export const PLOT_STEPS = ['stranger', 'tenant', 'offered', 'papers', 'accountant', 'stone', 'register', 'owner'] as const;
export type PlotStep = typeof PLOT_STEPS[number];

export const LEASE = { price: 600, days: 56 } as const;
export const PLOT_PRICE = 60000;
export const OFFICE = 'land:yellowfield';
export const RATE_BASE = 500;
export const COPY_FEE = 30;
/** The dealer's token, and the days a written complaint needs to bring it back. */
export const TOKEN = { price: 2000, days: 3 } as const;

export const plotStep = (state: SimState): PlotStep => PLOT_STEPS[farmOf(state).plot.step];
/** The same as a question that can be asked later, of whoever offers something. */
export const atPlot = (step: PlotStep) => (state: SimState): boolean => plotStep(state) === step;
/** This far, or further. */
export const plotAt = (state: SimState, step: PlotStep): boolean => farmOf(state).plot.step >= PLOT_STEPS.indexOf(step);

const to = (state: SimState, step: PlotStep, change: Partial<PlotCase> = {}): SimState =>
  patchPart(state, 'plot', { ...change, step: PLOT_STEPS.indexOf(step), stepOn: state.day });

export function lease(state: SimState): SimState {
  if (state.balanceInr < LEASE.price) return state;
  const paid = patchPart(applyEffects(state, { cash: -LEASE.price }), 'plot', { leasedUntil: state.day + LEASE.days });
  return plotAt(paid, 'tenant') ? paid : to(paid, 'tenant');
}

/** He offers the land to somebody who has put something into it and stayed for a few days to see it come up, or has already cut it. */
export const readyForOffer = (state: SimState): boolean =>
  plotStep(state) === 'tenant' && state.day - farmOf(state).plot.stepOn >= 3 && (everDid(state, 'harvest') || farmOf(state).strips.some(({ crop, sownOn }) => crop !== null && state.day > sownOn));

export const offer = (state: SimState): SimState => to(state, 'offered');
export const takePapers = (state: SimState): SimState => to(state, 'papers');

// --- Three papers ---

export interface Paper { id: string; title: string; year: string; lines: ReadonlyArray<readonly [label: string, value: string]> }

/** The same field, as three offices remember it. */
export const PAPERS: readonly Paper[] = [
  { id: 'deed', title: 'Sale deed', year: '1961', lines: [['Owner', 'Hukam, son of Ratan'], ['Plot number', '214/2'], ['Strips', '6'], ['East side', 'Kamla’s family'], ['Water', 'Own well']] },
  { id: 'register', title: 'Village land register', year: 'this year', lines: [['Owner', 'Mahipal, son of Hukam'], ['Plot number', '214/2'], ['Strips', '6'], ['East side', 'Kamla’s family'], ['Water', 'Own well']] },
  { id: 'map', title: 'Survey map', year: '1998', lines: [['Owner', 'Sons of Hukam'], ['Plot number', '214/2'], ['Strips', '5½'], ['East side', 'Kamla’s family'], ['Water', 'Own well']] },
];
/** Where the papers do not agree, and what that means. */
export const CLASHES: Record<string, string> = {
  Owner: 'Mahipal was Dharampal’s brother. He died nine years ago and still owns the land. The register has to be told.',
  Strips: 'Six on paper and five and a half on the ground. Somebody has moved a stone.',
};

export function mark(state: SimState, label: string): SimState {
  const { marks } = farmOf(state).plot;
  if (!(label in CLASHES) || marks.includes(label)) return state;
  const found = [...marks, label];
  const next = patchPart(state, 'plot', { marks: found });
  return found.length === Object.keys(CLASHES).length ? to(next, 'accountant') : next;
}

// --- The accountant who is never in ---

export type Haunt = 'canal' | 'well' | 'tree' | null;
const HAUNTS: Partial<Record<typeof WEEKDAYS[number], Haunt>> = { Tue: 'canal', Thu: 'well', Fri: 'tree' };
/** Eleven villages, one accountant, one coat on one chair. */
export const accountantAt = ({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>): Haunt =>
  minuteOfDay >= 570 && minuteOfDay < 1050 ? HAUNTS[WEEKDAYS[day % 7]] ?? null : null;

const corrected = (state: SimState, how: PlotCase['corrected']): SimState => to(state, 'stone', { corrected: how });

export const payAccountant = (state: SimState): SimState => {
  const paid = payRate(state, OFFICE, RATE_BASE);
  return paid === state ? state : corrected(paid, 'paid');
};
/** Dharampal comes along and simply sits there, in the chair, looking interested. */
export const bringWitness = (state: SimState): SimState => corrected(refuseRate(state, OFFICE), 'witness');

/** The service centre prints a certified copy, which corrects itself on the way. */
export const askForCopy = (state: SimState): SimState =>
  state.balanceInr < COPY_FEE ? state : patchPart(applyEffects(state, { cash: -COPY_FEE }), 'plot', { copyOn: state.day + 1 });
export const copyReady = (state: SimState): boolean => farmOf(state).plot.copyOn > 0 && state.day >= farmOf(state).plot.copyOn;
export const useCopy = (state: SimState): SimState => copyReady(state) ? corrected(refuseRate(state, OFFICE), 'copy') : state;

// --- The stone ---

export type Line = NonNullable<PlotCase['line']>;

/** Where the boundary goes from now on. Kamla only ever tells her side of it to somebody who left the stone alone. */
export const settleLine = (state: SimState, line: Line): SimState => to(state, 'register', { line });

// --- Paying for it ---

const own = (state: SimState): SimState => to(state, 'owner', { owned: true });

export const buyPlot = (state: SimState): SimState =>
  plotStep(state) !== 'register' || state.balanceInr < PLOT_PRICE ? state : own(applyEffects(state, { cash: -PLOT_PRICE }));

export const plotQuotes = (state: SimState): Quote[] => quotes(state, 'home', PLOT_PRICE);

export function buyPlotOnLoan(state: SimState, weeks: number): SimState {
  if (plotStep(state) !== 'register') return state;
  const signed = buyOnLoan(state, { kind: 'home', price: PLOT_PRICE, weeks, label: 'The farm at Yellowfield', asset: FARM_ASSET });
  return signed === state ? state : own(signed);
}

/** The bank has sold it, with whatever was standing on it. */
export const auctioned = (state: SimState): boolean => farmOf(state).plot.owned && holding(state, FARM_ASSET) === 'lost';

/** The field, and half of what the house on it cost. Nobody else has ever wanted to live down that road. */
export const buyBackPrice = (state: SimState): number =>
  PLOT_PRICE + HOUSE_STAGES.slice(0, farmOf(state).house.built).reduce((sum, { price }) => sum + price, 0) / 2;

export function buyBack(state: SimState): SimState {
  const price = buyBackPrice(state);
  if (!auctioned(state) || state.balanceInr < price) return state;
  return patchLoans(applyEffects(state, { cash: -price }), { lost: state.life.loans.lost.filter(asset => asset !== FARM_ASSET) });
}

// --- The dealer ---

export const lookBehind = (state: SimState): SimState => farmOf(state).plot.dealer ? state : patchPart(state, 'plot', { dealer: 'seen', dealerOn: state.day });
export const payToken = (state: SimState): SimState =>
  state.balanceInr < TOKEN.price ? state : patchPart(applyEffects(state, { cash: -TOKEN.price }), 'plot', { dealer: 'paid', dealerOn: state.day });

/** Bimla writes the letter. The token comes home three days later, as if it had only been out for a walk. */
export const canRefund = (state: SimState): boolean => farmOf(state).plot.dealer === 'paid' && everDid(state, 'letter') && since(state, 'letter') >= TOKEN.days;
export const refundToken = (state: SimState): SimState =>
  canRefund(state) ? patchPart(applyEffects(state, { cash: TOKEN.price }), 'plot', { dealer: 'refunded', dealerOn: state.day }) : state;
