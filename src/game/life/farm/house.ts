import { rainOn } from '../../weather.ts';
import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { buyOnLoan, quotes, type Quote } from '../loans.ts';
import type { FriendId } from '../social.ts';
import { FRIENDS, hearts } from '../social.ts';
import { FARM_ASSET, farmOf, knownOf, mine, patchFarm, patchPart } from '../farm.ts';
import { PLOT_PRICE } from './plot.ts';

export interface Stage { id: string; name: string; price: number; days: number; brings: string; job: string; bricks?: boolean }

/** Built in this order, because a roof wants something to stand on. */
export const HOUSE_STAGES: readonly Stage[] = [
  { id: 'fence', name: 'Fence and gate', price: 8000, days: 2, brings: 'Cows look in, politely', job: 'Knock in the posts' },
  { id: 'pump', name: 'Well and solar pump', price: 18000, days: 3, brings: 'Water at the turn of a tap, and no bill for it', job: 'Guide the drill' },
  { id: 'room', name: 'One room', price: 35000, days: 6, brings: 'A bed of your own, sixteen kilometres from the nearest horn', job: 'Lay a row of bricks', bricks: true },
  { id: 'veranda', name: 'Kitchen and veranda', price: 16000, days: 4, brings: 'Somewhere to cook, and somewhere to be found', job: 'Pass the tiles up', bricks: true },
  { id: 'upstairs', name: 'Upper floor', price: 24000, days: 5, brings: 'A view as far as the river, and the stars', job: 'Catch the cement pans', bricks: true },
  { id: 'garden', name: 'Garden, cots and lights', price: 14000, days: 3, brings: 'Parties. Possibly a wedding', job: 'Find the dead bulb' },
];
export const TARPAULIN = 800;
/** Hired hands are quicker when he is one of them, up to a point. */
export const MOST_HELP = 2;

export const nextStage = (state: SimState): Stage | null => HOUSE_STAGES[farmOf(state).house.built] ?? null;

/** Why nothing can be ordered today, or null. */
export function cannotBuild(state: SimState): string | null {
  const { house } = farmOf(state);
  if (!mine(state)) return 'The land is not yours';
  if (house.work) return 'Suresh is still busy with the last thing';
  return nextStage(state) ? null : 'There is nothing left to build';
}

/** Bricks for the three stages that need them leave the kiln when the kiln feels like it. */
function begin(state: SimState): SimState {
  const { house } = farmOf(state);
  const { days, bricks = false } = HOUSE_STAGES[house.built];
  return patchPart(state, 'house', {
    work: { stage: house.built + 1, readyOn: state.day + days + Number(bricks), helped: 0, helpedOn: 0, late: bricks },
  });
}

export function order(state: SimState): SimState {
  const stage = nextStage(state);
  if (!stage || cannotBuild(state) || state.balanceInr < stage.price) return state;
  return begin(applyEffects(state, { cash: -stage.price }));
}

export const stageQuotes = (state: SimState): Quote[] => {
  const stage = nextStage(state);
  return stage ? quotes(state, 'home', stage.price) : [];
};

/** What the bank would take: the land, and everything on it once this stage stands. */
const secured = (state: SimState): number =>
  HOUSE_STAGES.slice(0, farmOf(state).house.built + 1).reduce((sum, { price }) => sum + price, PLOT_PRICE);

export function orderOnLoan(state: SimState, weeks: number): SimState {
  const stage = nextStage(state);
  if (!stage || cannotBuild(state)) return state;
  const signed = buyOnLoan(state, { kind: 'home', price: stage.price, weeks, label: `Farmhouse: ${stage.name.toLowerCase()}`, asset: FARM_ASSET, worth: secured(state) });
  return signed === state ? state : begin(signed);
}

export const canHelp = (state: SimState): boolean => {
  const { work } = farmOf(state).house;
  return !!work && work.helped < MOST_HELP && work.helpedOn !== state.day && work.readyOn > state.day + 1;
};

/** His own hands take a day off the bill of days. */
export function help(state: SimState): SimState {
  const { work } = farmOf(state).house;
  if (!work || !canHelp(state)) return state;
  return patchPart(state, 'house', { work: { ...work, helped: work.helped + 1, helpedOn: state.day, readyOn: work.readyOn - 1 } });
}

export const coverUp = (state: SimState): SimState =>
  farmOf(state).house.tarpaulin || state.balanceInr < TARPAULIN ? state : patchPart(applyEffects(state, { cash: -TARPAULIN }), 'house', { tarpaulin: true });

/** One day on the site. Rain costs a day unless somebody bought the blue sheet. */
export function buildOvernight(state: SimState): SimState {
  const { work, tarpaulin } = farmOf(state).house;
  if (!work) return state;
  if (rainOn(state.day - 1).length && !tarpaulin && work.readyOn > state.day) return patchPart(state, 'house', { work: { ...work, readyOn: work.readyOn + 1 } });
  return work.readyOn <= state.day ? patchPart(state, 'house', { work: null, built: work.stage }) : state;
}

// --- Living in it ---

/** Finished stages, whatever the bank says. */
export const has = (state: SimState, id: string): boolean => farmOf(state).house.built > HOUSE_STAGES.findIndex(stage => stage.id === id);

export const PARTY = { price: 900, from: 17 * 60, until: 22 * 60, rest: 6, minutes: 150 } as const;

/** Whoever likes him enough to sit in a bus for it. */
export const guests = (state: SimState): FriendId[] =>
  (Object.keys(FRIENDS) as FriendId[]).filter(id => hearts(state, id) >= 2).sort((a, b) => hearts(state, b) - hearts(state, a)).slice(0, 6);

/** Why there will be no party tonight, or null. */
export function noParty(state: SimState): string | null {
  const { partyOn } = farmOf(state).house;
  if (!has(state, 'veranda') || !mine(state)) return 'Guests need a veranda';
  if (partyOn && state.day - partyOn < PARTY.rest) return 'Everybody is still recovering from the last one';
  if (state.minuteOfDay < PARTY.from || state.minuteOfDay > PARTY.until) return 'Between 5 and 10 in the evening';
  return state.balanceInr < PARTY.price ? `Food for everybody costs ₹${PARTY.price}` : null;
}

export function party(state: SimState, dance: number): SimState {
  const friends = Object.fromEntries(guests(state).map(id => [id, 30]));
  const { parties } = farmOf(state).house;
  const paid = applyEffects(state, { cash: -PARTY.price, fun: Math.round(22 + 14 * dance), energy: -14, mood: 'happy', friends });
  return patchPart(paid, 'house', { partyOn: state.day, parties: parties + 1 });
}

/** Evenings of getting ready before it, and the hours in which it can begin. */
export const WEDDING = { ready: 3, from: 17 * 60, until: 22 * 60 } as const;
/** Salma has told him, and there is a garden with lights to do it in. */
export const weddingAsked = (state: SimState): boolean => knownOf(state, 'salma').chapter >= 4 && mine(state) && has(state, 'garden');

/** The name on the board, painted by somebody who is eight. */
export const nameHouse = (state: SimState, name: string): SimState => patchPart(state, 'house', { name: name.trim().slice(0, 18) });

export const repaint = (state: SimState, look: Partial<ReturnType<typeof farmOf>['house']['look']>): SimState =>
  patchFarm(state, { house: { ...farmOf(state).house, look: { ...farmOf(state).house.look, ...look } } });
