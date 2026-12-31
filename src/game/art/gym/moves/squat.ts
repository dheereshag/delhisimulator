import type { Spot } from '../../../minigames/gym/spot.ts';
import type { Squat } from '../../../minigames/gym/squat.ts';
import { frameOf, paintBody, type Lifter } from '../body.ts';
import { tones, type Clay } from '../clay.ts';
import { barbell, mat, onBar, rack, type Bar } from '../gear.ts';
import { add, vec, type Vec } from '../vec.ts';
import { face, pair, shiver, shot, type Cast } from './shot.ts';

const CHALK = tones('#e9e4d6');
const CAMERA = { yaw: 0.5, pitch: 0.14 } as const;

interface Sunk { depth: number; fold: number; tilt: number; shake: number }

/** Where his hips and shoulders are on the way down. */
function sink(lifter: Lifter, { depth, fold }: Sunk): { hip: Vec; chest: Vec } {
  const f = frameOf(lifter);
  const hip = vec(0, -f.hips + (f.hips - f.leg * 0.93) * Math.min(depth, 1.14), -21 * Math.sin(Math.min(1, depth) * Math.PI / 2));
  const lean = 0.08 + 0.42 * depth + 0.5 * fold;
  return { hip, chest: add(hip, vec(0, -f.torso * Math.cos(lean), f.torso * Math.sin(lean))) };
}

function squatter(clay: Clay, lifter: Lifter, cast: Cast, sunk: Sunk, head: Parameters<typeof paintBody>[2]['head'], breath: number): Bar {
  const f = frameOf(lifter);
  const { hip, chest } = sink(lifter, sunk);
  const bar: Bar = { at: add(chest, vec(sunk.shake, 3, -lifter.sitter.measures.back - 3)), load: cast.load, tilt: sunk.tilt, half: 68, sag: cast.load > 90 ? 3 : 0 };
  const wide = f.shoulders + 12;
  paintBody(clay, lifter, {
    hip, chest, front: vec(0, sunk.depth * 0.5, 1), hands: [onBar(bar, -wide), onBar(bar, wide)], elbows: pair(0.4, 1, -0.2),
    ankles: pair(14, -5, 0), knees: pair(0.45, 0, 1), toes: vec(0, 0, 1), hunch: 9 * sunk.fold, breath, head,
  });
  barbell(clay, cast.finish, bar);
  return bar;
}

function floor(clay: Clay, { finish, lifter }: Cast, pins: number): void {
  const f = frameOf(lifter);
  mat(clay, finish, vec(0, 0, 0), 150, 78);
  clay.shadow(vec(0, 0, -6), 34, 22);
  rack(clay, finish, 47, -44, 136, -f.hips - f.torso + 2, pins);
}

export const squat = shot<Squat>({
  camera: CAMERA,
  still(clay, cast) {
    const f = frameOf(cast.lifter);
    floor(clay, cast, -f.leg - f.torso * 0.62);
    // The line his hips have to reach, chalked at the height of his own knees.
    for (let x = -60; x < 62; x += 9) clay.limb([vec(x, -f.leg * 0.93, -30), vec(x + 5, -f.leg * 0.93, -30)], [0.9, 0.9], CHALK);
  },
  idle(clay, { finish, lifter, load }) {
    const f = frameOf(lifter);
    barbell(clay, finish, { at: vec(0, -f.hips - f.torso, -39), load, half: 68 });
  },
  moving(clay, cast, drill) {
    const { lifter } = cast;
    const lean = drill.balance.at;
    const bar = squatter(clay, lifter, cast, { depth: drill.depth, fold: drill.fold, tilt: lean, shake: shiver(drill) + lean * 3 }, { yaw: 0, nod: drill.fold * 4, ...face(drill) }, drill.breath);
    if (drill.spotter.at > 0.02) behind(clay, cast, bar, drill.spotter.at);
    return add(sink(lifter, drill as never).chest, vec(0, -16, 12));
  },
});

/** Somebody with his hands an inch under the bar. */
function behind(clay: Clay, { other }: Cast, bar: Bar, near: number): void {
  const f = frameOf(other);
  const bend = Math.max(0, Math.min(1, (bar.at.y + f.hips + f.torso) / 60));
  const hip = vec(0, -f.hips + bend * 20, -44 - bend * 6);
  const hand = (side: number): Vec => add(onBar(bar, side * 22), vec(0, 4 + (1 - near) * 9, -3 - (1 - near) * 5));
  paintBody(clay, other, {
    hip, chest: add(hip, vec(0, -f.torso * 0.97, 6 + bend * 8)), front: vec(0, 0.2, 1), hands: [hand(-1), hand(1)], elbows: pair(1, 0.6, 0),
    ankles: pair(15, -5, -44), knees: pair(0.3, 0, 1), breath: 0.5, head: { yaw: 0, nod: 1, mouth: near > 0.6 ? 'open' : 'shut' },
  });
}

/** The same rack, with the other man in it. */
export const spot = shot<Spot>({
  camera: CAMERA,
  still(clay, cast) {
    const f = frameOf(cast.other);
    floor(clay, cast, -f.leg - f.torso * 0.62);
  },
  moving(clay, cast, drill) {
    const { lifter, other } = cast;
    const hard = drill.strainNow;
    const bar = squatter(clay, other, cast, { depth: drill.depth, fold: drill.fold, tilt: 0.12 * Math.sin(drill.time * 2.2), shake: shiver(drill) }, { yaw: 0, nod: 0, ...face(drill) }, drill.breath);
    behind(clay, { ...cast, other: lifter }, bar, 0.25 + 0.75 * drill.help);
    return add(sink(other, { depth: drill.depth, fold: drill.fold, tilt: 0, shake: hard }).chest, vec(0, -16, 12));
  },
});
