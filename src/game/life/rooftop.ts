import { seasonOf } from '../calendar.ts';
import { advanceMinutes, daylight, minutesUntil } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { skyAt } from '../weather.ts';
import { rest } from './body.ts';
import { applyEffects, type Effects } from './effects.ts';
import { patchLife } from './index.ts';
import { RACK, stockUp } from './kites.ts';
import { hearts } from './social.ts';
import { FIGURE_IDS, type FigureId } from './stars.ts';
import { track } from './stats.ts';
import type { Terrace } from './terrace.ts';

export const terraceOf = (state: SimState): Terrace => state.life.terrace;
export const patchTerrace = (state: SimState, change: Partial<Terrace>): SimState => patchLife(state, 'terrace', change);

/** The last tenant left a trunk with three good kites in it, and rent for two months. */
export const unlock = (state: SimState): SimState =>
  patchTerrace(stockUp(applyEffects(state, { friends: { aunty: 20 }, fun: 4 }), 'patang', RACK), { open: true });

// --- Washing ---

/** His own things, in the order they come out of the bucket. */
export const WASHING = ['shirt', 'jeans', 'kurta', 'towel'] as const;
export type Garment = typeof WASHING[number];
const EVERY = 3;
const DRY = 4;

/** Aunty’s machine is his every third day. */
const washDay = ({ day: today, life: { terrace } }: SimState): boolean => !terrace.washedOn || today >= terrace.washedOn + EVERY;

export function bucket(state: SimState): Garment[] {
  const { hung, folded } = terraceOf(state);
  return washDay(state) ? WASHING.filter(piece => !hung.includes(piece) && !folded.includes(piece)) : [];
}

export const isDry = (state: SimState): boolean => terraceOf(state).wet <= DRY;

/** A wet piece makes the whole line wetter, but only as much as its share. */
export function hangUp(state: SimState): SimState {
  const [piece] = bucket(state);
  if (!piece) return state;
  const { hung, wet } = terraceOf(state);
  return patchTerrace(advanceMinutes(state, 1), { hung: [...hung, piece], wet: (wet * hung.length + 100) / (hung.length + 1) });
}

/** Points of water lost in a minute. Sun and wind do the work, and winter takes its time. */
export function dryingRate(today: number, minuteOfDay: number): number {
  const { rain, sun, fog, wind } = skyAt(today, minuteOfDay);
  if (rain > 0.08) return -7 * rain;
  return (0.16 + 0.5 * sun * daylight(minuteOfDay) + Math.min(0.24, Math.abs(wind) / 120)) * (1 - 0.7 * fog);
}

/** What the weather did to the line between two moments. */
export function dryFor(state: SimState, minutes: number): SimState {
  const { hung, wet } = terraceOf(state);
  if (!hung.length || minutes <= 0) return state;
  let water = wet;
  for (let ago = Math.min(minutes, 1440); ago > 0; ago--) {
    const at = (state.day * 1440 + state.minuteOfDay - ago);
    water = Math.max(0, Math.min(100, water - dryingRate(Math.floor(at / 1440), at % 1440)));
  }
  return water === wet ? state : patchTerrace(state, { wet: water });
}

const FRESH_FOR = 5 * 60;

/** Folds the piece nearest the end. The last one finishes the load, and clothes dried in the sun count as a bath. */
export function takeDown(state: SimState): SimState {
  const { hung, folded } = terraceOf(state);
  const piece = hung.at(-1);
  if (!piece || !isDry(state)) return state;
  const later = patchTerrace(advanceMinutes(state, 1), { hung: hung.slice(0, -1), folded: [...folded, piece] });
  if (hung.length > 1 || bucket(later).length) return later;
  const now = (state.day - 1) * 1440 + state.minuteOfDay;
  const fresh = { ...later, hygiene: { ...later.hygiene, cleanUntil: Math.max(later.hygiene.cleanUntil, now + FRESH_FOR) } };
  return patchTerrace(applyEffects(fresh, { fun: 8 }), { folded: [], wet: 0, washedOn: state.day });
}

const KIND = 4;

/** Rain on dry clothes. A landlady who likes him has already been up. */
export function auntyTakesIn(state: SimState): SimState {
  const { hung } = terraceOf(state);
  if (!hung.length || !isDry(state) || hearts(state, 'aunty') < KIND) return state;
  return patchTerrace(state, { hung: [], folded: [], wet: 0, washedOn: state.day });
}

// --- Plants ---

export const TINS = {
  marigold: { label: 'marigold', gives: { fun: 3, friends: { aunty: 12 } }, line: 'Half for me, half for Aunty’s little temple. She counts them.' },
  mint: { label: 'mint', gives: { hp: 4, fun: 3 }, line: 'Chutney. From my own farm of eleven inches.' },
  chilli: { label: 'chilli', gives: { groceries: 1 }, line: 'Free chillies. The vegetable man used to throw them in. Those were days.' },
  rose: { label: 'rose', gives: { fun: 6 }, line: 'One rose. I will put it in the bathroom mug and feel rich.' },
  tomato: { label: 'tomato', gives: { groceries: 1, hp: 2 }, line: 'At today’s rate this plant earns more than I do.' },
} as const satisfies Record<string, { label: string; gives: Effects; line: string }>;
export type TinId = keyof typeof TINS;
export const TIN_IDS = Object.keys(TINS) as TinId[];
const RIPE = 3;
const THIRST = 3;

export const tinOf = (state: SimState, id: TinId): { grown: number; wateredOn: number } => terraceOf(state).tins[id] ?? { grown: 0, wateredOn: 0 };
export const thirsty = (state: SimState, id: TinId): boolean => tinOf(state, id).wateredOn !== state.day;
export const ripe = (state: SimState, id: TinId): boolean => tinOf(state, id).grown === RIPE;

const setTin = (state: SimState, id: TinId, change: { grown: number; wateredOn: number }): SimState =>
  patchTerrace(state, { tins: { ...terraceOf(state).tins, [id]: change } });

/** One stage for every day it gets water, from a can or a cloud. */
export function waterTin(state: SimState, id: TinId): SimState {
  if (!thirsty(state, id)) return state;
  return setTin(state, id, { grown: Math.min(RIPE, tinOf(state, id).grown + 1), wateredOn: state.day });
}

export function pick(state: SimState, id: TinId): SimState {
  if (!ripe(state, id)) return state;
  return applyEffects(setTin(state, id, { ...tinOf(state, id), grown: 1 }), TINS[id].gives);
}

/** Rain waters everything. Three dry days cost a stage. */
export function tendByWeather(state: SimState, newDay: boolean): SimState {
  if (skyAt(state.day, state.minuteOfDay).rain > 0.3) return TIN_IDS.reduce(waterTin, state);
  if (!newDay) return state;
  return TIN_IDS.reduce((next, id) => {
    const { grown, wateredOn } = tinOf(next, id);
    return grown && state.day - wateredOn > THIRST ? setTin(next, id, { grown: grown - 1, wateredOn: state.day - 1 }) : next;
  }, state);
}

// --- Doing nothing, properly ---

const SIT_MOST = 14;

/** Looking at the city is good for him, up to a point. Returns the same state when he has had enough today. */
export function sitFor(state: SimState, fun: number): SimState {
  const { satOn, satFun } = terraceOf(state);
  const had = satOn === state.day ? satFun : 0;
  const more = Math.min(fun, SIT_MOST - had);
  if (more <= 0) return state;
  return patchTerrace(applyEffects(state, { fun: more }), { satOn: state.day, satFun: had + more });
}

export const knows = (state: SimState, id: FigureId): boolean => terraceOf(state).stars.includes(id);

/** A new figure a night. All of them together are worth an evening of silence. */
export function findStars(state: SimState, id: FigureId): SimState {
  if (knows(state, id)) return state;
  const stars = [...terraceOf(state).stars, id];
  const all = FIGURE_IDS.every(figure => stars.includes(figure));
  return patchTerrace(applyEffects(state, { fun: all ? 25 : 9, xp: { smarts: 8 } }), { stars, starsOn: state.day });
}

export type Neighbour = 'neha' | 'sharma' | 'pappu';

/** A word across the lane. Counts as company once a day. */
export function chat(state: SimState, who: Neighbour): SimState {
  const { talkedOn, talks } = terraceOf(state);
  if (talkedOn[who] === state.day) return state;
  const told = patchTerrace(state, { talkedOn: { ...talkedOn, [who]: state.day }, talks: { ...talks, [who]: (talks[who] ?? 0) + 1 } });
  return applyEffects(told, { fun: 4, stats: { chats: 1 }, friends: who === 'neha' ? { neha: 10 } : {} });
}

// --- Nights ---

export const SUNUP = 6 * 60;

/** Warm nights only, and nobody sleeps under a cloud twice. */
export function canSleepOut({ day: today, minuteOfDay }: SimState): string | null {
  const season = seasonOf(today).id;
  if (minuteOfDay < 1230 && minuteOfDay >= 270) return 'Too early to lie down in public.';
  if (season === 'winter' || season === 'smog') return 'In this cold? They would find me like a fish finger.';
  if (skyAt(today, minuteOfDay).rain > 0.05) return 'The bed is having a bath.';
  return null;
}

/** Shorter than a night indoors and worth more. The sun wakes him, not the phone. */
export function sleepOut(state: SimState): SimState {
  const minutes = minutesUntil(state.minuteOfDay, SUNUP);
  const rested = rest(advanceMinutes({ ...state, phase: 'sleeping' }, minutes), minutes);
  const woken = track({ ...rested, phase: 'exploring', alarmRinging: false, mood: 'happy' }, 'nights');
  return applyEffects(woken, { energy: 22, fun: 12 });
}

// --- The one in the shoebox ---

export const takeIn = (state: SimState): SimState => patchTerrace(advanceMinutes(state, 45), { guest: state.day });
export const recovered = (state: SimState): boolean => {
  const { guest } = terraceOf(state);
  return guest > 0 && state.day > guest;
};
export const letFly = (state: SimState): SimState => patchTerrace(applyEffects(state, { fun: 14, friends: { neha: 25 } }), { guest: 0 });
