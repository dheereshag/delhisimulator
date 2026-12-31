import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { impression, JUDGES } from '../impression.ts';
import { datingOf, patchDating, write, bondOf, setBond, type WomanId } from './state.ts';

/** Two Cups: “Somebody near you is also looking at a telephone.” */
export interface Profile {
  id: string;
  name: string;
  age: number;
  line: string;
  /** Two things the app has worked out. */
  facts: readonly [string, string];
  /** What happens when he says yes. */
  then: string;
  skin: number;
  color: string;
  hair: 'long' | 'bun' | 'short' | 'cap';
  /** Somebody he can also meet in the street. */
  is?: WomanId;
}

export const PROFILES: readonly Profile[] = [
  { id: 'hills', name: 'Tanisha', age: 27, line: 'I love travelling. In every picture I am standing on something.', facts: ['94% match: you both have knees', '1,200 km away, on a rock'], then: 'She writes: “Do you climb?” You write: “Stairs.” It was a good try from both of you.', skin: 5, color: '#4b8b9c', hair: 'long' },
  { id: 'anjali', name: 'Anjali, 28', age: 28, line: 'I get up at four and I will tell you about it.', facts: ['88% match: public transport', '300 metres away, moving at 60 km/h'], then: 'You both said yes. She writes: “Are you the one with the ticket machine? I am at the station most afternoons. This app has crashed twice while I was typing this.”', skin: 4, color: '#3f6fa0', hair: 'bun', is: 'anjali' },
  { id: 'group', name: 'Shreya', age: 26, line: 'Guess which one I am!', facts: ['Nine people in every picture', 'One of them is a horse'], then: 'It was the horse’s account. The horse is lovely. It is looking for a field.', skin: 6, color: '#c25a7a', hair: 'long' },
  { id: 'mother', name: 'Ruchi', age: 29, line: 'Good girl. Eats well. Also likes books. (This is her mother.)', facts: ['Answers within one minute', 'Would like to see your tax return'], then: 'Her mother asks you eleven questions. You get nine points out of ten. Ruchi writes on the next day: “I am so sorry. She is on a cruise now.”', skin: 3, color: '#d2743c', hair: 'bun' },
  { id: 'crypto', name: 'Bella', age: 25, line: 'Hello dear I am also engineer. Do you know about gold trading?', facts: ['Joined four minutes ago', 'Lives in “City”'], then: '“Hello dear.” You ask what her favourite soup is. She writes: “I love soup dear. Now about the gold.” You report the soup.', skin: 7, color: '#d9a432', hair: 'long' },
  { id: 'samira', name: 'Samira, 31', age: 31, line: 'Divorced. Dog hair. A real person. My friend made me do this.', facts: ['61% match: the app is worried', 'Has not looked at the app since March'], then: 'You both said yes. Three days later she writes: “I had an arm in a cow. Come to the park in the morning if you are not afraid of dogs. Or if you are.”', skin: 2, color: '#5f7f68', hair: 'short', is: 'samira' },
  { id: 'cousin', name: 'Hidden', age: 27, line: 'Somebody has already liked you! Get Gold to see who it is.', facts: ['Very interested in you', 'Knows your birthday'], then: 'The blur goes away. It is your cousin Dinesh. He pressed the wrong thing in 2023, and has been too embarrassed to say so.', skin: 5, color: '#8b7a55', hair: 'cap' },
  { id: 'filter', name: 'Aarohi', age: 28, line: 'No filters. (There are ears on the picture. They are a deer’s.)', facts: ['98% match: this is the most the app can give', 'Has a nose in some pictures'], then: 'You talk for a whole evening. She is very funny. She moves to Canada on Thursday. She says that it always happens to her on a Tuesday.', skin: 6, color: '#b59ae0', hair: 'long' },
  { id: 'ishita', name: 'Ishita, 32', age: 32, line: 'Firstly, I am punctual. Secondly, I have read the terms of this app. All of them.', facts: ['73% match: both of you pay tax', 'Has reported a pothole using this app'], then: 'You both said yes. She writes: “Agreed. I can usually be found on the market road, before ten. I am the one lying down.”', skin: 1, color: '#e0a23a', hair: 'bun', is: 'ishita' },
  { id: 'colleague', name: 'Boss’s nephew', age: 30, line: 'Networking only.', facts: ['Would like to connect', 'Wears a tie in the bath'], then: 'He would like to show you a presentation. You have a bad connection, all of a sudden.', skin: 4, color: '#2b3145', hair: 'short' },
];

export const GOLD = 199;
const PER_DAY = 3;

/** Whoever comes next. Somebody the app has judged by his picture may simply not turn up, and it says so quite openly. */
export function nextProfile(state: SimState): Profile | null {
  const { seen, lookedOn } = datingOf(state);
  const today = lookedOn === state.day ? seen.filter(id => id.endsWith('@' + state.day)).length : 0;
  if (today >= PER_DAY) return null;
  return PROFILES.find(({ id }) => !seen.some(one => one.startsWith(id + '@'))) ?? null;
}
export const looksLeft = (state: SimState): number => Math.max(0, PER_DAY - datingOf(state).seen.filter(id => id.endsWith('@' + state.day)).length);

/** What the machine thinks of his photograph. The game does not agree with it, and says so. */
export function reach(state: SimState): { people: number; why: string } {
  const seen = impression(state, JUDGES.app, 0.5);
  const people = Math.round(40 + 160 * seen);
  return { people, why: seen < 0.5 ? 'The app shows some faces to fewer people. It calls this “quality”. Nobody you will meet does.' : 'The app likes your picture today. It has no idea who you are.' };
}

export function look(state: SimState, id: string, yes: boolean): SimState {
  const profile = PROFILES.find(one => one.id === id);
  if (!profile) return state;
  const { seen, liked } = datingOf(state);
  const next = patchDating(state, { seen: [...seen, `${id}@${state.day}`], liked: yes ? [...liked, id] : liked, lookedOn: state.day });
  if (!yes) return next;
  const known = profile.is && bondOf(next, profile.is).stage === 'stranger' ? arrange(next, profile.is) : next;
  return applyEffects(known, { fun: 2 });
}

/** The three who are real have a head start: she already knows his name. */
const arrange = (state: SimState, id: WomanId): SimState => setBond(state, id, { interest: 24, marks: ['app'] });

export const buyGold = (state: SimState): SimState => datingOf(state).gold || state.balanceInr < GOLD ? state
  : write(applyEffects(patchDating(state, { gold: true }), { cash: -GOLD }), 'twocups', 'Welcome to Two Cups Gold. The cups are now yellow.');

