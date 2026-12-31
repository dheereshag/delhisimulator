import type { Neighbour } from '../../art/friends.ts';
import type { SimState } from '../../types.ts';
import { FRIENDS } from '../social.ts';
import { comes, excuse, REMARKS } from './company.ts';
import { CARD_DEPOSIT, crush, hasCard, prices, TOP_UPS, topUpCost, trainsOut } from './metro.ts';
import { TRIP_IDS, TRIPS, type LineId, type TripId } from './places.ts';
import { whatsOn } from './today.ts';

/** Everything the map at the station shows. */
export interface GateView {
  places: readonly { id: TripId; name: string; line: LineId; known: string; now: string; minutes: number; token: number; card: number; visited: boolean }[];
  friends: readonly { id: string; name: string; excuse: string | null }[];
  balance: number;
  card: number | null;
  topUps: readonly { amount: number; cost: number }[];
  deposit: number;
  running: boolean;
  crush: number;
  /** He knows the way by now, and may sleep through it. */
  known: boolean;
  day: number;
}

export function gateView(state: SimState): GateView {
  const { visited, metroCard, rides } = state.life.outings;
  const friends = (Object.keys(REMARKS) as Neighbour[]).filter(id => comes(state, id)).map(id => ({ id, name: FRIENDS[id], excuse: excuse(state, id) }));
  return {
    places: TRIP_IDS.map((id) => {
      const { name, line, known, minutes } = TRIPS[id];
      return { id, name, line, known, minutes, ...prices(state, id), now: whatsOn(id, state, minutes), visited: visited.includes(id) };
    }),
    friends: friends.sort((a, b) => Number(!!a.excuse) - Number(!!b.excuse)),
    balance: state.balanceInr, card: hasCard(state) ? metroCard : null, topUps: TOP_UPS.map(amount => ({ amount, cost: topUpCost(state, amount) })), deposit: CARD_DEPOSIT,
    running: trainsOut(state.minuteOfDay), crush: crush(state), known: rides > 0, day: state.day,
  };
}
