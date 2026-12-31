import type { BikeId } from '../../art/gali/bikes.ts';
import { POSTS } from '../../art/gali/plan.ts';
import type { ThingId } from '../../art/gali/things.ts';

export interface Standing { thing: ThingId; x: number; y: number; solid?: readonly [w: number, h: number]; flip?: boolean }

/** Things nobody has moved since they were put down for a minute. */
export const STANDING: readonly Standing[] = [
  { thing: 'drum-blue', x: 143, y: 151, solid: [12, 3] }, { thing: 'bucket-red', x: 235, y: 153 },
  { thing: 'barber-chair', x: 447, y: 156, solid: [11, 5] }, { thing: 'chair', x: 440, y: 202, solid: [2, 6] }, { thing: 'pump-box', x: 420, y: 207, solid: [4, 8] },
  { thing: 'tap', x: 498, y: 155, solid: [8, 5] }, { thing: 'water-slate', x: 548, y: 140 }, { thing: 'drum-blue', x: 540, y: 154, solid: [12, 5] }, { thing: 'drum-grey', x: 553, y: 153, solid: [12, 4] },
  { thing: 'ironing', x: 634, y: 159, solid: [31, 6] }, { thing: 'tree', x: 610, y: 207, solid: [24, 9] },
  { thing: 'sack', x: 814, y: 158, solid: [12, 5] }, { thing: 'stool', x: 951, y: 164, solid: [12, 6] },
  ...POSTS.map(({ x, y }) => ({ thing: 'post' as const, x, y, solid: [4, 4] as const })),
];

export interface Parking {
  bike: BikeId;
  x: number;
  y: number;
  /** 0 right, 1 down, 2 left, 3 up. */
  heading: number;
  owner: string;
}

/** Where everybody leaves theirs: along the south wall, out of the way of whoever walks. */
export const PARKED: readonly Parking[] = [
  { bike: 'bike-silver', x: 222, y: 203, heading: 0, owner: 'Qadir' },
  { bike: 'bike-pink', x: 284, y: 203, heading: 2, owner: 'Lovely' },
  { bike: 'bike-maroon', x: 340, y: 203, heading: 0, owner: 'Ashok' },
  { bike: 'bike-blue', x: 372, y: 203, heading: 0, owner: 'Alok' },
  { bike: 'bike-covered', x: 492, y: 203, heading: 0, owner: 'Shabnam' },
  { bike: 'bike-green', x: 648, y: 203, heading: 2, owner: 'Baldev' },
  { bike: 'bike-black', x: 684, y: 203, heading: 0, owner: 'Rekha' },
  ...(['bike-cream', 'bike-black', 'bike-maroon', 'bike-silver', 'bike-sheet', 'bike-blue'] as const)
    .map((bike, i) => ({ bike, x: 800 + i * 13, y: 197, heading: 3, owner: ['Firoz', 'Ashok', 'Lovely', 'Qadir', 'Baldev', 'Alok'][i] })),
];
