import { PLACES, type StageId, STAGES } from '../../places.ts';
import { place, GATE } from '../../art/gali/plan.ts';
import type { SimState } from '../../types.ts';
import { nextFestival } from '../../calendar.ts';
import { itemOf, isItem } from '../flat.ts';
import { tired } from '../needs.ts';
import { attending } from '../office/attendance.ts';
import { patchQuests, questsOf } from '../quests.ts';
import { friendOf } from '../social.ts';
import { stat } from '../stats.ts';
import { unlocked } from './arrivals.ts';

export interface Point { x: number; y: number }
/** Where he is, as far as a first instruction cares. */
export type Whereabouts = 'home' | 'lane' | 'city' | 'away';
export interface Moment { state: SimState; where: Whereabouts; scooter: Point }

/** One instruction. He may do the thing in his own way, or something else until its hours are over. */
interface Step {
  id: string;
  title: string;
  detail: string | ((state: SimState) => string);
  icon: string;
  target?: Point | ((moment: Moment) => Point);
  /** Minutes of the day between which it is worth saying. */
  hours: readonly [from: number, to: number];
  /** The last day on which anybody says it. */
  until: number;
  when?: (state: SimState) => boolean;
  done: (moment: Moment) => boolean;
  /** Whoever needs it done writes first. */
  from?: string;
  text?: string;
  /** Another feature has its own words for this one. */
  silent?: boolean;
  /** More important than being on time. */
  urgent?: boolean;
}

/** Up to when somebody is new here. */
export const FIRST_DAYS = 3;
/** After this the day is over, whatever he has not got round to. */
const BEDTIME = 1230;
const DAY = [0, BEDTIME] as const;
/** The landlady stands in the passage in the morning, outside his door. */
const PASSAGE: Point = { x: 165, y: 229 };
const BED: Point = { x: 56, y: 124 };
/** The gate at the end of it. */
export const GATEWAY: Point = { x: 136, y: 262 };
/** Outside the lane, so that the arrow does not leave him just before the end of it. */
const MAIN_ROAD: Point = { x: 136, y: 326 };
/** Just inside the door of Skyline Tower, so that the arrow leads him all the way in. */
export const DESK: Point = { x: 1896, y: 270 };
export const TEA: Point = { x: 770, y: 334 };

/** Where Rohit stands and counts his players. */
export const CREASE: Point = { x: PLACES.maidan.rect[0] + 166, y: PLACES.maidan.rect[1] + 104 };

/** His bed, or the way to it. */
const homeward = ({ where }: Moment): Point => where === 'home' ? BED : place(GATE);

const outside = ({ where }: Moment): boolean => where !== 'home';
const played = (s: SimState): number => stat(s, 'cricketMatches') + stat(s, 'kiteWins') + stat(s, 'golgappas') + stat(s, 'rushes');

export const STEPS: readonly Step[] = [
  { id: 'hello', title: 'Say hello to Sushma aunty', detail: 'In the passage. E opens doors and talks', icon: 'contacts', target: PASSAGE, hours: DAY, until: 1, done: m => outside(m) || friendOf(m.state, 'aunty').met },
  { id: 'out', title: 'Go out into the lane', detail: 'Through the passage, down to the gate', icon: 'walk', target: GATEWAY, hours: DAY, until: 1, done: outside },
  { id: 'road', title: 'Walk down to the main road', detail: 'Past the tree, then down the turning', icon: 'walk', target: MAIN_ROAD, hours: DAY, until: 1, done: ({ where }) => where === 'city' || where === 'away' },
  { id: 'ride', title: 'Get on the scooter', detail: 'At the stand. F gets on, Space brakes', icon: 'helmet', target: ({ scooter }) => scooter, hours: DAY, until: 1, done: ({ state }) => state.riding || stat(state, 'metresRidden') + stat(state, 'deliveries') + stat(state, 'rides') > 0 },
  { id: 'order', silent: true, title: '', detail: '', icon: 'gig-app', hours: [0, 720], until: 1, done: ({ state }) => stat(state, 'deliveries') + stat(state, 'rides') > 0 },
  // The latest first, so that nothing he has left lying about in the morning keeps the evening from coming.
  { id: 'bed', title: 'Home, and to bed', detail: s => tomorrow(s), icon: 'snooze', target: homeward, hours: [BEDTIME, 1440], until: 1, done: ({ state }) => stat(state, 'nights') > 0 || state.day > 1 },
  { id: 'room', title: 'Buy one thing for the room', detail: 'P for the phone, then Furniture', icon: 'furniture', hours: [1080, 1380], until: FIRST_DAYS, when: s => unlocked(s, 'furniture'), done: ({ state: { life: { flat } } }) => flat.owned.length + flat.orders.length > 0 },
  {
    id: 'game', title: 'They are one short at the cricket ground', detail: 'Rohit, until seven. No talent needed, he says', icon: 'bat', target: CREASE, hours: [990, 1125], until: FIRST_DAYS, done: ({ state }) => played(state) > 0,
    from: 'Rohit', text: 'Desk next to yours, hello. We play behind the ring road until seven and we are one short. We are always one short. Come as you are.',
  },
  {
    id: 'desk', title: 'Look in at the office', detail: 'Skyline Tower, before six', icon: 'job', target: DESK, hours: [720, 1020], until: 1, done: ({ state }) => state.arrivedAt !== null || stat(state, 'shifts') > 0,
    from: 'Boss', text: 'Your contract starts tomorrow. If the first day is long, look in before six and I will show you your chair. It turns. Not everybody’s does.',
  },
  { id: 'eat', title: 'Have a tea at Raghu’s stall', detail: 'Ten rupees, and he knows everybody', icon: 'tea', target: TEA, hours: [480, 1230], until: FIRST_DAYS, done: ({ state: s }) => stat(s, 'chaiDrunk') + stat(s, 'streetFood') + stat(s, 'meals') > 0 },
];

/** Under this he is one pothole away from the clinic. */
const FAINT = 25;
/** It takes him a week to notice by himself. */
const FIRST_WEEK = 7;
/** Above this another nap is no answer. */
const RESTED = 60;
/** What his body asks for goes before everything on the list, as often as it asks. */
const NEEDS: readonly Step[] = [
  { id: 'faint', title: 'You are about to faint', detail: 'Something hot at Raghu’s stall, before anything else', icon: 'tea', target: TEA, hours: [480, BEDTIME], until: FIRST_WEEK, when: s => s.health < FAINT && Object.values(s.stock.chai_tapri).some(left => left > 0), done: () => false, urgent: true },
  { id: 'sleepy', title: 'You can hardly stand. Go home to bed', detail: 'Sleep brings back energy and HP. Even an hour helps', icon: 'snooze', target: homeward, hours: [0, 1440], until: FIRST_WEEK, when: s => tired(s) || (s.health < FAINT && s.life.needs.energy < RESTED), done: () => false },
];
export type StepId = typeof STEPS[number]['id'];

/** Something to go to sleep for. */
export function tomorrow(state: SimState): string {
  const parcel = state.life.flat.orders.find(({ day }) => day === state.day + 1);
  if (parcel && isItem(parcel.id)) return `Tomorrow: a parcel. ${itemOf(parcel.id).label}, with luck`;
  const { festival, inDays } = nextFestival(state.day);
  if (inDays <= 2) return `${festival.name} is ${inDays === 1 ? 'tomorrow' : 'in two days'}`;
  return 'Tomorrow: a desk of your own, with a chair that turns';
}

/** Which of the places an instruction cares about this is. */
export function whereabouts({ zone }: Pick<SimState, 'zone'>, stage: StageId | null): Whereabouts {
  if (zone === 'room' || zone === 'corridor') return 'home';
  if (stage === 'gali') return 'lane';
  return stage && stage in STAGES ? 'away' : 'city';
}

const isLearnt = (state: SimState, id: string): boolean => questsOf(state).learnt.includes(id);

/** Whether somebody new has been shown this. True for everybody else, and from the second day on. */
export function taught(state: SimState, id: StepId): boolean {
  const { newcomer, alone } = questsOf(state);
  return !newcomer || alone || state.day > 1 || isLearnt(state, id);
}

/** Ticks off everything he has done in the meantime, in whatever order. */
export function learn(moment: Moment): SimState {
  const { state } = moment;
  if (!guided(state)) return state;
  const now = STEPS.filter(({ id, done }) => !isLearnt(state, id) && done(moment)).map(({ id }) => id);
  return now.length ? patchQuests(state, { learnt: [...questsOf(state).learnt, ...now] }) : state;
}

const newHere = (state: SimState): boolean => questsOf(state).newcomer && !questsOf(state).alone;
const guided = (state: SimState): boolean => newHere(state) && state.day <= FIRST_DAYS;

/** The one thing worth saying now. Nobody is sent out of the office for a tea or a game while he is wanted there. */
export function stepNow({ state }: Moment): Step | null {
  if (!newHere(state)) return null;
  const { day, minuteOfDay } = state;
  return (attending(state) ? NEEDS : [...NEEDS, ...STEPS]).find(({ id, hours: [from, to], until, when }) =>
    !isLearnt(state, id) && day <= until && minuteOfDay >= from && minuteOfDay < to && (when?.(state) ?? true)) ?? null;
}
export type { Step };
