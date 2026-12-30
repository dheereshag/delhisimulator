import type { HouseId } from '../../life/gym.ts';
import type { StationId } from '../../life/gym/training.ts';
import type { Drill } from '../../minigames/gym/drill.ts';
import { DRILLS, type MoveId } from '../../minigames/gym/stations.ts';
import { Pix, type Sprite } from '../pix.ts';
import type { Lifter } from './body.ts';
import { Clay } from './clay.ts';
import { FINISH } from './gear.ts';
import { SHOTS } from './moves/index.ts';
import type { Cast, Shot } from './moves/shot.ts';
import { regular } from './regulars.ts';

/** The street is drawn at a quarter of the size of the close-ups. */
const SHRINK = 4;
const BIG = { w: 336, h: 240, foot: [168, 200] } as const;
export const MINI = { w: BIG.w / SHRINK, h: BIG.h / SHRINK, foot: [BIG.foot[0] / SHRINK, BIG.foot[1] / SHRINK] } as const;
/** Of the sixteen pixels that become one, this many have to be there. */
const ENOUGH = 5;

/** The commonest colour of every block. Averages would only make mud. */
function shrink(from: Uint32Array, p: Pix): void {
  const counts = new Map<number, number>();
  const out = new Uint32Array(p.data.buffer);
  for (let y = 0; y < MINI.h; y++) for (let x = 0; x < MINI.w; x++) {
    counts.clear();
    let [filled, most, best] = [0, 0, 0];
    for (let i = 0; i < SHRINK * SHRINK; i++) {
      const color = from[(y * SHRINK + (i >> 2)) * BIG.w + x * SHRINK + (i & 3)];
      if (color >>> 24 < 200) continue;
      filled++;
      const n = (counts.get(color) ?? 0) + 1;
      counts.set(color, n);
      if (n > most) [most, best] = [n, color];
    }
    if (filled >= ENOUGH) out[y * p.w + x] = best;
  }
}

function clayFor(shot: Shot<Drill>): Clay {
  const { camera, shift: [dx, dy] = [0, 0] } = shot.afar ?? shot;
  return new Clay(BIG.w, BIG.h, BIG.foot[0] + dx, BIG.foot[1] + dy, camera);
}

function pixOf(clay: Clay): Pix {
  const out = new Uint32Array(BIG.w * BIG.h);
  clay.onto(out, false);
  const p = new Pix(MINI.w, MINI.h);
  shrink(out, p);
  p.outline();
  return p;
}

/** Copies a finished picture into whichever frame is being drawn. */
function stamp(p: Pix, from: Pix): void {
  const pixels = new Uint32Array(from.data.buffer);
  pixels.forEach((color, i) => {
    if (color) p.dot(i % from.w, Math.floor(i / from.w), '#' + ((color & 255) << 16 | color & 0xff00 | color >> 16 & 255).toString(16).padStart(6, '0'));
  });
}

const cast = (house: HouseId, load: number, lifter: Lifter = regular('hari')): Cast => ({ lifter, other: lifter, finish: FINISH[house], load });

/** A machine nobody is using. */
export function empty(house: HouseId, move: MoveId, load: number): Sprite {
  return { w: MINI.w, h: MINI.h, draw: p => {
    const clay = clayFor(SHOTS[move]);
    SHOTS[move].still(clay, cast(house, load));
    SHOTS[move].idle?.(clay, cast(house, load));
    stamp(p, pixOf(clay));
  } };
}

type Moment = Partial<Drill> & Record<string, unknown>;

/** Somebody who is using it, at one moment. */
function moment(house: HouseId, station: StationId, load: number, lifter: Lifter, change: Moment): (p: Pix) => void {
  return p => {
    const drill = new DRILLS[station]({ load, strain: 0.7, goal: 8, coach: true, wonky: 0, roll: () => 0.5 });
    Object.assign(drill, { time: 1 }, change);
    const clay = clayFor(SHOTS[station]);
    SHOTS[station].still(clay, cast(house, load, lifter));
    SHOTS[station].moving(clay, cast(house, load, lifter), drill);
    stamp(p, pixOf(clay));
  };
}

/** A few moments of an exercise, and the order in which somebody goes through them. */
export const ROUTINES: Partial<Record<StationId, { moments: readonly Moment[]; order: readonly number[]; pace: number }>> = {
  deadlift: { moments: [{ height: 0, tension: 1 }, { height: 0.4 }, { height: 1 }], order: [0, 0, 0, 0, 1, 2, 2, 2, 1], pace: 0.24 },
  bench: { moments: [{ height: 1 }, { height: 0.5 }, { height: 0.05 }], order: [0, 0, 1, 2, 2, 1], pace: 0.3 },
  squat: { moments: [{ depth: 0 }, { depth: 0.5 }, { depth: 1 }], order: [0, 0, 0, 1, 2, 1], pace: 0.3 },
  cable: { moments: [{ pull: 0 }, { pull: 0.5 }, { pull: 1 }], order: [0, 1, 2, 2, 1, 0], pace: 0.24 },
  row: { moments: [{ legs: 0, back: 0, arms: 0 }, { legs: 1, back: 0.4, arms: 0, metres: 1 }, { legs: 1, back: 1, arms: 1, metres: 2 }], order: [0, 1, 2, 1], pace: 0.34 },
  treadmill: { moments: [0, 0.25, 0.5, 0.75].map(stride => ({ stride, rolled: stride * 8 })), order: [0, 1, 2, 3], pace: 0.16 },
};

/** All of those moments, one frame each. */
export function strip(house: HouseId, station: StationId, load: number, lifter: Lifter): Sprite {
  const { moments } = ROUTINES[station]!;
  return { w: MINI.w, h: MINI.h, frames: moments.length, draw: (p, frame) => moment(house, station, load, lifter, moments[frame])(p) };
}
