import { dayRoll } from '../../weather.ts';
import type { SimState } from '../../types.ts';
import { affords, applyEffects } from '../effects.ts';
import { enclaveOf, isAuctionDay, patchEnclave } from '../enclave.ts';

export interface Lot { name: string; story: string; worth: number; picture: number }

/** `worth` is what the room thinks of it, and nobody but Nina knows it. */
export const LOTS = {
  spoon: { name: 'A spoon', story: 'Once stirred tea near a poet', worth: 700, picture: 0 },
  duck: { name: 'Duck, brass', story: 'Artist unknown, and grateful', worth: 1400, picture: 1 },
  chair: { name: 'Chair with three legs', story: 'The fourth is a separate lot', worth: 900, picture: 2 },
  leg: { name: 'The fourth leg', story: 'See the previous lot', worth: 1500, picture: 3 },
  storm: { name: 'Storm over a car park', story: 'Oil on canvas, and on the car park', worth: 2600, picture: 4 },
  clock: { name: 'Travelling clock', story: 'Has never been anywhere', worth: 1900, picture: 5 },
  vase: { name: 'Vase, repaired', story: 'By the same person who broke it', worth: 1100, picture: 6 },
  uncle: { name: 'Portrait of somebody’s uncle', story: 'Nobody has come forward', worth: 2100, picture: 7 },
  letter: { name: 'Letter from a minister', story: 'It says he will look into it', worth: 500, picture: 8 },
  umbrella: { name: 'Umbrella, 1911', story: 'Left behind by an empire', worth: 1700, picture: 9 },
} as const satisfies Record<string, Lot>;
export type LotId = keyof typeof LOTS;
const LOT_IDS = Object.keys(LOTS) as LotId[];
export const A_NIGHT = 3;

/** Three lots an evening, and never one he already owns. */
export function lotsOn(state: SimState): LotId[] {
  const free = LOT_IDS.filter(id => !(id in enclaveOf(state).lots));
  return free.map((id, i) => ({ id, order: dayRoll(state.day, 700 + i) })).sort((a, b) => a.order - b.order).slice(0, A_NIGHT).map(({ id }) => id);
}

export function winLot(state: SimState, id: LotId, price: number): SimState {
  if (!affords(state, { cash: -price })) return state;
  return patchEnclave(applyEffects(state, { cash: -price }), { lots: { ...enclaveOf(state).lots, [id]: price } });
}

/** She has to live too, so she never pays the whole of it. */
export const buyback = (id: LotId): number => Math.round(LOTS[id].worth * 0.08) * 10;

/** Nina buys back on auction days, once the paint of the last sale is dry. */
export const sellsToday = ({ day }: SimState): boolean => isAuctionDay(day);
export function sellLot(state: SimState, id: LotId): SimState {
  if (!(id in enclaveOf(state).lots)) return state;
  const { [id]: _, ...lots } = enclaveOf(state).lots;
  return patchEnclave(applyEffects(state, { cash: buyback(id) }), { lots });
}
