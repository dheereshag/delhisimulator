import { DOORS, place as inLane, WALL } from '../../art/gali/plan.ts';
import { place as inCountry } from '../../art/country/plan.ts';
import type { CatId } from '../../life/cats.ts';
import { STAGES } from '../../places.ts';
import type { Point } from '../world.ts';

/** Somewhere a cat can be. Anything with a height is slept on; the ground is for everything else. */
export interface Post extends Point {
  lift: number;
  /** Dry, whatever the weather does. */
  roof?: boolean;
  /** Under something, and drawn behind it. */
  under?: boolean;
}

/** By day, in the evening and at night, and when it rains. */
export interface Rounds { day: readonly Post[]; night: readonly Post[]; rain: Post }

const [ROOF_LEFT, ROOF_TOP] = STAGES.terrace.rect;
type To = (at: Point) => Point;
const city: To = at => at;
const terrace: To = ({ x, y }) => ({ x: ROOF_LEFT + x, y: ROOF_TOP + y });
const post = (to: To, x: number, y: number, lift = 0, more: Pick<Post, 'roof' | 'under'> = {}): Post => ({ ...to({ x, y }), lift, ...more });
const DRY = { roof: true } as const;
const UNDER = { roof: true, under: true } as const;

export const ROUNDS: Record<CatId, Rounds> = {
  auditor: { day: [post(inLane, 336, 204, 13), post(inLane, 400, 190)], night: [post(inLane, 420, 178)], rain: post(inLane, DOORS.ashok.x + 27, WALL + 7, 0, DRY) },
  halfpast: { day: [post(inLane, 494, 204, 17), post(inLane, 566, WALL + 14)], night: [post(inLane, 590, 190)], rain: post(inLane, 625, 196, 0, DRY) },
  custard: { day: [post(city, 714, 327), post(city, 700, 322)], night: [post(city, 716, 326)], rain: post(city, 712, 319, 0, DRY) },
  matinee: { day: [post(city, 838, 337, 9), post(city, 520, 324)], night: [post(city, 474, 324)], rain: post(city, 446, 319, 0, DRY) },
  tax: { day: [post(city, 962, 1290), post(city, 900, 1274)], night: [post(city, 880, 1330)], rain: post(city, 934, 1264, 0, DRY) },
  umbrella: { day: [post(terrace, 398, 237, 12), post(terrace, 444, 250)], night: [post(terrace, 350, 206)], rain: post(terrace, 398, 233, 0, UNDER) },
  button: { day: [post(inCountry, 1494, 678), post(inCountry, 1464, 690)], night: [post(inCountry, 1480, 682)], rain: post(inCountry, 1530, 662, 0, DRY) },
  postmaster: { day: [post(inCountry, 958, 802), post(inCountry, 906, 810)], night: [post(inCountry, 906, 812), post(inCountry, 958, 796)], rain: post(inCountry, 930, 796, 0, UNDER) },
};

const DAWN = 6 * 60;
const DUSK = 19 * 60;
/** Hours after which a cat has had enough of a place. */
const SHIFT = 4 * 60;

/** Where a cat means to be now. */
export function postNow(id: CatId, day: number, minute: number, rain: number): Post {
  const { day: light, night, rain: dry } = ROUNDS[id];
  if (rain > 0.1) return dry;
  const list = minute >= DAWN && minute < DUSK ? light : night;
  return list[(day + Math.floor(minute / SHIFT)) % list.length];
}
