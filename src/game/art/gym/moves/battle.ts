import { TRAVEL, type Battle, type Wave } from '../../../minigames/gym/battle.ts';
import { frameOf, paintBody } from '../body.ts';
import { tones } from '../clay.ts';
import { line, tube } from '../gear.ts';
import { add, vec, type Vec } from '../vec.ts';
import { face, pair, shiver, shot } from './shot.ts';

const WALL = 152;
const HEMP = tones('#b08a56');
const BRASS = tones('#d9a83c');

/** Height of the rope at a share of the way to the wall, for the waves that are on it now. */
function lifted(waves: readonly Wave[], along: number, side: number): number {
  const envelope = Math.min(1, (1 - along) * 6);
  return envelope * waves.reduce((sum, { age, size, side: up }) => {
    const off = (along - age / TRAVEL) / 0.11;
    return sum + side * up * size * 25 * Math.exp(-off * off);
  }, 0);
}

export const battle = shot<Battle>({
  camera: { yaw: 1.02, pitch: 0.2 }, shift: [-64, 0],
  still(clay, { finish }) {
    clay.shadow(vec(0, 0, -34), 20, 24);
    tube(clay, vec(0, 0, WALL), vec(0, -84, WALL), 3.4, finish.frame);
    tube(clay, vec(-16, -84, WALL), vec(16, -84, WALL), 2.4, finish.frame);
    clay.disc(vec(0, -22, WALL - 4), vec(0, 0, 1), 6, 4, finish.steel);
  },
  idle(clay, { load }) {
    for (const side of [-1, 1]) {
      line(clay, Array.from({ length: 24 }, (_, i) => vec(side * (7 + 5 * Math.sin(i * 0.7)), -2, -44 + i * 8.2)), 0.9 + load * 0.028, HEMP);
      clay.limb([vec(side * 13, -82, WALL - 1), vec(side * 13, -76, WALL), vec(side * 13, -69, WALL)], [1, 3, 5], BRASS);
    }
  },
  moving(clay, { lifter, load }, drill) {
    const f = frameOf(lifter);
    const hip = vec(0, -f.hips + 19, -46);
    const chest = add(hip, vec(0, -f.torso * 0.9, f.torso * 0.4));
    const hand = (side: number): Vec => add(chest, vec(side * 11, 22 - drill.hand * side * 17 + shiver(drill, 0.6), 27));
    const ropeOf = (side: number): Vec[] => Array.from({ length: 30 }, (_, i) => {
      const [t, from, to] = [i / 29, hand(side), vec(side * 3, -22, WALL - 6)];
      const slack = Math.min(-2, from.y + (to.y - from.y) * t + 46 * Math.sin(Math.PI * t) ** 0.7);
      return vec(from.x + (to.x - from.x) * t + side * 7 * Math.sin(Math.PI * t), Math.min(-1.5, slack - Math.max(-6, lifted(drill.waves, t, side))), from.z + (to.z - from.z) * t);
    });
    paintBody(clay, lifter, {
      hip, chest, front: vec(0, 0.4, 1), hands: [hand(-1), hand(1)], elbows: pair(0.8, 0.6, -0.6),
      ankles: pair(14, -5, -36), knees: pair(0.3, 0, 1), breath: drill.breath, head: { yaw: 0, nod: 1, ...face(drill) },
    });
    for (const side of [-1, 1]) line(clay, ropeOf(side), 0.9 + load * 0.028, HEMP);
    const rung = drill.waves.some(({ rung: hit, age, size }) => hit && size >= drill.need && age < TRAVEL * 1.25);
    for (const side of [-1, 1]) {
      const swing = rung ? Math.sin(drill.time * 40 + side) * 3 : 0;
      clay.limb([vec(side * 13, -82, WALL - 1), vec(side * 13, -76, WALL + swing), vec(side * 13, -69, WALL + swing * 1.4)], [1, 3, 5], BRASS);
    }
    return add(chest, vec(0, -12, 16));
  },
});
