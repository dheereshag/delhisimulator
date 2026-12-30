import type { Pix } from '../pix.ts';
import { finial, INK, label, pointedArch, type Piece, type PieceSet } from './kit.ts';

const MARBLE = { base: '#eceade', light: '#ffffff', shade: '#cfd0c8', dark: '#a9adaa' };
const GOLD = ['#fff0a8', '#f3cc4e', '#d9a02c', '#a8741c'] as const;

const BULB = [0.08, 0.2, 0.38, 0.55, 0.69, 0.8, 0.89, 0.95, 0.99, 1, 1, 0.98, 0.94, 0.88, 0.8];

/** Ribbed and gilded, lit from the left. */
function goldenDome(p: Pix, cx: number, base: number, r: number, h: number): void {
  for (let y = 0; y < h; y++) {
    const half = Math.round(r * BULB[Math.floor(y / h * BULB.length)]);
    for (let x = -half; x <= half; x++) {
      const side = x / (half + 1);
      p.dot(cx + x, base - h + y, side < -0.6 ? GOLD[1] : side < -0.2 ? GOLD[0] : side < 0.45 ? GOLD[1] : GOLD[2]);
    }
    if (half > 5) for (const rib of [-0.75, -0.42, 0, 0.42, 0.75]) p.dot(cx + Math.round(rib * half), base - h + y, GOLD[3], 0.55);
  }
  p.rect(cx - r, base - 2, r * 2 + 1, 2, GOLD[3]);
  p.rect(cx - r, base - 2, r * 2 + 1, 1, GOLD[0]);
  finial(p, cx, base - h + 1, GOLD[0], GOLD[3]);
}

function turret(p: Pix, x: number, y: number): void {
  goldenDome(p, x, y + 9, 6, 9);
  p.rect(x - 8, y + 9, 17, 2, MARBLE.light);
  p.rect(x - 8, y + 11, 17, 1, MARBLE.dark);
  for (const dx of [-7, -2, 1, 6]) p.rect(x + dx, y + 12, 2, 10, dx > 0 ? MARBLE.shade : MARBLE.base);
  p.rect(x - 5, y + 12, 10, 10, '#8fa9b0', 0.5);
  p.rect(x - 8, y + 21, 17, 2, MARBLE.light);
}

function archWindow(p: Pix, x: number, y: number, w: number, h: number, glass: string): void {
  p.rect(x - 1, y + 2, w + 2, h - 1, MARBLE.dark);
  p.rect(x, y + 3, w, h - 3, glass);
  p.rect(x + 1, y + 1, w - 2, 2, glass);
  p.rect(x + 2, y, w - 4, 1, MARBLE.dark);
  p.rect(x, y + 3, 1, h - 3, '#ffffff', 0.35);
}

const hall: Piece = {
  w: 150, h: 112, solid: [[-73, -36, 146, 30], [-73, -10, 52, 6], [21, -10, 52, 6]], shade: 150,
  lamps: [{ x: 0, y: -18, scale: 0.9, tint: 0xfff0c8 }, { x: 0, y: -84, scale: 0.75, tint: 0xffe29a }, { x: -54, y: -24, scale: 0.45, tint: 0xfff0c8 }, { x: 54, y: -24, scale: 0.45, tint: 0xfff0c8 }],
  draw: (p) => {
    goldenDome(p, 75, 38, 21, 28);
    p.rect(52, 38, 47, 4, MARBLE.light);
    p.rect(52, 42, 47, 2, MARBLE.dark);
    for (const x of [14, 136]) turret(p, x, 28);
    p.rect(3, 50, 144, 54, MARBLE.base);
    p.rect(3, 50, 144, 3, MARBLE.light);
    p.rect(3, 53, 144, 2, MARBLE.dark);
    for (let x = 6; x < 144; x += 6) p.rect(x, 46, 4, 4, MARBLE.light);
    p.rect(3, 49, 144, 1, MARBLE.shade);
    for (const x of [10, 29, 109, 128]) archWindow(p, x, 60, 12, 17, '#7f9fb0');
    for (const x of [10, 29, 109, 128]) archWindow(p, x, 83, 12, 20, '#9a6a3c');
    p.rect(3, 79, 144, 1, MARBLE.shade);
    p.rect(141, 55, 6, 49, MARBLE.shade);
    porch(p);
    steps(p);
  },
  lit: (p) => {
    for (const x of [10, 29, 109, 128]) p.rect(x, 63, 12, 14, '#ffe7a8', 0.6);
    p.rect(64, 64, 22, 34, '#ffe7a8', 0.55);
    for (let x = 4; x < 147; x += 5) p.rect(x, 51, 1, 1, '#fff6d0');
  },
};

function porch(p: Pix): void {
  p.rect(48, 44, 54, 60, MARBLE.base);
  p.rect(48, 44, 54, 2, MARBLE.light);
  p.rect(47, 46, 56, 3, GOLD[1]);
  p.rect(47, 49, 56, 1, GOLD[3]);
  for (const x of [48, 96]) {
    p.rect(x, 50, 6, 54, MARBLE.light);
    p.rect(x + 5, 50, 1, 54, MARBLE.dark);
  }
  pointedArch(p, 75, 57, 34, 47, GOLD[2], '#7a5232', 3);
  pointedArch(p, 75, 57, 34, 6, GOLD[0], GOLD[1], 2);
  p.rect(75, 64, 1, 40, '#4a3020');
  for (const x of [64, 78]) for (const y of [72, 88]) {
    p.rect(x, y, 9, 12, '#9a6a3c');
    p.rect(x + 1, y + 1, 7, 10, '#6b4528');
  }
  for (const x of [73, 77]) p.rect(x, 87, 1, 3, GOLD[1]);
  p.rect(60, 104, 31, 1, INK, 0.4);
}

function steps(p: Pix): void {
  p.rect(0, 104, 150, 4, '#dcdcd2');
  p.rect(0, 104, 150, 1, MARBLE.light);
  p.rect(0, 108, 150, 3, MARBLE.dark);
  for (let i = 0; i < 3; i++) p.box(54 - i * 2, 102 + i * 3, 42 + i * 4, 3, '#f4f3ea', '#ffffff', '#b6b9b4');
  p.rect(72, 102, 7, 9, '#2f5a9a');
}

/** The flag that can be seen before anything else, so a tired traveller knows where dinner is. */
const nishan: Piece = {
  w: 34, h: 122, frames: 3, solid: [[-6, -6, 12, 6]], shade: 18,
  draw: (p, frame) => {
    p.rect(15, 8, 4, 108, '#e8782a');
    p.rect(15, 8, 1, 108, '#ffb05a');
    p.rect(18, 8, 1, 108, '#a84e14');
    for (let y = 20; y < 112; y += 12) p.rect(15, y, 4, 1, '#2f4a8a');
    p.rect(16, 1, 2, 7, '#c9ced0');
    p.oval(17, 4, 2, 2, '#dfe6e8');
    for (let x = 0; x < 15; x++) {
      const wave = Math.round(Math.sin(x / 3 + frame * 2.1) * (x / 8));
      const half = 8 - x * 0.5;
      p.rect(19 + x, 16 + wave - half, 1, half * 2, (x + frame * 2) % 6 < 3 ? '#f08a2c' : '#ffa648');
    }
    p.rect(22, 15, 4, 3, '#2f4a8a');
    p.box(10, 114, 14, 8, MARBLE.base, MARBLE.light, MARBLE.dark);
  },
};

/** Where nobody asks what you earn, only whether you want more dal. */
const langar: Piece = {
  w: 62, h: 58, solid: [[-31, -22, 62, 22]], shade: 60, lamps: [{ x: 0, y: -16, scale: 0.6, tint: 0xffdf9a }],
  draw: (p) => {
    p.box(0, 4, 62, 8, '#e8782a', '#ffb05a', '#a84e14');
    p.rect(1, 12, 60, 46, MARBLE.base);
    p.rect(1, 12, 60, 3, MARBLE.dark);
    p.rect(57, 12, 4, 46, MARBLE.shade);
    p.rect(8, 22, 42, 30, '#5a4638');
    p.rect(8, 22, 42, 2, INK);
    for (const [x, shirt] of [[13, '#3f6fb0'], [38, '#e8e2d0']] as const) {
      p.rect(x + 1, 28, 6, 5, '#a87048');
      p.rect(x, 25, 8, 4, x === 13 ? '#e8782a' : '#2f5a9a');
      p.rect(x, 33, 8, 10, shirt);
    }
    p.box(6, 42, 46, 13, '#d5dadb', '#ffffff', '#8d959c');
    p.oval(17, 42, 6, 3, '#9aa3a6');
    p.oval(17, 41, 5, 1, '#d99a3a');
    p.oval(38, 42, 7, 3, '#9aa3a6');
    p.oval(38, 41, 6, 1, '#e8d9b0');
    p.box(8, 14, 44, 8, '#2f4a8a', '#8fa8d8', '#1d2f5a');
    label(p, 30, 16, 'FREE MEALS', '#ffffff');
    p.rect(1, 56, 60, 2, MARBLE.dark);
  },
  lit: (p) => p.rect(8, 24, 42, 18, '#ffe2a0', 0.35),
};

const marbleRail: Piece = {
  w: 40, h: 14, solid: [[-20, -5, 40, 5]],
  draw: (p) => {
    p.rect(0, 1, 40, 3, MARBLE.light);
    p.rect(0, 4, 40, 1, MARBLE.dark);
    for (let x = 1; x < 40; x += 4) {
      p.rect(x, 5, 2, 6, MARBLE.base);
      p.rect(x + 1, 5, 1, 6, MARBLE.dark);
    }
    p.rect(0, 11, 40, 2, MARBLE.shade);
    p.rect(0, 13, 40, 1, MARBLE.dark);
  },
};

/** Shoes go in, a brass token comes out, and trust does the rest. */
const shoes: Piece = {
  w: 34, h: 26, outline: true, solid: [[-15, -7, 30, 7]], shade: 30,
  draw: (p) => {
    p.box(1, 1, 32, 23, '#8d6244', '#c99a6b', '#553525');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
      p.rect(3 + i * 7, 4 + r * 7, 6, 5, '#4a3226');
      p.rect(4 + i * 7, 7 + r * 7, 4, 2, ['#1f2328', '#a0714f', '#c0564a', '#e8e2d0', '#3f6fb0'][(i * 2 + r) % 5]);
    }
  },
};

export const gurudwara: PieceSet = { 'gurudwara-hall': hall, nishan, langar, 'marble-rail': marbleRail, shoes };
