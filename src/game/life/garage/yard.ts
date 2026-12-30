import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { garageOf, type Owned, worthOf } from '../garage.ts';
import { holding } from '../loans.ts';
import { modelOf, paintOf, type ModelId } from './catalogue.ts';
import { repairShare } from './faults.ts';
import { usedOne, type UsedOne } from './used.ts';

/** Every second Saturday, for two hours, for anybody with a number on a stick. */
export const YARD = { opens: 10 * 60, hammer: 11 * 60, closes: 13 * 60, deposit: 2000, feeShare: 0.03, transfer: 600, lots: 6 } as const;

export const isYardDay = (day: number): boolean => day % 14 === 13;
export const nextYardDay = (day: number): number => day + (13 - day % 14 + 14) % 14;

export interface Lot extends UsedOne {
  /** Set when it is his own: the key of the thing the bank took. */
  mine: string | null;
  /** Left behind by whoever had it before. */
  glovebox: string;
}

const GLOVEBOXES = [
  'A child’s drawing of this car with five people in it. All of them are smiling, including the car.',
  'Eleven parking slips from the same hospital. The last one is for ten minutes.',
  'A payment book. Two instalments left.',
  'One earring, a toffee, and a list that says: milk, bulb, call Papa.',
  'A learner’s sign, folded very carefully.',
  'A garland, dry as paper, from the day it was new.',
  'Sunglasses with one arm, and a cassette marked “for the hills”.',
];

const YARD_MODELS: readonly ModelId[] = ['button', 'milkman', 'lunchbox', 'sparrow18', 'duffel', 'mosquito', 'sparrow', 'colonel', 'kettle', 'banker'];

/** What stands behind the rope for one sale: strangers’ things, and his own if the bank has it. */
export function yardLots(state: SimState, day = nextYardDay(state.day)): Lot[] {
  const mine = garageOf(state).filter(({ key }) => holding(state, key) === 'seized').map(one => ownLot(state, one));
  const others = Array.from({ length: Math.max(0, YARD.lots - mine.length) }, (_, i) => strangeLot(day, i));
  return [...others.slice(0, 2), ...mine, ...others.slice(2)];
}

function strangeLot(day: number, i: number): Lot {
  const roll = (salt: number): number => dayRoll(day, 1400 + i * 60 + salt);
  const model = YARD_MODELS[Math.floor((roll(50) + i) / YARD.lots * YARD_MODELS.length) % YARD_MODELS.length];
  const one = usedOne(`yard:${day}:${i}`, model, roll);
  return { ...one, mine: null, glovebox: GLOVEBOXES[Math.floor(roll(51) * GLOVEBOXES.length)], price: Math.round(one.price * (1 - repairShare(one.faults)) / 100) * 100 };
}

function ownLot(state: SimState, one: Owned): Lot {
  const { key, model, paint, km, faults } = one;
  return { id: `mine:${key}`, model, paint, km: Math.round(km), faults, owners: 1, price: worthOf(state, one), verse: '', mine: key, glovebox: 'Your own sunglasses. The petrol receipt from the day before. Half a packet of mints.' };
}

// --- The sale ---

export type RivalId = 'mohinder' | 'firoz' | 'couple';
export interface Rival {
  name: string;
  /** Share of what the thing is worth at which he puts his hand down. */
  limit: number;
  /** What gives him away while he still wants it, and when he is one step from giving up. */
  eager: string;
  nearly: string;
  out: string;
}

export const RIVALS: Record<RivalId, Rival> = {
  mohinder: { name: 'Mohinder, buys by weight', limit: 0.62, eager: 'wipes his glasses', nearly: 'puts his glasses in his pocket', out: 'Too much for the iron in it.' },
  firoz: { name: 'Firoz from the used-car lot', limit: 0.74, eager: 'hums', nearly: 'has stopped humming', out: 'Let him have her. She was never going to rhyme with anything.' },
  couple: { name: 'The young couple', limit: 0.56, eager: 'whisper', nearly: 'are holding hands very tightly', out: 'She shakes her head. He puts the number down as if it were asleep.' },
};
const RIVAL_IDS = Object.keys(RIVALS) as RivalId[];
/** The young couple have been told that red ones are lucky. */
const RED_LIMIT = 0.88;

export interface Sale {
  lot: Lot;
  bid: number;
  step: number;
  leader: 'you' | RivalId | null;
  /** Rupees at which each of them stops. */
  limits: Record<RivalId, number>;
  /** 0, then once, twice, and gone. */
  going: number;
  /** How many times he has raised on the last word, which frightens people. */
  nerve: number;
  sold: boolean;
}

function isRed({ model, paint }: Lot): boolean {
  const n = parseInt(paintOf(model, paint).color.slice(1), 16);
  return (n >> 16) > 150 && ((n >> 8) & 255) < 110 && (n & 255) < 110;
}

export function openSale(lot: Lot, roll: (salt: number) => number): Sale {
  const limits = Object.fromEntries(RIVAL_IDS.map((id, i) => {
    const share = id === 'couple' && isRed(lot) ? RED_LIMIT : RIVALS[id].limit;
    return [id, Math.round(lot.price * (share + (roll(i) - 0.5) * 0.1))];
  })) as Record<RivalId, number>;
  const step = Math.max(100, Math.round(lot.price * 0.03 / 100) * 100);
  return { lot, bid: Math.round(lot.price * 0.35 / 100) * 100, step, leader: null, limits, going: 0, nerve: 0, sold: false };
}

/** His number goes up. On the last word it takes something out of everybody else. */
export function raise(sale: Sale): Sale {
  if (sale.sold || sale.leader === 'you') return sale;
  const late = sale.going >= 2;
  const share = late ? 0.95 : sale.going ? 1 : 1.015;
  const limits = Object.fromEntries(RIVAL_IDS.map(id => [id, Math.round(sale.limits[id] * share)])) as Record<RivalId, number>;
  return { ...sale, bid: nextBid(sale), leader: 'you', going: 0, limits, nerve: sale.nerve + Number(late) };
}

export const nextBid = ({ bid, step, leader }: Sale): number => leader ? bid + step : bid;

/** Those who would still go higher, keenest first. */
export const stillIn = (sale: Sale): RivalId[] =>
  RIVAL_IDS.filter(id => id !== sale.leader && sale.limits[id] >= nextBid(sale)).sort((a, b) => sale.limits[b] - sale.limits[a]);

export const isNearly = (sale: Sale, id: RivalId): boolean => sale.limits[id] >= sale.bid && sale.limits[id] < sale.bid + sale.step * 2;

/** One beat of the hammer. `roll` decides who is quickest and whether they wait to be asked again. */
export function beat(sale: Sale, roll: number): Sale {
  if (sale.sold) return sale;
  const keen = stillIn(sale);
  if (keen.length && roll > 0.3) return { ...sale, bid: nextBid(sale), leader: keen[Math.floor((roll - 0.3) / 0.7 * keen.length) % keen.length], going: 0 };
  const going = sale.going + 1;
  return going > 3 ? { ...sale, sold: true } : { ...sale, going };
}

/** Everything the winner pays before he may open the door. */
export const hammerTotal = (bid: number): number => bid + Math.round(bid * YARD.feeShare) + YARD.transfer;

export const lotTitle = ({ model, km }: Pick<Lot, 'model' | 'km'>): string => `${modelOf(model).name}, ${km.toLocaleString('en-US')} km`;
