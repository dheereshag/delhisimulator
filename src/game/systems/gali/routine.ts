import { digging } from '../../life/lane.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import type { NeighbourId } from '../../art/gali/neighbours.ts';
import { festiveHours } from '../festivals/posts.ts';
import type { Facing } from './actor.ts';

/** Where somebody is for part of the day. Nowhere at all means indoors, or at work, or asleep. */
export interface Post {
  from: number; to: number; x: number; y: number; pose?: number; face?: Facing; sundays?: boolean; schooldays?: boolean;
  /** Only while the council has the lane open. */
  crew?: boolean;
  /** Walks in from the main road, or away to it, instead of using a door. */
  comes?: 'road'; goes?: 'road';
}

const DAWN = 300;
/** Baldev teaches whoever sits down, on school nights, once there is no customer to weigh anything for. */
const CLASS = { from: 1135, to: 1200 } as const;
export const inClass = (day: number, minute: number): boolean => day % 7 !== 0 && minute >= CLASS.from && minute < CLASS.to;
const { sit, bend, clap } = POSE;

/** The lane's day. Hours past midnight belong to the evening before. */
export const ROUTINE: Partial<Record<NeighbourId, readonly Post[]>> = {
  kanta: [{ from: DAWN, to: 455, x: 512, y: 366, face: 'left' }, { from: 455, to: 620, x: 521, y: 357, pose: sit }, { from: 1020, to: 1085, x: 512, y: 366, face: 'left' }, { from: 1085, to: 1330, x: 521, y: 357, pose: sit }],
  qadir: [{ from: 420, to: 520, x: 176, y: 160 }, { from: 520, to: 780, x: 196, y: 157, pose: sit }, { from: 930, to: 1290, x: 196, y: 157, pose: sit }],
  ramphal: [{ from: DAWN, to: 600, x: 82, y: 168, face: 'left' }, { from: 960, to: 1200, x: 82, y: 168, face: 'left' }, { from: 1200, to: 1320, x: 590, y: 394, pose: sit }],
  harbans: [{ from: 390, to: 1130, x: 433, y: 207, pose: sit }, { from: 1130, to: 1320, x: 601, y: 392, pose: sit }],
  shabnam: [{ from: 560, to: 1290, x: 475, y: 358 }],
  pinky: [{ from: 415, to: 455, x: 654, y: 360, schooldays: true }, { from: 540, to: 1130, x: 572, y: 394, sundays: true }, { from: 950, to: CLASS.from, x: 572, y: 394, schooldays: true }, { ...CLASS, x: 572, y: 392, pose: sit, schooldays: true }],
  gudiya: [{ from: 415, to: 455, x: 644, y: 368, face: 'right', schooldays: true }, { from: 540, to: 1110, x: 552, y: 390, sundays: true }, { from: 960, to: CLASS.from, x: 552, y: 390, schooldays: true }, { ...CLASS, x: 582, y: 398, pose: sit, schooldays: true }],
  sonu: [{ from: 560, to: 1120, x: 560, y: 374, sundays: true }, { from: 955, to: CLASS.from, x: 560, y: 374, schooldays: true }, { ...CLASS, x: 568, y: 401, pose: sit, schooldays: true }],
  baldev: [{ from: 540, to: 1200, x: 778, y: 532, pose: sit, sundays: true }, { from: 540, to: CLASS.from, x: 778, y: 532, pose: sit, schooldays: true }, { ...CLASS, x: 556, y: 389, face: 'right', schooldays: true }, { from: 1200, to: 1310, x: 618, y: 392, pose: sit }],
  lovely: [{ from: 440, to: 520, x: 250, y: 160 }, { from: 600, to: 800, x: 252, y: 159, pose: clap }, { from: 960, to: 1230, x: 252, y: 159 }],
  ashok: [{ from: 420, to: 555, x: 312, y: 160, face: 'left' }, { from: 1130, to: 1320, x: 316, y: 158, pose: sit }],
  alok: [{ from: 425, to: 550, x: 392, y: 160, face: 'right' }, { from: 1130, to: 1320, x: 380, y: 158, pose: sit }],
  leela: [{ from: 470, to: 512, x: 648, y: 356, comes: 'road' }, { from: 1230, to: 1290, x: 648, y: 356, goes: 'road' }],
  rekha: [{ from: 510, to: 780, x: 720, y: 444, crew: true, comes: 'road', goes: 'road' }, { from: 840, to: 1020, x: 720, y: 444, crew: true, comes: 'road', goes: 'road' }],
  firoz: [{ from: 400, to: 500, x: 822, y: 545, pose: bend }, { from: 1260, to: 1500, x: 822, y: 545 }],
  omprakash: [{ from: DAWN - 60, to: 395, x: 951, y: 535, pose: sit }, { from: 1230, to: 1320, x: 951, y: 535, pose: sit },
    // Once round, every night, with one eye on the wires.
    { from: 1320, to: 1336, x: 727, y: 470 }, { from: 1336, to: 1354, x: 443, y: 300 }, { from: 1354, to: 1372, x: 230, y: 166 }, { from: 1372, to: 1740, x: 951, y: 535, pose: sit }],
  presser: [{ from: 470, to: 780, x: 634, y: 352, pose: bend }, { from: 870, to: 1140, x: 634, y: 352, pose: bend }],
  barber: [{ from: 470, to: 1210, x: 428, y: 162, face: 'right' }],
};

/** With the electricity gone, the steps are the coolest room in the house. */
export const ON_THE_STEPS: Partial<Record<NeighbourId, Post>> = {
  kanta: { from: 0, to: 1440, x: 521, y: 357, pose: sit }, qadir: { from: 0, to: 1440, x: 196, y: 157, pose: sit }, lovely: { from: 0, to: 1440, x: 254, y: 159, pose: sit },
  ashok: { from: 0, to: 1440, x: 316, y: 158, pose: sit }, alok: { from: 0, to: 1440, x: 380, y: 158, pose: sit }, harbans: { from: 0, to: 1440, x: 601, y: 392, pose: sit },
  shabnam: { from: 0, to: 1440, x: 480, y: 358, pose: sit }, pinky: { from: 0, to: 1440, x: 572, y: 394, pose: sit }, gudiya: { from: 0, to: 1440, x: 560, y: 390, pose: sit },
  leela: { from: 0, to: 1440, x: 648, y: 356, pose: sit }, baldev: { from: 0, to: 1440, x: 778, y: 532, pose: sit }, ramphal: { from: 0, to: 1440, x: 82, y: 168, face: 'left' },
};

export function postAt(who: NeighbourId, day: number, minute: number, dark = false): Post | null {
  if (dark && ON_THE_STEPS[who]) return ON_THE_STEPS[who];
  const sunday = day % 7 === 0;
  const late = minute < DAWN - 60 ? minute + 1440 : minute;
  return (festiveHours(who, day) ?? ROUTINE[who])?.find(({ from, to, sundays, schooldays, crew }) => late >= from && late < to && !(sundays && !sunday) && !(schooldays && sunday) && !(crew && !digging(day))) ?? null;
}
