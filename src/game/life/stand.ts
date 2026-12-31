import { SCOOTER_START } from '../places.ts';
import type { SimState } from '../types.ts';
import { currentOwned, garageOf, inCar } from './garage.ts';

type Point = Readonly<{ x: number; y: number }>;

/** A painted rectangle on the footpath by the mouth of the lane. Everybody in Lane No. 9 keeps theirs here. */
export const STAND = { x: 162, y: 308, w: 62, h: 27 } as const;
/** The places left free for him, the usual one first. */
export const BAYS: readonly Point[] = [SCOOTER_START, { x: SCOOTER_START.x + 18, y: SCOOTER_START.y }];
/** As near as this, F is enough and he does not have to aim. */
const REACH = 76;
/** Facing the road, so that in the morning he only has to go. */
export const FACING_ROAD = Math.PI / 2;

const taken = (state: SimState, bay: Point): boolean => {
  const { key } = currentOwned(state);
  return garageOf(state).some(one => one.key !== key && Math.hypot(one.at.x - bay.x, one.at.y - bay.y) < 14);
};

/** The bay that is waiting for whatever he is on, when he is close enough to it. A car is not a two-wheeler. */
export function bayFor(state: SimState, { x, y }: Point): Point | null {
  if (inCar(state) || Math.hypot(x - SCOOTER_START.x, y - SCOOTER_START.y) > REACH) return null;
  return BAYS.find(bay => !taken(state, bay)) ?? null;
}
