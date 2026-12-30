import { seasonOf } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { rainStrength, wetness } from '../../weather.ts';
import { weekday } from '../../calendar.ts';
import { uncovered } from '../flights/fares.ts';
import { tripOf } from '../journey.ts';
import { hasPassport } from '../papers.ts';
import type { SkillId } from '../skills.ts';
import type { SpotId } from '../stories/spots.ts';
import type { ActId, SetId } from './script.ts';

export interface Kind {
  name: string;
  /** One line about what will happen. */
  about: string;
  icon: string;
  act: ActId | null;
  hint?: string;
  set: SetId;
  /** Where they meet, and how it is written into his plans. */
  at: SpotId;
  hours: readonly number[];
  minutes: number;
  cash: number;
  hp?: number;
  fun: number;
  xp?: Partial<Record<SkillId, number>>;
  /** They spend it far from the city, and from the air of the city. */
  away?: true;
  /** Evenings out they need behind them before this one is a good idea. */
  after?: number;
  days?: readonly string[];
  when?: (state: SimState, day: number, minute: number) => string | null;
}

const dry = (_state: SimState, day: number, minute: number): string | null => wetness(day, minute) > 0.15 ? 'Rain is forecast' : null;
const wet = (_state: SimState, day: number, minute: number): string | null => ['dry'].includes(rainStrength(wetness(day, minute))) ? 'Needs rain' : null;

function abroad(state: SimState, day: number): string | null {
  if (!hasPassport(state)) return 'You need a passport';
  if (tripOf(state)) return 'You have another ticket in your pocket';
  return uncovered(state, day, 4).length ? 'You need four days of leave from the office' : null;
}

export const KINDS = {
  coffee: {
    name: 'Tea, sitting down', about: 'Two cups, one bench, and nowhere to hide', icon: 'dt-cups', act: null, set: 'stall', at: 'stall',
    hours: [8, 17, 19], minutes: 50, cash: -40, fun: 10,
  },
  ride: {
    name: 'A slow ride', about: 'She sits behind you with two paper cups. Do not spill them', icon: 'garage', act: 'ride', set: 'road', at: 'market',
    hours: [7, 17, 20], minutes: 70, cash: -60, fun: 16, xp: { riding: 14 }, when: dry,
  },
  puri: {
    name: 'Water puffs', about: 'Pass her the right one before it breaks', icon: 'tr-puffs', act: 'puri', set: 'puri', at: 'stalls',
    hours: [13, 18, 20], minutes: 60, cash: -120, hp: 4, fun: 16, xp: { charm: 6 },
  },
  books: {
    name: 'Second-hand books', about: 'Find the book she is trying to remember', icon: 'study', act: 'shelf', set: 'books', at: 'bazaar',
    hours: [11, 16], minutes: 80, cash: -150, fun: 14, xp: { smarts: 14 },
  },
  cook: {
    name: 'Dinner at yours', about: 'Two pans, one of you, and a smoke alarm next door', icon: 'dal_rice', act: 'stoves', set: 'kitchen', at: 'lane',
    hours: [19, 20], minutes: 110, cash: -180, hp: 10, fun: 16, xp: { cooking: 20 }, after: 2,
  },
  kites: {
    name: 'Kites on the roof', about: 'She flies. You hold the reel, which is the difficult part', icon: 'dt-kite', act: 'kite', set: 'roof', at: 'lane',
    hours: [16, 17], minutes: 80, cash: -80, fun: 18, xp: { charm: 6 }, when: dry,
  },
  rain: {
    name: 'A walk in the rain', about: 'One umbrella. The wind has opinions', icon: 'dt-umbrella', act: 'umbrella', set: 'rain', at: 'busStop',
    hours: [9, 14, 16, 18, 20], minutes: 60, cash: -30, fun: 18, when: wet,
  },
  garden: {
    name: 'The garden at dusk', about: 'Flat stones, a pond, and nothing to say for a while', icon: 'dt-stones', act: 'stones', set: 'garden', at: 'pond',
    hours: [17, 18], minutes: 70, cash: -30, hp: 3, fun: 14, when: dry,
  },
  museum: {
    name: 'The museum', about: 'Stand like the statue. Do not let the guard see', icon: 'dt-statue', act: 'statues', set: 'museum', at: 'gate',
    hours: [11, 14], minutes: 130, cash: -140, fun: 16, xp: { smarts: 10 },
  },
  film: {
    name: 'A film under the sky', about: 'A bed sheet, a projector, and somebody’s uncle in the front row', icon: 'dt-film', act: null, set: 'screen', at: 'lawn',
    hours: [20], minutes: 120, cash: -100, fun: 16, days: ['Fri', 'Sat'], when: dry,
  },
  walk: {
    name: 'A walk with a camera', about: 'One photograph of the two of you with both your eyes open', icon: 'camera', act: 'photo', set: 'street', at: 'arch',
    hours: [7, 17], minutes: 80, cash: -40, fun: 14, xp: { charm: 6 }, when: dry,
  },
  party: {
    name: 'Somebody’s wedding', about: 'Her friend is getting married. There will be a drum', icon: 'fest-drum', act: 'dance', set: 'tent', at: 'gardenGate',
    hours: [20], minutes: 170, cash: -500, hp: 6, fun: 24, xp: { charm: 12, fitness: 6 }, after: 2, days: ['Sat', 'Sun'],
  },
  village: {
    name: 'A day in Yellowfield', about: 'A bus, a string bed in a field, and all the stars at once', icon: 'dt-stars', act: 'stars', set: 'field', at: 'busStop',
    hours: [10], minutes: 720, cash: -260, hp: 12, fun: 28, away: true, after: 4, days: ['Sun'],
    when: (state, day, minute) => dry(state, day, minute) ?? (seasonOf(day).id === 'smog' ? 'No stars in the smog season' : null),
  },
  abroad: {
    name: 'Four days in Singapore', about: 'Two passports, two backpacks, one photograph on a bridge', icon: 'papers-passport', act: 'photo', set: 'bridge', at: 'gate',
    hours: [9], minutes: 4 * 1440 - 600, cash: -46000, hp: 20, fun: 40, away: true, after: 7,
    when: abroad,
  },
} as const satisfies Record<string, Kind>;

export type KindId = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as KindId[];
export const kindOf = (id: string): Kind => KINDS[id as KindId];

/** Why this cannot be arranged for then, or null. */
export function cannot(state: SimState, id: KindId, day: number, minute: number): string | null {
  const kind = kindOf(id);
  if (day === state.day && minute < state.minuteOfDay + 45) return 'Too soon to get there';
  if (kind.days && !kind.days.includes(weekday(day))) return 'Only on ' + kind.days.join(' and ');
  if (state.balanceInr < -kind.cash) return 'You cannot pay your half';
  return kind.when?.(state, day, minute) ?? null;
}

export interface Slot { day: number; minute: number }
/** The next times it could happen, soonest first. */
export function slots(state: SimState, id: KindId, days = 8, most = 4): Slot[] {
  const found: Slot[] = [];
  for (let day = state.day; day < state.day + days && found.length < most; day++) {
    for (const hour of kindOf(id).hours) if (found.length < most && !cannot(state, id, day, hour * 60)) found.push({ day, minute: hour * 60 });
  }
  return found;
}

/** The first reason that would go away by waiting or saving, when there is no time at all. */
export const reason = (state: SimState, id: KindId): string => cannot(state, id, state.day + 1, kindOf(id).hours[0] * 60) ?? 'Not this week';
