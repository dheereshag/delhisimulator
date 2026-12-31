import type { SimState } from '../../types.ts';
import { patchLife } from '../index.ts';
import { HOMES, type HomeId, type MarketId } from './homes.ts';
import { LISTINGS, type Listing } from './listings.ts';
import type { Deal, Held, Property } from './slice.ts';

export const propertyOf = (state: SimState): Property => state.life.property;
export const patchProperty = (state: SimState, change: Partial<Property>): SimState => patchLife(state, 'property', change);

export const heldOf = (state: SimState, home: string): Held | null => propertyOf(state).held.find(one => one.home === home) ?? null;

/** The number on the door of the one he has. */
export const addressOf = (state: SimState, home: HomeId): string => LISTINGS.find(({ id }) => id === heldOf(state, home)?.listing)?.address ?? HOMES[home].address;

export function patchHeld(state: SimState, home: MarketId, change: Partial<Held>): SimState {
  return patchProperty(state, { held: propertyOf(state).held.map(one => one.home === home ? { ...one, ...change } : one) });
}

export function patchDeal(state: SimState, change: Partial<Deal>): SimState {
  const { deal } = propertyOf(state);
  return deal ? patchProperty(state, { deal: { ...deal, ...change } }) : state;
}

/** The one that Bittu shows him today, if he has rung him about it. */
export function meetingAt({ day, life: { property: { did } } }: SimState): Listing | null {
  return LISTINGS.find(({ id }) => did['meet:' + id] === day) ?? null;
}
export const viewingToday = (state: SimState, home: MarketId): boolean => meetingAt(state)?.home === home || propertyOf(state).deal?.home === home;

/** Things that happen once, or once a day. */
export const once = (state: SimState, id: string): boolean => id in propertyOf(state).did;
export const today = (state: SimState, id: string): boolean => propertyOf(state).did[id] === state.day;
export const note = (state: SimState, id: string): SimState => patchProperty(state, { did: { ...propertyOf(state).did, [id]: state.day } });
export function forget(state: SimState, id: string): SimState {
  const { [id]: _, ...did } = propertyOf(state).did;
  return patchProperty(state, { did });
}
