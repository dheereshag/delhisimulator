import type { Row } from '../../../minigames/gym/row.ts';
import { frameOf, paintBody } from '../body.ts';
import { tones } from '../clay.ts';
import { line, tube, wheel } from '../gear.ts';
import { add, vec } from '../vec.ts';
import { face, pair, shiver, shot } from './shot.ts';

const RAIL = -20;
const FEET = 34;
const DRUM = vec(0, -26, 74);
const INK = tones('#17131a');

/** From the side, with the water, if there were any, on our right. */
export const row = shot<Row>({
  camera: { yaw: 1.2, pitch: 0.16 }, shift: [6, 0],
  still(clay, { finish }) {
    clay.shadow(vec(0, 0, -4), 24, 96);
    tube(clay, vec(0, RAIL, -76), vec(0, RAIL - 3, 58), 2.6, finish.steel);
    tube(clay, vec(-13, -2, -74), vec(13, -2, -74), 2, finish.frame);
    tube(clay, vec(0, -2, -74), vec(0, RAIL, -74), 2.4, finish.frame);
    tube(clay, vec(-15, -2, 66), vec(15, -2, 66), 2, finish.frame);
    clay.disc(DRUM, vec(1, 0, 0), 23, 9, finish.frame, (u, v) => u > 0.8 ? finish.frame : Math.cos(v * 9) > 0.2 ? INK : finish.steel);
    tube(clay, add(DRUM, vec(0, -20, -6)), add(DRUM, vec(0, -58, -20)), 1.8, finish.frame);
    clay.crate(add(DRUM, vec(0, -64, -22)), 20, 15, 3, INK);
  },
  idle: (clay, { finish }) => void clay.crate(vec(0, RAIL - 5, -20), 19, 5, 20, finish.pad),
  moving(clay, { lifter, finish }, drill) {
    const f = frameOf(lifter);
    const { thigh } = lifter.sitter.measures;
    const far = FEET - 2 * f.leg * (0.5 + 0.44 * drill.legs);
    const hip = vec(0, RAIL - 5 - thigh, far);
    const lean = 0.42 - 0.8 * drill.back;
    const chest = add(hip, vec(0, -f.torso * Math.cos(lean), f.torso * Math.sin(lean)));
    const ribs = vec(0, chest.y + 19, chest.z + lifter.sitter.measures.chestOut + 4);
    const stretched = vec(0, chest.y + 14, chest.z + f.arm * 0.96);
    const handle = add(stretched, vec(0, ribs.y - stretched.y, ribs.z - stretched.z), drill.arms);
    wheel(clay, add(DRUM, vec(-5.4)), 17, 1.6, finish.accent, finish.steel, -drill.metres * 0.7);
    clay.crate(vec(0, RAIL - 5, far), 19, 5, 20, finish.pad);
    paintBody(clay, lifter, {
      hip, chest, front: vec(0, 0.1, 1), hands: [add(handle, vec(-8 + shiver(drill, 0.5))), add(handle, vec(8))], elbows: pair(0.5, 0.8, -1),
      ankles: pair(8, -16, FEET), knees: pair(0.12, -1, 0.3), toes: vec(0, -0.75, 0.7), breath: drill.breath, head: { yaw: 0, nod: 0, ...face(drill) },
    });
    line(clay, [add(DRUM, vec(0, -20, -20)), handle], 0.8, finish.steel);
    tube(clay, add(handle, vec(-15)), add(handle, vec(15)), 1.7, INK);
    for (const side of [-1, 1]) clay.box(vec(side * 8, -15, FEET + 7), [vec(5), vec(0, 8, -6), vec(0, 1.2, 1.4)], finish.accent);
    return add(chest, vec(0, -16, 14));
  },
});
