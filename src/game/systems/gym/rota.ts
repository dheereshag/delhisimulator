import type { MemberId } from '../../art/gym/folk.ts';
import type { Spot2 } from '../../art/gym/plan.ts';
import { weekday } from '../../calendar.ts';
import type { HouseId } from '../../life/gym.ts';
import type { PersonId } from '../../life/gym/people.ts';
import type { StationId } from '../../life/gym/training.ts';
import type { SimState } from '../../types.ts';
import type { Facing } from '../gali/actor.ts';

/** Somebody's place on the floor for part of a day. */
export interface Post {
  who: PersonId & MemberId;
  house: HouseId;
  from: number;
  to: number;
  /** On a machine, or standing about. */
  on?: { station: StationId; load: number };
  at?: readonly Spot2[];
  facing?: Facing;
  days?: readonly string[];
  /** A reason to be somewhere else. */
  unless?: (state: SimState) => boolean;
}

const LATE = 1440;
const hour = (h: number): number => h * 60;
const away = ({ day, life: { gym: { scenes, did } } }: SimState): boolean => scenes.meenakshi === 3 && day - (did['talk:meenakshi'] ?? 0) < 7 && day > (did['talk:meenakshi'] ?? 0);

export const ROTA: readonly Post[] = [
  { who: 'hari', house: 'popular', from: 0, to: LATE, at: [{ x: 172, y: 172 }, { x: 318, y: 206 }, { x: 430, y: 204 }, { x: 540, y: 190 }] },
  { who: 'meenakshi', house: 'popular', from: hour(6), to: hour(9), on: { station: 'deadlift', load: 60 }, unless: away },
  { who: 'meenakshi', house: 'popular', from: hour(17), to: hour(18.5), on: { station: 'deadlift', load: 60 }, unless: away },
  { who: 'bunty', house: 'popular', from: hour(18.5), to: hour(20.5), on: { station: 'bench', load: 120 } },
  { who: 'bunty', house: 'popular', from: hour(20.5), to: hour(22), at: [{ x: 660, y: 142 }], facing: 'right' },
  { who: 'bunty', house: 'popular', from: hour(9), to: hour(11), at: [{ x: 660, y: 142 }], facing: 'right' },

  { who: 'tanvi', house: 'fittown', from: 0, to: LATE, at: [{ x: 216, y: 188 }, { x: 318, y: 206 }, { x: 430, y: 200 }, { x: 520, y: 196 }] },
  { who: 'kunal', house: 'fittown', from: hour(9), to: hour(22), at: [{ x: 124, y: 145 }] },
  { who: 'farah', house: 'fittown', from: hour(6), to: hour(9.5), on: { station: 'treadmill', load: 11 } },
  { who: 'farah', house: 'fittown', from: hour(18), to: hour(19.5), on: { station: 'squat', load: 70 } },
  { who: 'vicky', house: 'fittown', from: hour(10), to: hour(13), on: { station: 'cable', load: 40 } },
  { who: 'vicky', house: 'fittown', from: hour(17), to: hour(21), on: { station: 'cable', load: 40 } },

  { who: 'zoya', house: 'twentyfour', from: hour(6), to: hour(22), at: [{ x: 124, y: 145 }] },
  { who: 'harish', house: 'twentyfour', from: 0, to: hour(6), at: [{ x: 124, y: 145 }] },
  { who: 'harish', house: 'twentyfour', from: hour(22), to: LATE, at: [{ x: 124, y: 145 }] },
  { who: 'leela', house: 'twentyfour', from: hour(1.5), to: hour(5), on: { station: 'treadmill', load: 7 } },
  { who: 'joseph', house: 'twentyfour', from: hour(3), to: hour(5.25), on: { station: 'row', load: 6 } },
  { who: 'shoes', house: 'twentyfour', from: hour(10), to: hour(21), at: [{ x: 600, y: 146 }], facing: 'down' },
];

/** Who is in at this minute. */
export function present(state: SimState, house: HouseId): Post[] {
  const { day, minuteOfDay } = state;
  return ROTA.filter(post => post.house === house && minuteOfDay >= post.from && minuteOfDay < post.to && (post.days?.includes(weekday(day)) ?? true) && !post.unless?.(state));
}
