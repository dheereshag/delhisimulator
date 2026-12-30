import type { Treadmill } from '../../../minigames/gym/treadmill.ts';
import { frameOf, paintBody } from '../body.ts';
import { tones, type Clay } from '../clay.ts';
import { tube, type Finish } from '../gear.ts';
import { add, vec, type Vec } from '../vec.ts';
import { face, shot } from './shot.ts';

const DECK = -9;
const HALF = 62;
const RUBBER = tones('#24222a');
const STRIPE = tones('#4a4853');

function belt(clay: Clay, rolled: number): void {
  clay.crate(vec(0, DECK + 1.5, 0), 34, 3, HALF * 2, RUBBER);
  for (let i = 0; i < 6; i++) {
    const z = HALF - 3 - ((i * 21 + rolled) % 126);
    if (Math.abs(z) < HALF - 2) clay.crate(vec(0, DECK - 0.2, z), 33, 0.8, 3, STRIPE);
  }
}

function rails(clay: Clay, { frame, accent, steel }: Finish): void {
  for (const side of [-1, 1]) {
    clay.crate(vec(side * 19, DECK + 2, 0), 5, 7, HALF * 2 + 10, frame);
    tube(clay, vec(side * 19, DECK, HALF - 4), vec(side * 18, -78, HALF + 6), 2.2, frame);
    tube(clay, vec(side * 18, -62, HALF + 4), vec(side * 18, -58, HALF - 26), 1.7, steel);
  }
  clay.crate(vec(0, -80, HALF + 7), 42, 16, 5, frame);
  clay.crate(vec(0, -80, HALF + 4), 30, 10, 1.4, accent);
}

/** One leg of a run: `phase` is in turns, and the foot is on the belt for the first half of it. */
function footAt(phase: number, long: number): { at: Vec; heel: number } {
  const t = ((phase % 1) + 1) % 1;
  if (t < 0.5) return { at: vec(0, DECK - 5, long * (0.5 - 2 * t)), heel: t > 0.36 ? (t - 0.36) * 40 : 0 };
  const swing = (t - 0.5) * 2;
  return { at: vec(0, DECK - 5 - 21 * Math.sin(swing * Math.PI) ** 0.8, long * (swing - 0.5)), heel: 7 * (1 - swing) };
}

export const treadmill = shot<Treadmill>({
  camera: { yaw: 1.02, pitch: 0.18 }, shift: [0, 2],
  still(clay, { finish }) {
    clay.shadow(vec(0, 0, 0), 30, 76);
    rails(clay, finish);
  },
  idle: clay => belt(clay, 0),
  moving(clay, { lifter }, drill) {
    const f = frameOf(lifter);
    const long = 30 + drill.setup.load * 1.4;
    const z = drill.at * 34 - 4;
    const feet = [footAt(drill.stride, long), footAt(drill.stride + 0.5, long)] as const;
    const lift = 2.5 * Math.abs(Math.sin(drill.stride * Math.PI * 2));
    const hip = vec(0, DECK - f.hips + 5 - lift, z);
    const chest = add(hip, vec(0, -f.torso * 0.985, 7 + drill.strainNow * 3));
    const swing = Math.sin(drill.stride * Math.PI * 2);
    const hand = (side: number): Vec => add(chest, vec(side * (f.shoulders + 1), 26 - 7 * Math.max(0, swing * side), 9 + 13 * swing * side));
    belt(clay, drill.rolled * 1.6);
    paintBody(clay, lifter, {
      hip, chest, front: vec(0, 0.1, 1), hands: [hand(-1), hand(1)], elbows: [vec(-0.3, 0.6, -1), vec(0.3, 0.6, -1)],
      ankles: [add(feet[0].at, vec(-6, 0, z)), add(feet[1].at, vec(6, 0, z))], heels: [feet[0].heel, feet[1].heel], knees: [vec(0, -0.1, 1), vec(0, -0.1, 1)],
      breath: drill.breath, head: { yaw: 0, nod: Math.round(lift / 2), ...face(drill) },
    });
    return add(chest, vec(0, -16, 14));
  },
});
