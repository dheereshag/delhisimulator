import { frameOf, paintBody, type Lifter, type Pose } from '../gym/body.ts';
import { Clay, tones } from '../gym/clay.ts';
import { add, scale, unit, vec, type Vec } from '../gym/vec.ts';
import { INK, label, leaves, title } from '../landmarks/kit.ts';
import { Pix, type Sprite } from '../pix.ts';
import { someone, type FaceKey } from './cast.ts';

/** The picture behind everybody, and how far up its ground is from the bottom. */
export const YARD = { w: 600, h: 320, ground: 46 } as const;
const [CX, BACK] = [YARD.w / 2, YARD.h - 104] as const;

/** The yard of the wrestling pit: a whitewashed wall, a tree, and earth that has been dug and oiled since dawn. */
export function paintYard(watching: readonly FaceKey[], sign: string): Pix {
  const p = new Pix(YARD.w, YARD.h);
  wall(p, sign);
  earth(p);
  for (const x of [40, 560]) {
    p.rect(x - 7, 60, 14, BACK - 50, '#6b4a34');
    p.rect(x - 7, 60, 4, BACK - 50, '#8a6244');
  }
  for (const [x, y, rx, ry, seed] of [[30, 34, 74, 40, 3], [118, 14, 60, 26, 5], [560, 30, 84, 42, 7], [470, 10, 64, 24, 9]]) leaves(p, x, y, rx, ry, ['#2c5030', '#3f7a3f', '#5f9a4a', '#8fc05a'], seed);
  watching.forEach((id, i) => bystander(p, someone(id), { ...PLACES[i], y: BACK + 30, way: PLACES[i].x < CX ? 1 : -1 }));
  return p;
}

function wall(p: Pix, sign: string): void {
  p.rect(0, 0, YARD.w, BACK, '#e9dcc0');
  for (let y = 0; y < BACK; y += 3) p.rect(0, y, YARD.w, 1, '#dfd0b0', 0.5);
  p.specks(0, 60, YARD.w, BACK - 60, ['#cbb98f', '#f6ecd4', '#d3c09a'], 420, 4);
  p.rect(0, BACK - 34, YARD.w, 34, '#b8503a');
  p.rect(0, BACK - 34, YARD.w, 2, '#d9785a');
  p.box(CX - 74, 74, 148, 26, '#7a2030', '#a83a44', '#4a1420');
  title(p, CX, 78, sign, '#ffd06a');
  label(p, CX, 92, 'NO SHOES NO EXCUSES', '#f1dfb8');
  for (const x of [CX - 178, CX + 124]) rack(p, x);
}

/** Clubs on the wall, by weight, and one gap. */
function rack(p: Pix, x: number): void {
  p.box(x, 122, 58, 5, '#7a4a2b', '#a87048', '#4a2a18');
  for (let i = 0; i < 5; i++) {
    if (i === 3 && x > CX) continue;
    const at = x + 7 + i * 11;
    p.rect(at, 112, 2, 16, '#c98d5c');
    for (let y = 0; y < 26; y++) p.rect(at - 1 - (y >> 3), 128 + y, 4 + (y >> 3) * 2, 1, y % 9 === 8 ? '#5a3520' : '#a26a42');
    p.rect(at - 2, 131, 1, 22, '#d9a070');
  }
}

function earth(p: Pix): void {
  p.rect(0, BACK, YARD.w, YARD.h - BACK, '#b98a5a');
  p.specks(0, BACK, YARD.w, YARD.h - BACK, ['#a87a4c', '#cb9c6a', '#94683e'], 700, 8);
  p.oval(CX, YARD.h - 44, 214, 42, '#8a4a2a');
  p.oval(CX, YARD.h - 46, 211, 40, '#7a3a20');
  p.oval(CX, YARD.h - 45, 205, 37, '#a8552f');
  for (let i = 0; i < 260; i++) {
    const [angle, far] = [i * 2.4, Math.sqrt((i * 37 % 100) / 100)];
    p.rect(Math.round(CX + Math.cos(angle) * 200 * far), Math.round(YARD.h - 45 + Math.sin(angle) * 34 * far), 3, 1, ['#c0683c', '#8f4526', '#b75f36'][i % 3]);
  }
}

const PLACES = [{ x: CX - 150, low: false }, { x: CX + 152, low: true }, { x: CX + 206, low: true }] as const;

/** Somebody who has come to watch, drawn once. `y` is where the feet are, and `way` is where the interesting thing is. */
export function bystander(p: Pix, who: Lifter, { x, y, low, way }: { x: number; y: number; low: boolean; way: number }): void {
  const [w, h] = [110, 140];
  const clay = new Clay(w, h, 55, 134, { yaw: 0, pitch: 0.12 });
  clay.shadow(vec(0, 0, 0), 28, 12);
  paintBody(clay, who, low ? squatting(who, way) : standing(who, way));
  const out = new Uint32Array(w * h);
  clay.onto(out);
  stamp(p, out, w, h, x - 55, y - 134);
}

function stamp(p: Pix, from: Uint32Array, w: number, h: number, x: number, y: number): void {
  const bytes = new Uint8Array(from.buffer);
  const hex = (i: number): string => '#' + [0, 1, 2].map(k => bytes[i + k].toString(16).padStart(2, '0')).join('');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4;
    if (bytes[k + 3]) p.dot(x + i, y + j, hex(k), bytes[k + 3] / 255);
  }
}

function standing(who: Lifter, way: number): Pose {
  const f = frameOf(who);
  const chest = vec(0, -f.hips - f.torso, 0);
  return {
    hip: vec(0, -f.hips, 0), chest, front: vec(way * 0.6, 0, 1), hands: [add(chest, vec(12, 17, 17)), add(chest, vec(-12, 14, 19))], elbows: [vec(-1, 1, 0), vec(1, 1, 0)],
    ankles: [vec(-10, -5, 0), vec(10, -5, 0)], knees: [vec(0, 0, 1), vec(0, 0, 1)], breath: 0.4, head: { yaw: way * 0.5, nod: 0 },
  };
}

function squatting(who: Lifter, way: number): Pose {
  const f = frameOf(who);
  const hip = vec(0, -15, -4);
  const chest = add(hip, vec(0, -f.torso, 6));
  return {
    hip, chest, front: vec(way * 0.5, 0, 1), hands: [vec(-14, -28, 20), vec(14, -28, 20)], elbows: [vec(-1, 0.5, 0), vec(1, 0.5, 0)],
    ankles: [vec(-10, -5, 10), vec(10, -5, 10)], knees: [vec(-0.7, -0.6, 1), vec(0.7, -0.6, 1)], breath: 0.4, head: { yaw: way * 0.45, nod: 0, mouth: 'smile' },
  };
}

// --- Eleven villages ---

const CLOTHES = ['#c9b48a', '#8f4a44', '#6f7f8f', '#e3d8bd', '#7d8a5a', '#b98848', '#7a5f80'] as const;
const FACES = ['#8f6244', '#a87a58', '#6f4a35', '#b98a66'] as const;
const CLOTHS = ['#c8743a', '#d9c9a0', '#a8483f', '#5f7f9a'] as const;
const CROWD = { h: 74, apart: 19 } as const;

/** One of many: shoulders, a face, and hair or a cloth over it. */
function villager(p: Pix, i: number, x: number, y: number, up: boolean): void {
  const [cloth, skin] = [CLOTHES[i * 5 % 7], FACES[i * 3 % 4]];
  for (const side of up ? [-1, 1] : []) {
    p.rect(side < 0 ? x - 11 : x + 8, y - 12, 3, 24, cloth);
    p.oval(x + side * 10, y - 14, 2, 3, skin);
  }
  p.oval(x, y + 14, 11, 5, cloth);
  p.rect(x - 11, y + 14, 23, CROWD.h, cloth);
  p.rect(x + 8, y + 15, 3, CROWD.h, INK, 0.18);
  p.oval(x, y, 6, 8, skin);
  const wrapped = i % 5 < 2;
  p.oval(x, y - 5, 7, wrapped ? 5 : 4, wrapped ? CLOTHS[i % 4] : INK);
  for (const side of [-1, 1]) p.rect(x + side * 3 - 1, y, 2, 1, INK);
  p.rect(x - 1, y + 4, 3, up ? 2 : 1, up ? '#5a2018' : INK);
}

/** Where they stand: anywhere but behind the coach and those who sit in front. */
const STANDS = Array.from({ length: Math.floor(YARD.w / CROWD.apart) }, (_, i) => 9 + i * CROWD.apart).filter(x => Math.abs(x - PLACES[0].x) >= 32 && x <= PLACES[1].x - 32);

/** Whoever came by bus, along the wall. */
export const villagers: Sprite = {
  w: YARD.w, h: CROWD.h, frames: 2, outline: true,
  draw: (p, up) => {
    STANDS.forEach((x, i) => villager(p, i, x, 24 + i * 11 % 9, !!up && i % 3 !== 0));
  },
};

/** Straw bales, which keep eleven villages off the earth of the ring. */
export const bales: Sprite = {
  w: YARD.w, h: 22, outline: true,
  draw: (p) => {
    for (const x of STANDS) {
      p.rect(x - 11, 3, 23, 17, '#c99a4a');
      p.rect(x - 11, 3, 23, 3, '#e6c272');
      p.rect(x - 11, 17, 23, 3, '#94692c');
      p.specks(x - 10, 6, 21, 11, ['#e0b862', '#a87a36'], 22, x);
      if (x % 2) p.rect(x - 1, 3, 2, 17, '#8f4a44');
    }
  },
};
/** Where their feet would be, up from the ground of the ring. */
export const CROWD_AT = YARD.ground + BACK - YARD.h + 6;

/** Two boards on one string: falls, scratched into them. */
export function falls(name: string, count: number, of: number): Pix {
  const p = new Pix(Math.max(50, name.length * 4 + 12), 24);
  p.box(0, 0, p.w, 24, '#7a4a2b', '#a87048', '#4a2a18');
  p.rect(2, 2, p.w - 4, 20, '#26302e');
  label(p, p.w >> 1, 5, name, '#c9d3c8');
  for (let i = 0; i < of; i++) {
    const x = (p.w >> 1) + (i - (of - 1) / 2) * 14;
    p.oval(x, 16, 4, 4, i < count ? '#ffd23f' : INK);
    if (i < count) p.oval(x - 1, 15, 1, 1, '#fff6d8');
  }
  return p;
}

// --- Club swinging ---

export const CLUBBER = { w: 200, h: 210, foot: [100, 194] } as const;
const WOOD = tones('#a26a42');
const BAND = tones('#d9a432');

/** Where a hand and its club are, a share of a turn after the club hung behind the head. */
function orbit(who: Lifter, side: 1 | -1, turn: number, wobble: number): { hand: Vec; tip: Vec } {
  const f = frameOf(who);
  const [s, c] = [Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)];
  const top = -f.hips - f.torso;
  const hand = vec(side * (13 + 9 * (1 - c) / 2 + 5 * s), top + 2 + 22 * (1 - c) / 2, -9 + 32 * (1 - c) / 2);
  // Behind him it hangs, at the side it flies, and in front it stands up.
  const way = unit(vec(side * (0.18 + 0.95 * Math.abs(s) * (s > 0 ? 1 : 0.6)), c + 0.1, -0.55 * c + 0.2));
  return { hand, tip: add(hand, add(way, vec(0.1 * wobble * Math.sin(turn * 40), 0, 0)), 52) };
}

function club(clay: Clay, hand: Vec, tip: Vec): void {
  const at = (share: number): Vec => add(hand, scale(add(tip, hand, -1), share));
  clay.limb([at(-0.12), at(0.2), at(0.5), at(0.92), at(1)], [2.2, 2.4, 5.2, 8.4, 6.4], WOOD);
  clay.limb([at(0.56), at(0.62)], [6.4, 7], BAND);
}

export interface Swinging { turn: number; wobble: number; breath: number; strain: number; blink: boolean }

/** Both clubs going round him, seen from the front. `turn` is the left one's, on our left. */
export function paintClubs(clay: Clay, who: Lifter, { turn, wobble, breath, strain, blink }: Swinging): void {
  const f = frameOf(who);
  const [left, right] = [orbit(who, -1, turn, wobble), orbit(who, 1, turn - 0.5, wobble)];
  const sway = Math.sin(turn * Math.PI * 2) * 2 + wobble * 3 * Math.sin(turn * 25);
  const hip = vec(-sway, -f.hips + 2, 0);
  clay.shadow(vec(0, 0, 0), 36, 16);
  club(clay, left.hand, left.tip);
  club(clay, right.hand, right.tip);
  paintBody(clay, who, {
    hip, chest: vec(sway, -f.hips - f.torso + 2, 2), front: vec(Math.sin(turn * Math.PI * 2) * 0.12, 0, 1), hands: [left.hand, right.hand], elbows: [vec(-1, 0.1, 0.5), vec(1, 0.1, 0.5)],
    ankles: [vec(-17, -5, 0), vec(17, -5, 0)], knees: [vec(-0.4, 0, 1), vec(0.4, 0, 1)], breath,
    head: { yaw: 0, nod: 0, mouth: strain > 0.7 ? 'grit' : breath < 0.4 ? 'open' : 'shut', flush: Math.max(0, strain - 0.3) * 1.2, blink },
  });
}
