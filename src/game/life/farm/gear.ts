import { stripsOf, type AcreId } from '../../art/country/acres.ts';
import { weekday, type WEEKDAYS } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, weatherOn } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { did, didToday, farmOf, fieldsOf, holds, patchFarm, stripOf } from '../farm.ts';
import { CROPS, phaseOf } from './crops.ts';
import { has } from './house.ts';
import { dark, live, LITRES_PER_UNIT, patchPower, powerOf, supplyOf, weak } from './power.ts';
import { addWater, comfort, missing, moisture } from './soil.ts';
import { NO_GEAR, type Gear } from './state.ts';

// Ways to get water onto a field, from two buckets to a box with a dial.

export const gearOf = (state: SimState, id: AcreId): Gear => farmOf(state).gear[id] ?? NO_GEAR;
export const setGear = (state: SimState, id: AcreId, change: Partial<Gear>): SimState =>
  patchFarm(state, { gear: { ...farmOf(state).gear, [id]: { ...gearOf(state, id), ...change } } });

// --- The canal ---

type Day = typeof WEEKDAYS[number];
/** Whose turn it is to open the canal with a spade. The village has not changed this list since there was a canal. */
export const TURNS: Record<AcreId, readonly Day[]> = {
  plot: ['Mon', 'Wed', 'Fri', 'Sat', 'Sun'], ribbon: ['Tue', 'Thu', 'Sat', 'Sun'], long: ['Mon', 'Thu', 'Sat'], corner: ['Wed', 'Sun'],
};
export const canalTurn = (day: number, id: AcreId): boolean => TURNS[id].includes(weekday(day));
export function nextTurn(day: number, id: AcreId): number {
  let n = 0;
  while (!canalTurn(day + n, id)) n++;
  return n;
}
/** A ditch gives a strip as much as the crop will bear. `spilt` is the share that went over the bank. */
export const flood = (state: SimState, i: number, spilt = 0): SimState => {
  const { crop } = stripOf(state, i);
  return addWater(state, i, missing(state, i, crop ? Math.min(1.15, CROPS[crop].likes[1]) : 0.8) * (1 - 0.6 * spilt));
};

// --- What he can buy ---

export type Buy = 'diesel' | 'electric' | 'sprinkler' | 'drip' | 'timer' | 'stabiliser';
/** Pipes are sold by the strip. */
export const PRICES: Record<Buy, number> = { diesel: 1400, electric: 2600, sprinkler: 150, drip: 260, timer: 900, stabiliser: 350 };
export const priceOf = (id: AcreId, what: Buy): number => PRICES[what] * (what === 'sprinkler' || what === 'drip' ? stripsOf(id).length : 1);
export const REWIND = 300;

function lacks(state: SimState, id: AcreId, what: Buy): boolean {
  const { pump, spread, timer, stabiliser } = gearOf(state, id);
  if (what === 'diesel') return pump === 'none';
  if (what === 'electric') return pump !== 'electric';
  if (what === 'sprinkler') return pump !== 'none' && spread === 'furrow';
  if (what === 'drip') return pump !== 'none' && spread !== 'drip';
  if (what === 'timer') return pump === 'electric' && !timer;
  return pump === 'electric' && !stabiliser;
}
/** What would make sense on this field next. */
export const wares = (state: SimState, id: AcreId): Buy[] => holds(state, id) ? (Object.keys(PRICES) as Buy[]).filter(what => lacks(state, id, what)) : [];

const BROUGHT: Record<Buy, Partial<Gear>> = {
  diesel: { pump: 'diesel' }, electric: { pump: 'electric' }, sprinkler: { spread: 'sprinkler' }, drip: { spread: 'drip' }, timer: { timer: true, goal: 60 }, stabiliser: { stabiliser: true },
};
export function buyGear(state: SimState, id: AcreId, what: Buy): SimState {
  const price = priceOf(id, what);
  return !wares(state, id).includes(what) || state.balanceInr < price ? state : setGear(applyEffects(state, { cash: -price }), id, BROUGHT[what]);
}
export const rewind = (state: SimState, id: AcreId): SimState =>
  !gearOf(state, id).burnt || state.balanceInr < REWIND ? state : setGear(applyEffects(state, { cash: -REWIND }), id, { burnt: false });

export const GOALS = [0, 30, 45, 60, 90, 120] as const;
/** What each of them suits, for the man at the dial. */
export const GOAL_WORDS: Record<typeof GOALS[number], string> = { 0: 'Off', 30: 'Dry · cotton', 45: 'Light', 60: 'Medium', 90: 'Wet · cane', 120: 'Pond · rice' };
export const turnDial = (state: SimState, id: AcreId, goal: number): SimState => gearOf(state, id).timer && GOALS.some(each => each === goal) ? setGear(state, id, { goal }) : state;
export const leaveOn = (state: SimState, id: AcreId, tonight: boolean): SimState => setGear(state, id, { tonight });

// --- Running it ---

export type Pump = Gear['pump'] | 'solar';
/** The solar pump that comes with the house waters the plot, slowly and for nothing. */
export const pumpOf = (state: SimState, id: AcreId): Pump => {
  const { pump } = gearOf(state, id);
  return pump === 'none' && id === 'plot' && holds(state, id) && has(state, 'pump') ? 'solar' : pump;
};
/** Share of the pumped water that is needed when it does not run along a ditch in the sun. */
const SPREADS: Record<Gear['spread'], number> = { furrow: 1, sprinkler: 0.78, drip: 0.6 };
/** Rupees for a hundred litres of diesel water, and litres that the sun lifts in a day. */
export const DIESEL = 24;
const SUNSHINE = 160;

export interface Round { strips: Array<{ i: number; litres: number }>; /** What has to come out of the ground for it. */ drawn: number; units: number; diesel: number }
/** One round of watering: every strip with something growing on it up to `goal`, or to what its crop likes best. */
export function round(state: SimState, id: AcreId, goal: number | null = null, most = Infinity): Round {
  const wants = stripsOf(id).filter(i => phaseOf(stripOf(state, i), state.day) === 'growing')
    .map(i => ({ i, litres: missing(state, i, goal ?? comfort(i, state)) })).filter(({ litres }) => litres > 6);
  const total = wants.reduce((sum, { litres }) => sum + litres, 0);
  const share = Math.min(1, most / Math.max(1, total * SPREADS[gearOf(state, id).spread]));
  const drawn = total * share * SPREADS[gearOf(state, id).spread];
  return { strips: wants.map(({ i, litres }) => ({ i, litres: litres * share })), drawn, units: drawn / LITRES_PER_UNIT, diesel: Math.ceil(drawn / 100 * DIESEL) };
}
const poured = (state: SimState, { strips }: Round): SimState => strips.reduce((next, { i, litres }) => addWater(next, i, litres), state);

/** Pulls the cord. Diesel is paid for before it is burnt. */
export function runDiesel(state: SimState, id: AcreId): SimState {
  const now = round(state, id);
  return pumpOf(state, id) !== 'diesel' || !now.strips.length || state.balanceInr < now.diesel ? state : poured(applyEffects(state, { cash: -now.diesel }), now);
}

/** Counted by the meter, or by nobody. */
const count = (state: SimState, units: number): SimState => {
  const { units: known, stolen } = powerOf(state);
  return supplyOf(state) === 'hook' ? patchPower(state, { stolen: stolen + units }) : patchPower(state, { units: known + units });
};
/** Why the switch does nothing just now, or null. */
export function stuck(state: SimState, id: AcreId): string | null {
  if (gearOf(state, id).burnt) return 'The motor has burnt out';
  if (supplyOf(state) === 'none') return powerOf(state).cut ? 'The line has been cut' : 'No line to it yet';
  if (dark(state)) return 'The transformer is dead';
  return live(state) ? null : 'No power at this hour';
}
/** A weak night pumps half, and can cook the motor. A stabiliser keeps it out of trouble. */
function strength(state: SimState, id: AcreId): number {
  if (!weak(state.day) || gearOf(state, id).stabiliser) return 1;
  return dayRoll(state.day, 770 + id.length) < 0.3 ? 0 : 0.5;
}
export function runElectric(state: SimState, id: AcreId, goal: number | null = null): SimState {
  if (pumpOf(state, id) !== 'electric' || gearOf(state, id).burnt || supplyOf(state) === 'none' || dark(state)) return state;
  const all = round(state, id, goal);
  if (!all.strips.length) return state;
  const share = strength(state, id);
  if (!share) return setGear(state, id, { burnt: true });
  const now = round(state, id, goal, all.drawn * share);
  return count(poured(state, now), now.units);
}

const sunny = (day: number): boolean => ['clear', 'heat', 'haze', 'dust', 'cloudy'].includes(weatherOn(day).kind);
export const sunLeft = (state: SimState): boolean => sunny(state.day) && !didToday(state, 'solar') && state.minuteOfDay >= 480 && state.minuteOfDay < 1050;
export const runSolar = (state: SimState): SimState => pumpOf(state, 'plot') !== 'solar' || !sunLeft(state) ? state : did(poured(state, round(state, 'plot', null, SUNSHINE)), 'solar');

/** The power comes at ten, and whoever has a box with a dial sleeps through it. */
export function pumpOvernight(state: SimState): SimState {
  return fieldsOf(state).filter(id => holds(state, id)).reduce((next, id) => {
    const { timer, goal, tonight } = gearOf(next, id);
    if (tonight) return setGear(runElectric(next, id), id, { tonight: false });
    // It waits until the ground is a little below the mark, so that it does not start for a spoonful.
    const asks = timer && goal > 0 && stripsOf(id).some(i => phaseOf(stripOf(next, i), next.day) === 'growing' && moisture(next, i) < goal / 100 - 0.05);
    return asks ? runElectric(next, id, goal / 100) : next;
  }, state);
}
