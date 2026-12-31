import type { VillagerId } from '../../art/country/villagers.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { weekday, WEEKDAYS } from '../../calendar.ts';
import { farmOf } from '../../life/farm.ts';
import { marketDay, ringOpen } from '../../life/farm/market.ts';
import { accountantAt } from '../../life/farm/plot.ts';
import { roadStep } from '../../life/farm/road.ts';
import type { SimState } from '../../types.ts';
import type { Facing } from '../gali/actor.ts';

type Day = typeof WEEKDAYS[number];

/** Where somebody is for part of the day, and how. The first that fits is where he is. */
export interface Post { from: number; to: number; x: number; y: number; pose?: number; face?: Facing; when?: (state: SimState) => boolean }

export interface Villager {
  name: string;
  /** Who this is, for the page about people. */
  about: string;
  posts: readonly Post[];
}

const { sit, bend, eat } = POSE;
const h = (hour: number, minute = 0): number => hour * 60 + minute;
const on = (...days: Day[]) => ({ day }: SimState): boolean => days.includes(weekday(day));
const noSchool = on('Sun');
const school = (state: SimState): boolean => !noSchool(state);
const building = (state: SimState): boolean => farmOf(state).house.work !== null;
const atKiln = (state: SimState): boolean => !building(state);
const haunt = (place: string) => (state: SimState): boolean => accountantAt(state) === place;
/** The real thing takes four days and two men with hoes. */
const digging = (state: SimState): boolean => roadStep(state) === 'digging';
const worried = (state: SimState): boolean => !['unasked', 'open'].includes(roadStep(state));

export const CAST = {
  dharampal: {
    name: 'Dharampal', about: 'Owns plot 214/2, or his late brother does',
    posts: [
      { from: h(5), to: h(9), x: 1066, y: 826, pose: sit }, { from: h(9), to: h(12), x: 846, y: 800, pose: sit }, { from: h(12), to: h(15, 30), x: 1118, y: 826 },
      { from: h(15, 30), to: h(20), x: 878, y: 802, pose: sit }, { from: h(20), to: h(22), x: 1066, y: 826, pose: sit },
    ],
  },
  bimla: {
    name: 'Bimla', about: 'Head of the village council',
    posts: [{ from: h(5), to: h(7), x: 1534, y: 668 }, { from: h(9), to: h(17), x: 1022, y: 662 }, { from: h(17), to: h(20), x: 1010, y: 768 }],
  },
  munni: {
    name: 'Munni', about: 'Ten years old. Keeps the register of holes',
    posts: [{ from: h(7), to: h(8), x: 1130, y: 664 }, { from: h(14), to: h(16), x: 1082, y: 666, when: school }, { from: h(8), to: h(16), x: 1082, y: 666, when: noSchool }, { from: h(16), to: h(19), x: 1014, y: 710 }],
  },
  salma: { name: 'Salma', about: 'Runs the dairy at Sweetwell', posts: [{ from: h(4), to: h(18, 30), x: 1552, y: 666 }, { from: h(18, 30), to: h(21), x: 1650, y: 800 }] },
  pooja: { name: 'Pooja', about: 'Nineteen. District wrestling, 57 kilos', posts: [{ from: h(5), to: h(9), x: 1728, y: 796 }, { from: h(10), to: h(14), x: 1600, y: 804 }, { from: h(16), to: h(20), x: 1728, y: 796 }] },
  harpal: { name: 'Master Harpal', about: 'Taught everybody here to read, twice', posts: [{ from: h(8), to: h(14), x: 1172, y: 664, when: school }, { from: h(9), to: h(20), x: 906, y: 802, pose: sit }] },
  phoolwati: { name: 'Phoolwati', about: 'Eighty-one. The well is hers in everything but writing', posts: [{ from: h(6), to: h(12), x: 1746, y: 664, pose: sit }, { from: h(15), to: h(19, 30), x: 1746, y: 664, pose: sit }] },
  girdhari: { name: 'Girdhari', about: 'Keeps the temple. Owns half a ladder', posts: [{ from: h(5), to: h(13), x: 832, y: 664 }, { from: h(13), to: h(16), x: 858, y: 664, pose: sit }, { from: h(16), to: h(21), x: 832, y: 664 }] },
  yusuf: { name: 'Yusuf', about: 'Keeps the mosque. Owns the other half', posts: [{ from: h(5), to: h(13), x: 908, y: 664 }, { from: h(13), to: h(16), x: 878, y: 664, pose: sit }, { from: h(16), to: h(21), x: 908, y: 664 }] },
  lalit: { name: 'Lalit', about: 'Groceries, petrol in bottles, four bars of signal', posts: [{ from: h(7), to: h(21, 30), x: 716, y: 664 }] },
  kamla: { name: 'Kamla', about: 'His neighbour on the east side. Onions', posts: [{ from: h(6), to: h(11), x: 530, y: 812, pose: bend }, { from: h(11), to: h(15), x: 1196, y: 826 }, { from: h(15), to: h(19), x: 530, y: 812, pose: bend }, { from: h(19), to: h(21), x: 1196, y: 826, pose: sit }] },
  jagdish: {
    name: 'Jagdish', about: 'Village accountant for eleven villages. His coat is always in',
    posts: [{ from: h(9, 30), to: h(17, 30), x: 1380, y: 988, pose: sit, when: haunt('canal') }, { from: h(9, 30), to: h(17, 30), x: 1690, y: 664, pose: sit, when: haunt('well') }, { from: h(9, 30), to: h(17, 30), x: 916, y: 816, pose: eat, when: haunt('tree') }],
  },
  tony: { name: 'Tony', about: 'Good Roads. Three contracts, one road, no road', posts: [{ from: h(11), to: h(16), x: 972, y: 664, when: state => worried(state) && on('Mon', 'Thu', 'Sat')(state) }] },
  rathi: { name: 'Engineer Rathi', about: 'Public works. Keeps the measurement book', posts: [{ from: h(10), to: h(16), x: 1042, y: 664, when: on('Mon', 'Tue', 'Wed', 'Thu', 'Fri') }] },
  meena: { name: 'Meena', about: 'Lays bricks straighter than the law requires', posts: [{ from: h(7), to: h(18), x: 252, y: 758, when: building }, { from: h(7), to: h(18), x: 1636, y: 82, when: atKiln }, { from: h(18), to: h(21), x: 1716, y: 82, pose: sit, when: atKiln }] },
  suresh: { name: 'Suresh', about: 'Builds. Knows a man for the rest', posts: [{ from: h(7), to: h(18), x: 2040, y: 666, when: state => roadStep(state) === 'roller' }, { from: h(7), to: h(18), x: 278, y: 762, when: building }, { from: h(7), to: h(21), x: 1736, y: 84, when: atKiln }] },
  balli: { name: 'Balli', about: 'Drives a truck to Jaipur and back. Reads', posts: [{ from: h(11), to: h(23), x: 404, y: 252, pose: sit }] },
  bittu: { name: 'Bittu', about: 'Ready farmhouses. No paperwork', posts: [{ from: h(10), to: h(19), x: 1028, y: 262 }] },
  trader1: { name: 'A trader in a red turban', about: '', posts: [{ from: h(16), to: h(20), x: 2050, y: 826, when: ringOpen }] },
  trader2: { name: 'A trader who may be asleep', about: '', posts: [{ from: h(16), to: h(20), x: 2036, y: 842, pose: sit, when: ringOpen }] },
  trader3: { name: 'A trader with a calculator', about: '', posts: [{ from: h(16), to: h(20), x: 2054, y: 858, when: ringOpen }] },
  farmer1: { name: 'A man with a hoe', about: '', posts: [{ from: h(8), to: h(18), x: 1180, y: 706, pose: bend, when: digging }, { from: h(6), to: h(11), x: 1366, y: 812, pose: bend }, { from: h(11), to: h(16), x: 934, y: 804, pose: sit }, { from: h(16), to: h(19), x: 1366, y: 812, pose: bend }] },
  farmer2: { name: 'A man looking at a field', about: '', posts: [{ from: h(8), to: h(18), x: 1240, y: 668, when: digging }, { from: h(7), to: h(18), x: 1454, y: 668 }] },
  woman1: { name: 'A woman with two buckets', about: '', posts: [{ from: h(5, 30), to: h(9), x: 992, y: 780 }, { from: h(17), to: h(19), x: 992, y: 780 }, { from: h(9), to: h(17), x: 1960, y: 784, when: ({ day }) => marketDay(day) }] },
  woman2: { name: 'A woman choosing seeds', about: '', posts: [{ from: h(9), to: h(19), x: 2016, y: 776, when: ({ day }) => marketDay(day) }] },
  boy1: { name: 'A boy with a tyre', about: '', posts: [{ from: h(15), to: h(18, 30), x: 806, y: 718 }] },
  boy2: { name: 'The other boy', about: '', posts: [{ from: h(15), to: h(18, 30), x: 826, y: 724 }] },
  girl1: { name: 'A girl with a goat', about: '', posts: [{ from: h(9), to: h(18), x: 1680, y: 716, when: noSchool }, { from: h(14, 30), to: h(18), x: 1680, y: 716 }] },
} as const satisfies Partial<Record<VillagerId, Villager>>;
export type Who = keyof typeof CAST;
export const villager = (who: Who): Villager => CAST[who];

/** The ones with stories. */
export const KNOWN = (Object.keys(CAST) as Who[]).filter(who => villager(who).about);

/** Where somebody is now, or null when they are indoors or somewhere else. */
export const postOf = (state: SimState, who: Who): Post | null =>
  villager(who).posts.find(({ from, to, when }) => state.minuteOfDay >= from && state.minuteOfDay < to && (when?.(state) ?? true)) ?? null;
