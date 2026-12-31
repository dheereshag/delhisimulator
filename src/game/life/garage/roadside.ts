import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { currentOwned, patchOwned, silent, tankOf, wheelsOf } from '../garage.ts';
import { money } from '../effects.ts';
import { energyPrice, modelOf } from './catalogue.ts';

/** What the wall asks for on top of the electricity, for being a wall. */
const WIRE = 20;

/** Rupees to fill the battery from here. */
export function chargePrice(state: SimState): number {
  const { id } = wheelsOf(state);
  return Math.round((tankOf(state) - state.petrolL) * energyPrice(id)) + WIRE;
}

export function plugIn(state: SimState): SimState {
  const price = chargePrice(state);
  if (state.life.garage.trial || !silent(state) || state.balanceInr < price) return state;
  return patchOwned(money(state, -price), currentOwned(state).key, { charging: true });
}

export interface Help { label: string; cost: number; minutes: number; apply: (state: SimState) => SimState }

/** Whoever comes when something with four wheels, or with a flat battery, cannot go on. */
export function rescue(state: SimState, trouble: 'mechanic' | 'petrol_pump'): Help {
  const { model } = wheelsOf(state);
  if (trouble === 'mechanic') return { label: 'Tow it to Motor Works and wait for a new belt', cost: 900, minutes: 70, apply: next => ({ ...next, brokenBelt: false }) };
  const some = Math.min(2, model.tank);
  if (silent(state)) return { label: 'A van with a battery in it', cost: 180, minutes: 30, apply: next => ({ ...next, petrolL: model.tank * 0.25 }) };
  return { label: 'A boy on a bicycle with two litres in a bottle', cost: 270, minutes: 20, apply: next => ({ ...next, petrolL: some }) };
}

export function getHelp(state: SimState, { cost, minutes, apply }: Help): SimState {
  return state.balanceInr < cost ? state : apply(advanceMinutes(money(state, -cost), minutes));
}

/** Kilometres left, as the road counts them and as the brochure does. */
export function rangeLeft(state: SimState): number {
  const { id } = wheelsOf(state);
  return Math.round(state.petrolL / modelOf(id).per100 * 78);
}

/** Kilometres at which the needle stops being decoration: enough to reach the pump from anywhere in the city. */
const RESERVE = 10;
export const nearlyEmpty = (state: SimState): boolean => !state.life.garage.trial && rangeLeft(state) < RESERVE;
