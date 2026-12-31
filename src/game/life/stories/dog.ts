import type { SimState } from '../../types.ts';
import { dayRoll, skyAt } from '../../weather.ts';
import { applyEffects, type Effects } from '../effects.ts';
import { patchSocial, type Dog } from '../social.ts';
import { eatBiscuits, findBiscuits, has } from './giving.ts';
import { BISCUITS } from './gifts.ts';

/** Days with a biscuit until she is his. Or until he is hers. */
export const TRUST = 4;
/** Names to choose from. He can also type one of his own. */
export const NAMES = ['Biscuit', 'Minister', 'Puddle', 'Fuse', 'Pickle', 'Meter', 'Captain'] as const;
export const NAME_LENGTH = 12;

export const dogOf = (state: SimState): Dog => state.life.social.dog;
const patchDog = (state: SimState, change: Partial<Dog>): SimState => patchSocial(state, { dog: { ...dogOf(state), ...change } });

export const fedToday = (state: SimState): boolean => dogOf(state).fedOn === state.day;
export const hasBiscuits = (state: SimState): boolean => has(state, BISCUITS.id) > 0;
export const isHis = (state: SimState): boolean => state.life.social.petName !== null;
/** She trusts him, and it is his turn to say something. */
export const wantsName = (state: SimState): boolean => !isHis(state) && dogOf(state).trust >= TRUST;
export const isWithHim = (state: SimState): boolean => isHis(state) && !dogOf(state).staying;

/** One biscuit a day counts. The rest are only biscuits. */
export function feed(state: SimState): SimState {
  if (!hasBiscuits(state)) return state;
  const fed = applyEffects(eatBiscuits(state), { fun: 4 });
  return fedToday(state) ? fed : patchDog(fed, { fedOn: state.day, trust: dogOf(state).trust + 1 });
}

export const tidyDogName = (name: string): string => name.replace(/[^\p{L}\p{N} .’'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH);

export function nameDog(state: SimState, name: string): SimState {
  const tidy = tidyDogName(name);
  if (!tidy || dogOf(state).trust < TRUST) return state;
  return applyEffects(patchSocial(state, { petName: tidy }), isHis(state) ? {} : { fun: 20, mood: 'happy' });
}

export const setStaying = (state: SimState, staying: boolean): SimState => patchDog(state, { staying });

/** How she takes a biscuit, day by day. */
export const COURTSHIP = [
  'She takes it, carries it to the other side of the lane, and eats it with her back to me.',
  'She eats it where it fell. One ear stays on me the whole time, like a hand on a door.',
  'From my hand. Her nose is cold, and she breathes on every finger, as if she were counting them.',
  'She eats it slowly. Then she sits down on my left shoe, and sighs, and that seems to be settled.',
] as const;

export interface Find { id: string; name: string; line: string; effects: Effects }

/** What she brings. She has never once explained it. */
export const FINDS: readonly Find[] = [
  { id: 'slipper', name: 'A left slipper', line: 'A left slipper. That makes four. Somewhere there is a man who only hops.', effects: { fun: 5 } },
  { id: 'note', name: 'A ten-rupee note', line: 'Ten rupees, slightly chewed. She is now the only one in this household with savings.', effects: { cash: 10, fun: 4 } },
  { id: 'ball', name: 'A cricket ball', line: 'Rohit has been looking for this one since the monsoon. He is going to cry. Loudly.', effects: { fun: 5, friends: { rohit: 15 } } },
  { id: 'onion', name: 'An onion', line: 'An onion. Whole, clean, and carried like an egg. I think that this was for dinner.', effects: { groceries: 1, fun: 3 } },
  { id: 'keys', name: 'A bunch of keys', line: 'Raju’s keys. He has been asking the whole road. She walked in front of me all the way to his door.', effects: { fun: 5, friends: { mobile_shop: 20 } } },
  { id: 'glasses', name: 'Reading glasses', line: 'Mr. Gupta’s spare glasses. That explains the prices on Thursday.', effects: { fun: 5, friends: { general_store: 20 } } },
  { id: 'letter', name: 'A postcard', line: 'A postcard from Shimla: “Weather lovely. Do not water the cactus.” I gave it to Mishra uncle. He stood up straight.', effects: { fun: 6, friends: { uncle: 20 } } },
  { id: 'hundred', name: 'A hundred-rupee note', line: 'A hundred. She put it on my foot and looked at the biscuit tin. We have an understanding.', effects: { cash: 100, fun: 6 } },
  { id: 'glove', name: 'A small woollen glove', line: 'A child’s glove. We hung it on the gate. By evening there was a drawing of a dog in its place.', effects: { fun: 9 } },
  { id: 'stick', name: 'A stick', line: 'A stick. It is not special. She has brought it two kilometres. It is the best stick in Delhi.', effects: { fun: 8, energy: 3 } },
];
const FIND_SHARE = 0.55;
/** A biscuit in the morning, and she feels that she owes him something. */
const GRATEFUL = 0.3;

/** What she turns up with today, or null on the days she has other business. */
export function findOf(state: SimState): Find | null {
  if (!isWithHim(state) || dogOf(state).foundOn === state.day || dayRoll(state.day, 821) > FIND_SHARE + (fedToday(state) ? GRATEFUL : 0)) return null;
  const { found } = dogOf(state);
  return FINDS.find(({ id }) => !found.includes(id)) ?? FINDS[Math.floor(dayRoll(state.day, 822) * FINDS.length)];
}

export function takeFind(state: SimState, find: Find): SimState {
  const { found } = dogOf(state);
  return patchDog(applyEffects(state, find.effects), { foundOn: state.day, found: found.includes(find.id) ? found : [...found, find.id] });
}

/** What there is to say about it when it has gone. */
const FLOWN = [
  'It has dropped the parcel and fled. The label says “biscuits, leave with a neighbour”. Well. We are neighbours.',
  'Ten Minutes sends machines now. She gave this one eight seconds.',
  'She has explained to it whose sky this is. It has left a deposit.',
  'Another one. I think that they have begun to put biscuits in on purpose.',
] as const;
const DRONE = 'drone';
const DRONE_SHARE = 0.45;
/** Drones fly by day, and not in the rain. */
const DRONE_HOURS = { from: 9 * 60, spread: 500, to: 19 * 60 } as const;

/** Whether a delivery drone comes over their heads about now. Never twice in a day. */
export function droneDue(state: SimState): boolean {
  const { day, minuteOfDay, life: { social: { notes } } } = state;
  if (!isWithHim(state) || notes[DRONE] === day || dayRoll(day, 824) > DRONE_SHARE) return false;
  const { from, spread, to } = DRONE_HOURS;
  return minuteOfDay > from + dayRoll(day, 825) * spread && minuteOfDay < to && skyAt(day, minuteOfDay).rain < 0.05;
}

export const droneSeen = (state: SimState): SimState =>
  patchSocial(state, { notes: { ...state.life.social.notes, [DRONE]: state.day }, chosen: { ...state.life.social.chosen, [DRONE]: (state.life.social.chosen[DRONE] ?? 0) + 1 } });

/** She has seen it off, and what it dropped is hers. */
export const droneGone = (state: SimState): SimState => applyEffects(findBiscuits(state), { fun: 5 });
export const droneLine = (state: SimState): string => FLOWN[Math.max(0, (state.life.social.chosen[DRONE] ?? 1) - 1) % FLOWN.length];
