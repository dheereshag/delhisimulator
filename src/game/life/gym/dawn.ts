import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import { HOUSE_IDS, type HouseId } from '../gym.ts';
import { message } from '../social.ts';
import { HOUSES } from './houses.ts';
import { settleLeaving } from './leaving.ts';
import { memberOf, once, patchGym, renewal, standing } from './membership.ts';
import { turnPlan } from './training.ts';

/** Whoever notices first that he has stopped coming. */
const MISSED: Record<HouseId, readonly [from: string, text: string]> = {
  popular: ['Hari, Popular', 'Seven days. The bar asked about you. I told it you were ill. If you are ill, send word. If you are not, bring yourself.'],
  fittown: ['Tanvi', 'You have not been in for a week. That is not a complaint. I just count people the way I count sets. All well?'],
  twentyfour: ['Harish, night desk', 'Your card has not opened the door in a week. I looked it up, then felt odd about looking it up. Hope you are sleeping.'],
};
const AWAY = 7;
const LIKED = 40;

export interface Morning { state: SimState; news: { title: string; text: string; tone: 'good' | 'bad' | 'info' }[] }

function settleHouse({ state, news }: Morning, house: HouseId): Morning {
  const { name } = HOUSES[house];
  const { state: next, outcome, price } = renewal(state, house);
  if (outcome === 'renewed') return { state: next, news: [...news, { title: `${name} renewed itself`, text: `${rupees(price)} for a month · Clause 4`, tone: 'bad' }] };
  if (outcome === 'over' && memberOf(state, house)!.plan !== 'day') return { state: next, news: [...news, { title: `${name} is over`, text: 'The last day was yesterday.', tone: 'info' }] };
  return { state: next, news };
}

/** Somebody who is missed is told so once, and only by people he was decent to. */
function missed(state: SimState): SimState {
  const { lastVisit, manners, did } = state.life.gym;
  const house = HOUSE_IDS.find(id => standing(state, id) === 'member');
  if (!house || !lastVisit || manners < LIKED || state.day - lastVisit < AWAY || (did.missed ?? 0) > lastVisit) return state;
  return message(once(state, 'missed'), ...MISSED[house]);
}

/** Everything the gyms do at midnight, on the state of the new day. */
export function dawnOfGym(state: SimState): Morning {
  const { days, today } = state.life.gym;
  const yesterday = state.day - 1;
  const turned = turnPlan(state, { trained: days.includes(yesterday), sets: today.day === yesterday ? today.sets : [] });
  const settled = HOUSE_IDS.reduce(settleHouse, { state: patchGym(turned, {}), news: [] } as Morning);
  const { state: next, paid, expired } = settleLeaving(settled.state);
  const news = [...settled.news];
  if (paid) news.push({ title: 'Member Happiness has paid', text: `${rupees(paid)} back. The envelope says “We will miss you” twice.`, tone: 'good' });
  if (expired) news.push({ title: 'The reference number has expired', text: 'Three days. Clause 18. Farida is expecting your call.', tone: 'bad' });
  return { state: missed(next), news };
}
