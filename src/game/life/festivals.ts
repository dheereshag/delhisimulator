import * as z from 'zod';
import { festivalOn, nextFestival, yearOf, type Festival, type FestivalId } from '../calendar.ts';
import type { SimState } from '../types.ts';
import { applyEffects, type Effects } from './effects.ts';
import { FRIENDS, hearts, type FriendId } from './social.ts';
import { track } from './stats.ts';

const day = z.int().min(0);

const photograph = z.object({
  festival: z.string(),
  year: z.int().min(1),
  day,
  /** What he wrote on the back. */
  note: z.string(),
  /** Friends who are in the picture. */
  with: z.array(z.string()).default([]),
  /** Somebody kept a plate for him, and that is all he saw of it. */
  late: z.boolean().default(false),
});
export type Photograph = z.infer<typeof photograph>;

export const festivalsSchema = z.object({
  /** What he has done for each of them, by festival and year: `diwali:1`. */
  done: z.record(z.string(), z.array(z.string())).default({}),
  /** What he has bought or gathered and not used yet. */
  bag: z.record(z.string(), z.int().min(0)).default({}),
  /** The last floor he painted: a colour for every shape in the pattern. */
  floor: z.object({ day, pattern: z.int().min(0), colors: z.string() }).nullable().default(null),
  /** Holi, and how much of it stuck. */
  stained: z.object({ day, share: z.number().min(0).max(1) }).default({ day: 0, share: 0 }),
  album: z.array(photograph).default([]),
  /** Things worth keeping, by id. */
  keepsakes: z.array(z.string()).default([]),
  /** What the cart man has written down with his very bad pen. */
  tab: z.int().min(0).default(0),
  /** The last day on which the morning was announced. */
  greeted: day.default(0),
});
export type Festivals = z.infer<typeof festivalsSchema>;

export const initialFestivals = (): Festivals => festivalsSchema.parse({});

/** The street begins to change this many days before. */
export const AHEAD = 3;
/** A kept plate stays good for this long. */
export const KEPT = 3;

/** One festival in one year. */
export interface Occasion {
  id: FestivalId;
  festival: Festival;
  day: number;
  year: number;
  key: string;
  /** Days from the festival to today: negative before it, 0 on the day. */
  since: number;
}

function occasion(festival: Festival, when: number, today: number): Occasion {
  const year = yearOf(when);
  return { id: festival.id, festival, day: when, year, key: `${festival.id}:${year}`, since: today - when };
}

/** What the street is getting ready for, celebrating, or sweeping up after. */
export function occasionOn(today: number): Occasion | null {
  const now = festivalOn(today);
  if (now) return occasion(now, today, today);
  const { festival, day: when, inDays } = nextFestival(today);
  if (inDays <= AHEAD) return occasion(festival, when, today);
  const past = festivalOn(today - 1);
  return past ? occasion(past, today - 1, today) : null;
}

/** The final is today and has not been played, so nobody on the ground wants a game of anything else. */
export function cupAwaits(state: SimState): boolean {
  const today = occasionOn(state.day);
  return today?.id === 'league' && today.since === 0 && !doneFor(state, today.key).includes('final');
}

const festivalsOf = (state: SimState): Festivals => state.life.festivals;

export function patchFestivals(state: SimState, change: Partial<Festivals>): SimState {
  return { ...state, life: { ...state.life, festivals: { ...festivalsOf(state), ...change } } };
}

export const doneFor = (state: SimState, key: string): readonly string[] => festivalsOf(state).done[key] ?? [];

/** Notes a moment once, however often it is reported. */
export function finish(state: SimState, key: string, moment: string, effects: Effects = {}): SimState {
  const done = doneFor(state, key);
  if (done.includes(moment)) return state;
  return applyEffects(patchFestivals(state, { done: { ...festivalsOf(state).done, [key]: [...done, moment] } }), effects);
}

// --- What he carries ---

export const carries = (state: SimState, id: string): number => festivalsOf(state).bag[id] ?? 0;

export function pack(state: SimState, id: string, count: number): SimState {
  return patchFestivals(state, { bag: { ...festivalsOf(state).bag, [id]: Math.max(0, carries(state, id) + count) } });
}

export function keepsake(state: SimState, id: string): SimState {
  const { keepsakes } = festivalsOf(state);
  return keepsakes.includes(id) ? state : patchFestivals(state, { keepsakes: [...keepsakes, id] });
}

/** Buys something, or has it written down: nobody misses a festival over the price of a box. */
export function pay(state: SimState, price: number): SimState {
  if (state.balanceInr >= price) return applyEffects(state, { cash: -price });
  return patchFestivals(state, { tab: festivalsOf(state).tab + price });
}

export function settleTab(state: SimState): SimState {
  const { tab } = festivalsOf(state);
  return !tab || state.balanceInr < tab ? state : applyEffects(patchFestivals(state, { tab: 0 }), { cash: -tab, fun: 3 });
}

// --- What stays on him ---

/** Every wash takes some of it, and the ears keep theirs longest. */
const WASHED = [1, 0.6, 0.34, 0.14] as const;

/** How much of him is still pink, 0 to 1. */
export function stainOn({ day: today, life: { festivals: { stained } } }: SimState): number {
  return stained.share * (stained.day ? WASHED[today - stained.day] ?? 0 : 0);
}

// --- What stays with him ---

const pictured = (state: SimState, key: string): boolean => state.life.outings.festivals.includes(key);

/** The photograph at the end of a festival: for the album, the string on his wall and the counters. Once a year each. */
export function remember(state: SimState, { id, key, year, day: when }: Occasion, note: string, friends: readonly FriendId[] = [], late = false): SimState {
  if (pictured(state, key)) return state;
  const { outings } = state.life;
  const album = [...festivalsOf(state).album, { festival: id, year, day: when, note, with: [...friends], late }];
  const kept = { ...state, life: { ...state.life, outings: { ...outings, festivals: [...outings.festivals, key], postcards: [...outings.postcards, `festival-${key}`] } } };
  return track(late ? patchFestivals(kept, { album }) : track(patchFestivals(kept, { album }), 'festivals'), 'photos');
}

/** A festival he slept or worked through, for as long as somebody still has a plate of it. */
export function missed(state: SimState): Occasion | null {
  for (let ago = 1; ago <= KEPT; ago++) {
    const when = state.day - ago;
    const festival = when > 0 ? festivalOn(when) : null;
    if (!festival) continue;
    const then = occasion(festival, when, state.day);
    return pictured(state, then.key) ? null : then;
  }
  return null;
}

/** Whether there is anything to put in an album: the day itself has to have happened to him. */
export const took = (state: SimState, key: string, moments: readonly string[]): number => doneFor(state, key).filter(id => moments.includes(id)).length;

// --- The calendar ---

/** People tell him their birthday once they like him, and family has always told him. */
export const tellsBirthday = (state: SimState, id: FriendId): boolean => id === 'mom' || id === 'guddi' || hearts(state, id) >= 1;

export const nameOf = (id: string): string => FRIENDS[id as FriendId] ?? id;
