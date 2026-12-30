import type { Pix } from '../pix.ts';
import { bricks, INK, label, tin, type Piece, type PieceSet } from './kit.ts';

/** Back wall of the shed: a mirror for vanity, clubs for work. */
const wall: Piece = {
  w: 130, h: 62, solid: [[-65, -8, 130, 8]],
  lamps: [{ x: -18, y: -26, scale: 0.7, tint: 0xffd9a0 }],
  draw: (p) => {
    bricks(p, 0, 0, 130, 62, '#a85c42', '#82453a', '#c0745a');
    p.rect(0, 0, 130, 34, '#e2a24e');
    p.rect(0, 0, 130, 14, INK, 0.45);
    p.specks(0, 14, 130, 20, ['#f0bd72', '#c98a3a'], 160, 6, 0.6);
    p.rect(0, 34, 130, 2, '#c43c33');
    p.box(8, 16, 34, 26, '#9fc4cc', '#e9f6f6', '#5f8791');
    p.line(12, 39, 24, 18, '#d5ecee');
    p.line(16, 39, 28, 18, '#d5ecee');
    label(p, 86, 18, 'NO SHIRT', '#7a2a1c');
    label(p, 86, 25, 'NO SERVICE CHARGE', '#7a2a1c');
    rack(p, 50, 38);
    ropes(p);
    p.rect(0, 58, 130, 4, '#6b372a');
    p.rect(0, 61, 130, 1, INK);
  },
  lit: (p) => p.rect(6, 14, 118, 28, '#ffd98a', 0.18),
};

/** Mugdars: wooden clubs that weigh what a cousin weighs. */
function rack(p: Pix, x: number, y: number): void {
  p.rect(x, y + 6, 40, 2, '#6b4a34');
  for (let i = 0; i < 6; i++) {
    const left = x + 2 + i * 6;
    p.oval(left + 1, y + 13, 2, 5, i % 2 ? '#8d5a34' : '#a87048');
    p.rect(left + 1, y, 1, 9, '#c99a6b');
    p.dot(left, y + 11, '#d9a874');
  }
}

function ropes(p: Pix): void {
  for (const x of [98, 108, 118]) {
    p.rect(x, 32, 2, 24, '#d9c08c');
    for (let y = 33; y < 56; y += 3) p.rect(x, y, 2, 1, '#a88a56');
    p.rect(x - 1, 54, 4, 4, '#b99c66');
  }
}

/** The roof, on its own so that he can stand under it. Everything about it is borrowed. */
const roof: Piece = {
  w: 142, h: 74, solid: [[-69, -5, 6, 5], [63, -5, 6, 5]], shade: 0,
  draw: (p) => {
    tin(p, 1, 2, 140, 21, '#8fa0a4', '#b9c7c9', '#66767b');
    p.rect(44, 6, 26, 9, '#b5673f');
    for (let x = 45; x < 70; x += 4) p.rect(x, 6, 1, 9, '#d08255');
    p.rect(0, 22, 142, 2, INK);
    for (const [x, y] of [[20, 5], [96, 9], [122, 4]]) p.box(x, y, 8, 5, '#a7533c', '#c97a5c', '#74352a');
    for (const x of [2, 134]) {
      p.rect(x, 24, 5, 49, '#7c5236');
      p.rect(x, 24, 1, 49, '#b08058');
      p.rect(x + 4, 24, 1, 49, INK);
      p.rect(x - 1, 70, 7, 4, '#8b8579');
    }
    p.box(28, 23, 86, 13, '#e0672a', '#ffd06a', '#8e2f14');
    label(p, 71, 27, 'THE WRESTLING PIT', '#fff3c8');
  },
};

/** The bench press is older than the building and will outlive it. */
const press: Piece = {
  w: 40, h: 25, outline: true, solid: [[-17, -8, 34, 8]], shade: 32,
  draw: (p) => {
    p.box(12, 14, 17, 4, '#7a3a2c', '#a8574a', '#4b1f18');
    for (const x of [13, 26]) p.rect(x, 18, 2, 6, '#6d5b50');
    for (const x of [11, 28]) p.rect(x, 5, 2, 18, '#8a5a3f');
    p.rect(2, 6, 36, 1, '#c9ced0');
    p.rect(2, 7, 36, 1, '#6d747b');
    for (const [x, r] of [[4, 5], [35, 5]] as const) {
      p.rect(x - 1, 7 - r, 3, r * 2 + 1, '#3a3335');
      p.rect(x - 1, 7 - r, 1, r * 2 + 1, '#7d4529');
    }
    p.specks(11, 5, 19, 14, ['#9a5a34'], 9, 3);
  },
};

const tyres: Piece = {
  w: 26, h: 26, outline: true, solid: [[-11, -8, 22, 8]], shade: 24,
  draw: (p) => {
    for (const y of [20, 14, 8]) {
      p.oval(13, y, 11, 4, '#26242a');
      p.rect(3, y - 1, 20, 1, '#4d4a53');
      for (let x = 4; x < 23; x += 4) p.rect(x, y + 1, 1, 2, '#111014');
    }
    p.oval(13, 6, 8, 2, '#5b5863');
    p.oval(13, 6, 5, 1, '#17161a');
  },
};

const dumbbells: Piece = {
  w: 34, h: 12, outline: true, shade: 28,
  draw: (p) => {
    for (const [x, y, stone] of [[2, 4, '#8d8a80'], [18, 3, '#3a3335']] as const) {
      p.oval(x + 2, y + 3, 2, 3, stone);
      p.oval(x + 11, y + 3, 2, 3, stone);
      p.rect(x + 4, y + 3, 6, 2, '#a87048');
      p.dot(x + 1, y + 1, '#ffffff', 0.5);
    }
  },
};

/** A saffron pennant that has been winning since before the ring road. */
const pennant: Piece = {
  w: 26, h: 66, frames: 3, solid: [[-11, -4, 5, 4]],
  draw: (p, frame) => {
    p.rect(3, 1, 2, 64, '#8d6244');
    p.rect(3, 1, 1, 64, '#c99a6b');
    for (let x = 0; x < 19; x++) {
      const wave = Math.round(Math.sin(x / 3.2 + frame * 2.1) * (x / 9));
      const half = Math.max(1, 7 - x * 0.36);
      p.rect(5 + x, 9 + wave - half, 1, half * 2, (x + frame) % 6 < 3 ? '#e8752a' : '#f0913f');
    }
    p.rect(2, 63, 4, 3, '#5b5458');
  },
};

export const akhada: PieceSet = { 'akhada-wall': wall, 'akhada-roof': roof, press, tyres, dumbbells, pennant };
