import { HEIGHTS } from '../life/look.ts';
import { tallness } from './figure/portrait.ts';
import { mix } from './figure/solid.ts';
import { shortened, write, writtenWidth } from './handwriting.ts';
import type { Pix, Sprite } from './pix.ts';

/**
 * The door of Lane No. 9 on the evening he arrives, for the form he fills in there. The picture is larger than any
 * window needs: DOOR says where he stands, and what is shown around that is up to the page.
 */
export const DOORWAY = { w: 860, h: 350 } as const;
export const DOOR = { x: 240, floor: 304, w: 84, h: 152, jamb: 48 } as const;

const LEFT = DOOR.x - DOOR.w / 2;
const RIGHT = DOOR.x + DOOR.w / 2;
const TOP = DOOR.floor - DOOR.h;
/** A tone halfway between every two, to keep the dither quiet. */
function between(tones: readonly string[]): string[] {
  return tones.flatMap((tone, i) => i ? [mix(tones[i - 1], tone, 0.5), tone] : [tone]);
}

const BULB = { x: DOOR.x, y: TOP - 22 };
const CORNER = 420;

const WALL = between(['#2c2140', '#43304f', '#64455a', '#8a6060', '#b08268', '#cfa277']);
const PAINT = { base: '#2f6f6a', light: '#4d958d', dark: '#1e4d4c', chip: '#8d7a5e' };
const PENCIL = '#0c2223';
const CHALK = '#fff1cf';
const DITHER = [0.12, 0.62, 0.87, 0.37];

/** 0 to 1: how much of the bulb reaches a place. */
function lamplight(x: number, y: number): number {
  const far = Math.hypot((x - BULB.x) * 0.92, y - BULB.y) / 190;
  return Math.max(0, 1 - far) ** 1.25;
}

function shadeOf<T>(tones: readonly T[], light: number, x: number, y: number): T {
  const at = Math.min(tones.length - 1.001, light * (tones.length - 1));
  return tones[Math.floor(at) + Number(at % 1 > DITHER[(x & 1) + 2 * (y & 1)])];
}

function wall(p: Pix): void {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < CORNER; x++) p.dot(x, y, shadeOf(WALL, lamplight(x, y), x, y));
  p.specks(0, 120, CORNER, 184, ['#241a38', '#3a2a48'], 260, 4, 0.35);
}

/** The rest of Lane No. 9: a strip of sky, the houses opposite, and everybody's cables. */
function lane(p: Pix): void {
  const sky = between(['#231d47', '#2f2352', '#43295d', '#5c3063', '#7b3a62', '#9c475b', '#bf5a51', '#dc7549']);
  for (let y = 0; y < p.h; y++) for (let x = CORNER; x < p.w; x++) p.dot(x, y, shadeOf(sky, y / 250, x, y));
  for (const [x, w, top, seed] of [[452, 74, 150, 1], [520, 96, 104, 4], [606, 70, 172, 7], [668, 92, 128, 2]]) house(p, x, w, top, seed);
  p.box(CORNER, 0, 6, DOOR.floor, '#241a38', '#43304f', '#241a38');
  p.rect(CORNER, DOOR.floor - 6, p.w - CORNER, 40, '#1d1630');
  for (const [from, to, sag] of [[84, 116, 22], [92, 104, 34], [101, 140, 14]]) {
    for (let x = CORNER; x < p.w; x++) {
      const t = (x - CORNER) / (p.w - CORNER);
      p.dot(x, from + (to - from) * t + sag * Math.sin(Math.PI * t), '#181228');
    }
  }
}

function house(p: Pix, x: number, w: number, top: number, seed: number): void {
  p.box(x, top, w, p.h - top, '#2a1f3f', '#4b3358', '#2a1f3f');
  p.box(x - 2, top - 3, w + 4, 4, '#3a2a4c', '#5c3f60', '#1f1730');
  for (let j = 0; top + 12 + j * 34 < DOOR.floor - 30; j++) {
    for (let i = 0; 10 + i * 24 < w - 14; i++) {
      const lit = (i * 5 + j * 3 + seed) % 7 < 3;
      p.box(x + 9 + i * 24, top + 12 + j * 34, 13, 18, lit ? '#f0b45c' : '#1f1730', lit ? '#ffdf9a' : '#3a2a4c', '#181228');
      p.rect(x + 15 + i * 24, top + 12 + j * 34, 1, 18, '#2a1f3f');
    }
  }
}

/** Two boards of old gloss paint, wide enough for every tenant so far. */
function frame(p: Pix): void {
  p.rect(LEFT - DOOR.jamb - 2, TOP - 16, DOOR.w + 2 * DOOR.jamb + 4, 14, '#241a38', 0.35);
  for (const x of [LEFT - DOOR.jamb, RIGHT]) board(p, x, TOP - 14, DOOR.jamb, DOOR.h + 14);
  p.box(LEFT - DOOR.jamb - 3, TOP - 15, DOOR.w + 2 * DOOR.jamb + 6, 12, PAINT.base, PAINT.light, PAINT.dark);
  p.rect(LEFT - DOOR.jamb - 3, TOP - 4, DOOR.w + 2 * DOOR.jamb + 6, 2, '#173f40');
  chips(p, LEFT - DOOR.jamb, 3);
  chips(p, RIGHT, 8);
}

function board(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      p.dot(x + i, y + j, shadeOf([PAINT.dark, '#286260', PAINT.base, '#3b827b'], Math.min(1, 0.1 + lamplight(x + i, y + j)), x + i, y + j));
    }
  }
  p.rect(x, y, 1, h, PAINT.light);
  p.rect(x + w - 1, y, 1, h, '#173f40');
}

function chips(p: Pix, x: number, seed: number): void {
  for (let i = 0; i < 9; i++) {
    const [px, py] = [x + (seed * 17 + i * 23) % (DOOR.jamb - 4), DOOR.floor - 4 - (seed * 31 + i * 41) % 60];
    p.rect(px, py, 1 + i % 3, 1 + (i + seed) % 2, PAINT.chip);
  }
}

/** Where his feet are: on the step, a little in front of the door. */
export const STAND = DOOR.floor + 3;
const markAt = (height: number): number => STAND - height;

/** Everybody who stood here before him, and one who grew up here. */
function formerTenants(p: Pix): void {
  const edge = LEFT - 1;
  const mark = (height: number, words: string, long = 7): void => {
    p.rect(edge - long, markAt(height), long, 1, PENCIL);
    write(p, edge - long - 2 - writtenWidth(words), markAt(height) - 2, words, PENCIL);
  };
  mark(tallness(3) + 6, 'Ravi 2009');
  mark(tallness(2) - 3, 'Joseph 98');
  mark(tallness(0) - 1, 'Suresh 16');
  for (const [height, age] of [[50, 5], [60, 7], [70, 9], [79, 11], [88, 13]]) mark(height, (age === 5 ? 'Pinky ' : '') + age, 5);
  p.rect(RIGHT + 1, markAt(19), 6, 1, PENCIL);
  write(p, RIGHT + 9, markAt(21), 'the cat', PENCIL);
}

/** What everybody owns by the second week. */
function clutter(p: Pix): void {
  p.box(118, 172, 26, 32, '#5d5a66', '#8a8694', '#2a2738');
  p.oval(131, 184, 8, 8, '#d8d2bd');
  p.line(131, 184, 136, 179, '#a5382f');
  p.rect(123, 197, 16, 3, '#1f1b2c');
  for (const x of [122, 127]) p.rect(x, 40, 2, 132, '#1f1730');
  p.box(98, 282, 24, 22, '#a8563c', '#d0805c', '#5e3030');
  p.rect(96, 280, 28, 4, '#bd6a4a');
  for (const [dx, dy, r] of [[-9, -10, 6], [7, -13, 7], [-1, -20, 8], [-13, -20, 5], [12, -24, 5]]) {
    p.oval(110 + dx, 280 + dy, r, r, '#2f5a48');
    p.oval(109 + dx, 278 + dy, r - 3, r - 3, '#4f8a5a');
  }
}

/** The step he stands on, and the unlit lane below it. */
function step(p: Pix): void {
  for (let y = DOOR.floor; y < DOOR.floor + 16; y++) {
    const tones = y > DOOR.floor + 9 ? ['#1d1630', '#2f2440', '#4a3648'] : ['#2f2440', '#5a4254', '#8f6a62', '#c79a74'];
    for (let x = 0; x < CORNER; x++) p.dot(x, y, shadeOf(tones, lamplight(x, y - 60), x, y));
  }
  p.rect(0, DOOR.floor + 16, p.w, p.h, '#171226');
  p.rect(0, DOOR.floor + 9, CORNER, 1, '#1d1630');
  slippers(p, LEFT - 38, DOOR.floor + 4, '#3f74a8');
  slippers(p, RIGHT + 14, DOOR.floor + 5, '#b0483f');
}

function slippers(p: Pix, x: number, y: number, color: string): void {
  for (const dx of [0, 9]) {
    p.oval(x + dx, y, 3, 1, '#e4d9c0');
    p.rect(x + dx - 1, y - 2, 3, 2, color);
  }
}

function bulb(p: Pix): void {
  p.line(BULB.x, 0, BULB.x, BULB.y - 7, '#181228');
  p.rect(BULB.x - 2, BULB.y - 8, 5, 4, '#241a38');
  for (const [r, alpha] of [[17, 0.1], [11, 0.18], [7, 0.3]]) p.oval(BULB.x, BULB.y, r, r, '#ffd98a', alpha);
  p.oval(BULB.x, BULB.y, 4, 4, '#ffe9b8');
  p.oval(BULB.x, BULB.y, 2, 2, '#fffaf0');
}

/** The scooter his uncle would not sell him, only lend him for ever. */
function scooter(p: Pix, x: number, y: number): void {
  const [teal, light, dark, ink] = ['#127c80', '#5cc4bd', '#0f4f58', '#15101f'];
  p.oval(x + 42, y, 50, 3, '#15101f', 0.5);
  for (const wx of [x + 14, x + 72]) {
    p.oval(wx, y - 10, 10, 10, ink);
    p.oval(wx, y - 10, 5, 5, '#7c7a86');
    p.oval(wx, y - 10, 2, 2, ink);
  }
  p.oval(x + 20, y - 28, 20, 13, ink);
  p.oval(x + 20, y - 28, 19, 12, teal);
  p.oval(x + 16, y - 32, 12, 5, light, 0.55);
  p.rect(x + 2, y - 20, 36, 3, dark);
  p.box(x + 6, y - 46, 34, 7, '#33262c', '#5b4644', ink);
  p.rect(x + 34, y - 14, 28, 5, dark);
  p.rect(x + 34, y - 15, 28, 1, light);
  for (let i = 0; i < 44; i++) {
    p.rect(x + 60 - i * 0.2, y - 12 - i, 9, 1, teal);
    p.rect(x + 68 - i * 0.2, y - 12 - i, 1, 1, light);
    p.rect(x + 59 - i * 0.2, y - 12 - i, 1, 1, ink);
  }
  p.oval(x + 72, y - 19, 12, 5, teal);
  p.oval(x + 71, y - 21, 9, 2, light);
  p.oval(x + 61, y - 60, 8, 7, teal);
  p.oval(x + 68, y - 60, 3, 5, '#f3dd9a');
  for (const [dy, color] of [[0, ink], [1, '#77797d'], [2, ink]] as const) p.line(x + 60, y - 66 + dy, x + 45, y - 71 + dy, color);
  p.rect(x + 42, y - 72, 7, 4, ink);
  p.line(x + 54, y - 67, x + 52, y - 78, '#77797d');
  p.oval(x + 52, y - 80, 4, 3, ink);
  p.oval(x + 52, y - 80, 3, 2, '#a9c8d6');
}

export const doorway: Sprite = {
  ...DOORWAY,
  draw: p => {
    wall(p);
    lane(p);
    clutter(p);
    frame(p);
    formerTenants(p);
    step(p);
    bulb(p);
    scooter(p, RIGHT + DOOR.jamb + 8, DOOR.floor + 5);
  },
};

// --- Behind the door ---

/** One of the two leaves, hinged on the left. */
export const leaf: Sprite = {
  w: DOOR.w / 2, h: DOOR.h,
  draw: p => {
    const w = DOOR.w / 2;
    p.box(0, 0, w, DOOR.h, '#4a3346', '#6d4c56', '#241a38');
    for (const [y, h] of [[8, 44], [58, 40], [104, 40]]) {
      p.box(6, y, w - 12, h, '#3a2840', '#241a38', '#6d4c56');
      p.box(9, y + 3, w - 18, h - 6, '#45303f', '#5d4350', '#2c2038');
    }
    p.rect(w - 1, 0, 1, DOOR.h, '#1d1630');
    p.box(w - 7, 76, 4, 9, '#c79a55', '#ffe0a0', '#7a5630');
  },
};

/** Stairs, a calendar and somebody else's bicycle: the light is on, so he is expected. */
export const hall: Sprite = {
  w: DOOR.w, h: DOOR.h,
  draw: p => {
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.dot(x, y, shadeOf(['#a86e4e', '#d79a5e', '#f3c57c', '#ffe3a6'], 1.15 - Math.hypot(x - 42, y - 34) / 120, x, y));
    p.rect(0, p.h - 18, p.w, 18, '#8a5642');
    for (let i = 0; i < 8; i++) p.box(44 + i * 5, p.h - 22 - i * 13, 45, 13, '#b87a54', '#ffe0a0', '#7a4a3c');
    p.box(12, 40, 18, 24, '#fff3d8', '#ffffff', '#c79a74');
    p.rect(12, 40, 18, 9, '#c8503c');
    for (let i = 0; i < 12; i++) p.rect(14 + i % 4 * 4, 52 + Math.floor(i / 4) * 4, 2, 2, '#8a5642');
  },
};

/** Her hand, with the pencil at the left edge. */
export const hand: Sprite = {
  w: 74, h: 26,
  draw: p => {
    const [skin, light, dark] = ['#96623e', '#b67d54', '#6d4530'];
    p.line(0, 5, 17, 10, '#e8b62c');
    p.line(1, 6, 17, 11, '#a87a1c');
    p.dot(0, 5, '#241a38');
    for (let x = 14; x < 50; x++) {
      const half = x < 26 ? 5 : 4 + (x - 26) * 0.09;
      p.rect(x, 12 - half + (x - 14) * 0.12, 1, half * 2, skin);
      p.dot(x, 12 - half + (x - 14) * 0.12, light);
      p.dot(x, 11 + half + (x - 14) * 0.12, dark);
    }
    p.oval(17, 11, 5, 5, skin);
    for (const y of [9, 12, 15]) p.rect(12, y, 6, 2, y === 9 ? light : skin);
    for (const [x, color] of [[31, '#3f8f5a'], [33, '#e8b62c'], [35, '#3f8f5a'], [37, '#c43c4a']] as const) p.rect(x, 8, 1, 12, color);
    for (let x = 48; x < 74; x++) p.rect(x, 8 - (x - 48) * 0.12, 1, 14 + (x - 48) * 0.3, x < 50 ? '#e8b62c' : '#7a2f4a');
  },
};

/** The line she draws for him on the right board. */
export function pencilMark(p: Pix, height: number, name: string, drawn: number): void {
  const y = Math.round(markAt(height));
  p.rect(RIGHT + 1, y, Math.round((DOOR.jamb - 6) * drawn), 1, CHALK);
  if (drawn < 1) return;
  write(p, RIGHT + 4, y - 7, shortened(name, DOOR.jamb - 8), CHALK);
  const nearest = HEIGHTS.reduce((best, { label }, i) => Math.abs(tallness(i) - height) < Math.abs(tallness(best.i) - height) ? { label, i } : best, { label: HEIGHTS[0].label as string, i: 0 });
  write(p, RIGHT + 4, y + 3, nearest.label, CHALK);
}
