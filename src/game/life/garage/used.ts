import { dayRoll } from '../../weather.ts';
import { exShowroom, TRICKS, type Line } from './sheet.ts';
import { faultOf, LOOKS, pickFaults, type FaultId, type LookId } from './faults.ts';
import { modelOf, type ModelId } from './catalogue.ts';

/** Something that has been somebody else’s. */
export interface UsedOne {
  id: string;
  model: ModelId;
  paint: number;
  km: number;
  owners: number;
  faults: FaultId[];
  /** Asked on the lot, or what it is truly worth at the yard. */
  price: number;
  /** What the poet says about it. */
  verse: string;
}

const VERSES = [
  'Two owners before you. Both wept. One from love, one from the gearbox.',
  'She has seen rain, sir. She has not let it in. Not all of it.',
  'Everything here is a letter from one stranger to another. This one has some spelling mistakes.',
  'The clock shows small numbers. It is a modest machine.',
  'I have sold a hundred of these and lied about ninety. This is the other ten.',
  'Listen to that engine. You will be hearing it for years, and so will the lane.',
];

/** Always one small hatchback, because that is what somebody with a salary slip can carry. */
const LOT: readonly (readonly ModelId[])[] = [['sparrow18'], ['colonel', 'mosquito', 'duffel', 'milkman'], ['banker', 'sparrow18', 'tiptoe', 'sparrow18']];

/** What stands on the lot this week. */
export function lotStock(day: number): UsedOne[] {
  const week = Math.floor((day - 1) / 7);
  return LOT.map((choice, i) => {
    const roll = (salt: number): number => dayRoll(week + 3, 700 + i * 50 + salt);
    return usedOne(`lot:${week}:${i}`, choice[Math.floor(roll(40) * choice.length)], roll);
  });
}

/** Share of the price when new that is left after a few owners. */
const KEPT = [0.62, 0.8] as const;

export function usedOne(id: string, model: ModelId, roll: (salt: number) => number): UsedOne {
  const faults = pickFaults(roll, 1 + Math.floor(roll(41) * 3));
  const [low, high] = KEPT;
  const price = Math.round(exShowroom(model) * (low + (high - low) * roll(42)) / 500) * 500;
  return {
    id, model, faults, price, paint: Math.floor(roll(43) * modelOf(model).paints.length), km: Math.round(18 + roll(44) * 90) * 1000,
    owners: 1 + Math.floor(roll(45) * 3), verse: VERSES[Math.floor(roll(46) * VERSES.length)],
  };
}

/** Before he shuts the bonnet and offers tea. */
export const LOOKS_ALLOWED = 4;

export interface Finding { look: LookId; words: string; faults: FaultId[] }

/** What one place shows. Clean places say so, which is worth knowing as well. */
export function lookAt({ faults }: Pick<UsedOne, 'faults'>, look: LookId): Finding {
  const found = faults.filter(id => faultOf(id).look === look && !faultOf(id).hidden);
  return { look, faults: found, words: found.length ? found.map(id => faultOf(id).found).join(' ') : CLEAN[look] };
}

const CLEAN: Record<LookId, string> = {
  bonnet: 'Cold as a stone. It has slept here honestly.', paint: 'The magnet holds all the way down. Real metal.',
  oil: 'Black, thin, ordinary oil. A small relief.', cabin: 'The pedals and the clock tell the same story.',
  papers: 'The names match, the stamps match, and the bank has let go.', under: 'Dust, one coin, a bus ticket. No water.',
};
export const LOOK_IDS = Object.keys(LOOKS) as LookId[];

/** Share he takes off for everything that was found and named to his face. */
export const foundCut = (faults: readonly FaultId[]): number => faults.reduce((sum, id) => sum + faultOf(id).cut, 0);

/** What the government takes for writing another name on the papers. */
export const TRANSFER = 600;
const POETRY = 0.03;

/**
 * Firoz’s sheet: the asking price, the transfer, and two things he thought of while walking over.
 * Every fault that was named to his face comes off the first line, if the pencil calls it what it is.
 */
export function usedSheet({ price, faults }: Pick<UsedOne, 'price' | 'faults'>, named: readonly FaultId[]): Line[] {
  const known = named.filter(id => faults.includes(id));
  const round = (amount: number): number => Math.round(amount / 10) * 10;
  const handling = TRICKS[0];
  return [
    { id: 'vehicle', label: 'Vehicle, loved before', note: known.length ? `with ${known.length} known ${known.length === 1 ? 'secret' : 'secrets'}` : 'no secrets that you know of', amount: price, share: 'vehicle',
      truth: known.length ? 'theirs' : 'fixed', honest: round(price * (1 - foundCut(known))) },
    { id: 'transfer', label: 'Transfer of name', note: 'the government’s own fee', amount: TRANSFER, share: 'tax', truth: 'fixed', honest: TRANSFER },
    { id: 'handling', label: handling.label, note: handling.note, amount: round(price * 0.02), share: 'air', inked: true, truth: 'air', honest: 0 },
    { id: 'poetry', label: 'Emotional value', note: 'she will miss the lot', amount: round(price * POETRY), share: 'air', inked: true, truth: 'air', honest: 0 },
  ];
}
