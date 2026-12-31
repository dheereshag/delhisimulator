import type { NeighbourId } from '../../art/gali/neighbours.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import type { FestivalId } from '../../calendar.ts';
import { occasionOn } from '../../life/festivals.ts';
import type { Post } from '../gali/routine.ts';

type Hours = Partial<Record<NeighbourId, readonly Post[]>>;
const { sit } = POSE;

/** What the lane does instead of its usual day, by festival and by days from it. Whoever is waiting for a box of sweets is also there to take it. */
export const FESTIVE: Partial<Record<`${FestivalId}:${number}`, Hours>> = {
  'diwali:0': {
    kanta: [{ from: 480, to: 1330, x: 521, y: 161, pose: sit }],
    qadir: [{ from: 480, to: 1290, x: 196, y: 157, pose: sit }],
    harbans: [{ from: 480, to: 1320, x: 601, y: 196, pose: sit }],
    lovely: [{ from: 480, to: 1080, x: 234, y: 160, face: 'left' }, { from: 1080, to: 1290, x: 252, y: 159 }],
  },
  // He is at the fire: see bonfire.ts.
  'lohri:0': { harbans: [{ from: 390, to: 1110, x: 440, y: 201, pose: sit }] },
  'holi:-1': { kanta: [{ from: 455, to: 620, x: 521, y: 161, pose: sit }, { from: 960, to: 1330, x: 521, y: 161, pose: sit }] },
  'holi:0': { kanta: [{ from: 480, to: 1330, x: 521, y: 161, pose: sit }] },
  'independence:0': {
    ramphal: [{ from: 420, to: 1200, x: 82, y: 168, face: 'left' }],
    shabnam: [{ from: 420, to: 1290, x: 475, y: 162 }],
    leela: [{ from: 420, to: 1290, x: 652, y: 161 }],
    baldev: [{ from: 420, to: 1200, x: 778, y: 160, pose: sit }],
  },
};

/** Null on a day like any other. */
export function festiveHours(who: NeighbourId, day: number): readonly Post[] | null {
  const today = occasionOn(day);
  return today && (FESTIVE[`${today.id}:${today.since}`]?.[who] ?? null);
}
