import type { SimState } from '../types.ts';
import { applyEffects } from './effects.ts';
import { officeSchema, type OfficeRecord, type Rate } from './rate/state.ts';
import { track } from './stats.ts';

/**
 * The Rate: one rule for every office where somebody hints at money. An office is any id, such as `passport:b`,
 * `land` or `registry`, and nothing has to be declared first.
 *
 *   askingPrice(state, office, 500)   what they would like today, or null while nobody there asks
 *   payRate(state, office, 500)       quick, and written on his file in pencil: every next hint is bolder and dearer
 *   refuseRate(state, office, true)   politely, with everything in order: cheaper next time, and after three they give up
 *   complained(state, office)         a complaint that was upheld: nobody there asks for four weeks
 */
export { initialRate, rateSchema, type OfficeRecord, type Rate } from './rate/state.ts';

export const MOST_MARKS = 6;
/** Days until a pencil mark has rubbed off. */
export const FADES = 14;
/** Polite refusals in a row after which an office stops trying, and for how long. */
export const GIVES_UP = 3;
export const QUIET_DAYS = 28;
/** Days in which a payment can still be reported. */
export const REPORTABLE = 7;

const DEARER = 1.25;
const CHEAPER = 0.8;
const PER_MARK = 0.15;
const LEAST = 0.2;
const MOST = 3;
const STRANGER: OfficeRecord = officeSchema.parse({});

const patchRate = (state: SimState, change: Partial<Rate>): SimState => ({ ...state, life: { ...state.life, rate: { ...state.life.rate, ...change } } });

export const officeOf = (state: SimState, office: string): OfficeRecord => state.life.rate.offices[office] ?? STRANGER;

function patchOffice(state: SimState, office: string, change: Partial<OfficeRecord>): SimState {
  return patchRate(state, { offices: { ...state.life.rate.offices, [office]: { ...officeOf(state, office), ...change } } });
}

/** Pencil marks that can still be read. One rubs off every fortnight without a new one. */
export function marksOn({ day, life: { rate: { marks, markedOn } } }: SimState): number {
  return Math.max(0, marks - Math.floor(Math.max(0, day - markedOn) / FADES));
}

export const spine = (state: SimState): number => state.life.rate.spine;

/** Nobody there asks for anything at the moment. */
export const quiet = (state: SimState, office: string): boolean => state.day < officeOf(state, office).quietUntil;

/** Tens for small things, fifties for large ones, because nobody carries change. */
const rounded = (amount: number): number => amount < 200 ? Math.round(amount / 10) * 10 : Math.round(amount / 50) * 50;

/** What somebody there would like today for a thing that is worth `base` to a stranger, or null while nobody asks. */
export function askingPrice(state: SimState, office: string, base = 500): number | null {
  if (quiet(state, office)) return null;
  const { paid, refused } = officeOf(state, office);
  const factor = DEARER ** paid * CHEAPER ** refused * (1 + PER_MARK * marksOn(state));
  return Math.max(10, rounded(base * Math.max(LEAST, Math.min(MOST, factor))));
}

export type Boldness = 'shy' | 'open' | 'familiar';

/** How it is put: as news about the weather, as a figure, or with an arm round his shoulder. */
export function boldness(state: SimState, office: string): Boldness {
  const known = officeOf(state, office).paid * 2 + marksOn(state);
  return known >= 4 ? 'familiar' : known >= 1 ? 'open' : 'shy';
}

export const canPay = (state: SimState, office: string, base = 500): boolean => {
  const price = askingPrice(state, office, base);
  return price !== null && state.balanceInr >= price;
};

/** Pays, and is remembered for it. Unchanged when he cannot afford it or nobody asks. */
export function payRate(state: SimState, office: string, base = 500): SimState {
  if (!canPay(state, office, base)) return state;
  const amount = askingPrice(state, office, base)!;
  const { paid } = officeOf(state, office);
  const marked = patchRate(state, { marks: Math.min(MOST_MARKS, marksOn(state) + 1), markedOn: state.day });
  return track(applyEffects(patchOffice(marked, office, { paid: paid + 1, streak: 0, last: { day: state.day, amount } }), { cash: -amount }), 'bribes');
}

/** Says no with good manners. Only a complete file makes an office tired of asking; a gap in it makes them patient. */
export function refuseRate(state: SimState, office: string, complete = true): SimState {
  if (!complete) return state;
  const { refused, streak } = officeOf(state, office);
  const tired = streak + 1 >= GIVES_UP;
  const next = patchOffice(state, office, { refused: refused + 1, streak: tired ? 0 : streak + 1, ...(tired && { quietUntil: state.day + QUIET_DAYS }) });
  return track(stiffen(next, 1), 'refusals');
}

/** Honest people hear about it as well, and a little faster than one would think. */
export const stiffen = (state: SimState, points: number): SimState => patchRate(state, { spine: spine(state) + points });

/** What he paid there within the last week and could still report. */
export function reportable(state: SimState, office: string): number {
  const { last } = officeOf(state, office);
  return last && state.day - last.day <= REPORTABLE ? last.amount : 0;
}

/** An upheld complaint: correct behaviour for four weeks, the last payment back, and one pencil mark rubbed out by hand. */
export function complained(state: SimState, office: string, refund = reportable(state, office)): SimState {
  const calm = patchOffice(state, office, { quietUntil: state.day + QUIET_DAYS, streak: 0, last: null });
  return applyEffects(stiffen(patchRate(calm, { marks: Math.max(0, marksOn(state) - 1), markedOn: state.day }), 2), { cash: refund });
}
