import { dayOfYear, festivalOn, seasonOf, YEAR, yearOf, type Festival, type SeasonId } from '../calendar.ts';
import { RENT } from '../config.ts';
import { isPayday } from '../finance.ts';
import type { SimState } from '../types.ts';
import { doneFor, tellsBirthday } from './festivals.ts';
import type { FriendId } from './social.ts';
import { FRIEND_IDS, PEOPLE } from './stories/index.ts';

/** One square of the wall calendar. */
export interface Square {
  day: number;
  season: SeasonId;
  festival: Festival | null;
  birthdays: FriendId[];
  payday: boolean;
  rent: boolean;
  past: boolean;
  today: boolean;
}

/** Rent comes round every so many days from the next one that is due. */
const rentOn = ({ rentDueDay }: SimState, day: number): boolean => day >= rentDueDay && (day - rentDueDay) % RENT.everyDays === 0;

/** Only the birthdays that somebody has told him. */
const birthdaysOn = (state: SimState, day: number): FriendId[] => FRIEND_IDS.filter(id => PEOPLE[id].birthday === dayOfYear(day) && tellsBirthday(state, id));

export function square(state: SimState, day: number): Square {
  return {
    day, season: seasonOf(day).id, festival: festivalOn(day), birthdays: birthdaysOn(state, day), payday: isPayday(day), rent: rentOn(state, day),
    past: day < state.day, today: day === state.day,
  };
}

/** The eight weeks he is in the middle of. Every one of them ends on a Sunday. */
export function thisYear(state: SimState): Square[] {
  const first = (yearOf(state.day) - 1) * YEAR + 1;
  return Array.from({ length: YEAR }, (_, i) => square(state, first + i));
}

/** How far he got with a festival: for a line under its name. */
export const didOn = (state: SimState, { festival, day }: Square): number => festival ? doneFor(state, `${festival.id}:${yearOf(day)}`).length : 0;
