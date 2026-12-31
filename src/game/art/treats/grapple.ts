import { frameOf, paintBody, type Lifter, type Pose } from '../gym/body.ts';
import type { Clay } from '../gym/clay.ts';
import type { Mouth } from '../gym/head.ts';
import { add, mid, vec, type Vec } from '../gym/vec.ts';

/** Two people in a pit, and the pixel under the middle of them. */
export const RING = { w: 330, h: 190, foot: [165, 172] } as const;

export interface Stance {
  /** Where his feet are, from the middle of the pit. */
  x: number;
  /** Which way he faces: 1 is to our right. */
  way: 1 | -1;
  /** -1 on his heels to 1 on his toes. */
  lean: number;
  /** 0 standing tall to 1 at knee height. */
  low: number;
  /** 0 steady to 1 about to go. */
  sway: number;
  breath: number;
  mouth: Mouth;
  flush: number;
  blink: boolean;
  /** Where his feet are in a step, in turns. */
  step: number;
}

const WIDE = 13;

function bones(who: Lifter, { x, way, lean, low, sway, step }: Stance): { hip: Vec; chest: Vec; ankles: [Vec, Vec] } {
  const f = frameOf(who);
  const tip = 0.22 + 0.42 * lean + 0.55 * low + 0.2 * Math.sin(step * 9) * sway;
  const hip = vec(x - way * (4 + 12 * low - 9 * lean), -f.hips + f.leg * 0.72 * low + 4, 0);
  const chest = add(hip, vec(way * Math.sin(tip) * f.torso, -Math.cos(tip) * f.torso, 0));
  const lift = Math.max(0, Math.sin(step * Math.PI * 2)) * 4;
  return { hip, chest, ankles: [vec(x + way * WIDE, -5 - lift, 7), vec(x - way * (WIDE + 4), -5, -7)] };
}

const headOf = ({ way, mouth, flush, blink }: Stance): Pose['head'] => ({ yaw: way * 1.15, nod: 0, mouth, flush, blink });

/** Both of them, each with his hands on the other one's neck and arm. */
export function paintGrips(clay: Clay, us: readonly [Lifter, Lifter], stances: readonly [Stance, Stance]): void {
  const [a, b] = [bones(us[0], stances[0]), bones(us[1], stances[1])];
  for (const [i, [mine, his]] of [[a, b], [b, a]].entries()) {
    const stance = stances[i];
    const { way } = stance;
    // One hand behind the neck, and the other one around his arm.
    const [neck, arm] = [add(his.chest, vec(-way * 2, -3, 9)), add(mid(his.chest, his.hip, 0.34), vec(-way * 11, 0, -9))];
    const hands: [Vec, Vec] = way > 0 ? [neck, arm] : [arm, neck];
    clay.shadow(vec(stance.x, 0, 0), 30, 14);
    paintBody(clay, us[i], {
      ...mine, front: vec(way, 0, 0.35), hands, elbows: [vec(0, 1, 0.5), vec(0, 1, -0.5)], ankles: way > 0 ? mine.ankles : [mine.ankles[1], mine.ankles[0]],
      knees: [vec(way, 0, 0.25), vec(way, 0, 0.25)], toes: vec(way, 0, 0.2), breath: stance.breath, head: headOf(stance),
    });
  }
}

const turnOf = (angle: number): 0 | 1 | 2 | 3 => ((Math.round(angle / (Math.PI / 2)) % 4 + 4) % 4) as 0 | 1 | 2 | 3;

/** One throw, from 0 to 1: up, over the hip, and flat on the red earth. */
export function paintThrow(clay: Clay, us: readonly [Lifter, Lifter], by: 0 | 1, at: number): void {
  const way = by === 0 ? 1 : -1;
  const flight = Math.min(1, at / 0.62);
  const smooth = flight * flight * (3 - 2 * flight);
  const thrower: Stance = { x: -way * 14, way, lean: 0.9 - 1.1 * smooth, low: 0.7 * (1 - smooth) + 0.12, sway: 0, breath: 0.8, mouth: flight < 1 ? 'grit' : 'open', flush: 0.6, blink: false, step: 0 };
  flying(clay, us[1 - by], way, smooth);
  const { hip, chest, ankles } = bones(us[by], thrower);
  const grip = add(hip, vec(-way * (6 + 26 * smooth), -34 - 20 * Math.sin(Math.PI * smooth) + 40 * Math.max(0, smooth - 0.6), 12));
  clay.shadow(vec(thrower.x, 0, 0), 30, 14);
  paintBody(clay, us[by], {
    hip, chest, front: vec(way * (1 - 1.6 * smooth), 0, 0.7), hands: [grip, add(grip, vec(way * 9, 5, -8))], elbows: [vec(0, 1, 0.6), vec(0, 1, -0.6)],
    ankles: way > 0 ? ankles : [ankles[1], ankles[0]], knees: [vec(way, 0, 0.3), vec(way, 0, 0.3)], toes: vec(way, 0, 0.3), breath: 0.8, head: { ...headOf(thrower), yaw: way * (1.15 - 1.2 * smooth) },
  });
}

/** Whoever is in the air has no say in it. */
function flying(clay: Clay, who: Lifter, way: number, share: number): void {
  const f = frameOf(who);
  const angle = -way * share * Math.PI * 1.5;
  const x = way * 20 - way * 108 * share;
  const y = -f.hips + 4 - 76 * Math.sin(Math.PI * Math.min(1, share * 1.08)) + (f.hips - 14) * share;
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  const along = (length: number, off = 0): Vec => vec(s * length + c * off, -c * length + s * off, 0);
  const hip = vec(x, y, 0);
  const chest = add(hip, along(f.torso));
  const kick = 9 * Math.sin(share * 14);
  clay.shadow(vec(x, 0, 0), 22 + 20 * share, 12);
  paintBody(clay, who, {
    hip, chest, front: vec(-way * c, -way * s, 0.3), hands: [add(chest, along(16, 14 * way)), add(chest, along(8, -20 * way))], elbows: [vec(0, 1, 0.4), vec(0, 1, -0.4)],
    ankles: [add(hip, add(along(-f.hips + 8, -kick), vec(0, 0, 7))), add(hip, add(along(-f.hips + 12, kick), vec(0, 0, -7)))], knees: [vec(-way * c, -way * s, 0.2), vec(-way * c, -way * s, 0.2)],
    toes: vec(-way * c, -way * s, 0), breath: 0.2, head: { yaw: -way * 0.5, nod: 0, roll: turnOf(angle), mouth: 'open', blink: share > 0.95, flush: 0.3 },
  });
}
