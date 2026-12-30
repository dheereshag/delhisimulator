import type { Bench } from '../../../minigames/gym/bench.ts';
import { frameOf, paintBody, UPPER_ARM } from '../body.ts';
import { barbell, benchSeat, mat, onBar, rack, type Bar } from '../gear.ts';
import { tones } from '../clay.ts';
import { SKINS } from '../../../life/look.ts';
import { add, vec } from '../vec.ts';
import { face, pair, shiver, shot, type Cast } from './shot.ts';

const PAD = -30;

/** Two helpful arms from where we are standing. */
function helpers(clay: Parameters<typeof barbell>[0], { other }: Cast, bar: Bar, near: number): void {
  const { measures: m, figure } = other.sitter;
  const skin = tones(SKINS[figure.look.skin]);
  for (const side of [-1, 1]) {
    const grip = add(onBar(bar, side * 9), vec(0, 5 - near * 3 + (1 - near) * 16, 3 + (1 - near) * 22));
    clay.limb([add(grip, vec(side * 17, 44, 58)), add(grip, vec(side * 9, 17, 26)), grip], [m.upperArm, m.forearm * 1.1, m.forearm * 0.85], skin);
    clay.ball(grip, m.forearm * 1.05, skin);
  }
}

/** From behind his head, where a spotter stands. */
export const bench = shot<Bench>({
  camera: { yaw: 0, pitch: 0.62 }, shift: [0, -34],
  afar: { camera: { yaw: 0.5, pitch: 0.42 }, shift: [0, -20] },
  still(clay, { finish }) {
    mat(clay, finish, vec(0, 0, -30), 170, 150);
    clay.shadow(vec(0, 0, -34), 46, 80);
    benchSeat(clay, finish, vec(0, PAD, -30), 24, 92);
    rack(clay, finish, 40, 6, 76, -72);
  },
  idle: (clay, { finish, load }) => barbell(clay, finish, { at: vec(0, -75, 9), load, half: 68 }),
  moving(clay, cast, drill) {
    const { lifter, finish, load } = cast;
    const f = frameOf(lifter);
    const { back } = lifter.sitter.measures;
    const [low, high] = [PAD - back * 1.9 - lifter.sitter.measures.chestOut, PAD - back - f.arm * 0.95];
    const bar: Bar = { at: vec(shiver(drill), low + (high - low) * drill.height + shiver(drill, 0.6), -8), load, tilt: drill.balance.at, half: 68 };
    const wide = f.shoulders + 9;
    paintBody(clay, lifter, {
      hip: vec(0, PAD - back, -14 - f.torso), chest: vec(0, PAD - back, -4), front: vec(0, -1, 0),
      // Lying with his head to us, his first hand is on our right.
      hands: [onBar(bar, wide), onBar(bar, -wide)], elbows: pair(-1, 0.55, -0.35),
      ankles: pair(-24, -5, -16 - f.torso - f.leg * 0.4), knees: pair(-0.5, -1, 0.1), toes: vec(0, 0, -1), breath: drill.breath,
      head: { yaw: 0, nod: 0, roll: 2, at: vec(0, PAD - back - 4, 2), ...face(drill) },
    });
    barbell(clay, finish, bar);
    if (drill.spotter.at > 0.02) helpers(clay, cast, bar, drill.spotter.at);
    return vec(0, PAD - UPPER_ARM, 12);
  },
});

