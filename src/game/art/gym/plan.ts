import type { DressingId } from './dressing.ts';
import type { HouseId } from '../../life/gym.ts';
import type { StationId } from '../../life/gym/training.ts';
import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';

/** All three gyms stand on the same stage, one at a time. Everything here is measured from its corner. */
export const ROOM = { w: STAGES.gym.rect[2], h: STAGES.gym.rect[3], wall: 108 } as const;
const [LEFT, TOP] = STAGES.gym.rect;

export interface Spot2 { x: number; y: number }
export const place = ({ x, y }: Spot2): Spot2 => ({ x: LEFT + x, y: TOP + y });
export const placeRect = ([x, y, w, h]: Rect): Rect => [LEFT + x, TOP + y, w, h];

/** Where he comes in and goes out, on all three floors. */
export const EXIT = { x: 44, y: 124 } as const;

/** Machines by the middle of their floor. A second copy of one is for somebody else to stand in. */
export type Layout = Partial<Record<StationId, Spot2>>;

const IRON: Layout = { squat: { x: 262, y: 166 }, bench: { x: 366, y: 188 }, cable: { x: 468, y: 158 }, deadlift: { x: 262, y: 244 }, rope: { x: 384, y: 262 }, plank: { x: 486, y: 262 } };

export const LAYOUT: Record<HouseId, Layout> = {
  popular: { ...IRON, battle: { x: 612, y: 236 } },
  fittown: { ...IRON, treadmill: { x: 566, y: 160 }, cycle: { x: 636, y: 238 }, battle: { x: 580, y: 268 } },
  twentyfour: { ...IRON, treadmill: { x: 566, y: 160 }, row: { x: 570, y: 214 }, cycle: { x: 664, y: 226 }, battle: { x: 580, y: 272 } },
};

/** What a machine takes up on the floor, around its middle. Mats and ropes can be walked over. */
export const SOLID: Partial<Record<StationId, Rect>> = {
  squat: [-15, -10, 36, 10], bench: [-15, -12, 30, 16], cable: [-10, -8, 26, 8], deadlift: [-18, -4, 36, 6], treadmill: [-17, -4, 36, 8], row: [-19, -3, 40, 5], cycle: [-14, -3, 30, 5],
};

/** Where he stands to begin, seen from the machine. */
export const APPROACH: Spot2 = { x: 0, y: 14 };

export type ThingId = 'desk' | 'board' | 'towels' | 'food' | 'offers' | 'scale';
export const THINGS: Record<HouseId, Partial<Record<ThingId, Spot2>>> = {
  popular: { desk: { x: 116, y: 176 }, board: { x: 168, y: 120 }, food: { x: 694, y: 136 }, towels: { x: 624, y: 120 }, scale: { x: 206, y: 262 } },
  fittown: { desk: { x: 116, y: 172 }, board: { x: 196, y: 120 }, food: { x: 158, y: 176 }, towels: { x: 706, y: 122 } },
  twentyfour: { desk: { x: 116, y: 172 }, board: { x: 214, y: 120 }, food: { x: 690, y: 142 }, towels: { x: 624, y: 120 } },
};

/** What only stands about: the middle of its feet, and how wide it is to somebody who walks into it. */
const DRESSING: Record<HouseId, readonly (readonly [thing: DressingId, x: number, y: number, wide: number])[]> = {
  popular: [['workbench', 342, 128, 56], ['cylinders', 398, 126, 22], ['oilplant', 96, 124, 12], ['waterpot', 224, 126, 14], ['tyres', 42, 252, 22], ['painttins', 122, 274, 48], ['tyres', 716, 262, 22]],
  fittown: [['dumbbells-fittown', 352, 126, 74], ['cooler', 412, 128, 14], ['standee', 662, 128, 18], ['ball', 48, 236, 14], ['ball', 72, 254, 14], ['oilplant', 742, 126, 12]],
  twentyfour: [['dumbbells-twentyfour', 352, 126, 74], ['cooler', 412, 128, 14], ['palm', 92, 128, 12], ['sofa', 98, 250, 62], ['palm', 44, 252, 12], ['palm', 736, 262, 12], ['tripod', 620, 174, 10]],
};
const dressed = (house: HouseId): { thing: string; x: number; y: number }[] => DRESSING[house].map(([thing, x, y]) => ({ thing, x, y }));
const inTheWay = (house: HouseId): Rect[] => DRESSING[house].map(([, x, y, wide]) => [x - wide / 2, y - 6, wide, 6]);

/** Where the furniture stands, by the middle of its feet. */
export const STANDING: Record<HouseId, readonly { thing: string; x: number; y: number }[]> = {
  popular: [{ thing: 'desk-popular', x: 115, y: 164 }, { thing: 'scale', x: 206, y: 262 }, ...dressed('popular')],
  fittown: [{ thing: 'desk-fittown', x: 128, y: 162 }, ...dressed('fittown')],
  twentyfour: [{ thing: 'desk-twentyfour', x: 128, y: 162 }, { thing: 'bar', x: 693, y: 132 }, ...dressed('twentyfour')],
};

/** Middle of each starburst on FitTown's wall. */
export const BURSTS: readonly Spot2[] = [{ x: 306, y: 40 }, { x: 420, y: 46 }, { x: 640, y: 40 }];

/** Solid furniture that belongs to a room and not to a machine. */
export const FURNITURE: Record<HouseId, readonly Rect[]> = {
  popular: [[92, 150, 46, 14], [674, 108, 46, 14], [196, 256, 20, 6], ...inTheWay('popular')],
  fittown: [[92, 146, 72, 16], ...inTheWay('fittown')],
  twentyfour: [[92, 146, 72, 16], [652, 112, 82, 20], ...inTheWay('twentyfour')],
};
