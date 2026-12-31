import type { AcreId } from '../../art/country/acres.ts';
import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { acreAsset, farmOf, holds, patchFarm } from '../farm.ts';
import { buyOnLoan, holding, patchLoans, quotes, type Quote } from '../loans.ts';
import { payRate, refuseRate } from '../rate.ts';
import { COPY_FEE, OFFICE, plotAt, type Paper } from './plot.ts';
import { newDeed, type Deed } from './state.ts';

/** Fields that are only fields. No house may ever stand on them, which is why they cost less than the plot. */
export type FieldId = Exclude<AcreId, 'plot'>;
export const FIELD_IDS = ['ribbon', 'long', 'corner'] as const satisfies readonly FieldId[];

export interface FieldForSale {
  name: string;
  number: string;
  price: number;
  about: string;
  papers: readonly Paper[];
  /** The line on which they do not agree, and what is behind it. */
  clash: readonly [label: string, meaning: string];
}

const paper = (id: string, title: string, year: string, ...values: string[]): Paper =>
  ({ id, title, year, lines: values.map((value, i) => [['Owner', 'Number', 'Strips', 'Neighbour', 'Water'][i], value] as const) });

export const FOR_SALE: Record<FieldId, FieldForSale> = {
  ribbon: {
    name: 'The Ribbon', number: '88/1', price: 4800, about: 'Three strips end to end along the river. Clay. The canal comes four days a week, and in the rains so does the river',
    papers: [
      paper('deed', 'Sale deed', '1958', 'Phoolwati, wife of Har Lal', '88/1', '4', 'The river', 'Canal, 4 days'),
      paper('register', 'Village land register', 'this year', 'Phoolwati, wife of Har Lal', '88/1', '3', 'The river', 'Canal, 4 days'),
      paper('map', 'Survey map', '1998', 'Phoolwati, wife of Har Lal', '88/1', '3', 'The river', 'Canal, 4 days'),
    ],
    clash: ['Strips', 'There were four. The river bought one in 1978, and has never been seen at the land office.'],
  },
  long: {
    name: 'The Long Field', number: '131', price: 7600, about: 'Four strips of sand north of the plot. Nothing drowns there, and nothing stays wet',
    papers: [
      paper('deed', 'Sale deed', '1983', 'Harpal, teacher', '131', '4', 'The railway', 'Tube well allowed'),
      paper('register', 'Village land register', 'this year', 'Harpal, teacher', '131', '4', 'The railway', 'Tube well allowed'),
      paper('map', 'Survey map', '1998', 'Harpal, teacher', '113', '4', 'The railway', 'Tube well allowed'),
    ],
    clash: ['Number', 'One hundred and thirteen, on the map. A former pupil drew it. Master Harpal knows which one.'],
  },
  corner: {
    name: 'The Corner', number: '7', price: 15000, about: 'Six strips of black earth where the lane leaves the old road. Everybody has wanted it since 1950',
    papers: [
      paper('deed', 'Sale deed', '1991', 'Balli and brother', '7', '6', 'The school', 'Canal, 2 days'),
      paper('register', 'Village land register', 'this year', 'Balli', '7', '6', 'The school', 'Canal, 2 days'),
      paper('map', 'Survey map', '1998', 'Balli and brother', '7', '6', 'The school', 'Canal, 2 days'),
    ],
    clash: ['Owner', 'The brother has been a dentist in Leeds since 2004. He has signed. He asks only for a photograph of the tree.'],
  },
};
export const fieldName = (id: AcreId): string => id === 'plot' ? 'The plot' : FOR_SALE[id].name;

export const DEED_STEPS = ['untold', 'papers', 'office', 'queue', 'pay', 'owner'] as const;
export type DeedStep = typeof DEED_STEPS[number];
/** Days that a form lies in the tray when nobody is in a hurry about it. */
export const QUEUE = 4;
const TEA = 350;
export const DEED_RATE = TEA;

export const deedOf = (state: SimState, id: FieldId): Deed => farmOf(state).land[id] ?? newDeed();
/** The bank has sold it to somebody who does not want it either. */
export const lostField = (state: SimState, id: FieldId): boolean => deedOf(state, id).owned && holding(state, acreAsset(id)) === 'lost';
export function deedStep(state: SimState, id: FieldId): DeedStep {
  if (lostField(state, id)) return 'pay';
  const { step, readyOn } = deedOf(state, id);
  return DEED_STEPS[step] === 'queue' && state.day >= readyOn ? 'pay' : DEED_STEPS[step];
}

const write = (state: SimState, id: FieldId, change: Partial<Deed>): SimState =>
  patchFarm(state, { land: { ...farmOf(state).land, [id]: { ...deedOf(state, id), ...change } } });
const to = (state: SimState, id: FieldId, step: DeedStep, change: Partial<Deed> = {}): SimState =>
  write(state, id, { ...change, step: DEED_STEPS.indexOf(step), stepOn: state.day });

/** Nobody sells to a man who has never rented so much as a furrow. */
export const forSale = (state: SimState, id: FieldId): boolean => plotAt(state, 'tenant') && !holds(state, id) && holding(state, acreAsset(id)) !== 'seized';
export const seePapers = (state: SimState, id: FieldId): SimState => deedStep(state, id) === 'untold' ? to(state, id, 'papers') : state;
/** Unchanged when that line was in order. */
export const markLine = (state: SimState, id: FieldId, label: string): SimState =>
  deedStep(state, id) === 'papers' && FOR_SALE[id].clash[0] === label ? to(state, id, 'office') : state;

export function payClerk(state: SimState, id: FieldId): SimState {
  if (deedStep(state, id) !== 'office') return state;
  const paid = payRate(state, OFFICE, DEED_RATE);
  return paid === state ? state : to(paid, id, 'pay');
}
/** An hour on the next chair, reading over his shoulder. */
export const sitWithClerk = (state: SimState, id: FieldId): SimState => deedStep(state, id) === 'office' ? to(refuseRate(state, OFFICE), id, 'pay') : state;
/** The council prints a copy, puts it in a tray, and the tray gets there by itself. */
export const queueUp = (state: SimState, id: FieldId): SimState =>
  deedStep(state, id) !== 'office' || state.balanceInr < COPY_FEE ? state : to(applyEffects(state, { cash: -COPY_FEE }), id, 'queue', { readyOn: state.day + QUEUE });

const own = (state: SimState, id: FieldId): SimState => to(patchLoans(state, { lost: state.life.loans.lost.filter(asset => asset !== acreAsset(id)) }), id, 'owner', { owned: true });

export const buyField = (state: SimState, id: FieldId): SimState =>
  deedStep(state, id) !== 'pay' || state.balanceInr < FOR_SALE[id].price ? state : own(applyEffects(state, { cash: -FOR_SALE[id].price }), id);
export const fieldQuotes = (state: SimState, id: FieldId): Quote[] => quotes(state, 'home', FOR_SALE[id].price);
export function buyFieldOnLoan(state: SimState, id: FieldId, weeks: number): SimState {
  if (deedStep(state, id) !== 'pay') return state;
  const { price, name } = FOR_SALE[id];
  const signed = buyOnLoan(state, { kind: 'home', price, weeks, label: `${name} at Yellowfield`, asset: acreAsset(id) });
  return signed === state ? state : own(signed, id);
}
