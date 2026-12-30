import type { Drill } from '../../../minigames/gym/drill.ts';
import type { Lifter, Pose } from '../body.ts';
import type { Camera, Clay } from '../clay.ts';
import type { Finish } from '../gear.ts';
import { vec, type Vec } from '../vec.ts';

/** The clay is this many pixels, with the middle of the floor at `foot`. */
export const FRAME = { w: 330, h: 236, foot: [165, 196] } as const;

export interface Cast {
  lifter: Lifter;
  /** Whoever stands behind him, or whom he stands behind. */
  other: Lifter;
  finish: Finish;
  load: number;
}

/** How one exercise is filmed. */
export interface Shot<D extends Drill> {
  camera: Camera;
  /** Pixels the whole thing is moved to sit well in the picture. */
  shift?: readonly [x: number, y: number];
  /** Another place to see it from across the room, where the close-up would be a riddle. */
  afar?: { camera: Camera; shift: readonly [x: number, y: number] };
  /** What never moves. Drawn once. */
  still: (clay: Clay, cast: Cast) => void;
  /** What lies there when nobody is using it. */
  idle?: (clay: Clay, cast: Cast) => void;
  /** Everything else. Returns where his mouth is, for his breath. */
  moving: (clay: Clay, cast: Cast, drill: D) => Vec;
}

export const shot = <D extends Drill>(made: Shot<D>): Shot<D> => made;

/** What his face has to say about it. */
export function face({ breath, strainNow, time }: Drill): Pick<Pose['head'], 'mouth' | 'flush' | 'blink'> {
  const hard = strainNow > 0.72;
  return {
    mouth: hard ? 'grit' : breath < 0.45 && strainNow > 0.25 ? 'open' : 'shut',
    flush: Math.max(0, strainNow - 0.35) * 1.3,
    blink: strainNow > 0.92 || time % 3.4 < 0.12,
  };
}

/** Muscles at the end of what they can do. */
export const shiver = ({ strainNow, time }: Drill, size = 1): number => Math.max(0, strainNow - 0.62) * 2.6 * size * Math.sin(time * 61);

export const DOWN = vec(0, 1);
export const FRONT = vec(0, 0, 1);
export const BACK = vec(0, 0, -1);
export const pair = (x: number, y: number, z: number): [Vec, Vec] => [vec(-x, y, z), vec(x, y, z)];
