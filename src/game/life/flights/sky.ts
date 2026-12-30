import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { flightsOf, patchFlights } from './state.ts';

interface Plane { name: string; line: string; often: number; from?: number; until?: number; sunday?: boolean }

/** What comes down over the fence. The rare ones have their hours. */
export const PLANES = {
  lite: { name: 'Garuda Lite, green tail', line: 'Mine. The one that charges for the window.', often: 6 },
  blue: { name: 'A blue one from the coast', line: 'It smells of fish, says the man next to me. He is a doctor. I believe him.', often: 5 },
  jumbo: { name: 'The big one with a hump', line: 'It does not fly. The ground gives up.', often: 2 },
  prop: { name: 'Two propellers from the hills', line: 'It comes in sideways, like a cousin at a wedding.', often: 3 },
  cargo: { name: 'A night plane without windows', line: 'Mangoes one way, telephones the other. Nobody waves at it. I did.', often: 4, from: 20, until: 5 },
  dawn: { name: 'The six o’clock from very far away', line: 'Eleven hours in a chair, and everybody on board is about to meet somebody.', often: 5, from: 5, until: 8 },
  team: { name: 'One with a cricket ball on its tail', line: 'Our team is in it, or its luggage. Forty children know which.', often: 1 },
  old: { name: 'The silver one from 1948', line: 'It flies on Sundays, and it takes its time. So did everybody on the fence.', often: 6, sunday: true },
} as const satisfies Record<string, Plane>;
export type PlaneId = keyof typeof PLANES;
export const PLANE_IDS = Object.keys(PLANES) as PlaneId[];

function flies(id: PlaneId, day: number, hour: number): boolean {
  const { from, until, sunday }: Plane = PLANES[id];
  if (sunday && (day % 7 !== 0 || hour < 8 || hour > 18)) return false;
  return from === undefined || until === undefined || (from < until ? hour >= from && hour < until : hour >= from || hour < until);
}

/** The next one to come down, for a number that is different every time. */
export function nextPlane(day: number, minute: number, turn: number): PlaneId {
  const about = PLANE_IDS.filter(id => flies(id, day, minute / 60));
  let left = dayRoll(day * 31 + turn, 771) * about.reduce((sum, id) => sum + PLANES[id].often, 0);
  return about.find(id => (left -= PLANES[id].often) < 0) ?? 'lite';
}

export const spotted = (state: SimState, id: PlaneId): boolean => flightsOf(state).spotted.includes(id);

/** Written into a school notebook. The last one is worth the evenings. */
export function spot(state: SimState, id: PlaneId): SimState {
  if (spotted(state, id)) return state;
  const list = [...flightsOf(state).spotted, id];
  return applyEffects(patchFlights(state, { spotted: list }), list.length === PLANE_IDS.length ? { fun: 20, xp: { smarts: 20 } } : { fun: 5, xp: { smarts: 3 } });
}

/** An evening on the bonnet of somebody else's car counts once a day. */
export const sat = (state: SimState): SimState =>
  flightsOf(state).spottedOn === state.day ? state : applyEffects(patchFlights(state, { spottedOn: state.day }), { fun: 6 });
