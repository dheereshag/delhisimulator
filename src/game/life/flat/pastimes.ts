import { MEALS } from '../../config.ts';
import { seasonOf } from '../../calendar.ts';
import { advanceMinutes, hasPower, healthLimit } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, temperatureAt, wetness } from '../../weather.ts';
import { eat } from '../body.ts';
import { applyEffects } from '../effects.ts';
import { bought, owns, type Flat } from '../flat.ts';
import { patchLife } from '../index.ts';
import { stat } from '../stats.ts';

const patch = (state: SimState, change: Partial<Flat>): SimState => patchLife(state, 'flat', change);
const minuteNow = ({ day, minuteOfDay }: SimState): number => (day - 1) * 1440 + minuteOfDay;

// --- The plant ---

/** Waterings until the next piece of wall. Four weeks and it has gone round the window. */
const GROWTH = [0, 2, 5, 9, 14, 20, 27] as const;
export const PLANT_STAGES = GROWTH.length;
const DROOPS = 4;

export const plantStage = ({ life: { flat: { plant } } }: SimState): number => GROWTH.filter(sips => plant.sips >= sips).length - 1;
/** It forgives everything, but it will let him know. */
export const drooping = ({ day, life: { flat: { plant } } }: SimState): boolean => plant.on > 0 && day - plant.on >= DROOPS;
export const thirsty = ({ day, life: { flat: { plant } } }: SimState): boolean => plant.on < day;

export function waterPlant(state: SimState): SimState {
  if (!owns(state, 'plant') || !thirsty(state)) return state;
  return applyEffects(patch(state, { plant: { sips: state.life.flat.plant.sips + 1, on: state.day } }), { fun: 2 });
}

// --- Dust and dishes ---

const MOST_DUST = 4;
/** Delhi, as it comes in under the door. 0 to 4. */
export const dust = ({ day, life: { flat } }: SimState): number => Math.min(MOST_DUST, day - Math.max(flat.sweptOn, 0));

const FINDS = ['', 'coin', '', 'button', 'coin', '', 'bead', 'coin', 'ticket', ''] as const;
export type Find = typeof FINDS[number];

/** What was under the bed. */
export const findOf = (day: number): Find => FINDS[Math.floor(dayRoll(day, 82) * FINDS.length)];

export function sweep(state: SimState): SimState {
  const amount = dust(state);
  if (!amount || !owns(state, 'broom')) return state;
  const cash = findOf(state.day) === 'coin' ? 1 + Math.floor(dayRoll(state.day, 83) * 3) * 2 : 0;
  return applyEffects(patch(advanceMinutes(state, 5), { sweptOn: state.day }), { fun: 1 + amount, cash });
}

const PILE = 3;
/** Plates by the bucket since he last washed them. */
export const dishes = (state: SimState): number => Math.max(0, Math.min(PILE, stat(state, 'meals') - state.life.flat.washed));
export const washUp = (state: SimState): SimState => applyEffects(patch(advanceMinutes(state, 5), { washed: stat(state, 'meals') }), { fun: 2 });

/** Laundry day comes round every third day, at eight. */
const [LAUNDRY_EVERY, LAUNDRY_AT] = [3, 8 * 60];
/** Hours in warm, still, dry air until a shirt can be worn again. */
const DRY_AFTER = 5;

/** The shirt in the window: is it still dripping? In the monsoon the answer is mostly yes. */
export function shirtWet({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>): boolean {
  const now = day * 24 + minuteOfDay / 60;
  let washed = (day - day % LAUNDRY_EVERY) * 24 + LAUNDRY_AT / 60;
  if (washed > now) washed -= LAUNDRY_EVERY * 24;
  let dried = 0;
  // Before the first day there was no weather.
  for (let hour = Math.max(24, washed); hour < now && dried < DRY_AFTER; hour++) {
    const [on, minute] = [Math.floor(hour / 24), (hour % 24) * 60];
    dried += (Math.max(4, temperatureAt(on, minute)) / 30) ** 2 * (1 - wetness(on, minute));
  }
  return dried < DRY_AFTER;
}

// --- Small comforts ---

export const combed = ({ day, life }: SimState): boolean => life.flat.combedOn === day;
export const comb = (state: SimState): SimState => combed(state) ? state : applyEffects(patch(advanceMinutes(state, 2), { combedOn: state.day }), { fun: 2, xp: { charm: 4 } });

/** Twenty minutes of nothing, properly done. Counts once a day. */
export function sitDown(state: SimState): SimState {
  const first = state.life.flat.satOn !== state.day;
  return applyEffects(patch(advanceMinutes(state, 20), { satOn: state.day }), first ? { fun: 6, energy: 5 } : { fun: 1 });
}

const KETTLE = { every: 180, minutes: 2 } as const;
export const kettleReady = (state: SimState): boolean => owns(state, 'kettle') && minuteNow(state) - state.life.flat.kettleAt >= KETTLE.every;

export function boilKettle(state: SimState): SimState {
  if (!kettleReady(state) || !hasPower(state)) return state;
  return applyEffects(patch(eat(advanceMinutes(state, KETTLE.minutes), 'tea'), { kettleAt: minuteNow(state) }), { hp: MEALS.tea.hp, energy: 3, fun: 2 });
}

// --- The fridge ---

const SHELVES = 3;
const KEEPS = 3;
export type Leftover = Flat['leftovers'][number];

export const spoiled = ({ day }: SimState, plate: Leftover): boolean => day - plate.day > KEEPS;
export const leftovers = ({ life }: SimState): Leftover[] => life.flat.leftovers;

/** Whoever cooks for one in a proper pot has cooked for two. */
export function keepSome(state: SimState, dish: string): SimState {
  if (dish !== 'dal_rice' || !owns(state, 'fridge')) return state;
  return patch(state, { leftovers: [...state.life.flat.leftovers, { dish, day: state.day }].slice(-SHELVES) });
}

export const PLATE = { minutes: 5, hp: 18 } as const;

export function eatLeftovers(state: SimState): SimState {
  const [plate, ...rest] = state.life.flat.leftovers;
  if (!plate) return state;
  if (spoiled(state, plate)) return patch(state, { leftovers: rest });
  const later = eat(advanceMinutes(state, PLATE.minutes), 'dal_rice');
  return patch({ ...later, health: Math.max(later.health, Math.min(healthLimit(later), later.health + PLATE.hp)) }, { leftovers: rest });
}

/** In summer a bottle of cold water is a small holiday. */
export function coldWater(state: SimState): SimState {
  if (state.life.flat.coldOn === state.day) return state;
  const hot = ['summer', 'monsoon'].includes(seasonOf(state.day).id);
  return applyEffects(patch(state, { coldOn: state.day }), hot ? { energy: 8, fun: 3 } : { energy: 2 });
}

// --- Books and television ---

export const readToday = ({ day, life }: SimState): boolean => life.flat.readOn === day;

/** The first reading of a page teaches something, one page a day. Reading it again is only nice. */
export function readPage(state: SimState, page: string): SimState {
  const { pages } = state.life.flat;
  const fresh = !pages.includes(page) && !readToday(state) && bought(state, 'bookshelf');
  const later = advanceMinutes(state, 10);
  return fresh ? applyEffects(patch(later, { pages: [...pages, page], readOn: state.day }), { fun: 3, xp: { smarts: 9 } }) : later;
}

const watchedToday = ({ day, life: { flat: { watched } } }: SimState): string[] => watched.day === day ? watched.channels : [];
export const seen = (state: SimState, channel: string): boolean => watchedToday(state).includes(channel);
/** After three programmes it is only light in a box. */
const ENOUGH_TV = 3;

export function watch(state: SimState, channel: string): SimState {
  const channels = watchedToday(state);
  const fun = channels.includes(channel) ? 0 : channels.length < ENOUGH_TV ? 4 : 0;
  return applyEffects(patch(advanceMinutes(state, 10), { watched: { day: state.day, channels: [...new Set([...channels, channel])] } }), { fun });
}
