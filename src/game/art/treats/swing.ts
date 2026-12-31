import { frameOf, paintBody, type Lifter, type Pose } from '../gym/body.ts';
import { tones, type Clay } from '../gym/clay.ts';
import type { Mouth } from '../gym/head.ts';
import { add, scale, vec, type Vec } from '../gym/vec.ts';
import { INK, label, leaves, title } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { someone } from './cast.ts';
import { bystander } from './pit.ts';

/** The picture, how far up its ground is, and how far left of its middle the swing hangs. */
export const PARK = { w: 640, h: 320, ground: 40, swing: -86, bar: 158 } as const;
const [GROUND, SAND] = [PARK.h - PARK.ground, 34] as const;

const SKY = ['#8fc0da', '#9ac8dd', '#a8d0de', '#b8d8de', '#cadfd8', '#dce4d0', '#ebe6ca', '#f0e6cc'];

/** The children's park from as low down as a child sees it. */
export function paintPark(metre: number): Pix {
  const p = new Pix(PARK.w, PARK.h);
  SKY.forEach((color, i) => p.rect(0, i * 34, PARK.w, 34, color));
  city(p);
  for (const [i, x] of [20, 96, 190, 268, 356, 430, 520, 610].entries()) leaves(p, x, GROUND - 66 - (i * 13) % 18, 46, 32, ['#2f5f3a', '#3f7f44', '#5f9f52', '#8fc468'], i + 2);
  fence(p);
  elephant(p, 520);
  p.rect(0, GROUND - 14, PARK.w, 54, '#6f9f4a');
  p.specks(0, GROUND - 14, PARK.w, 54, ['#5f8f40', '#86b85a', '#a5cc6a'], 460, 5);
  sand(p, metre);
  frame(p);
  bystander(p, someone('golu'), { x: 118, y: GROUND + 2, low: false, way: 1 });
  bystander(p, someone('ritu'), { x: 508, y: GROUND - 6, low: false, way: -1 });
  return p;
}

function city(p: Pix): void {
  for (let i = 0; i < 26; i++) {
    const [w, h] = [18 + (i * 7) % 16, 26 + (i * 37) % 54];
    const x = i * 26 - 6;
    p.rect(x, GROUND - 74 - h, w, h, i % 2 ? '#a9b7bd' : '#b7c1c0');
    for (let y = GROUND - 70 - h; y < GROUND - 80; y += 7) for (let k = 3; k < w - 3; k += 6) p.rect(x + k, y, 2, 3, '#94a4ac');
  }
}

function fence(p: Pix): void {
  for (let x = 0; x < PARK.w; x += 13) {
    const color = ['#e0452f', '#f0c04a', '#2f6fb0', '#3f8f5a'][x / 13 % 4];
    p.rect(x, GROUND - 48, 9, 38, color);
    p.rect(x + 1, GROUND - 50, 7, 2, color);
    p.rect(x, GROUND - 48, 2, 38, '#ffffff', 0.3);
  }
  p.rect(0, GROUND - 38, PARK.w, 3, '#f4f1e6');
  p.rect(0, GROUND - 22, PARK.w, 3, '#f4f1e6');
}

/** The slide that has been smiling since 1994, from its good side. */
function elephant(p: Pix, x: number): void {
  p.rect(x - 34, GROUND - 74, 60, 68, '#7fa3b8');
  p.oval(x - 6, GROUND - 82, 36, 28, '#8fb8cc');
  p.oval(x - 10, GROUND - 88, 26, 17, '#a9d0e0');
  p.oval(x - 30, GROUND - 76, 15, 19, '#6a8ea3');
  p.oval(x - 30, GROUND - 76, 10, 13, '#e8a0a8');
  p.rect(x + 6, GROUND - 92, 8, 9, '#ffffff');
  p.rect(x + 9, GROUND - 89, 5, 6, INK);
  for (const dx of [-34, 6]) p.rect(x + dx, GROUND - 26, 20, 20, '#5f8297');
  for (let i = 0; i < 74; i++) {
    const y = GROUND - 76 + Math.round(66 * (1 - (1 - i / 73) ** 1.7));
    p.rect(x + 22 + i, y - 5, 1, 5, '#c2e4ee');
    p.rect(x + 22 + i, y, 1, 10, '#a9d0e0');
    p.rect(x + 22 + i, y + 10, 1, 2, '#5f8297');
  }
}

/** A long bed of sand, with a chalk line for every metre and somebody's opinion of them. */
function sand(p: Pix, metre: number): void {
  const from = PARK.w / 2 + PARK.swing;
  p.rect(from - 64, GROUND - 4, 470, SAND, '#c9a468');
  p.rect(from - 60, GROUND - 2, 462, SAND - 5, '#e3c384');
  p.specks(from - 60, GROUND - 2, 462, SAND - 5, ['#d4b06e', '#f2d99e', '#c39c5c'], 520, 9);
  for (let i = 1; i < 7; i++) {
    const x = from + i * metre;
    p.rect(x, GROUND - 2, 1, SAND - 5, '#fffaf0');
    p.rect(x - 7, GROUND + 16, 15, 13, '#fffaf0');
    title(p, x + 1, GROUND + 18, String(i), '#7a3550');
  }
}

function frame(p: Pix): void {
  const [x, top] = [PARK.w / 2 + PARK.swing, GROUND - PARK.bar];
  for (const [foot, color, light] of [[-34, '#b98a2a', '#d9a840'], [34, '#f0c04a', '#ffe08a']] as const) {
    for (const k of [0, 1, 2, 3]) p.line(x + k - 2, top, x + foot + k - 2, GROUND + 2, k ? color : light);
  }
  p.rect(x - 15, top - 5, 30, 8, '#e0452f');
  p.rect(x - 15, top - 5, 30, 2, '#ff9a7a');
  p.rect(x - 26, top - 24, 52, 13, '#fff6dd');
  p.rect(x - 26, top - 24, 52, 1, '#ffffff');
  label(p, x, top - 20, 'AGE 3 TO 12', '#c43c33');
}

/** A slate on a stick that says how far. */
export function mark(centimetres: number): Pix {
  const words = `${centimetres} CM`;
  const p = new Pix(words.length * 8 + 6, 24);
  p.box(0, 0, p.w, 16, '#26302e', '#3a4a46', '#161c1a');
  title(p, p.w >> 1, 3, words, '#ffe08a');
  p.rect((p.w >> 1) - 1, 16, 2, 8, '#ffe08a');
  return p;
}

// --- Him ---

export const RIDER = { w: 180, h: 190, foot: [90, 110] } as const;

/** Unit vectors along and up from something that has turned. */
const turned = (angle: number) => {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return (along: number, up: number, side = 0): Vec => vec(along * c - up * s, -along * s - up * c, side);
};

const SEAT = tones('#2f6fb0');
const LOOK = { yaw: 1.1, nod: 0 } as const;

/** Sitting on something made for a seven-year-old. The seat is at 0, 0. */
export function paintRider(clay: Clay, who: Lifter, { angle, legs, mouth, blink }: { angle: number; legs: number; mouth: Mouth; blink: boolean }): void {
  const f = frameOf(who);
  const at = turned(angle);
  const lean = -0.42 * legs;
  const hip = at(0, 7);
  const chest = add(hip, scale(at(Math.sin(lean), Math.cos(lean)), f.torso));
  const foot = (side: number): Vec => at(f.leg * (1.28 + 0.62 * legs), 4 + f.leg * (-0.62 + 0.6 * legs), side);
  const board: Vec[] = [at(0, 0, -15), at(0, 0, 15)];
  clay.limb(board, [3.4, 3.4], SEAT);
  const pose: Pose = {
    hip, chest, front: at(1, 0.1 * legs, 0.25), hands: [at(4 + 3 * legs, 47, 12), at(4 + 3 * legs, 47, -12)], elbows: [at(0.2, -1, 0.6), at(0.2, -1, -0.6)],
    ankles: [foot(6), foot(-6)], knees: [at(1, 0.8), at(1, 0.8)], toes: at(1, 0.6 * legs), breath: 0.5, head: { ...LOOK, mouth, blink },
  };
  paintBody(clay, who, pose);
}

/** `tuck` is 1 rolled up like a ball and 0 with his feet out for the ground. His hip is at 0, 0. */
export function paintJumper(clay: Clay, who: Lifter, { tuck, rise, mouth }: { tuck: number; rise: number; mouth: Mouth }): void {
  const f = frameOf(who);
  const at = turned(0.1 * rise);
  const chest = at(4 + 8 * tuck, f.torso - 2);
  const wave = 8 * rise;
  paintBody(clay, who, {
    hip: vec(0, 0, 0), chest, front: at(1, 0, 0.3), hands: [add(chest, at(16, 26 + wave, 9)), add(chest, at(-18, 22 - wave, -9))], elbows: [at(0, -1, 0.6), at(0, -1, -0.6)],
    ankles: [at(16 + 6 * tuck, -f.hips * (0.9 - 0.5 * tuck), 7), at(2 + 6 * tuck, -f.hips * (0.94 - 0.5 * tuck), -7)], knees: [at(1, 0.4), at(1, 0.4)], toes: at(1, 0.2), breath: 0.9, head: { ...LOOK, mouth },
  });
}

/** `stood` is on his feet with his arms out. The other way is on what he sits on. His feet, or the rest of him, are at 0, 0. */
export function paintLanded(clay: Clay, who: Lifter, { stood, at: share }: { stood: boolean; at: number }): void {
  const f = frameOf(who);
  const settle = Math.min(1, share * 3);
  const dip = stood ? f.leg * 0.9 * (1 - settle) + 3 : 0;
  const hip = stood ? vec(-6 * (1 - settle), -f.hips + dip, 0) : vec(-12, -8, 0);
  const chest = add(hip, vec(stood ? 12 * (1 - settle) + 2 : -9, -f.torso + 2, 0));
  const up = stood ? 26 * settle : -14;
  clay.shadow(vec(stood ? 0 : 6, 0, 0), stood ? 26 : 40, 12);
  paintBody(clay, who, {
    hip, chest, front: vec(1, 0, 0.45), hands: [add(chest, vec(20, -up, 14)), add(chest, stood ? vec(-18, -up, -10) : vec(-16, 30, -10))], elbows: [vec(0, 1, 0.5), vec(0, 1, -0.5)],
    ankles: stood ? [vec(9, -5, 8), vec(-9, -5, -8)] : [vec(34, -5, 9), vec(30, -5, -9)], knees: [vec(1, -0.6, 0), vec(1, -0.6, 0)], toes: stood ? vec(1, 0, 0.2) : vec(0.5, -1, 0),
    breath: 0.7, head: { ...LOOK, yaw: 0.6, mouth: stood ? 'smile' : 'open', flush: stood ? 0 : 0.5, blink: !stood && share < 0.5 },
  });
}
