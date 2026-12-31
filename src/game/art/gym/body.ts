import type { Sitter } from '../figure/portrait.ts';
import { SKINS } from '../../life/look.ts';
import { tones, type Clay, type Tones } from './clay.ts';
import { headOf, type Mouth } from './head.ts';
import { add, bend, cross, mid, scale, sub, unit, vec, type Vec } from './vec.ts';

type Pair = readonly [Vec, Vec];

/** One moment of a body. Of every pair the first is on our left when he faces us. */
export interface Pose {
  /** The middle of his pelvis, and the middle of his shoulders. */
  hip: Vec;
  chest: Vec;
  /** Where his chest faces. */
  front: Vec;
  hands: Pair;
  ankles: Pair;
  /** Which way his elbows and knees point. */
  elbows: Pair;
  knees: Pair;
  /** Which way his toes point, and how far each heel is off the floor. */
  toes?: Vec;
  heels?: readonly [number, number];
  /** Pixels the middle of his back is pushed out, which is not how it should look. */
  hunch?: number;
  /** 0 empty to 1 full. */
  breath: number;
  head: { yaw: number; nod: number; roll?: 0 | 1 | 2 | 3; mouth?: Mouth; blink?: boolean; flush?: number; at?: Vec };
}

/** What somebody trains in: colours, how much of the arm a sleeve covers, and how much of the leg. */
export interface Kit { top: string; low: string; sleeve: number; leg: number; shoe: string }

export interface Lifter { sitter: Sitter; kit: Kit }

export const UPPER_ARM = 17;
export const FOREARM = 20;
/** Thigh and shin, as shares of the height of his hips. */
const legOf = ({ sitter: { height } }: Lifter): number => height * 0.19;

export interface Frame { shoulders: number; hips: number; torso: number; arm: number; leg: number; ankle: number; reach: number }

/** The measures that poses are worked out from. */
export function frameOf(lifter: Lifter): Frame {
  const { height, measures: { shoulder } } = lifter.sitter;
  const leg = legOf(lifter);
  return { shoulders: shoulder, hips: 2 * leg + 4, torso: height * 0.625 - 32, arm: UPPER_ARM + FOREARM, leg, ankle: 5, reach: shoulder + UPPER_ARM };
}

/** Half width, reach to the front and reach to the back of his trunk, from the shoulders to the hips. */
function sections({ measures: m }: Sitter, breath: number): readonly (readonly [at: number, half: number, front: number, back: number])[] {
  const [chest, belly] = [m.chestOut + breath * 2, m.bellyOut + breath * 1.4];
  return [
    [0, m.shoulder * 0.62, m.neck + 1, m.neck + 1], [0.1, m.shoulder * 0.96, chest * 0.86, m.back], [0.28, m.chest + breath, chest, m.back],
    [0.52, m.waist, (chest + belly * 2) / 3, m.back * 0.96], [0.74, m.belly, belly, m.back], [0.92, Math.max(m.belly * 0.95, m.hip + 1), Math.max(belly * 0.86, m.thigh + 1), Math.max(m.back, m.thigh + 2)],
    [1.06, m.hip * 0.84, m.thigh, m.thigh + 1],
  ];
}

function sectionAt(list: ReturnType<typeof sections>, at: number): readonly [half: number, front: number, back: number] {
  const i = Math.max(0, Math.min(list.length - 2, list.findIndex(([from]) => from > at) - 1));
  const [a, b] = [list[i], list[i + 1]];
  const t = Math.max(0, Math.min(1, (at - a[0]) / (b[0] - a[0])));
  return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t) as [number, number, number];
}

function trunk(clay: Clay, { sitter, kit }: Lifter, { hip, chest, breath, hunch = 0 }: Pose, side: Vec, front: Vec): void {
  const [shirt, shorts] = [tones(kit.top), tones(kit.low)];
  const spine = sub(hip, chest);
  const list = sections(sitter, breath);
  const slices = 20;
  for (let i = 0; i <= slices; i++) {
    const at = i / slices * 1.06;
    const [half, ahead, behind] = sectionAt(list, at);
    const middle = add(add(chest, spine, at), front, (ahead - behind) / 2 - hunch * Math.sin(Math.PI * Math.min(1, at)));
    clay.egg(middle, [scale(side, half), scale(unit(spine), 4.4), scale(front, (ahead + behind) / 2)], at > 0.84 ? shorts : shirt, spine);
  }
}

function leg(clay: Clay, lifter: Lifter, pose: Pose, side: Vec, i: 0 | 1): void {
  const { sitter: { measures: { thigh, hip }, figure }, kit } = lifter;
  const [cloth, skin] = [tones(kit.low), tones(SKINS[figure.look.skin])];
  const long = legOf(lifter);
  const from = add(pose.hip, side, (i ? 1 : -1) * Math.max(hip - thigh, thigh + 0.3));
  const { joint, end } = bend(from, pose.ankles[i], long, long, pose.knees[i]);
  clay.limb([from, joint, end], [thigh, thigh * 0.74, thigh * 0.52], along => along < kit.leg ? cloth : skin);
  // The calf.
  clay.ball(add(mid(joint, end, 0.32), pose.toes ?? vec(0, 0, 1), -1.4), thigh * 0.66, kit.leg > 0.7 ? cloth : skin);
  shoe(clay, tones(kit.shoe), end, unit(pose.toes ?? vec(0, 0, 1)), pose.heels?.[i] ?? 0);
}

const SOLE = tones('#e9e2d2');

function shoe(clay: Clay, color: Tones, ankle: Vec, toes: Vec, heel: number): void {
  const down = add(ankle, vec(0, 1.6));
  const tipOf = add(add(down, toes, 7.5), vec(0, 1), heel);
  clay.limb([add(down, toes, -1.6), tipOf], [3.4, 2.8], color);
  clay.limb([add(add(down, toes, -2), vec(0, 2.2)), add(tipOf, vec(0, 1.8))], [1.6, 1.4], SOLE);
}

/** Where a shoulder is. It rises with the arm. */
function shoulderAt({ sitter: { measures: m } }: Lifter, { chest, hip }: Pose, side: Vec, hand: Vec, i: 0 | 1): Vec {
  const down = unit(sub(hip, chest));
  const socket = add(add(chest, down, 5.4), side, (i ? 1 : -1) * m.shoulder * 0.98);
  const up = Math.max(0, -(sub(hand, socket).x * down.x + sub(hand, socket).y * down.y + sub(hand, socket).z * down.z) / (UPPER_ARM + FOREARM));
  return add(add(socket, down, -5 * up), side, (i ? -1 : 1) * 2.4 * up);
}

function arm(clay: Clay, lifter: Lifter, pose: Pose, side: Vec, i: 0 | 1): void {
  const { sitter: { measures: m, figure }, kit } = lifter;
  const [cloth, skin] = [tones(kit.top), tones(SKINS[figure.look.skin])];
  const from = shoulderAt(lifter, pose, side, pose.hands[i], i);
  const { joint, end } = bend(from, pose.hands[i], UPPER_ARM, FOREARM, pose.elbows[i]);
  const sleeve = kit.sleeve ? cloth : skin;
  clay.ball(from, m.upperArm * 1.22, sleeve);
  clay.limb([from, joint, end], [m.upperArm * 1.05, (m.upperArm + m.forearm) / 2 * 0.94, m.forearm * 0.8], along => along < kit.sleeve ? cloth : skin);
  // A muscle that is doing something is shorter and thicker.
  const bent = 1 - Math.min(1, Math.hypot(...Object.values(sub(end, from))) / (UPPER_ARM + FOREARM));
  clay.ball(mid(from, joint, 0.55), m.upperArm * (1.02 + 0.22 * bent), kit.sleeve > 0.5 ? cloth : skin);
  clay.ball(end, Math.max(3.1, m.forearm * 0.98), skin);
}

function head(clay: Clay, { sitter }: Lifter, { chest, hip, head: held }: Pose): void {
  const { yaw, nod, roll = 0, mouth = 'shut', blink = false, flush = 0, at } = held;
  const up = unit(sub(chest, hip));
  const picture = headOf(sitter, { yaw: yaw + clay.camera.yaw, nod, roll, mouth, blink, flush });
  clay.sticker(picture, at ?? add(add(chest, up, 4), vec(0, -1.4)), 9);
}

/** Draws somebody into the picture, whatever he is holding, lying on or trying to get out from under. */
export function paintBody(clay: Clay, lifter: Lifter, pose: Pose): void {
  const spine = unit(sub(pose.hip, pose.chest));
  const side = unit(cross(spine, pose.front));
  const front = cross(side, spine);
  trunk(clay, lifter, pose, side, front);
  for (const i of [0, 1] as const) {
    leg(clay, lifter, pose, side, i);
    arm(clay, lifter, pose, side, i);
  }
  head(clay, lifter, pose);
}
