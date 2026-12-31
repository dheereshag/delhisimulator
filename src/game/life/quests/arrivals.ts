import { nextFestival } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { message } from '../social.ts';
import { levelOf } from '../skills.ts';
import { stat } from '../stats.ts';
import { patchQuests, questsOf } from '../quests.ts';

/**
 * The city introduces itself a piece at a time. Before a feature announces itself to somebody new it asks here:
 *
 *   unlocked(state, 'papers')   has this arrived? True for older saves, and for anything he has already used
 *   quiet(state)                the first day, on which only one voice at a time may speak
 */
interface Arrival {
  when: (state: SimState) => boolean;
  /** Signs that he found it by himself. */
  used?: (state: SimState) => boolean;
  /** Who brings it, and what they say. Without this the feature speaks for itself. */
  from?: string;
  text?: string | ((state: SimState) => string);
}

/** By now everything has arrived, whatever he has done with his days, except what needs a passport. */
const SETTLED = 12;
const TRAVEL: readonly string[] = ['fly', 'abroad'];
/** Minutes between two of them. */
const GAP = 180;
const HOURS = { from: 450, to: 1260 } as const;

const from = (day: number, minute = 0) => (state: SimState): boolean => state.day > day || (state.day === day && state.minuteOfDay >= minute);
const learnt = (state: SimState, step: string): boolean => questsOf(state).learnt.includes(step);

export const ARRIVALS = {
  goals: { when: from(1) },
  gig: { when: from(1) },
  contacts: { when: from(1) },
  furniture: {
    when: s => from(1, 1080)(s) || learnt(s, 'game'), used: s => s.life.flat.owned.length + s.life.flat.orders.length > 0,
    from: 'Raju', text: 'I have put a furniture shop on your phone, free. You sleep next to a trunk. I could not watch it any longer. It delivers on the next morning, mostly to you.',
  },
  work: {
    when: from(2), used: s => s.arrivedAt !== null || s.life.quests.learnt.includes('desk') || stat(s, 'shifts') > 0,
    from: 'Boss', text: 'Your file, your leave and your lessons are on your phone from today. The office calls it an app. I call it a drawer. In by 9:30, please.',
  },
  skills: { when: s => Object.values(s.life.skills).some(points => levelOf(points) > 1) },
  weather: {
    when: from(2, 700),
    from: 'Sushma aunty', text: 'You went out without looking at the sky. There is a thing on the phone for it now. My nephew installed mine, and I have installed yours.',
  },
  radio: { when: from(2, 1020), from: 'Raju', text: 'Also radio. Four stations and one long advertisement. It works while you ride. No thanks needed, only samosas.' },
  bank: {
    when: s => from(3, 600)(s) || s.lastCredit !== null, used: s => s.life.loans.nextId > 1,
    from: 'Yamuna Bank', text: 'Dear customer, welcome to banking on your phone. Your salary comes on Saturdays at midnight. Your balance will be glad of the company.',
  },
  calendar: { when: from(3, 480), from: 'Mum', text: s => `Sunday is ${nextFestival(s.day).festival.name}. I am only saying. It is on the calendar on your phone as well, your sister showed me where to press. Wear the clean shirt.` },
  enclave: { when: from(3, 960) },
  health: { when: s => from(4, 480)(s) || s.health < 45, from: 'Mum', text: 'Are you eating? There is a page on your phone that knows. Your sister says I cannot see it from here. I have asked her to find out.' },
  gallery: { when: s => from(4, 1000)(s) || Object.keys(s.life.outings.album).length > 0, used: s => stat(s, 'photos') > 0, from: 'Kavya', text: 'Rohit gave me your number. If you ever take a photograph that is not of your lunch, keep it in the album. I will want to see it.' },
  garage: { when: from(4, 1100), used: s => s.life.garage.owned.length > 1 || stat(s, 'upgrades') > 0, from: 'Motor Works', text: 'We have heard your scooter from here. The whole of it is now on your phone, part by part. Do not read it before eating.' },
  papers: { when: from(5, 480), used: s => s.life.papers.stage !== 'none' },
  cups: {
    when: from(5, 1230), used: s => Object.keys(s.life.dating.bonds).length > 0 || s.life.dating.notes.length > 0,
    from: 'Rohit', text: 'Two Cups. It is an app where people have tea with each other, on purpose. I am on it for research. Now you are on it too, I had your phone in my hand anyway.',
  },
  calls: { when: s => s.life.missions.offers.length > 0 || !!s.life.missions.active || Object.keys({ ...s.life.missions.done, ...s.life.pressure.slips }).length > 0 },
  fly: {
    when: s => s.life.papers.stage === 'issued', used: s => s.life.flights.step !== 'home' || s.life.journey.past.length > 0,
    from: 'Guddi', text: 'You have a passport!! I have put an airline on your phone. It is the cheap one. Look at Japan. Just look at it. I am not saying anything, I am Mum now.',
  },
  abroad: { when: s => s.life.papers.stage === 'issued', used: s => s.life.journey.past.length > 0 },
  gym: { when: from(5, 1020), used: s => s.life.gym.lastVisit > 0, from: 'FitTown', text: 'Your first visit is free! Your second visit is a conversation! The Training app knows where all three gyms are.' },
  country: { when: from(6, 480), used: s => s.life.farm.cameOn > 0 },
  stall: { when: from(6, 1000), used: s => s.life.stall.owned || stat(s, 'rushes') > 0, from: 'Raghu', text: 'If you ever want a stall of your own, there is a page for it now. I am not worried. I am only standing very straight.' },
  farm: { when: from(8, 480), used: s => s.life.farm.cameOn > 0, from: 'Mishra uncle', text: 'I grew up between two rows of mustard. There are strips to rent at Yellowfield, out past the last sign. The Farm app is slow, like a farm.' },
  homes: { when: from(9, 600), used: s => s.life.property.home !== 'room' || Object.keys(s.life.property.viewed).length > 0, from: 'Bittu, homes', text: 'Bittu here. Sir, you live in one room. I am not saying anything. I am only sending you an app with other rooms in it.' },
} as const satisfies Record<string, Arrival>;
export type Feature = keyof typeof ARRIVALS;
const FEATURES = Object.keys(ARRIVALS) as Feature[];
const arrival = (id: Feature): Arrival => ARRIVALS[id];

/** Whether something may show itself. Whatever is not in the table never waits. */
export function unlocked(state: SimState, feature: string): boolean {
  const { newcomer, arrived } = questsOf(state);
  if (!newcomer || (state.day > SETTLED && !TRAVEL.includes(feature)) || !Object.hasOwn(ARRIVALS, feature)) return true;
  return arrived.includes(feature) || !!arrival(feature as Feature).used?.(state);
}

export const quiet = (state: SimState): boolean => questsOf(state).newcomer && state.day === 1;

const add = (state: SimState, ids: readonly Feature[], at: number): SimState =>
  ids.length ? patchQuests(state, { arrived: [...questsOf(state).arrived, ...ids], arrivedAt: at }) : state;

/** What he has found by himself needs no introduction, and neither does what somebody else will introduce. */
export function noticeUsed(state: SimState): SimState {
  const { newcomer, arrived, arrivedAt } = questsOf(state);
  if (!newcomer) return state;
  return add(state, FEATURES.filter(id => !arrived.includes(id) && (arrival(id).used?.(state) || (!arrival(id).from && arrival(id).when(state)))), arrivedAt);
}

/** The next one who has something for his phone, one at a time and only while people are up. */
export function nextArrival(state: SimState): Feature | null {
  const { newcomer, arrived, arrivedAt } = questsOf(state);
  const { minuteOfDay } = state;
  if (!newcomer || minuteOfDay < HOURS.from || minuteOfDay > HOURS.to || clock(state) - arrivedAt < GAP) return null;
  return FEATURES.find(id => arrival(id).from && !arrived.includes(id) && arrival(id).when(state)) ?? null;
}

const clock = ({ day, minuteOfDay }: SimState): number => (day - 1) * 1440 + minuteOfDay;

export function arrive(state: SimState, id: Feature): SimState {
  const { from: sender, text } = arrival(id);
  const next = add(state, [id], clock(state));
  return sender && text ? message(next, sender, typeof text === 'function' ? text(state) : text) : next;
}
export const bringer = (id: Feature): string => arrival(id).from ?? '';
