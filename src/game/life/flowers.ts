import { seasonOf } from '../calendar.ts';
import type { SimState } from '../types.ts';
import { affords, money } from './effects.ts';
import { FLOWERS, KINDS, type Flowers, type Kind, type Stem } from './flowers/state.ts';
import { patchLife } from './index.ts';
import { changeNeeds } from './needs.ts';

export * from './flowers/state.ts';

export const flowersOf = ({ life }: SimState): Flowers => life.flowers;
const patch = (state: SimState, change: Partial<Flowers>): SimState => patchLife(state, 'flowers', change);

// --- Plants ---

export interface Plant { id: string; kind: Kind }

/** More than this and the lower ones fall out. */
export const HANDFUL = 9;

export const inSeason = (kind: Kind, day: number): boolean => FLOWERS[kind].seasons.includes(seasonOf(day).id);

export function blooming(state: SimState, { id, kind }: Plant): boolean {
  const last = flowersOf(state).picked[id];
  return inSeason(kind, state.day) && (last === undefined || state.day - last >= FLOWERS[kind].regrows || state.day < last);
}

export const handsFull = (state: SimState): boolean => flowersOf(state).bunch.length >= HANDFUL;

export function pickFrom(state: SimState, { id, kind }: Plant): SimState {
  if (!blooming(state, { id, kind }) || handsFull(state)) return state;
  const { picked, bunch, known } = flowersOf(state);
  return patch(changeNeeds(state, { fun: known.includes(kind) ? 1 : 4 }), {
    picked: { ...picked, [id]: state.day }, bunch: [...bunch, { kind, day: state.day }], tied: false,
    known: known.includes(kind) ? known : [...known, kind],
  });
}

export const allowed = (state: SimState, owner: string): boolean => flowersOf(state).allowed.includes(owner);
export const allow = (state: SimState, owner: string): SimState => allowed(state, owner) ? state : patch(state, { allowed: [...flowersOf(state).allowed, owner] });

// --- What he carries ---

/** 0 fresh, 1 on its last day, 2 over. */
export function wilt({ kind, day }: Stem, today: number): 0 | 1 | 2 {
  const age = Math.max(0, today - day);
  return age > FLOWERS[kind].keeps ? 2 : age === FLOWERS[kind].keeps ? 1 : 0;
}

export const worthGiving = (state: SimState): Stem[] => flowersOf(state).bunch.filter(one => wilt(one, state.day) < 2);

/** The freshest of each kind that he could hand to somebody. */
export function choices(state: SimState): Stem[] {
  const best = new Map<Kind, Stem>();
  for (const one of worthGiving(state)) if (one.day >= (best.get(one.kind)?.day ?? 0)) best.set(one.kind, one);
  return [...best.values()];
}

export const throwAway = (state: SimState, all = false): SimState =>
  patch(state, { bunch: all ? [] : worthGiving(state), tied: all ? false : flowersOf(state).tied && worthGiving(state).length > 2 });

const BUNCH_STEMS = 3;
/** Enough for a string: three stems, and not all the same. */
export function mayTie(state: SimState): boolean {
  const fresh = worthGiving(state);
  return !flowersOf(state).tied && fresh.length >= BUNCH_STEMS && new Set(fresh.map(({ kind }) => kind)).size > 1;
}
export const tie = (state: SimState): SimState => mayTie(state) ? patch(state, { bunch: worthGiving(state), tied: true }) : state;

/** What the nursery ties together from whatever is out. */
export const NURSERY_INR = 80;
export function buyBunch(state: SimState): SimState {
  if (flowersOf(state).bunch.length || !affords(state, { cash: -NURSERY_INR })) return state;
  const kinds = KINDS.filter(kind => kind !== 'lantana' && inSeason(kind, state.day)).slice(0, 4);
  const bunch = [0, 1, 2, 3, 4].map(i => ({ kind: kinds[i % kinds.length], day: state.day }));
  return patch(money(state, -NURSERY_INR), { bunch, tied: true });
}

// --- The glass at home ---

/** Days that water adds. */
export const WATER_DAYS = 3;

export function glassWilt(state: SimState): 0 | 1 | 2 {
  const { glass, wateredOn } = flowersOf(state);
  if (!glass.length) return 0;
  const age = state.day - wateredOn;
  return age > WATER_DAYS ? 2 : age === WATER_DAYS ? 1 : 0;
}

/** Everything fit to look at goes into the glass, and what was in there goes out. */
export function putInWater(state: SimState): SimState {
  const glass = worthGiving(state).slice(0, 5);
  return glass.length ? patch(changeNeeds(state, { fun: 4 }), { glass, wateredOn: state.day, bunch: [], tied: false }) : state;
}

/** Takes them out again, as fresh as the water kept them. */
export function takeOut(state: SimState): SimState {
  const { glass, bunch } = flowersOf(state);
  if (glassWilt(state) === 2) return patch(state, { glass: [] });
  return patch(state, { glass: [], bunch: [...bunch, ...glass.map(({ kind }) => ({ kind, day: state.day }))].slice(-HANDFUL) });
}

// --- Given away ---

export const gaveToday = (state: SimState, who: string): boolean => flowersOf(state).given[who]?.day === state.day;

const FORGOTTEN = 8;
/** Somebody who gets one every day thinks less of it every day, until there has been a pause. */
const SHARE = [1, 0.6, 0.35, 0.2] as const;

export function novelty(state: SimState, who: string): number {
  const before = flowersOf(state).given[who];
  if (!before || state.day - before.day >= FORGOTTEN) return SHARE[0];
  return SHARE[Math.min(before.times, SHARE.length - 1)];
}

export function noteGiven(state: SimState, who: string): SimState {
  const { given } = flowersOf(state);
  const before = given[who];
  const times = before && state.day - before.day < FORGOTTEN ? before.times + 1 : 1;
  return patch(state, { given: { ...given, [who]: { day: state.day, times } } });
}

/** The freshest stem of a kind leaves his hand. */
export function part(state: SimState, kind: Kind): SimState {
  const { bunch } = flowersOf(state);
  const day = Math.max(...bunch.filter(one => one.kind === kind).map(one => one.day));
  const at = bunch.findIndex(one => one.kind === kind && one.day === day);
  return at < 0 ? state : patch(state, { bunch: bunch.filter((_, i) => i !== at), tied: false });
}

export const partWithAll = (state: SimState): SimState => patch(state, { bunch: [], tied: false });
