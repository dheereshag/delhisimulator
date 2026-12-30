import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { affords, applyEffects } from '../effects.ts';
import { tankOf } from '../garage.ts';
import { friendOf, hearts, setFriend, type FriendId } from '../social.ts';
import { PEOPLE } from './index.ts';
import type { Perk } from './types.ts';

const GRACE = 3;
const CAN = 1.5;

/** Favours that are more than numbers. */
const DEEDS: Record<NonNullable<Perk['does']>, (state: SimState) => SimState> = {
  grace: state => ({ ...state, rentDueDay: state.rentDueDay + GRACE }),
  phone: state => ({ ...state, brokenPhone: false }),
  scooter: state => ({ ...state, brokenLamp: false, brokenMirror: false, brokenBelt: false, wear: Math.max(0, state.wear - 25) }),
  petrol: state => ({ ...state, petrolL: Math.min(tankOf(state), state.petrolL + CAN) }),
  leg: state => ({ ...state, brokenLeg: false }),
};

/** The best thing somebody does for him by now, or null while they are still being polite. */
export function perkOf(state: SimState, id: FriendId): Perk | null {
  const warmth = hearts(state, id);
  return [...PEOPLE[id].perks].reverse().find(perk => warmth >= perk.hearts) ?? null;
}

/** What it comes to, without how often: “+₹400”, or “The rent waits 3 days longer”. */
export const gistOf = ({ note }: Perk): string => note.includes(' · ') ? note.split(' · ').at(-1)! : note.split(',')[0];

/** Days until he can ask for this again; 0 is now. */
export function daysUntil(state: SimState, id: FriendId, { hearts: need, every }: Perk): number {
  const last = friendOf(state, id).asked[need];
  return last === undefined ? 0 : Math.max(0, last + every - state.day);
}

/** Everything he could ask somebody for today. */
export const favours = (state: SimState, id: FriendId): Perk[] =>
  PEOPLE[id].perks.filter(perk => hearts(state, id) >= perk.hearts && !daysUntil(state, id, perk) && affords(state, perk.effects ?? {}));

export function ask(state: SimState, id: FriendId, perk: Perk): SimState {
  const then = perk.minutes ? advanceMinutes(state, perk.minutes) : state;
  const given = applyEffects(perk.does ? DEEDS[perk.does](then) : then, perk.effects ?? {});
  return setFriend(given, id, { asked: { ...friendOf(given, id).asked, [perk.hearts]: given.day } });
}
