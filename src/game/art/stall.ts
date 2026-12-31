import type { UpgradeId } from '../life/stall/gear.ts';
import { awning, board, bulbs, INK, label, shine, title, wire } from './landmarks/kit.ts';
import type { Pix, Sprite, SpriteSet } from './pix.ts';

export const STALL = { w: 124, h: 80, foot: 76 } as const;
/** Edges of the cart in the picture. The second stove adds a table on the right. */
const CART = { left: 34, right: 88, top: 40 } as const;
const WIDE = 106;
/** The cart stands this much lower than the roof was measured for, so that heads fit under it. */
const HEADROOM = 10;
/** Where things stand, from the middle of the feet of the stall. */
export const FITTINGS = { pan: { x: -18, y: -44 }, second: { x: 34, y: -44 }, keeper: { x: 0, y: -27 } } as const;

type Gear = readonly string[];
const has = (gear: Gear, id: UpgradeId): boolean => gear.includes(id);
const rightOf = (gear: Gear): number => has(gear, 'stove') ? WIDE : CART.right;

function cart(p: Pix, gear: Gear): void {
  const [x, w] = [CART.left, CART.right - CART.left];
  p.rect(x, CART.top, w, 20, '#2f7d88');
  p.rect(x, CART.top, w, 2, '#5fb0b4');
  p.rect(x, CART.top + 17, w, 3, '#1f5661');
  for (let i = 0; i < 4; i++) {
    p.rect(x + 3 + i * 13, CART.top + 5, 10, 10, '#256a75');
    p.rect(x + 3 + i * 13, CART.top + 5, 10, 1, '#1a4a55');
    flower(p, x + 8 + i * 13, CART.top + 10, i);
  }
  p.rect(x - 2, CART.top - 3, w + 4, 3, '#c49060');
  p.rect(x - 2, CART.top - 3, w + 4, 1, '#ecc48e');
  p.rect(x - 2, CART.top, w + 4, 1, '#6d4428');
  for (const cx of [x + 11, x + w - 12]) wheel(p, cx, 60);
  if (has(gear, 'stove')) sideTable(p);
}

/** The man who paints trucks did the panels too. */
function flower(p: Pix, x: number, y: number, i: number): void {
  const color = ['#f0c04a', '#f08a74', '#fdf3dc', '#f0c04a'][i];
  for (const [dx, dy] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) p.rect(x + dx, y + dy, 1, 1, color);
  p.dot(x, y, '#c43c33');
  for (const dx of [-3, 3]) p.dot(x + dx, y + 3, '#7fc08a');
}

function wheel(p: Pix, cx: number, cy: number): void {
  p.oval(cx, cy, 6, 6, INK);
  p.oval(cx, cy, 5, 5, '#5a5058');
  p.oval(cx, cy, 3, 3, '#a9785a');
  p.rect(cx, cy - 4, 1, 9, '#3a3036');
  p.rect(cx - 4, cy, 9, 1, '#3a3036');
  p.dot(cx, cy, '#f0c04a');
}

function sideTable(p: Pix): void {
  p.rect(CART.right + 2, CART.top - 3, WIDE - CART.right, 3, '#c49060');
  p.rect(CART.right + 2, CART.top - 3, WIDE - CART.right, 1, '#ecc48e');
  for (const x of [CART.right + 4, WIDE - 2]) p.rect(x, CART.top, 2, 25, '#7a5236');
  p.rect(CART.right + 4, CART.top + 14, WIDE - CART.right - 5, 2, '#a9785a');
  p.rect(CART.right + 6, CART.top + 6, 8, 8, '#d2453a');
  p.rect(CART.right + 6, CART.top + 6, 3, 8, '#e87468');
}

/** A steel pan on a flame, and what goes with it. */
function stove(p: Pix, x: number): void {
  p.rect(x, 33, 16, 4, '#3f3a45');
  for (const dx of [3, 7, 11]) p.rect(x + dx, 31, 2, 2, '#5f9fe8');
  p.rect(x + 1, 24, 13, 7, '#a9b3ba');
  p.rect(x + 2, 24, 3, 7, '#e4eaee');
  p.rect(x + 11, 24, 3, 7, '#69757f');
  p.oval(x + 7, 24, 6, 1, '#c4833f');
  p.rect(x + 14, 25, 5, 2, '#3a2a26');
}

function goods(p: Pix, gear: Gear): void {
  stove(p, 37);
  p.rect(58, 29, 9, 8, '#a9b3ba');
  p.rect(59, 29, 2, 8, '#e4eaee');
  p.line(57, 33, 54, 30, '#a9b3ba');
  p.rect(60, 27, 5, 2, '#69757f');
  p.rect(59, 24, 7, 1, '#3a2a26');
  if (has(gear, 'samosa')) samosas(p);
  else for (const [i, color] of ['#c4552f', '#3f8f9a', '#d8b27a'].entries()) {
    p.rect(71 + i * 5, 30, 4, 7, color);
    p.rect(71 + i * 5, 29, 4, 1, '#e4eaee');
    p.rect(71 + i * 5, 31, 1, 5, '#ffffff', 0.45);
  }
  if (has(gear, 'stove')) stove(p, CART.right + 1);
}

function samosas(p: Pix): void {
  p.rect(69, 22, 18, 15, '#8d5a34');
  p.rect(70, 23, 16, 12, '#ffe9b8');
  for (const y of [28, 34]) {
    p.rect(70, y, 16, 1, '#8d5a34');
    for (let i = 0; i < 4; i++) {
      p.rect(71 + i * 4, y - 2, 3, 2, '#d99a45');
      p.dot(72 + i * 4, y - 3, '#f3c87a');
    }
  }
  p.line(71, 27, 75, 23, '#ffffff', 0.6);
}

function posts(p: Pix, gear: Gear): void {
  const right = rightOf(gear);
  for (const x of [CART.left, right - 2]) {
    p.rect(x, 14, 2, 36, '#9a6a44');
    p.rect(x, 14, 1, 36, '#c49468');
  }
}

/** A blue sheet to begin with, and later something with stripes. */
function roof(p: Pix, gear: Gear): void {
  const [x, w] = [CART.left - 5, rightOf(gear) - CART.left + 10];
  if (has(gear, 'awning')) return awning(p, x - 3, 10, w + 6, 10, '#c43c33', '#f6e8cc');
  for (let i = 0; i < w; i++) {
    const sag = Math.round(Math.sin(i / w * Math.PI) * 2);
    p.rect(x + i, 11 + sag, 1, 5, i % 11 < 2 ? '#3a6ea8' : '#4f8bc9');
    p.dot(x + i, 11 + sag, '#8fbce8');
    p.dot(x + i, 16 + sag, '#2c5480');
  }
  p.rect(x + 12, 13, 5, 4, '#c98a5a');
}

const signWidth = (name: string): number => Math.max(44, name.length * 8 + 10);

function sign(p: Pix, gear: Gear, name: string): void {
  const cx = Math.round((CART.left + rightOf(gear)) / 2);
  if (!has(gear, 'sign')) return board(p, cx - 13, 12, 26, 9, '#2c3a36', 'CHAI', '#e8f0e4', '#8d6244');
  const w = Math.min(STALL.w - 8, signWidth(name));
  p.rect(cx - w / 2, 0, w, 15, INK);
  p.rect(cx - w / 2 + 1, 1, w - 2, 13, '#f0c04a');
  p.rect(cx - w / 2 + 2, 2, w - 4, 11, '#c43c33');
  p.rect(cx - w / 2 + 2, 2, w - 4, 1, '#e87468');
  title(p, cx, 3, name, '#fff3d1', '#5a1c1a');
}

function sides(p: Pix, gear: Gear): void {
  if (has(gear, 'board')) {
    p.rect(17, 42, 14, 21, '#8d6244');
    p.rect(18, 43, 12, 17, '#2c3a36');
    for (const [y, w] of [[45, 8], [48, 6], [51, 8], [54, 5]]) p.rect(20, y, w, 1, y === 45 ? '#ffd98a' : '#e8f0e4');
    for (const x of [17, 29]) p.rect(x, 60, 2, 5, '#6d4830');
  }
  if (has(gear, 'icebox')) {
    p.rect(91, 52, 13, 13, '#e8f0f2');
    p.rect(91, 52, 13, 3, '#4f8bc9');
    p.rect(91, 62, 13, 3, '#b4c4ca');
    for (const x of [93, 97, 100]) p.oval(x + 1, 50, 1, 1, '#f0d84a');
    label(p, 97, 56, 'ICE', '#2c5480');
  }
  if (has(gear, 'speaker')) {
    p.rect(CART.left - 7, 16, 7, 10, '#33303a');
    p.oval(CART.left - 4, 22, 2, 2, '#8d959c');
    p.rect(CART.left - 5, 17, 3, 2, '#5a5560');
  }
}

const strung = (gear: Gear): Array<[number, number]> => bulbs(CART.left - 8, 21, rightOf(gear) + 6, 21, 2, 9);

/** The whole stall with everything he has bought for it, and the name he chose. */
export const stallPicture = (gear: Gear, name: string): Sprite => ({
  w: STALL.w, h: STALL.h, outline: true,
  draw: (p) => {
    posts(p, gear);
    p.offset(0, HEADROOM);
    cart(p, gear);
    goods(p, gear);
    sides(p, gear);
    p.offset(0);
    roof(p, gear);
    sign(p, gear, name);
    if (!has(gear, 'lights')) return;
    wire(p, CART.left - 8, 21, rightOf(gear) + 6, 21, 2);
    for (const [i, [x, y]] of strung(gear).entries()) p.rect(x, y, 2, 2, ['#f0c04a', '#e87468', '#7fc8b0'][i % 3]);
  },
});

/** What of it shines after dark. */
export const stallLit = (gear: Gear, name: string): Sprite => ({
  w: STALL.w, h: STALL.h,
  draw: (p) => {
    const cx = Math.round((CART.left + rightOf(gear)) / 2);
    p.oval(cx, 23, 2, 2, '#fff2c0');
    if (has(gear, 'samosa')) p.rect(70, 23 + HEADROOM, 16, 12, '#ffd27a', 0.55);
    if (has(gear, 'lights')) shine(p, strung(gear));
    if (has(gear, 'sign')) title(p, cx, 3, name, '#fff3d1');
  },
});

export const stallThings = {
  bench: { w: 32, h: 12, outline: true, draw: p => {
    p.rect(1, 2, 30, 3, '#b57a4a');
    p.rect(1, 2, 30, 1, '#dca878');
    p.rect(1, 5, 30, 1, '#7a4c2c');
    for (const x of [3, 26]) p.rect(x, 6, 3, 5, '#8a5a36');
  } },
  cup: { w: 5, h: 6, outline: true, draw: p => {
    p.rect(1, 1, 3, 4, '#d29a55');
    p.rect(1, 1, 3, 1, '#f6e2bb');
    p.rect(1, 1, 1, 4, '#f4e6cc');
  } },
  /** What the place looks like while it is nobody’s. */
  vacant: { w: 74, h: 34, outline: true, draw: p => {
    p.rect(26, 2, 22, 14, '#fdf3dc');
    p.rect(26, 2, 22, 1, '#ffffff');
    p.rect(26, 15, 22, 1, '#cdb98e');
    p.text(32, 4, 'TO', '#c43c33');
    p.text(31, 10, 'LET', '#c43c33');
    for (const x of [29, 43]) p.rect(x, 16, 2, 15, '#8d6244');
  } },
  chalk: { w: 84, h: 26, draw: p => {
    for (let x = 0; x < 84; x += 5) for (const y of [0, 25]) p.rect(x, y, 3, 1, '#fff6e4', 0.7);
    for (let y = 0; y < 26; y += 5) for (const x of [0, 83]) p.rect(x, y, 1, 3, '#fff6e4', 0.7);
    p.specks(4, 4, 76, 18, ['#b98a62', '#8a7a68'], 16, 5, 0.6);
  } },
  coin: { w: 7, h: 7, outline: true, draw: p => {
    p.oval(3, 3, 2, 2, '#e8b83a');
    p.rect(2, 2, 1, 2, '#ffe9a0');
  } },
} satisfies SpriteSet;
