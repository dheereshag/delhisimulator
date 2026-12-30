import type { SimState } from '../../types.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import { fairOpen } from '../farm/market.ts';
import type { SpotId } from '../stories/spots.ts';
import { applyEffects } from '../effects.ts';
import { patchTrip, tripOf } from '../journey.ts';
import { meet } from './days.ts';
import { feel } from './feelings.ts';
import { womanOf } from './people.ts';
import type { Script } from './script.ts';
import { hear, told, type Outcome } from './settle.ts';
import { bondOf, committed, isMarried, livesWith, partnerOf, patchDating, setBond, stageOf, write, type WomanId } from './state.ts';

/** The four he did not know from the office. They have places of their own on the map. */
export const STREET_WOMEN = ['anjali', 'samira', 'ishita', 'noor'] as const satisfies readonly WomanId[];
export type StreetWoman = typeof STREET_WOMEN[number];

/** Where she is at this hour, or null when she is at work, at home, or somewhere he has never been. */
export function whereIs(state: SimState, id: StreetWoman): SpotId | 'fair' | null {
  const { weekday, sunday } = womanOf(id).about_town;
  const hour = state.minuteOfDay / 60;
  const fits = (isSunday(state.day) ? sunday : weekday).filter(([from, to, at]) => hour >= from && hour < to && (at !== 'fair' || fairOpen(state)));
  const at = (fits.find(([, , place]) => place === 'fair') ?? fits[0])?.[2] ?? null;
  return at && (stageOf(state, id) !== 'stranger' || womanOf(id).meet.at.includes(at)) ? at : null;
}

const CHAT = 8;
export const mayChat = (state: SimState, id: WomanId): boolean => {
  const { stage, talkedOn, quietUntil } = bondOf(state, id);
  return stage === 'stranger' || (talkedOn < state.day && state.day >= quietUntil);
};

/** They have met. Whatever he said is the first thing she knows about him. */
export const metHer = (state: SimState, id: WomanId, script: Script, outcome: Outcome): SimState =>
  applyEffects(advanceMinutes(hear(setBond(meet(state, id), id, { talkedOn: state.day }), id, script, outcome), womanOf(id).meet.minutes), { fun: 6, xp: { charm: 6 } });

export const chatted = (state: SimState, id: WomanId, script: Script, outcome: Outcome, finished = true): SimState => {
  const heard = advanceMinutes(hear(setBond(state, id, { talkedOn: state.day }), id, script, outcome), CHAT);
  return finished ? feel(applyEffects(told(heard, id, script), { fun: 3 }), id, { comfort: 1 }) : heard;
};

/** He got up in the middle of it and went. */
export function walkedOut(state: SimState, id: WomanId): SimState {
  const later = patchDating(advanceMinutes(state, 20), { plan: null });
  // Whatever had to be said was said, and going home after that is only going home.
  if (stageOf(later, id) === 'past') return setBond(later, id, { datedOn: later.day });
  const next = write(later, id, 'You got up and left. I waited a bit, in case it was a joke. ...Is everything all right?');
  const hurt = feel(setBond(next, id, { datedOn: next.day }), id, { trust: -6, comfort: -6, interest: -3 });
  return committed(stageOf(hurt, id)) ? setBond(hurt, id, { quarrel: 'late', quarrelOn: hurt.day }) : hurt;
}

/**
 * For whoever builds journeys: somebody who has come along to another country and back. Her name goes into
 * `companion` of life/journey.ts; `travelsWith` says who would come today.
 */
export const travelsWith = (state: SimState): WomanId | null => {
  const id = partnerOf(state);
  return id && (isMarried(state) || livesWith(state) === id || bondOf(state, id).dates >= 7) && !bondOf(state, id).quarrel ? id : null;
};
/** He has a ticket, and she would come if he asked. Her seat is her own business, and she has paid for it. */
export const mayComeAlong = (state: SimState, id: WomanId): boolean => tripOf(state)?.leg === 'booked' && !tripOf(state)!.companion && travelsWith(state) === id;
export const comeAlong = (state: SimState, id: WomanId): SimState =>
  mayComeAlong(state, id) ? write(patchTrip(state, { companion: id }), id, 'I have got the seat next to yours. It was the last one, or the man said so. I am bringing the biscuits.') : state;

export function cameBack(state: SimState, id: WomanId, country: string): SimState {
  if (!committed(stageOf(state, id))) return state;
  const next = setBond(feel(state, id, { interest: 6, comfort: 8, trust: 5 }), id, { datedOn: state.day, dates: bondOf(state, id).dates + 1 });
  return write(next, id, `I have put our boarding passes from ${country} on the fridge. You snored over two time zones.`);
}
