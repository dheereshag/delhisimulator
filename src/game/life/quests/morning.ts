import { nextFestival } from '../../calendar.ts';
import { isPayday } from '../../finance.ts';
import { forecastFor, summary } from '../../forecast.ts';
import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import { ARRIVES, planFor } from '../abroad.ts';
import { skyCard } from '../abroad/sky.ts';
import { abroadIn } from '../journey.ts';
import { plain, wanted } from './goal.ts';
import { nearest } from '../achievements.ts';
import { todays } from '../dailies.ts';
import { isItem, itemOf } from '../flat.ts';
import { nameOf as friendName, tellsBirthday } from '../festivals.ts';
import { patchQuests, questsOf, type Quests } from '../quests.ts';
import { FRIENDS, type FriendId } from '../social.ts';
import { isBirthday } from '../stories/talk.ts';
import { SKILLS, type SkillId } from '../skills.ts';
import type { StatId } from '../stats.ts';

const FRIEND_IDS = Object.keys(FRIENDS) as FriendId[];
type Snapshot = NonNullable<Quests['morning']>;

export interface DayCard {
  day: number;
  /** Rupees that came in and went out since he last woke up. */
  earned: number;
  spent: number;
  /** What the week at the desk came to, on the morning it is paid. */
  wages: string | null;
  /** The best thing about yesterday, if there was one. */
  moment: string | null;
  skills: ReadonlyArray<{ id: SkillId; label: string; points: number }>;
  near: { name: string; share: number; left: string } | null;
  sky: { icon: string; text: string; warm: number };
  tasks: readonly string[];
  teaser: string | null;
}

/** What yesterday will be remembered for: the first of these that happened. */
const MOMENTS: ReadonlyArray<readonly [StatId, (n: number) => string]> = [
  ['promotions', () => 'You have a longer title than yesterday'],
  ['festivals', () => 'There is a new photograph in the album'],
  ['storyScenes', () => 'Somebody told you something they do not tell everybody'],
  ['friends', () => 'Somebody new counts you as a friend'],
  ['cricketWins', () => 'You won, and it was discussed on three balconies'],
  ['kiteWins', () => 'Another kite came down, and it was not yours'],
  ['refusals', () => 'Somebody asked for a little extra and you had time'],
  ['trips', () => 'You came home by the last seat on the metro'],
  ['encounters', () => 'You stopped for somebody. Most people did not'],
  ['sixes', n => n > 1 ? `${n} sixes, one of them on purpose` : 'One ball is still on that balcony'],
  ['perfectDeliveries', n => n > 1 ? `${n} orders without a scratch` : 'One order arrived the way it left the kitchen'],
  ['gifts', () => 'You gave something away and came home with more'],
  ['furniture', () => 'The room echoes a little less'],
  ['petted', n => n > 1 ? `${n} animals think well of you` : 'One animal thinks well of you'],
  ['rushes', () => 'You held the counter while the whole market wanted tea'],
  ['deliveries', n => `${n} ${n === 1 ? 'stranger' : 'strangers'} had dinner because of you`],
  ['shifts', () => 'A whole day at the desk, and the chair turned'],
];

export const snapshot = (state: SimState): Snapshot => ({ day: state.day, cash: state.balanceInr, stats: { ...state.life.stats }, skills: { ...state.life.skills } });
export const wake = (state: SimState): SimState => patchQuests(state, { morning: snapshot(state) });

/** Whoever is still up at midnight has not had his morning yet. */
const MORNING = 300;
/** A new day has begun since the last one was written down. */
export const isNewDay = (state: SimState): boolean => state.minuteOfDay >= MORNING && (questsOf(state).morning?.day ?? state.day) < state.day;

const gained = (state: SimState, before: Snapshot, id: string): number => (state.life.stats[id] ?? 0) - (before.stats[id] ?? 0);

function momentOf(state: SimState, before: Snapshot): string | null {
  const found = MOMENTS.find(([id]) => gained(state, before, id) >= 1);
  return found ? found[1](gained(state, before, found[0])) : null;
}

const MIN_XP = 5;
function learned(state: SimState, before: Snapshot): DayCard['skills'] {
  return (Object.keys(SKILLS) as SkillId[]).map(id => ({ id, label: SKILLS[id].label, points: Math.round(state.life.skills[id] - (before.skills[id] ?? state.life.skills[id])) }))
    .filter(({ points }) => points >= MIN_XP).sort((a, b) => b.points - a.points).slice(0, 2);
}

/** Something to get up for, the nearest first. */
export function teaser(state: SimState): string | null {
  const { day, life: { flat, outings, dating } } = state;
  const parcel = flat.orders.find(order => order.day === day);
  if (parcel && isItem(parcel.id)) return `A parcel is on its way: ${itemOf(parcel.id).label.toLowerCase()}`;
  if (dating.plan?.day === day) return 'You are meeting somebody today. Comb your hair';
  const [today, soon] = [day, day + 1].map(each => FRIEND_IDS.find(id => isBirthday(id, each) && tellsBirthday(state, id)));
  if (today) return `It is ${friendName(today)}’s birthday today`;
  if (soon) return `${friendName(soon)} has a birthday tomorrow`;
  if (Object.values(outings.posted).includes(day)) return 'A postcard reaches your mother today';
  const { festival, inDays } = nextFestival(day);
  return inDays <= 4 ? `${festival.name} ${inDays === 1 ? 'is tomorrow' : `in ${inDays} days`}` : null;
}

function nearestOf(state: SimState): DayCard['near'] {
  const found = nearest(state);
  if (!found) return null;
  const { each, share } = found;
  return { name: each.name, share, left: `${each.text}: ${plain(each.have(state))} of ${plain(wanted(each))}` };
}

function wagesOf(state: SimState): string | null {
  const [slip] = state.salarySlips;
  if (!isPayday(state.day) || slip === undefined || !state.life.stats.shifts) return null;
  return slip > 0 ? `Payday: ${rupees(slip)} from the office` : 'Payday, and nothing came. The hours you were away ate all of it';
}

/** The morning at a glance. Whatever has nothing to say today is left out. */
export function dayCard(state: SimState): DayCard | null {
  const before = questsOf(state).morning;
  if (!before || before.day >= state.day) return null;
  const { kind, high } = forecastFor(state.day, state.day);
  // Neither side is counted in full as it happens, but the bank knows the difference.
  const difference = state.balanceInr - before.cash;
  const earned = Math.round(Math.max(gained(state, before, 'earned'), difference + gained(state, before, 'spent'), 0));
  const spent = Math.max(0, Math.round(earned - difference));
  const abroad = abroadIn(state);
  return {
    day: state.day, spent, earned,
    wages: wagesOf(state), moment: momentOf(state, before), skills: learned(state, before), near: nearestOf(state),
    sky: abroad ? skyCard(ARRIVES[abroad], state.day) : { icon: kind, text: summary(state.day, state.minuteOfDay), warm: Math.round(high) },
    tasks: abroad ? planFor(state).map(({ title }) => title) : todays(state).map(({ task }) => task.text), teaser: abroad ? null : teaser(state),
  };
}
