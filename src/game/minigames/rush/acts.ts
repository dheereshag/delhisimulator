import { pick, type GuestId } from './orders.ts';

export interface Act {
  /** Shouted when it begins. */
  name: string;
  who: readonly GuestId[];
  /** Seconds it lasts, and seconds between two people. */
  lasts: number;
  every: number;
  fuss: number;
}

interface Crowd { name: string; who: readonly GuestId[] }

const EARLY: readonly Crowd[] = [
  { name: 'First customers', who: ['uncle', 'aunty', 'grandma', 'singer'] },
  { name: 'The morning walkers', who: ['colonel', 'grandma', 'uncle', 'manager'] },
  { name: 'The night shift', who: ['nurse', 'driver', 'singer', 'rider'] },
];
const MIDDLE: readonly Crowd[] = [
  { name: 'College is out', who: ['student', 'student', 'bowler', 'rider'] },
  { name: 'The 8:40 metro', who: ['coder', 'manager', 'nurse', 'student'] },
  { name: 'Shift change', who: ['nurse', 'driver', 'rider', 'coder'] },
  { name: 'The cricket team', who: ['bowler', 'bowler', 'student', 'uncle'] },
];
const LATE: readonly Crowd[] = [
  { name: 'Everybody at once', who: ['aunty', 'uncle', 'coder', 'student', 'driver', 'nurse', 'bowler', 'manager', 'rider'] },
  { name: 'It looks like rain', who: ['aunty', 'manager', 'singer', 'rider', 'grandma', 'coder', 'driver'] },
  { name: 'Five o’clock', who: ['coder', 'manager', 'coder', 'nurse', 'driver', 'student', 'uncle'] },
];

const WEDDING: readonly Crowd[] = [
  { name: 'The aunts', who: ['aunty', 'grandma', 'aunty', 'singer'] },
  { name: 'The uncles', who: ['uncle', 'colonel', 'manager', 'uncle'] },
  { name: 'The groom’s friends', who: ['student', 'coder', 'bowler', 'nurse', 'rider', 'driver'] },
];

/** Three short acts, with a tray for the guests before each of them. */
export const weddingActs = (): Act[] => WEDDING.map((crowd, i) => ({ ...crowd, lasts: 14, every: 2.9 - i * 0.3, fuss: i + 1 }));

/** The three acts of one rush, faster for somebody who has done a few. */
export function actsFor(level: number, random: () => number): Act[] {
  const quick = 1 - Math.min(4, level) * 0.055;
  const fuss = level > 0 ? 1 : 0;
  return [
    { ...pick(random, EARLY), lasts: 16, every: 3.5 * quick, fuss },
    { ...pick(random, MIDDLE), lasts: 20, every: 2.9 * quick, fuss: 2 },
    { ...pick(random, LATE), lasts: 28, every: 2.35 * quick, fuss: 3 },
  ];
}
