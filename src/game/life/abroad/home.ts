import { payRent, rentOwed } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { applyEffects, type Effects } from '../effects.ts';
import { CLOCKS, journeyOf, onTrip, patchJourney, tripOf, type Country, type Thing } from '../journey.ts';
import type { Beat } from '../outings/letter.ts';
import { befriend, FRIENDS, message, type FriendId } from '../social.ts';
import { abroadOf, budgetFor, BUDGETS, budgetUsed, patchAbroad, patchStay, stayOf, withOne } from './state.ts';

// --- What he brings back in his head ---

interface Habit { title: string; line: string; effects: Effects }

/** One small thing from each country that he goes on doing at home, every morning. */
export const HABITS: Readonly<Record<Country, Habit>> = {
  japan: { title: 'Five minutes of stretching', line: 'Arms up, arms down, as they do it over there before work. My back has stopped writing complaints.', effects: { energy: 6 } },
  switzerland: { title: 'Both windows, five minutes', line: 'Both windows open, five minutes, whatever the season. The night goes out on one side.', effects: { hp: 2, energy: 2 } },
  singapore: { title: 'A proper breakfast first', line: 'Eaten already? Yes, auntie. I have started to answer her out loud.', effects: { hp: 3, fun: 1 } },
  emirates: { title: 'Counting coins in the evening', line: 'One coin a day for the long table. I have a jar. I also have the habit of not buying rubbish.', effects: { cash: 25 } },
  britain: { title: 'Holding doors', line: 'I held the gate for eleven people. “Cheers,” I said to myself, for all of them.', effects: { xp: { charm: 3 } } },
};
export const hasHabit = (state: SimState, country: Country): boolean => abroadOf(state).habits.includes(country);
const LEARNT_AFTER = 6;

/** Whoever has done enough over there takes a habit home, and his promise about money is settled. */
export function closeStay(state: SimState, country: Country): { state: SimState; kept: string | null; habit: boolean } {
  const stay = stayOf(state);
  const promise = BUDGETS.find(({ xp, id }) => xp && promiseOf(state, country) === id);
  const kept = promise && budgetUsed(state) <= 1 ? promise.name : null;
  const habit = stay.done.length >= LEARNT_AFTER && !hasHabit(state, country);
  const settled = kept ? applyEffects(state, { fun: 8, xp: { smarts: promise!.xp * 2 } }) : state;
  return { state: habit ? patchAbroad(settled, { habits: withOne(abroadOf(settled).habits, country) }) : settled, kept, habit };
}

const promiseOf = (state: SimState, country: Country): string | null =>
  BUDGETS.find(({ share }) => stayOf(state).budget === budgetFor(country, share))?.id ?? null;

/** Once each morning in Delhi. The newest habit is the one he talks about. */
export function practise(state: SimState): { state: SimState; line: string } | null {
  const { habits, habitOn } = abroadOf(state);
  if (!habits.length || habitOn === state.day) return null;
  const today = habits[state.day % habits.length] as Country;
  const done = habits.reduce((next, id) => applyEffects(next, HABITS[id as Country].effects), state);
  return { state: patchAbroad(done, { habitOn: state.day }), line: HABITS[today].line };
}

// --- The suitcase, unpacked ---

const isFriend = (id: string | null): id is FriendId => !!id && Object.hasOwn(FRIENDS, id);

const THANKS: Partial<Record<FriendId, string>> = {
  mom: 'It has come! All the way from there, in YOUR suitcase. I am not going to use it. I am going to look at it. … Did you eat?',
  guddi: 'It is the best thing I own, and I own a bicycle. When is the next trip, and what does it cost to come along?',
  rohit: 'You remembered me? Between two airports? I am going to say something rude in a minute, I only need a moment.',
  chai_tapri: 'I have put it on the shelf, where everybody can see it. They ask, and I say: my agent abroad.',
  aunty: 'So thoughtful. I have told the whole lane. They all want to know why they did not get one.',
  uncle: 'Very fine workmanship. I shall explain to you how it is made. Sit down.',
  boss: 'Hm. For me? Hm. … Put it there. No, there, where people can see it.',
  kavya: 'I love it, and I shall never forgive you for not taking me with you. Show me the pictures.',
  neha: 'I have opened it, undone it and done it up again. It is good. Thank you.',
  priya: 'How did you know? No. Do not tell me. Thank you.',
  imran: 'This goes into my bag, and it stays there. First delivery tomorrow, I will show it to everybody at the lights.',
  general_store: 'What did it cost, there? … WHAT did it cost? Thank you. I am going to put up a chair for you.',
  mobile_shop: 'Boss. BOSS. Look at this plug. I shall not sell it. I shall only show it.',
};
const POINTS = 45;

export const presents = (state: SimState): Thing[] => journeyOf(state).brought.filter(({ gift }) => isFriend(gift));

/** Everybody gets theirs, everybody writes, and the suitcase goes under the bed. */
export function unpack(state: SimState): SimState {
  const liked = presents(state).reduce((next, { gift, spoilt }) => befriend(next, gift as FriendId, spoilt ? POINTS / 3 : POINTS), state);
  // Whoever got two of them says thank you once
  const given = [...new Set(presents(state).map(({ gift }) => gift as FriendId))]
    .reduce((next, friend) => message(next, FRIENDS[friend], THANKS[friend] ?? 'For me? From there? Thank you. Really.'), liked);
  const fun = Math.min(18, 3 * presents(state).length);
  return applyEffects(patchJourney(given, { brought: journeyOf(given).brought.filter(({ gift }) => !isFriend(gift) && gift !== null) }), { fun });
}

// --- Calls between two clocks ---

export const delhiMinute = (state: SimState, country: Country): number => (state.minuteOfDay - CLOCKS[country].ahead * 60 + 1440) % 1440;

interface Call { until: number; beats: readonly Beat[]; effects: Effects }

/** Mum, by the hour in her kitchen. */
const CALLS: readonly Call[] = [
  { until: 5, effects: { fun: 3, friends: { mom: 6 } }, beats: [
    'WHO HAS DIED?',
    { me: 'Nobody, Mum. It is me. I got the hours the wrong way round.' },
    'It is the middle of the night. Papa is standing here with a cricket bat.',
    { me: 'Tell him that I am all right.' },
    '… He says that you should have rung BEFORE he got up. Are you eating?',
  ] },
  { until: 10, effects: { fun: 9, friends: { mom: 16 } }, beats: [
    'Wait. I will put you next to the stove, I have both hands in the dough. … So. What do you see?',
    { me: 'You would not believe it, Mum.' },
    'I shall believe all of it. Slowly, and from left to right.',
    { '*': 'I tell her, from left to right. In the background, three whistles.' },
  ] },
  { until: 17, effects: { fun: 8, friends: { mom: 14 } }, beats: [
    'I had just sat down! Good that you ring. Is it cold? Is it hot? Do they have lentils?',
    { me: 'There is an uncle here who has lentils.' },
    'What sort of an uncle? From which family? … Papa, there is an uncle!',
    { '*': 'It turns out that she knows somebody who knows him. She always does. The world is a small stairwell.' },
  ] },
  { until: 22.5, effects: { fun: 10, friends: { mom: 18 } }, beats: [
    'We are just eating. I have put a plate for you, out of habit. Papa has already eaten half of it.',
    { me: 'What is there?' },
    { '*': 'She describes it. Every bowl. I am standing in a foreign street, and I can smell it.' },
    'When are you coming? No, I am not asking. I am only asking.',
  ] },
  { until: 24, effects: { fun: 7, friends: { mom: 12 } }, beats: [
    'I was not asleep. I was lying down and listening whether you would ring.',
    { me: 'I am fine, Mum. Go to sleep.' },
    'Now I can. … Aman? I am glad that you are seeing it. One of us should.',
  ] },
];
export const callNow = (state: SimState, country: Country): Call => CALLS.find(({ until }) => delhiMinute(state, country) < until * 60)!;
export const calledToday = (state: SimState): boolean => stayOf(state).called === state.day;
export const ringHome = (state: SimState, country: Country): SimState =>
  patchStay(applyEffects(state, calledToday(state) ? { fun: 1 } : callNow(state, country).effects), { called: state.day });

/** On a working day in Delhi, once a trip, somebody cannot find a file. */
export const officeRings = (state: SimState, country: Country): boolean => {
  const delhi = delhiMinute(state, country);
  return !stayOf(state).office && state.day > stayOf(state).from && state.day % 7 !== 0 && delhi > 11 * 60 && delhi < 18 * 60;
};

// --- The rent ---

/** What falls due at home before he is back, or null. */
export function rentAway(state: SimState): number | null {
  const trip = tripOf(state);
  return trip && onTrip(state) && state.rentDueDay <= trip.until ? rentOwed(state) : null;
}

/** By phone, so that nobody sits in the dark for having gone on holiday. */
export function sendRent(state: SimState): SimState {
  const owed = rentAway(state);
  return owed === null || state.balanceInr < owed ? state : payRent(state);
}
