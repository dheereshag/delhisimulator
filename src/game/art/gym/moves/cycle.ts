import type { Cycle } from '../../../minigames/gym/cycle.ts';
import { frameOf, paintBody } from '../body.ts';
import { tones } from '../clay.ts';
import { tube, wheel } from '../gear.ts';
import { add, vec, type Vec } from '../vec.ts';
import { face, pair, shiver, shot } from './shot.ts';

const CRANK = vec(0, -27, 4);
const FLY = vec(0, -23, 48);
const ARM = 10;
const SEAT = 68;
/** His ankle over the lower pedal. */
const LOWEST = 23;

/** A bicycle that has been told to stay. Going uphill, he stands. */
export const cycle = shot<Cycle>({
  camera: { yaw: 1.12, pitch: 0.12 }, shift: [0, 2],
  still(clay, { finish }) {
    clay.shadow(vec(0, 0, 8), 22, 66);
    for (const z of [-44, 62]) tube(clay, vec(-16, -2, z), vec(16, -2, z), 2.4, finish.frame);
    tube(clay, vec(0, -3, -44), CRANK, 3, finish.frame);
    tube(clay, CRANK, FLY, 2.6, finish.frame);
    tube(clay, FLY, vec(0, -3, 62), 2.6, finish.frame);
    tube(clay, CRANK, vec(0, -61, -20), 2.6, finish.frame);
    tube(clay, add(FLY, vec(0, 0, -4)), vec(0, -84, 34), 2.6, finish.frame);
    clay.limb([vec(0, -64, -30), vec(0, -65, -12)], [6, 3], finish.pad);
    tube(clay, vec(-15, -88, 38), vec(15, -88, 38), 1.8, finish.steel);
    clay.crate(vec(0, -96, 40), 14, 10, 2, tones('#17131a'));
  },
  idle: (clay, { finish }) => void wheel(clay, FLY, 21, 5, finish.accent, finish.steel, 0, 6),
  moving(clay, { lifter, finish }, drill) {
    const f = frameOf(lifter);
    const { thigh } = lifter.sitter.measures;
    const up = Math.max(0, Math.min(1, drill.slope * 2.4));
    const angle = drill.turn * Math.PI;
    const pedal = (side: number): Vec => add(CRANK, vec(side * 9, -Math.cos(angle) * ARM * side, Math.sin(angle) * ARM * side));
    const high = Math.min(SEAT + thigh + 9 * up, LOWEST + 2 * f.leg * 0.97);
    const hip = vec(Math.sin(angle) * 2.5 * up, -high, -20 + 13 * up);
    const chest = add(hip, vec(0, -f.torso * 0.82, f.torso * 0.56));
    wheel(clay, FLY, 21, 5, finish.accent, finish.steel, -drill.at * 0.9, 6);
    clay.disc(add(CRANK, vec(-6)), vec(1, 0, 0), 8, 2, finish.steel);
    paintBody(clay, lifter, {
      hip, chest, front: vec(0, 0.7, 1), hands: [vec(-12, -90, 38 + shiver(drill, 0.5)), vec(12, -90, 38)], elbows: pair(0.6, 1, 0),
      ankles: [add(pedal(-1), vec(0, -6, -5)), add(pedal(1), vec(0, -6, -5))], knees: pair(0.1, -0.3, 1), toes: vec(0, 0.12, 1),
      breath: drill.breath, head: { yaw: 0, nod: 1 + Math.round(up), ...face(drill) },
    });
    for (const side of [-1, 1]) {
      tube(clay, add(CRANK, vec(side * 5)), add(pedal(side), vec(-side * 3)), 1.4, finish.steel);
      clay.crate(pedal(side), 8, 2, 10, finish.frame);
    }
    return add(chest, vec(0, -14, 14));
  },
});
