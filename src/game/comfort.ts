import { seasonOf, type SeasonId } from './calendar.ts';
import { rainedOn } from './hygiene.ts';
import { padding } from './life/body.ts';
import { money } from './life/effects.ts';
import { perk } from './life/flat.ts';
import { inCar } from './life/garage.ts';
import { patchLife } from './life/index.ts';
import { changeNeeds } from './life/needs.ts';
import { advanceMinutes, hasPower } from './simulation.ts';
import type { SimState } from './types.ts';
import { dayRoll, raining, temperatureAt, weatherOn, wetness } from './weather.ts';

const now = (state: SimState): number => (state.day - 1) * 1440 + state.minuteOfDay;

// --- What he can carry, wear and drink ---

export const GEAR = {
  umbrella: { label: 'Umbrella', price: 180, gives: 'dry on foot', blurb: 'Good for about four proper downpours.' },
  mask: { label: 'N95 mask', price: 60, gives: 'cleaner air', blurb: 'Two days of streets. Then it is a grey hanky.' },
  raincoat: { label: 'Raincoat', price: 450, gives: 'dry on the scooter', blurb: 'One size, fits nobody.' },
  blanket: { label: 'Winter quilt', price: 700, gives: 'warm nights', blurb: 'Nine kilos of cotton. You will not turn over.' },
  cap: { label: 'Cotton cap', price: 90, gives: 'less heat', blurb: 'Shade you can carry.' },
  lemonade: { label: 'Fresh lemonade', price: 20, gives: '+5 energy, cool for 2 hours', blurb: 'My blood has opinions again.' },
  kadha: { label: 'Aunty’s ginger brew', price: 20, gives: 'cures a cold', blurb: 'Ginger, basil, pepper and disapproval.' },
} as const;
export type GearId = keyof typeof GEAR;

/** Everyone needs an umbrella at the same moment, and Bablu has noticed. */
export function gearPrice(state: SimState, id: GearId): number {
  const { price } = GEAR[id];
  return (id === 'umbrella' || id === 'raincoat') && raining(state.day, state.minuteOfDay) ? Math.round(price * 1.4 / 10) * 10 : price;
}

export const hasCold = (state: SimState): boolean => {
  const { coldFrom, coldUntil } = state.life.comfort;
  return now(state) >= coldFrom && now(state) < coldUntil;
};

const SEASONAL: Record<SeasonId, readonly GearId[]> = {
  smog: ['blanket'], winter: ['blanket'], spring: ['cap'], summer: ['lemonade', 'cap'], monsoon: [],
};

/** What Bablu has on the barrow today. */
export const onSale = (day: number): GearId[] => ['umbrella', 'raincoat', 'mask', ...SEASONAL[seasonOf(day).id]];

/** Why he would not buy it now, or null when he can. */
export function gearProblem(state: SimState, id: GearId): string | null {
  const { comfort } = state.life;
  if (id === 'lemonade' && comfort.cooledUntil > now(state) + 30) return 'Still working';
  if ((id === 'raincoat' || id === 'blanket' || id === 'cap') && comfort[id]) return 'You have one';
  if ((id === 'umbrella' || id === 'mask') && comfort[id] > 60) return 'Yours is still good';
  if (id === 'kadha' && !hasCold(state)) return 'You are not ill';
  return state.balanceInr < gearPrice(state, id) ? 'Not enough cash' : null;
}

export function buyGear(state: SimState, id: GearId): SimState {
  if (gearProblem(state, id)) return state;
  const paid = money(state, -gearPrice(state, id));
  if (id === 'lemonade') return changeNeeds(patchLife(paid, 'comfort', { cooledUntil: now(state) + 120 }), { energy: 5, fun: 2 });
  if (id === 'kadha') return cureCold(paid);
  return patchLife(paid, 'comfort', { [id]: id === 'umbrella' || id === 'mask' ? 100 : true });
}

/** The chemist's tablets work on everything, so buying them is enough. */
export function tookMedicine(before: SimState, after: SimState): boolean {
  return before.day === after.day && before.stock.clinic.medicine! > after.stock.clinic.medicine!;
}

export function cureCold(state: SimState): SimState {
  return patchLife(state, 'comfort', { coldFrom: 0, coldUntil: 0 });
}

// --- Rain ---

const WET_PER_MINUTE = 4;
/** Share of the rain that still gets to him. */
const UMBRELLA_LEAK = 0.12;
const RAINCOAT_LEAK = 0.06;
export const DRENCHED = 60;

/** Under Delhi's own sky, or at most under somebody's awning. */
export const outdoors = (state: SimState): boolean => state.zone === 'street' && !state.life.comfort.away;

/** One hand for the umbrella and two for the handlebar do not add up. */
export function underUmbrella(state: SimState): boolean {
  return outdoors(state) && state.life.comfort.umbrella > 0 && !state.riding && !state.pushing;
}

export function rainReaching(state: SimState): number {
  const { covered, raincoat } = state.life.comfort;
  if (!outdoors(state) || covered) return 0;
  const leak = underUmbrella(state) ? UMBRELLA_LEAK : raincoat ? RAINCOAT_LEAK : 1;
  return wetness(state.day, state.minuteOfDay) * leak;
}

function drying(state: SimState): number {
  if (state.zone === 'room') return state.devices.fanOn && hasPower(state) ? 2.4 : 1.2;
  return outdoors(state) ? 0.7 : 1.2;
}

/** The moment he is wet through: yesterday's shower no longer counts, and tomorrow he may be sneezing. */
function drench(state: SimState): SimState {
  const hygiene = rainedOn(state);
  const chance = seasonOf(state.day).id === 'winter' ? 0.35 : 0.18;
  if (hasCold(state) || dayRoll(state.day, 40) > chance) return { ...state, hygiene };
  const from = now(state) + 10 * 60;
  return patchLife({ ...state, hygiene }, 'comfort', { coldFrom: from, coldUntil: from + 40 * 60 });
}

function getWet(state: SimState): SimState {
  const { comfort } = state.life;
  const rain = rainReaching(state);
  const soaked = Math.max(0, Math.min(100, comfort.soaked + (rain > 0.02 ? rain * WET_PER_MINUTE : -drying(state))));
  if (soaked === comfort.soaked) return state;
  const wet = patchLife(state, 'comfort', { soaked });
  return soaked >= DRENCHED && comfort.soaked < DRENCHED ? drench(wet) : wet;
}

// --- Air ---

const FILTER_LEAK = 0.4;
/** Windows up, and a filter that has never been changed. */
const CABIN_LEAK = 0.3;

export function wearsMask(state: SimState): boolean {
  const { mask, masked } = state.life.comfort;
  return mask > 0 && masked && outdoors(state);
}

/** What reaches his lungs of the air around him. */
export function breathed(state: SimState, aqi: number): number {
  if (state.riding && inCar(state)) return aqi * CABIN_LEAK;
  return wearsMask(state) ? aqi * FILTER_LEAK : aqi;
}

function wearOut(state: SimState): SimState {
  const { comfort } = state.life;
  const change: Partial<typeof comfort> = {};
  if (wearsMask(state)) change.mask = Math.max(0, comfort.mask - 100 / (12 * 60));
  const rain = comfort.covered ? 0 : wetness(state.day, state.minuteOfDay);
  if (rain > 0.15 && underUmbrella(state)) change.umbrella = Math.max(0, comfort.umbrella - rain * 0.28);
  return Object.keys(change).length ? patchLife(state, 'comfort', change) : state;
}

// --- Heat and cold ---

export const HOT = 38;
const HOT_ROOM = 33;
const CHILLY = 11;
/** What a minute on his feet costs in energy. */
const EFFORT = 0.062;

const share = (value: number): number => Math.max(0, Math.min(1, value));

/** Temperature of his room, with whatever is running in it. */
export function roomTemperature(state: SimState): number {
  const running = hasPower(state);
  const cooling = running ? perk(state, 'cooling') + (state.devices.fanOn ? 2 : 0) : 0;
  return temperatureAt(state.day, state.minuteOfDay) - 2 - cooling;
}

/** Extra tiredness from the temperature, as a share of the usual. */
export function strain(state: SimState): number {
  const { comfort } = state.life;
  if (state.zone === 'room') return state.phase === 'sleeping' ? 0 : 0.5 * share((roomTemperature(state) - HOT_ROOM) / 6);
  if (!outdoors(state)) return 0;
  const degrees = temperatureAt(state.day, state.minuteOfDay);
  const relief = (comfort.covered ? 0.5 : 1) * (comfort.cap ? 0.7 : 1) * (state.outfit === 'kurta' ? 0.8 : 1);
  const heat = now(state) < comfort.cooledUntil ? 0 : 0.9 * share((degrees - HOT + 2) / 6) * relief;
  const wrapped = (state.outfit === 'hoodie' ? 0.4 : 1) * (comfort.soaked > DRENCHED ? 1.5 : 1);
  const cold = comfort.warmed ? 0 : 0.5 * share((CHILLY - degrees) / 5) * wrapped;
  return Math.max(heat * (1 + 0.15 * padding(state)), cold * (1 - 0.3 * padding(state)));
}

/** Sleep lost to a cold or sticky night, in energy per minute out of the 0.2 a night gives. */
export function lostSleep(state: SimState): number {
  if (state.phase !== 'sleeping') return 0;
  const degrees = roomTemperature(state);
  const cold = state.life.comfort.blanket ? 0 : 0.06 * share((14 - degrees) / 6);
  return Math.max(cold, 0.06 * share((degrees - 29) / 5));
}

const COLD_COST = { energy: 0.02, fun: 0.006 } as const;

/** One minute of weather. Ordinary weather returns the state untouched. */
export function endure(state: SimState): SimState {
  const next = wearOut(getWet(state));
  const ill = hasCold(next);
  const energy = strain(next) * EFFORT + lostSleep(next) + (ill ? COLD_COST.energy : 0);
  return energy ? changeNeeds(next, { energy: -energy, fun: ill ? -COLD_COST.fun : 0 }) : next;
}

/** Sitting with the guard costs nothing but time. The first time each night is worth going there for. */
export function fireside(state: SimState): SimState {
  const evening = state.minuteOfDay < 12 * 60 ? state.day - 1 : state.day;
  const first = state.life.comfort.firesideDay !== evening;
  const rested = patchLife(advanceMinutes(state, 10), 'comfort', { soaked: 0, firesideDay: evening });
  return first ? changeNeeds(rested, { fun: 8, energy: 4 }) : rested;
}

// --- A word in the morning ---

export interface Notice { title: string; text: string; icon: string }

const smoggy = (day: number): boolean => weatherOn(day).aqi > 330;
/** The first morning of it. After that he can see it for himself. */
const smogArrives = (day: number): boolean => smoggy(day) && (day < 3 || !smoggy(day - 1));

/** Only days that change something he might do before leaving the house. */
export function morningNotice(state: SimState): Notice | null {
  const { kind, high, low, aqi } = weatherOn(state.day);
  const { umbrella, mask, blanket, raincoat } = state.life.comfort;
  const dry = umbrella > 0 || raincoat;
  if (hasCold(state)) return { title: 'You woke up with a cold', text: 'Medicine at the hospital, or aunty’s ginger brew in the Weather app.', icon: 'sneeze' };
  if (kind === 'storm') return { title: 'Cloudburst today', text: dry ? 'You own something waterproof. Smug weather.' : 'Umbrellas at Bablu’s barrow, before he sees the sky.', icon: 'storm' };
  if (kind === 'rain') return { title: 'Rain today', text: dry ? 'Roads are slippery. Brake early.' : 'Roads are slippery, and you are not waterproof.', icon: 'rain' };
  if (kind === 'dust') return { title: 'Dust storm by evening', text: 'Close your mouth when it comes.', icon: 'dust' };
  if (kind === 'fog') return { title: 'Dense fog until ten', text: 'Ride as if there is a bull just ahead. There is.', icon: 'fog' };
  if (high >= HOT) return { title: `${high}°C by afternoon`, text: 'The desert wind is up. It is really called the loo. Drink water.', icon: 'heat' };
  if (smogArrives(state.day) && state.day > 1) return { title: `Smog, air quality index ${aqi}`, text: mask > 0 ? 'Mask on. The sun is a rumour today.' : 'A mask is ₹60. Lungs are not sold separately.', icon: 'smog' };
  if (low <= 9 && !blanket) return { title: `${low}°C at night`, text: 'You slept like a folded chair. Bablu sells quilts.', icon: 'cold' };
  return null;
}
