import type { Deadlift } from '../../../minigames/gym/deadlift.ts';
import { frameOf, paintBody } from '../body.ts';
import { barbell, mat, onBar, type Bar } from '../gear.ts';
import { add, vec } from '../vec.ts';
import { face, pair, shiver, shot } from './shot.ts';

const RADIUS = 25;

export const deadlift = shot<Deadlift>({
  camera: { yaw: 0.62, pitch: 0.16 }, shift: [4, 0],
  still(clay, { finish }) {
    mat(clay, finish, vec(0, 0, 4), 170, 70);
    clay.shadow(vec(0, 0, 4), 66, 20);
  },
  idle: (clay, { finish, load }) => barbell(clay, finish, { at: vec(0, -RADIUS, 14), load, half: 68 }),
  moving(clay, { lifter, finish, load }, drill) {
    const f = frameOf(lifter);
    const h = drill.height;
    const top = -f.hips - f.torso + 8 + f.arm * 0.97;
    // Bars this light are lifted from the same place, on smaller plates and a wooden block.
    const at = vec(shiver(drill), -RADIUS + (top + RADIUS) * h, 14 + drill.drift * 13);
    const bent = Math.max(drill.tension * 5, h > 0 ? 3 + drill.setup.strain * 4 : 0);
    const bar: Bar = { at: add(at, vec(0, h > 0 ? 0 : -bent * 0.8)), load, sag: bent, half: 68 };
    const down = 1 - h;
    const slack = h > 0 ? 0 : 1 - drill.tension;
    const hip = vec(0, -f.hips + down * (f.hips * 0.36 + slack * 7), -20 * down);
    const lean = 1.02 * down;
    const chest = add(hip, vec(0, -f.torso * Math.cos(lean), f.torso * Math.sin(lean)));
    const wide = 15 + lifter.sitter.measures.shoulder * 0.35;
    paintBody(clay, lifter, {
      hip, chest, front: vec(0, 0.9 * down, 1), hands: [onBar(bar, -wide), onBar(bar, wide)], elbows: pair(1, 0, -0.3),
      ankles: pair(9, -5, 0), knees: pair(0.25, 0, 1), hunch: slack * 5 + drill.drift * 6, breath: drill.breath,
      head: { yaw: 0, nod: down * 3, ...face(drill) },
    });
    barbell(clay, finish, bar);
    return add(chest, vec(0, -16, 12));
  },
});
