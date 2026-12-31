import type { Rope } from '../../../minigames/gym/rope.ts';
import { frameOf, paintBody } from '../body.ts';
import { line, mat } from '../gear.ts';
import { add, vec, type Vec } from '../vec.ts';
import { face, pair, shot } from './shot.ts';

export const rope = shot<Rope>({
  camera: { yaw: 0.3, pitch: 0.24 }, shift: [0, 0],
  still(clay, { finish }) {
    mat(clay, finish, vec(0, 0, 6), 130, 96);
  },
  idle: (clay, { finish }) => void line(clay, Array.from({ length: 26 }, (_, i) => vec(Math.cos(i * 0.6) * (22 - i * 0.4), -1.5, 6 + Math.sin(i * 0.6) * (18 - i * 0.3))), 1.6, finish.accent),
  moving(clay, { lifter, finish }, drill) {
    const f = frameOf(lifter);
    const up = drill.hop * 17;
    const crouch = drill.tripped ? 4 : 2 * (1 - drill.hop);
    const hip = vec(0, -f.hips + crouch - up, 0);
    const chest = add(hip, vec(0, -f.torso, 3));
    const turn = drill.angle * Math.PI * 2;
    const grip = (side: number): Vec => add(hip, vec(side * (f.shoulders + 17), -13 + 2.5 * Math.cos(turn), 9 + 2.5 * Math.sin(turn)));
    const middle = vec(0, -f.hips - 13 + crouch, 7);
    const long = -middle.y - 1;
    // Down at every whole turn, and in front of him just before it.
    const swung = drill.tripped ? 0.32 : turn;
    const points = Array.from({ length: 23 }, (_, i) => {
      const t = i / 22 * 2 - 1;
      const out = long * Math.sqrt(1 - Math.abs(t) ** 3.2);
      const high = Math.cos(swung) < 0 ? 1.12 : 1;
      return vec(t * (f.shoulders + 17) * (1 + 0.24 * Math.sin((1 - Math.abs(t)) * 2)), Math.min(-0.8, middle.y + Math.cos(swung) * out * high), middle.z - Math.sin(swung) * out * 0.9);
    });
    // The shadow slides in along the floor before the rope does.
    const reach = -Math.sin(swung) * long * 0.9 + middle.z;
    for (let x = -24; x <= 24; x += 8) clay.shadow(vec(x, 0, reach), 6, 5);
    clay.shadow(vec(0, 0, 2), 17 - up * 0.3, 9);
    paintBody(clay, lifter, {
      hip, chest, front: vec(0, 0, 1), hands: [grip(-1), grip(1)], elbows: pair(0.15, 0.2, -1),
      ankles: pair(6, -5 - up, 0), heels: [drill.hop * 6, drill.hop * 6], knees: pair(0.2, 0, 1), breath: drill.breath,
      head: { yaw: 0, nod: drill.tripped ? 4 : 0, ...face(drill) },
    });
    line(clay, [grip(-1), ...points, grip(1)], 1.1, finish.accent);
    return add(chest, vec(0, -16, 12));
  },
});
