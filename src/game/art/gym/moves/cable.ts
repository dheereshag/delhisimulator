import type { Cable } from '../../../minigames/gym/cable.ts';
import { STATIONS } from '../../../life/gym/training.ts';
import { frameOf, paintBody } from '../body.ts';
import { benchSeat, line, stack, tube } from '../gear.ts';
import { add, vec } from '../vec.ts';
import { face, pair, shiver, shot } from './shot.ts';

const SEAT = -34;
const TOP = vec(0, -174, 0);
const STACK = vec(64, 0, -30);

export const cable = shot<Cable>({
  camera: { yaw: 0.42, pitch: 0.1 }, shift: [-18, 6],
  still(clay, { finish }) {
    clay.shadow(vec(10, 0, -10), 74, 30);
    benchSeat(clay, finish, vec(0, SEAT, -4), 26, 30);
    tube(clay, vec(0, 0, -36), vec(0, -178, -36), 3, finish.frame);
    tube(clay, vec(0, -178, -36), add(TOP, vec(0, -4, 6)), 3, finish.frame);
    tube(clay, vec(0, -178, -36), add(STACK, vec(0, -178, -6)), 3, finish.frame);
    clay.disc(TOP, vec(1, 0, 0), 6, 3, finish.accent);
    clay.disc(add(STACK, vec(0, -172, 0)), vec(0, 0, 1), 6, 3, finish.accent);
  },
  idle(clay, { finish }) {
    const at = vec(0, -152, 13);
    stack(clay, finish, STACK, STATIONS.cable.loads.length, 0, 0);
    line(clay, [add(TOP, vec(0, 6)), at], 0.8, finish.steel);
    line(clay, [add(at, vec(-36, 6)), at, add(at, vec(36, 6))], 1.8, finish.steel);
    clay.crate(vec(0, SEAT - 20, 18), 40, 6, 9, finish.pad);
  },
  moving(clay, { lifter, finish, load }, drill) {
    const f = frameOf(lifter);
    const { thigh } = lifter.sitter.measures;
    const hip = vec(0, SEAT - thigh, -2);
    const back = 0.1 + 0.2 * drill.pull;
    const chest = add(hip, vec(0, -f.torso * Math.cos(back), -f.torso * Math.sin(back)));
    const reach = chest.y - f.arm * 0.9;
    const at = vec(shiver(drill), reach + (chest.y + 6 - reach) * drill.pull, 13);
    const wide = f.shoulders + 15;
    const { loads } = STATIONS.cable;
    const rise = (at.y - reach) * 0.9;
    stack(clay, finish, STACK, loads.length, loads.indexOf(load) + 1, rise);
    line(clay, [add(STACK, vec(0, -56 - rise)), add(STACK, vec(0, -168))], 0.7, finish.steel);
    line(clay, [add(TOP, vec(0, 6)), at], 0.8, finish.steel);
    paintBody(clay, lifter, {
      hip, chest, front: vec(0, -0.3, 1), hands: [add(at, vec(-wide, 3)), add(at, vec(wide, 3))], elbows: pair(1, 0.7, -0.35),
      ankles: pair(14, -5, 24), knees: pair(0.3, -1, 1), breath: drill.breath, head: { yaw: 0, nod: -1, ...face(drill) },
    });
    line(clay, [add(at, vec(-wide - 7, 7)), add(at, vec(-wide + 7, 1)), at, add(at, vec(wide - 7, 1)), add(at, vec(wide + 7, 7))], 1.6, finish.steel);
    clay.crate(vec(0, hip.y - thigh - 3, 18), 40, 6, 9, finish.pad);
    return add(chest, vec(0, -16, 12));
  },
});
