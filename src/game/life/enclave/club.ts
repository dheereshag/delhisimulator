import type { SimState } from '../../types.ts';
import { affords, applyEffects } from '../effects.ts';
import { presence } from '../impression.ts';
import { enclaveOf, patchEnclave } from '../enclave.ts';

export const CLUB_FEE = 15000;
/** The honorary secretary quotes this number from memory. */
const QUEUE = 3114;
/** Places the queue moves in a day, thanks to nature. */
const A_DAY = 2;
export const VOUCHERS = 3;

/** Residents whose word counts. */
export const REFEREES = ['shirin', 'gavel', 'sen', 'ambika', 'rohan', 'talwar'] as const;
export type Referee = typeof REFEREES[number];

export function apply(state: SimState): SimState {
  const { club } = enclaveOf(state);
  if (club.applied !== null || !affords(state, { cash: -CLUB_FEE })) return state;
  return patchEnclave(applyEffects(state, { cash: -CLUB_FEE }), { club: { ...club, applied: state.day } });
}

export function vouch(state: SimState, who: Referee): SimState {
  const { club } = enclaveOf(state);
  return club.vouched.includes(who) ? state : patchEnclave(state, { club: { ...club, vouched: [...club.vouched, who] } });
}

/** One friend is worth a thousand strangers, which is how the queue has always worked. */
export function placeInQueue(state: SimState): number | null {
  const { applied, vouched, member } = enclaveOf(state).club;
  if (applied === null || member) return null;
  if (vouched.length >= VOUCHERS) return 1;
  return Math.max(2, Math.round((QUEUE - (state.day - applied) * A_DAY) * (1 - vouched.length / VOUCHERS)));
}

export const mayInterview = (state: SimState): boolean => placeInQueue(state) === 1;

export interface Answer { label: string; reply: string; worth: number }
export interface ClubQuestion { ask: string; answers: readonly Answer[] }

/** The committee has asked the same three since 1931. Honest answers do well, because they are rare. */
export const QUESTIONS: readonly ClubQuestion[] = [
  { ask: 'What does your father do?', answers: [
    { label: 'He fixes water pumps.', reply: 'A useful man. We have not had one since the founder, and he was not.', worth: 2 },
    { label: 'He is in liquid assets.', reply: 'Mrs. Bose has written down “pumps”. She is never wrong.', worth: 1 },
    { label: 'Does it matter?', reply: 'It is question one of three.', worth: 0 },
  ] },
  { ask: 'Which sport do you follow?', answers: [
    { label: 'Cricket. In a lane, with a crate for stumps.', reply: 'Good heavens. Is there space?', worth: 2 },
    { label: 'Whichever one has the most forks.', reply: 'That is dinner. But the instinct is right.', worth: 1 },
    { label: 'Polo, obviously.', reply: 'Name a horse. No? Quite.', worth: 0 },
  ] },
  { ask: 'If elected, what would you change?', answers: [
    { label: 'I would wind the clock.', reply: 'Nobody has offered to wind the clock since 1974.', worth: 2 },
    { label: 'Nothing at all.', reply: 'The correct answer. We were hoping for a better one.', worth: 1 },
    { label: 'Everything.', reply: 'The word has been struck from the minutes.', worth: 0 },
  ] },
];
const ENOUGH = 4;

/** Up to a point for how he looks saying it. */
export const elected = (state: SimState, score: number): boolean => score + (presence(state) > 0.5 ? 1 : 0) >= ENOUGH;
export const join = (state: SimState): SimState => patchEnclave(state, { club: { ...enclaveOf(state).club, member: true } });
