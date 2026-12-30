import type { Pix } from '../pix.ts';
import { finial, INK, label, pointedArch, type Piece, type PieceSet } from './kit.ts';

const STONE = { base: '#a89a86', light: '#cdbfa6', dark: '#7d705f', deep: '#594f45' };
const RED = { base: '#a55a42', light: '#c97f5e', dark: '#7a3d2e' };

function dome(p: Pix, cx: number, base: number, r: number, h: number): void {
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    // Widest a little above the drum, the way Lodhi masons liked it
    const half = Math.round(r * Math.sqrt(Math.max(0, 1 - (1 - t * 0.94) ** 2.2)) * (t > 0.86 ? 1 - (t - 0.86) * 0.9 : 1));
    for (let x = -half; x <= half; x++) {
      const side = x / (half + 1);
      const tone = side < -0.45 ? STONE.light : side < 0.25 ? STONE.base : side < 0.7 ? '#93866f' : STONE.dark;
      p.dot(cx + x, base - h + y, tone);
    }
  }
}

/** A chamber for someone the city has forgotten, kept warm by schoolchildren, monkeys and a sleeping guard. */
const tomb: Piece = {
  w: 138, h: 124, solid: [[-60, -34, 120, 30], [-68, -20, 50, 16], [18, -20, 50, 16]], shade: 136,
  lamps: [{ x: 0, y: -30, scale: 0.8, tint: 0xffc98a }, { x: -46, y: -22, scale: 0.4, tint: 0xffc98a }, { x: 46, y: -22, scale: 0.4, tint: 0xffc98a }],
  draw: (p) => {
    dome(p, 69, 48, 30, 36);
    finial(p, 69, 14, RED.light, STONE.deep);
    p.rect(43, 44, 53, 9, RED.base);
    p.rect(43, 44, 53, 2, RED.light);
    p.rect(88, 46, 8, 7, RED.dark);
    for (let x = 45; x < 95; x += 6) {
      p.rect(x, 47, 4, 5, RED.dark);
      p.rect(x + 1, 48, 2, 4, '#4a2a24');
    }
    for (const x of [22, 116]) kiosk(p, x, 50);
    chamber(p);
    plinth(p);
  },
};

/** The little domed umbrellas on the corners of the roof. */
function kiosk(p: Pix, x: number, base: number): void {
  dome(p, x, base - 11, 9, 9);
  p.rect(x, base - 24, 1, 4, STONE.deep);
  p.rect(x - 11, base - 11, 23, 2, STONE.light);
  p.rect(x - 11, base - 9, 23, 1, STONE.dark);
  for (const dx of [-8, -3, 2, 7]) {
    p.rect(x + dx, base - 8, 2, 9, RED.base);
    p.dot(x + dx + 1, base - 8, RED.dark);
  }
}

function chamber(p: Pix): void {
  p.rect(9, 51, 120, 56, STONE.base);
  p.specks(9, 51, 120, 56, [STONE.light, STONE.dark, '#b5a18a'], 700, 8, 0.6);
  p.rect(7, 50, 124, 5, STONE.light);
  p.rect(7, 55, 124, 2, STONE.dark);
  for (let x = 9; x < 128; x += 5) p.rect(x, 51, 3, 2, STONE.dark);
  p.rect(124, 57, 5, 50, STONE.dark);
  p.rect(9, 57, 1, 50, STONE.light);
  p.rect(9, 74, 28, 2, RED.base);
  p.rect(101, 74, 28, 2, RED.base);
  for (const x of [14, 104]) {
    archway(p, x, 60, 20, 12, true);
    archway(p, x, 80, 20, 26, false);
  }
  p.rect(38, 56, 62, 51, RED.base);
  p.rect(38, 56, 62, 2, RED.light);
  p.rect(38, 56, 2, 51, RED.light);
  p.rect(97, 56, 3, 51, RED.dark);
  for (let x = 42; x < 97; x += 5) p.rect(x, 59, 2, 1, '#e8c9a0');
  archway(p, 47, 63, 44, 44, false);
}

function archway(p: Pix, x: number, y: number, w: number, h: number, blind: boolean): void {
  pointedArch(p, x + w / 2, y, w, h, '#d5bb95', blind ? '#6b6052' : '#332a2c', w > 30 ? 4 : 2);
  p.rect(x, y + h, w, 2, STONE.dark);
  if (blind) for (let i = x + 4; i < x + w - 3; i += 3) p.rect(i, y + 5, 1, h - 5, '#8f816c');
  // Further in, a second door and some light from the other side.
  if (w > 30) pointedArch(p, x + w / 2, y + 16, 14, h - 18, '#4a3f3c', '#c9a46c', 3);
}

function plinth(p: Pix): void {
  p.rect(0, 107, 138, 6, '#c6b69c');
  p.rect(0, 107, 138, 1, '#e4d7bd');
  p.rect(0, 113, 138, 7, STONE.dark);
  for (let x = 4; x < 136; x += 11) p.rect(x, 114, 1, 6, STONE.deep);
  p.rect(0, 120, 138, 1, INK, 0.5);
  for (let i = 0; i < 5; i++) p.box(50 - i, 109 + i * 3, 38 + i * 2, 3, '#d5c6ab', '#eee2ca', STONE.dark);
}

const bench: Piece = {
  w: 30, h: 18, outline: true, solid: [[-13, -6, 26, 6]], shade: 28,
  draw: (p) => {
    for (const y of [2, 5]) p.box(2, y, 26, 2, '#9a5f3c', '#c98d5f', '#6b3f28');
    p.box(1, 9, 28, 3, '#9a5f3c', '#c98d5f', '#6b3f28');
    for (const x of [3, 24]) {
      p.rect(x, 1, 2, 16, '#2f3a3a');
      p.rect(x - 1, 16, 4, 1, '#1f2828');
    }
  },
};

const lantern: Piece = {
  w: 15, h: 52, outline: true, solid: [[-3, -4, 6, 4]], shade: 14, lamps: [{ x: 0, y: -43, scale: 0.5, tint: 0xffd08a }],
  draw: (p) => {
    p.rect(6, 14, 3, 34, '#2f4a42');
    p.rect(6, 14, 1, 34, '#5f8a7c');
    p.box(4, 46, 7, 5, '#2f4a42', '#5f8a7c', '#1f332d');
    p.rect(3, 4, 9, 9, '#f3e2b0');
    for (const x of [3, 7, 11]) p.rect(x, 4, 1, 9, '#2f4a42');
    p.rect(2, 3, 11, 2, '#2f4a42');
    p.rect(5, 1, 5, 2, '#2f4a42');
    p.rect(3, 13, 9, 1, '#2f4a42');
  },
};

const plaque: Piece = {
  w: 74, h: 36, outline: true, solid: [[-33, -6, 66, 6]], shade: 66,
  draw: (p) => {
    p.box(3, 25, 68, 10, RED.base, RED.light, RED.dark);
    p.box(1, 1, 72, 25, '#c9b899', '#eadcc0', '#8b7c66');
    p.rect(3, 3, 68, 21, '#a55a42');
    label(p, 37, 5, 'PAVILION GARDEN', '#ffe7c2');
    label(p, 37, 12, 'EST 1490', '#e8c9a0');
    label(p, 37, 18, 'NO PLUCKING', '#ffe7c2');
  },
};

/** Four spouts, of which one has read the maintenance contract. */
const fountain: Piece = {
  w: 46, h: 36, frames: 3, outline: true, solid: [[-21, -15, 42, 15]], shade: 40,
  draw: (p, frame) => {
    p.oval(23, 28, 21, 6, '#8f816c');
    p.oval(23, 26, 21, 6, '#d5c6ab');
    p.oval(23, 26, 18, 4, '#4f8f9a');
    p.oval(21, 25, 11, 2, '#7fbfc6');
    p.rect(21, 14, 5, 12, '#c9b899');
    p.oval(23, 14, 8, 2, '#d5c6ab');
    p.oval(23, 13, 6, 1, '#7fbfc6');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const y = 4 + Math.round((i - 1.5) ** 2 * 0.75);
        if ((i + frame) % 3) p.dot(23 + side * (1 + i), y, '#e6f7f8');
      }
    }
    p.rect(23, 3 + frame % 2, 1, 9, '#e6f7f8');
    p.rect(9 + frame * 9, 26, 5, 1, '#c9eef0');
  },
};

export const bagh: PieceSet = { tomb, 'garden-bench': bench, lantern, plaque, fountain };
