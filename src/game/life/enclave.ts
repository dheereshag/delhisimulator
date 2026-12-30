import { hygienePenalty } from '../hygiene.ts';
import type { SimState } from '../types.ts';
import type { Enclave, WayIn } from './enclave/slice.ts';
import { presence } from './impression.ts';
import { inCar, wheelsOf } from './garage.ts';
import { patchLife } from './index.ts';
import { propertyOf, viewingToday } from './property/base.ts';

export { ROOMS, type Enclave, type RoomId, type WayIn } from './enclave/slice.ts';

export const enclaveOf = (state: SimState): Enclave => state.life.enclave;
export const patchEnclave = (state: SimState, change: Partial<Enclave>): SimState => patchLife(state, 'enclave', change);

export const didIt = (state: SimState, id: string): boolean => enclaveOf(state).did[id] === state.day;
export const everDid = (state: SimState, id: string): boolean => id in enclaveOf(state).did;
export const did = (state: SimState, id: string): SimState => patchEnclave(state, { did: { ...enclaveOf(state).did, [id]: state.day } });

// --- What is on ---

/** Twice a month the gardens are open to everybody, by order of a committee that has regretted it ever since. */
export const isOpenDay = (day: number): boolean => day % 14 === 10;
export const isCharityDay = (day: number): boolean => day % 14 === 5;
export const isAuctionDay = (day: number): boolean => day % 7 === 4 || day % 7 === 6;
/** Qadir brings his jackets on Tuesdays and Fridays, after his lunch and before their tea. */
export const isJacketDay = (day: number): boolean => day % 7 === 2 || day % 7 === 5;

export const HOURS = { open: [540, 1140], charity: [1080, 1320], auction: [900, 1200], jackets: [800, 910], jog: [330, 480] } as const;
export type Hours = keyof typeof HOURS;
export const during = (minute: number, id: Hours): boolean => minute >= HOURS[id][0] && minute < HOURS[id][1];

/** The next day, today included, on which something happens. */
export function nextDay(day: number, happens: (day: number) => boolean): number {
  let next = day;
  while (!happens(next)) next++;
  return next;
}

// --- The gate ---

/** Visits after which the barrier goes up before he brakes. */
export const KNOWN = 12;
export const WAVED = 4;
export const SIGNED = 2;
/** Sweat and bad breath together undo any jacket. */
const PUNGENT = 2;
const SURE = 0.5;

/** What a guard with thirty-one years of practice reads off his clothes, 0 to 3. */
const CLOTHES: Record<SimState['outfit'], number> = { casual: 0, hoodie: 0, kurta: 1, formal: 1, tracksuit: 2, linen: 2, suit: 3, evening: 3 };

export interface Reading { clean: boolean; clothes: number; wheels: number; bearing: number; face: number; score: number }
export type Verdict = 'known' | 'waved' | 'book' | 'refused';

/** Two and a half cars' worth of steel makes a man very easy to recognise. */
const wheelsWorth = (state: SimState): number => state.riding ? Math.min(3, Math.round(wheelsOf(state).model.status * (inCar(state) ? 0.6 : 0.4))) : 0;

export function read(state: SimState): Reading {
  const { owns, visits } = enclaveOf(state);
  const clean = hygienePenalty(state) < PUNGENT;
  const clothes = clean ? Math.min(3, CLOTHES[state.outfit] + (owns.shoes ? 0.5 : 0) + (owns.watch ? 0.5 : 0)) : 0;
  const wheels = wheelsWorth(state);
  const bearing = clean && presence(state) > SURE ? 1 : 0;
  const face = Math.min(3, Math.floor(visits / 4));
  return { clean, clothes, wheels, bearing, face, score: clothes + wheels + bearing + face };
}

export function verdict(state: SimState): Verdict {
  const { visits, club } = enclaveOf(state);
  if (club.member || visits >= KNOWN) return 'known';
  const { score } = read(state);
  return score >= WAVED ? 'waved' : score >= SIGNED ? 'book' : 'refused';
}

/** Anybody may be here today who has already been let in, or for whom the gate stands open anyway. */
export function mayEnter(state: SimState): WayIn | null {
  const { day, minuteOfDay } = state;
  const { pass, parcels } = enclaveOf(state);
  if (pass?.day === day) return pass.how;
  if (propertyOf(state).held.some(({ home }) => home === 'villa') || viewingToday(state, 'villa')) return 'known';
  // Yesterday's parcel still has an address on it.
  if (parcels.to) return 'parcel';
  if (isOpenDay(day) && during(minuteOfDay, 'open')) return 'open';
  if (isCharityDay(day) && during(minuteOfDay, 'charity')) return 'charity';
  const seen = verdict(state);
  return seen === 'known' ? 'known' : seen === 'waved' ? 'front' : null;
}

/** Lets him in for the rest of the day. The first time each day counts as a visit. */
export function admit(state: SimState, how: WayIn): SimState {
  const { visits, visitedOn, pass } = enclaveOf(state);
  if (pass?.day === state.day) return state;
  const again = visitedOn === state.day;
  return patchEnclave(state, { pass: { day: state.day, how }, visitedOn: state.day, visits: visits + Number(!again) });
}

/** In behind somebody else's car. Anybody may be absent-minded once. */
export const slipsBehind = (state: SimState): boolean => !everDid(state, 'tailed');

export const turnAway = (state: SimState): SimState => did(patchEnclave(state, { turned: enclaveOf(state).turned + 1 }), 'turned');

// --- Parcels, by the other gate ---

export const PARCELS = 3;
export const PARCEL_FEE = 30;
export const ADDRESSES = {
  one: 'Number 1. The gate that is not in brass.', orchids: 'Number 7. If it is damp, that is the orchids.', nine: 'Number 9. There is a net on the roof.',
  bakery: 'The bakery. They bake their own. This is a different bakery’s, for research.', gallery: 'The auction house. It is one spoon.',
  valerian: 'Valerian. Buttons. The insurance is higher than the buttons.', palmyra: 'The Palmyra. Water, for the water menu.', club: 'The club. Ink, for refusals.',
} as const;
export type AddressId = keyof typeof ADDRESSES;

export function parcelsLeft(state: SimState): number {
  const { day, done } = enclaveOf(state).parcels;
  return day === state.day ? PARCELS - done : PARCELS;
}

export function takeParcel(state: SimState): SimState {
  const left = parcelsLeft(state);
  if (!left) return state;
  const all = Object.keys(ADDRESSES);
  const to = all[(state.day * 3 + left * 5) % all.length];
  return admit(patchEnclave(state, { parcels: { day: state.day, done: PARCELS - left, to } }), 'parcel');
}

export function dropParcel(state: SimState): SimState {
  return patchEnclave(state, { parcels: { day: state.day, done: PARCELS - parcelsLeft(state) + 1, to: null } });
}
