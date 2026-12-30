import type { SpotId } from '../../life/stall/gear.ts';
import type { Stall } from '../../life/stall.ts';
import type { Point } from '../world.ts';

/** One pitch in the city. Everything but `at` is measured from the feet of the stall. */
export interface Site {
  at: Point;
  /** Where people stand with a glass, nearest first. */
  stands: readonly Point[];
  benches: readonly Point[];
  /** Height of the footpath people come along. */
  lane: number;
  /** Which ways they come from and go to: -1 is the left. */
  sides: readonly number[];
  /** Where somebody waits who wants a word. */
  caller: Point;
}

export const SITES: Record<SpotId, Site> = {
  market: {
    at: { x: 1714, y: 286 }, lane: 41, sides: [-1, 1], caller: { x: -38, y: 20 },
    stands: [{ x: -8, y: 11 }, { x: 13, y: 13 }, { x: -25, y: 14 }, { x: 28, y: 25 }, { x: 8, y: 30 }],
    benches: [{ x: -46, y: 38 }, { x: 20, y: 44 }],
  },
  metro: {
    at: { x: 1407, y: 750 }, lane: 35, sides: [-1], caller: { x: 40, y: 14 },
    stands: [{ x: -8, y: 11 }, { x: 13, y: 13 }, { x: -26, y: 14 }, { x: 28, y: 22 }, { x: 4, y: 28 }],
    benches: [{ x: -52, y: 28 }, { x: 52, y: 40 }],
  },
  campus: {
    at: { x: 1500, y: 1024 }, lane: 26, sides: [-1, 1], caller: { x: 48, y: 8 },
    stands: [{ x: -8, y: 11 }, { x: 13, y: 13 }, { x: -26, y: 12 }, { x: 30, y: 20 }, { x: 6, y: 25 }],
    benches: [{ x: -52, y: 14 }, { x: -52, y: 27 }],
  },
};

export const siteOf = ({ spot }: Pick<Stall, 'spot'>): Site => SITES[spot as SpotId] ?? SITES.market;
/** He stands here when he works, and people talk to him from the other side. */
export const COUNTER: Point = { x: 0, y: 8 };
