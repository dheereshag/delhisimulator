import { SHOP_HOURS } from '../../config.ts';
import { isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import { teamHere } from '../cricket.ts';
import type { FriendId } from '../social.ts';
import { SPOTS, type SpotId } from './spots.ts';

type Clock = Pick<SimState, 'day' | 'minuteOfDay'>;

/** Somewhere in the city, or somewhere that has a drawing and a life of its own. */
export type Where = { at: SpotId } | { inside: Inside };
export type Inside = 'work' | 'cricket' | 'roof' | 'counter' | 'house' | 'round' | 'home' | 'away';

type Stay = readonly [from: number, to: number, at: SpotId];
interface Week { weekdays: readonly Stay[]; sunday: readonly Stay[]; wet: SpotId }

/** The six who come and go. By day they all sit at Skyline, and this is what they do instead of being tired. */
const WEEKS: Partial<Record<FriendId, Week>> = {
  priya: { weekdays: [[7.8, 9, 'gate'], [18.4, 19.4, 'metro'], [19.5, 21, 'stall'], [21.2, 23.4, 'lawn']], sunday: [[11, 14, 'tables'], [16, 20, 'lawn'], [20.2, 21, 'stall']], wet: 'stalls' },
  rohit: { weekdays: [[6.8, 8.8, 'field'], [18, 19.2, 'boundary'], [19.3, 22, 'stalls']], sunday: [[7, 8, 'field'], [19.2, 22, 'stalls']], wet: 'tables' },
  neha: { weekdays: [[7.4, 8.8, 'busStop'], [19.1, 22.2, 'tables']], sunday: [[10, 13, 'bazaar'], [13.4, 16.3, 'lawn'], [19.1, 21.5, 'tables']], wet: 'pavilion' },
  imran: { weekdays: [[7.2, 8.9, 'autos'], [19.2, 23.6, 'arch']], sunday: [[19.2, 22, 'park']], wet: 'stalls' },
  kavya: { weekdays: [[5.8, 8.7, 'viaduct'], [18.2, 19.7, 'pond'], [20, 21.8, 'bridge']], sunday: [[9.5, 17, 'prints'], [17.4, 19.5, 'gardenGate']], wet: 'viaduct' },
  boss: { weekdays: [[18.3, 20.6, 'plants']], sunday: [[7, 9.6, 'pond'], [16, 18.6, 'pavilion']], wet: 'pavilion' },
};
const COUNTERS: Partial<Record<FriendId, SpotId>> = { chai_tapri: 'stall', general_store: 'store', mobile_shop: 'repairs' };
const PLAYERS: readonly FriendId[] = ['rohit', 'imran'];

const WORK = { from: 9 * 60, to: 18 * 60 } as const;
const ROOF_HOURS = { from: 16.5 * 60, to: 18.9 * 60 } as const;
const GATE_HOURS = { from: 17 * 60, to: 19.5 * 60 } as const;
/** Rain that sends people under a roof. */
const WET = 0.12;

const within = (minute: number, { from, to }: { from: number; to: number }): boolean => minute >= from && minute < to;
const wet = ({ day, minuteOfDay }: Clock): boolean => skyAt(day, minuteOfDay).rain > WET;

/** Whether somebody is in a chair at Skyline and cannot come out. */
export const atWork = (id: FriendId, { day, minuteOfDay }: Clock): boolean => id in WEEKS && !isSunday(day) && within(minuteOfDay, WORK);
export const shopOpen = ({ minuteOfDay }: Clock): boolean => within(minuteOfDay, { from: SHOP_HOURS.open, to: SHOP_HOURS.close });
export const counterOf = (id: FriendId): SpotId | undefined => COUNTERS[id];

function comesAndGoes(id: FriendId, { weekdays, sunday, wet: shelter }: Week, clock: Clock): Where {
  const { day, minuteOfDay } = clock;
  if (PLAYERS.includes(id) && teamHere(clock)) return { inside: 'cricket' };
  if (atWork(id, clock)) return { inside: 'work' };
  if (id === 'neha' && within(minuteOfDay, ROOF_HOURS) && !wet(clock)) return { inside: 'roof' };
  const stay = (isSunday(day) ? sunday : weekdays).find(([from, to]) => within(minuteOfDay, { from: from * 60, to: to * 60 }));
  if (!stay) return { inside: 'home' };
  return { at: wet(clock) && !('roof' in SPOTS[stay[2]]) ? shelter : stay[2] };
}

/** Where somebody is at this minute when nobody has asked them to be anywhere else. */
export function whereIs(id: FriendId, clock: Clock): Where {
  const week = WEEKS[id];
  if (week) return comesAndGoes(id, week, clock);
  if (id === 'uncle') return { inside: 'round' };
  if (id === 'aunty') return within(clock.minuteOfDay, GATE_HOURS) && !wet(clock) ? { at: 'lane' } : { inside: 'house' };
  if (id === 'mom' || id === 'guddi') return { inside: 'away' };
  return { inside: shopOpen(clock) ? 'counter' : 'home' };
}

const INSIDE: Record<Inside, string> = {
  work: 'At Skyline until 6 PM', cricket: 'Playing at the cricket ground', roof: 'On the roof across the lane, with a kite', counter: 'Behind the counter',
  house: 'At home, in the passage', round: 'Walking up and down the market road', home: 'At home for now', away: 'At home, far away',
};
const START = 5 * 60;

/** For the phone: where they are now, or when they will next be out. */
export function saysWhere(id: FriendId, clock: Clock): string {
  const where = whereIs(id, clock);
  if ('at' in where) return `At ${SPOTS[where.at].name}`;
  if (where.inside !== 'home') return INSIDE[where.inside];
  for (let minute = Math.max(START, Math.ceil(clock.minuteOfDay / 10) * 10); minute < 1440; minute += 10) {
    const next = whereIs(id, { ...clock, minuteOfDay: minute });
    if ('at' in next) return `Home for now. Later at ${SPOTS[next.at].name}`;
  }
  return INSIDE.home;
}
