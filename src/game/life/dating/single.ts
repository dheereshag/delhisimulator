import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { onTrip } from '../journey.ts';
import { kindOf, type KindId } from './kinds.ts';
import { datingOf, isMarried, partnerOf, patchDating } from './state.ts';

/** Aunties ask. It is not a mission, there is no counter for it, and every answer is the right one. */
export interface Asking { who: string; asks: string; replies: readonly (readonly [label: string, answer: string])[] }

const ASKING: readonly Asking[] = [
  { who: 'Sushma aunty', asks: 'So? When do we get to eat at your wedding?', replies: [
    ['“When there is one, you will get the first plate”', 'The FIRST plate. I have three witnesses.'],
    ['“I am quite happy as I am, aunty”', 'Happy. Hm. ...So was I, until ’83. I mean that nicely. It is a good thing to be.'],
    ['“Shall we eat now? I have samosas”', 'That boy knows how to answer.'],
  ] },
  { who: 'An aunty with a list', asks: 'I have a niece. She has a master’s degree and a car. The car is hers.', replies: [
    ['“She sounds as if she can choose for herself”', 'She says so too! Everybody is saying that now! ...It is probably true.'],
    ['“What kind of car?”', 'Red. ...You are only interested in the car. I will tell her, she will like that.'],
    ['“No thank you, aunty. Really”', 'Really? Then I will put you under “really”. It is a short list. There are some very nice people on it.'],
  ] },
  { who: 'Two aunties at once', asks: 'We have been discussing you. We do not agree.', replies: [
    ['“What is the score?”', 'Four to three. Mrs. Bhalla has got two votes, because it is her bench.'],
    ['“I agree with both of you”', 'He is wasted on computers.'],
    ['“I like coming home and hearing nothing”', '...Do you know, I have never told anybody that, but so do I.'],
  ] },
  { who: 'Sushma aunty', asks: 'My sister’s boy is married. He sends his regards. He looks tired.', replies: [
    ['“I am going to bed at ten tonight”', 'At TEN. I would like to be single for one evening. Only one. Do not tell uncle.'],
    ['“Then send him mine. And a cushion”', 'I am going to write that down for him exactly like that.'],
    ['“Everybody gets tired from something”', 'You have grown up. When did that happen? I was looking the whole time.'],
  ] },
  { who: 'Sushma aunty', asks: 'I will not ask you today. I only wanted to say that. Today I am not asking.', replies: [
    ['“Thank you, aunty”', '...It is hard, though.'],
    ['“You may ask”', 'No, no. I have promised my daughter. ...But if I HAD asked?'],
    ['“How are you, then?”', '* She has to think. It is a while since anybody turned that round.'],
  ] },
];
const LAST: Asking = { who: 'Sushma aunty', asks: 'I told Mrs. Bhalla about you. “He is by himself, and his plants are alive.” She had nothing to say to that.', replies: [
  ['“That was kind of you”', 'It was only true. Take a sweet. Take two, you do not have to share.'],
  ['“One of them is plastic”', 'I know. I have watered it.'],
] };

const EVERY = 6;
export const nextAsking = (state: SimState): Asking => ASKING[datingOf(state).asks] ?? LAST;
export const wantsToAsk = (state: SimState): boolean =>
  !partnerOf(state) && !isMarried(state) && state.day > 3 && state.day - datingOf(state).askedOn >= EVERY && state.minuteOfDay >= 8 * 60 && state.minuteOfDay < 20 * 60;
export const answered = (state: SimState): SimState =>
  applyEffects(patchDating(state, { asks: datingOf(state).asks + 1, askedOn: state.day }), { fun: 4, xp: { charm: 3 }, friends: { aunty: 6 } });

/** Neha is asked nothing by the app, and says no before he has finished. */
export const NEHA = 'I saw you open your mouth, so I will save us both. No. Not because of you. Because of a window that I have to keep looking out of. ...You are one of my three favourite people, though, and I have not told that to any of the three.';

/** Why he cannot go there by himself this evening, or null. */
export function mayGoAlone(state: SimState, id: KindId): string | null {
  const { cash, when } = kindOf(id);
  if (onTrip(state)) return 'You are in another country, and this is in Delhi';
  if (datingOf(state).aloneOn === state.day) return 'You have already been out today';
  if (state.minuteOfDay < 7 * 60 || state.minuteOfDay > 21 * 60) return 'Everything is shut';
  if (state.balanceInr < -cash / 2) return 'You cannot pay for it';
  return when?.(state, state.day, state.minuteOfDay) ?? null;
}
