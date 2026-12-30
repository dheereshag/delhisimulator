import type { Plank } from '../../../minigames/gym/plank.ts';
import { FOREARM, frameOf, paintBody } from '../body.ts';
import { tones } from '../clay.ts';
import { mat } from '../gear.ts';
import { add, mid, vec } from '../vec.ts';
import { face, pair, shiver, shot } from './shot.ts';

const GLASS = tones('#8fd0ff');
const DARK = tones('#17131a');

export const plank = shot<Plank>({
  camera: { yaw: 1.15, pitch: 0.24 }, shift: [0, -26],
  still(clay, { finish }) {
    mat(clay, finish, vec(0, 0, -6), 56, 190);
    clay.shadow(vec(0, -1, -8), 16, 76);
  },
  moving(clay, { lifter }, drill) {
    const f = frameOf(lifter);
    const { back } = lifter.sitter.measures;
    const shoulder = vec(0, -30, 44);
    const feet = shoulder.z - f.torso - 2 * f.leg + 3;
    const straight = mid(shoulder, vec(0, -10, feet), 0.46);
    const hip = add(straight, vec(0, -drill.hips * 17 + shiver(drill, 0.8)));
    const y = shoulder.y + drill.hips * 2 + shiver(drill, 0.5);
    const chest = vec(0, y, shoulder.z);
    paintBody(clay, lifter, {
      // Face down, his first hand is still on our left.
      hip, chest, front: vec(0, 1, 0), hands: pair(9, -3, shoulder.z + FOREARM - 3), elbows: pair(0.2, 1, -0.7),
      ankles: pair(7, -9, feet), knees: pair(0, 1, 0), toes: vec(0, 0.9, 0.35), hunch: -drill.hips * back * 0.4, breath: drill.breath,
      head: { yaw: 0, nod: 1, roll: 1, at: vec(0, y, shoulder.z + 7), ...face(drill) },
    });
    phone(clay, drill);
    return vec(0, y + 4, shoulder.z + 30);
  },
});

/** Face up on the mat, where it can be seen and not reached. */
function phone(clay: Parameters<typeof mat>[0], { ringing, answered, talk, time }: Plank): void {
  const hop = ringing ? Math.abs(Math.sin(time * 46)) * 1.6 : 0;
  const at = vec(-20 + (ringing ? Math.sin(time * 52) * 1.2 : 0), -1.6 - hop, 74);
  clay.crate(at, 9, 1.6, 17, DARK);
  if (ringing || (answered && talk < 9)) clay.crate(add(at, vec(0, -1)), 7, 0.8, 13, GLASS);
}
