import type { SimState } from '../../types.ts';
import { applyEffects, affords } from '../effects.ts';
import type { HouseId } from '../gym.ts';
import { owedOn } from '../loans.ts';
import { befriend, message } from '../social.ts';
import { deskOpen } from './houses.ts';
import { assetOf, daysLeft, endMembership, memberOf, patchGym, signed } from './membership.ts';

/**
 * Getting out of TwentyFour. A telephone call that is a boxing match in good manners, a form that is not, and
 * three days in which the money is on its way.
 */
export type TacticId = 'sorry' | 'why' | 'offer' | 'guilt' | 'trick' | 'transfer' | 'hold';

interface Reply { text: string; /** 1 moves her a step, 0 is polite and useless, -1 is what she was waiting for. */ gets: 1 | 0 | -1; back: string }
export interface Tactic { id: TacticId; says: string; replies: readonly Reply[] }

export const TACTICS: readonly Tactic[] = [
  {
    id: 'why', says: 'Before I do anything, may I ask why you feel you must leave us?',
    replies: [
      { text: 'I would like to leave. The reason is private.', gets: 1, back: 'Private. I have no box for private. I will leave it empty.' },
      { text: 'It is a little expensive.', gets: 0, back: 'Expensive! I have eleven offers for expensive.' },
      { text: 'I never have time to come.', gets: -1, back: 'We are open for twenty-four hours, sir. That is the name.' },
    ],
  },
  {
    id: 'offer', says: 'What if I gave you two weeks free, added to the end, today only?',
    replies: [
      { text: 'What would they add up to if I said yes?', gets: 0, back: 'They would add up to staying, sir.' },
      { text: 'No, thank you. I am still leaving.', gets: 1, back: 'You said thank you. Nobody says thank you. Please hold on.' },
      { text: 'Two weeks? Free?', gets: -1, back: 'Free, sir! I have already typed it. I am taking it out again, slowly.' },
    ],
  },
  {
    id: 'guilt', says: 'Your trainer will be heartbroken. He talks about you.',
    replies: [
      { text: 'What does he say?', gets: -1, back: 'He says, sir, and I am reading this, “good consistency”.' },
      { text: 'I will tell him myself.', gets: 1, back: 'Oh. That is quite decent. That is usually where they shout.' },
      { text: 'We have never met.', gets: 0, back: 'He is shy, sir.' },
    ],
  },
  {
    id: 'trick', says: 'So you do not wish to not continue, is that correct?',
    replies: [
      { text: 'Yes.', gets: -1, back: 'Wonderful! So you are staying.' },
      { text: 'No.', gets: 0, back: 'No to which part, sir? The machine wants a whole sentence.' },
      { text: 'I wish to end my membership.', gets: 1, back: 'That is a whole sentence. The machine has accepted it.' },
    ],
  },
  {
    id: 'transfer', says: 'I will put you through to my supervisor. He is also me, but with a lower voice.',
    replies: [
      { text: 'Then please tell both of you that I am leaving.', gets: 1, back: 'We have discussed it. He agrees with you.' },
      { text: 'All right, I will wait.', gets: -1, back: 'Hello. This is the supervisor. May I ask why you feel you must leave us?' },
      { text: 'May I speak to somebody else?', gets: 0, back: 'There is a security guard, sir. He is studying.' },
    ],
  },
  {
    id: 'hold', says: 'May I place you on a brief hold? It is a very good song.',
    replies: [
      { text: 'I will hum it. Please stay on the line.', gets: 1, back: 'You hum it better than we do. All right.' },
      { text: 'Of course.', gets: -1, back: 'Thank you for holding. Your call has been moved to the back.' },
      { text: 'How brief?', gets: 0, back: 'Nobody has ever stayed to find out.' },
    ],
  },
];

export interface Call {
  /** Steps she still has to be moved, and wrong answers he can still afford. */
  resolve: number;
  patience: number;
  queue: TacticId[];
  said: string;
  state: 'talking' | 'won' | 'lost';
}

export const OPENING = 'Member Happiness, this is Farida, how may I keep you?';
const START = { resolve: 3, patience: 3 } as const;

/** `roll` gives numbers from 0 to 1. The same objections, in a different order every time. */
export function ring(roll: () => number): Call {
  const queue = TACTICS.map(({ id }) => ({ id, at: id === 'why' ? -1 : roll() })).sort((a, b) => a.at - b.at).map(({ id }) => id);
  return { ...START, queue, said: OPENING, state: 'talking' };
}

export const tacticOf = ({ queue }: Call): Tactic => TACTICS.find(({ id }) => id === queue[0])!;

export function answer(call: Call, choice: number): Call {
  const reply = tacticOf(call).replies[choice];
  const resolve = call.resolve - Number(reply.gets > 0);
  const patience = call.patience - Number(reply.gets < 0);
  const queue = [...call.queue.slice(1), call.queue[0]];
  return { resolve, patience, queue, said: reply.back, state: resolve <= 0 ? 'won' : patience <= 0 ? 'lost' : 'talking' };
}

/** Reading her own contract to her ends the call at once. */
export const quoteClause = (call: Call): Call =>
  ({ ...call, resolve: 0, state: 'won', said: 'You read it? Sir, I have worked here for four years. I have not read it. Take down this number.' });

/** Nobody can give up a year that the bank has paid for. */
export const mortgaged = (state: SimState, house: HouseId): boolean => owedOn(state, assetOf(house)) > 0;

export const canCall = (state: SimState, house: HouseId): boolean => {
  const { leaving, calledOn } = state.life.gym;
  return house === 'twentyfour' && signed(state, house) && !mortgaged(state, house) && !leaving && calledOn !== state.day;
};

export const hangUp = (state: SimState): SimState => patchGym(state, { calledOn: state.day });

/** The number is good for three days. */
export const REF_DAYS = 3;
export const REFUND_DAYS = 3;

export function takeNumber(state: SimState): SimState {
  const ref = `MH-${1000 + (state.day * 379) % 9000}`;
  return patchGym(hangUp(state), { leaving: { house: 'twentyfour', ref, day: state.day, refundOn: 0, amount: 0 } });
}

// --- The form ---

export interface Box { id: string; text: string; /** Whether it must be ticked by somebody who wants to leave. */ tick: boolean }

export const FORM: readonly Box[] = [
  { id: 'wish', text: 'I do not wish to remain a non-member.', tick: false },
  { id: 'end', text: 'I would like my membership to end.', tick: true },
  { id: 'unless', text: 'Unless this box is left empty, ignore the box above.', tick: false },
  { id: 'card', text: 'I have not failed to bring back the card.', tick: true },
  { id: 'news', text: 'I would not mind not being told about offers.', tick: true },
];

export const wrongBoxes = (ticked: ReadonlySet<string>): string[] => FORM.filter(({ id, tick }) => ticked.has(id) !== tick).map(({ id }) => id);

export const FULL_SHARE = 0.7;
export const POOR_SHARE = 0.4;

/** What comes back: seven tenths of the unused days for people who can show the clause. */
export function refundOf(state: SimState, house: HouseId): number {
  const member = memberOf(state, house);
  if (!member) return 0;
  const days = member.until - member.from + 1;
  const share = state.life.gym.read.includes('refund') ? FULL_SHARE : POOR_SHARE;
  return Math.round(member.paid * share * Math.max(0, daysLeft(state, house) - 1) / Math.max(1, days));
}

export function handIn(state: SimState): SimState {
  const { leaving, left } = state.life.gym;
  if (!leaving || leaving.refundOn || !memberOf(state, leaving.house) || !deskOpen(state.day, state.minuteOfDay)) return state;
  const amount = refundOf(state, leaving.house);
  return patchGym(endMembership(state, leaving.house), {
    leaving: { ...leaving, refundOn: state.day + REFUND_DAYS, amount }, left: [...new Set([...left, leaving.house])],
  });
}

// --- Two shorter ways out ---

export const TRANSFER = 300;
export const canTransfer = (state: SimState, house: HouseId): boolean =>
  house !== 'popular' && signed(state, house) && !mortgaged(state, house) && daysLeft(state, house) > 2 && affords(state, { cash: -TRANSFER });

/** Rohit gets the days. He will use them to photograph the juice bar. */
export function transfer(state: SimState, house: HouseId): SimState {
  if (!canTransfer(state, house)) return state;
  const days = daysLeft(state, house);
  const next = befriend(applyEffects(endMembership(state, house), { cash: -TRANSFER }), 'rohit', 60);
  return message(next, 'Rohit', `${days} days of gym, for me? I have told everybody it was my idea. I start on Monday. Which Monday is between me and God.`);
}

/** Midnight, for whatever is on its way out. */
export function settleLeaving(state: SimState): { state: SimState; paid: number; expired: boolean } {
  const { leaving } = state.life.gym;
  // The days ran out, or somebody else has them. There is nothing left to leave.
  if (leaving && !leaving.refundOn && !memberOf(state, leaving.house)) return { state: patchGym(state, { leaving: null }), paid: 0, expired: false };
  if (leaving?.refundOn && leaving.refundOn <= state.day) {
    return { state: patchGym(applyEffects(state, { cash: leaving.amount }), { leaving: null }), paid: leaving.amount, expired: false };
  }
  if (leaving && !leaving.refundOn && state.day > leaving.day + REF_DAYS) return { state: patchGym(state, { leaving: null }), paid: 0, expired: true };
  return { state, paid: 0, expired: false };
}

