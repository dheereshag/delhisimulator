import { mix } from '../figure/solid.ts';
import { board, bricks, INK, label, pot, title, type Piece } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

interface Paint { base: string; light: string; dark: string }
const paint = (base: string): Paint => ({ base, light: mix(base, '#ffffff', 0.4), dark: mix(base, INK, 0.32) });

function block(p: Pix, x: number, y: number, w: number, h: number, { base, light, dark }: Paint): void {
  p.rect(x, y, w, h, base);
  p.specks(x, y, w, h, [light, dark], Math.round(w * h / 22), w + h, 0.3);
  p.rect(x, y, 2, h, light);
  p.rect(x + w - 4, y, 4, h, dark);
  p.rect(x, y, w, 2, light);
}

/** A barred window with a sill, and what somebody keeps on it. */
function window(p: Pix, x: number, y: number, w: number, h: number, frame: string, thing: number): void {
  p.rect(x - 2, y - 2, w + 4, h + 4, frame);
  p.rect(x, y, w, h, '#36505a');
  p.rect(x, y, w, Math.floor(h / 2), '#54747c');
  p.line(x + 1, y + h - 2, x + Math.min(w, h) - 2, y + 1, '#a9cbd0', 0.7);
  if (thing % 3 === 0) p.rect(x, y, Math.ceil(w / 3), h, ['#c0564a', '#e0b13a', '#7a5aa0'][thing % 9 / 3]);
  for (let i = 3; i < w; i += 4) p.rect(x + i, y, 1, h, '#2a2422', 0.75);
  p.rect(x - 3, y + h + 1, w + 6, 2, mix(frame, '#ffffff', 0.4));
  if (thing % 3 === 1) pot(p, x + 2, y + h - 6, '#4f8245', '#f06a8a');
}

function tank(p: Pix, x: number, foot: number): void {
  p.rect(x, foot - 11, 13, 11, '#25282d');
  p.rect(x + 2, foot - 13, 9, 2, '#3b4047');
  p.rect(x + 2, foot - 10, 1, 9, '#565d66');
  for (const y of [8, 4]) p.rect(x, foot - y, 13, 1, '#363b42');
}

function washing(p: Pix, x: number, y: number, colors: readonly string[]): void {
  p.line(x, y, x + colors.length * 7, y + 1, '#e8e2d0');
  colors.forEach((color, i) => { p.rect(x + 2 + i * 7, y + 1, 5, 7, color); p.rect(x + 2 + i * 7, y + 1, 1, 7, '#ffffff', 0.3); });
}

const BLUE_ROWS = [26, 54] as const;

/** Three floors, nine front doors, and one gate that somebody painted blue in a good year. */
export const blueGate: Piece = {
  w: 96, h: 116, shade: 92, solid: [[-48, -30, 96, 28]], lamps: [{ x: 34, y: -28, scale: 0.6, tint: 0xffe0a0 }],
  draw: p => {
    const wall = paint('#d8b98e');
    tank(p, 10, 14);
    tank(p, 26, 14);
    washing(p, 48, 4, ['#c0564a', '#efe6cf', '#4a7ba8', '#e0b13a']);
    block(p, 0, 13, 96, 103, wall);
    p.rect(0, 13, 96, 4, '#8a5a44');
    for (const [floor, y] of BLUE_ROWS.entries()) {
      [8, 36, 64].forEach((x, i) => window(p, x, y, 17, 14, '#6e4c3c', floor * 3 + i * 2 + 1));
      p.rect(0, y + 21, 96, 3, mix(wall.base, INK, 0.2));
    }
    bricks(p, 0, 94, 62, 22, '#a8654a', '#8a4f3a', '#c08064');
    window(p, 8, 78, 20, 11, '#6e4c3c', 2);
    board(p, 32, 80, 30, 10, '#f1ead8', '1B 2C', '#8a3a2c');
    p.rect(64, 78, 28, 38, '#8a5a44');
    p.box(67, 82, 22, 34, '#2f6fa0', '#6aa8d0', '#1f4a70');
    for (let i = 3; i < 22; i += 4) p.rect(67 + i, 84, 1, 30, '#1f4a70');
    p.rect(77, 82, 1, 34, INK, 0.5);
    p.rect(74, 99, 2, 4, '#e8c86a');
    p.rect(66, 74, 24, 3, '#c9a06a');
  },
  lit: p => {
    for (const [x, y] of [[36, 26], [8, 54], [64, 54]]) p.rect(x, y, 17, 14, '#ffd98a', 0.6);
    p.rect(8, 78, 20, 11, '#ffe7a8', 0.4);
  },
};

const RAILS = [30, 60] as const;

/** One family to a floor, and a tree in front that turns the pavement orange once a year. */
export const gulmohar: Piece = {
  w: 108, h: 128, shade: 104, solid: [[-54, -30, 108, 28]], lamps: [{ x: -38, y: -28, scale: 0.7, tint: 0xffe0a0 }],
  draw: p => {
    const wall = paint('#e8e0cc');
    tank(p, 82, 16);
    p.box(48, 5, 22, 12, '#b9c4c0', '#e6eeea', '#7f8c88');
    pot(p, 14, 7, '#4f8245', '#f06a8a');
    pot(p, 28, 7, '#6a9a4c', '#f0c84a');
    block(p, 0, 17, 108, 111, wall);
    p.rect(0, 17, 108, 3, '#b0563c');
    for (const y of RAILS) balcony(p, y, y);
    p.rect(72, 17, 3, 111, '#b0563c');
    p.rect(75, 17, 1, 111, INK, 0.25);
    window(p, 82, 32, 14, 16, '#7a6a58', 1);
    window(p, 82, 62, 14, 16, '#7a6a58', 3);
    p.box(30, 98, 66, 30, '#4a4a50', '#7c7c84', '#2c2c32');
    for (let y = 102; y < 126; y += 4) p.rect(31, y, 64, 1, '#33333a');
    p.box(5, 92, 20, 36, '#7a4a30', '#b07a50', '#4a2c1e');
    p.rect(9, 97, 12, 12, '#c9b078');
    p.rect(21, 111, 2, 5, '#e8c86a');
    p.rect(3, 88, 24, 3, '#b0563c');
    label(p, 49, 90, 'GULMOHAR', '#7a3a2a');
    blossom(p);
  },
  lit: p => {
    for (const y of RAILS) p.rect(12, y + 2, 22, 18, '#ffe0a0', y === 30 ? 0.6 : 0.35);
    p.rect(82, 62, 14, 16, '#ffd98a', 0.6);
    p.rect(9, 97, 12, 12, '#ffe7a8', 0.7);
  },
};

function balcony(p: Pix, y: number, seed: number): void {
  p.rect(6, y, 60, 22, '#a89a82');
  p.rect(6, y, 60, 3, INK, 0.3);
  p.rect(12, y + 2, 22, 20, '#43606e');
  p.rect(22, y + 2, 1, 20, '#f3ead2');
  p.line(14, y + 18, 20, y + 6, '#9fc4cc');
  if (seed % 60) pot(p, 40, y + 10, '#4f8245', '#f06a8a'); else p.box(42, y + 11, 14, 10, '#7a5a40', '#a88460', '#4a3426');
  for (let i = 0; i < 60; i += 4) p.rect(6 + i, y + 15, 1, 9, '#3a3a40');
  p.rect(4, y + 14, 64, 2, '#5a5a62');
  p.rect(4, y + 24, 64, 4, '#f3ead8');
  p.rect(4, y + 27, 64, 1, '#a89a82');
}

function blossom(p: Pix): void {
  p.rect(100, 84, 4, 44, '#6a4a34');
  for (const [x, y, r] of [[96, 74, 11], [104, 80, 9], [90, 82, 8]] as const) p.oval(x, y, r, r * 0.7, '#b8482c');
  for (const [x, y, r] of [[94, 71, 8], [103, 77, 6]] as const) p.oval(x, y, r, r * 0.6, '#e0683a');
  p.specks(84, 66, 24, 20, ['#f29a4a', '#8a9a4a'], 26, 7);
}

/** What the three houses in the Enclave are made of. The people who built them did not speak to one another. */
const STYLES = [
  { wall: '#c9c4bc', roof: '#4a4e58', door: '#2c3038', number: '4' }, { wall: '#f0e6d2', roof: '#a8553a', door: '#5a3624', number: '8' }, { wall: '#dcc9a8', roof: '#6a7a5a', door: '#3f5a48', number: '10' },
] as const;

/** A house on one of the plots, as wide as the plot. */
export function villa(plot: number, w: number): Piece {
  const { wall, roof, door, number } = STYLES[plot];
  const mid = Math.floor(w / 2);
  const panes = [[6, 30], [w - 20, 30]] as const;
  return {
    w, h: 96, shade: w - 4, lamps: [{ x: -14, y: -22, scale: 0.5, tint: 0xffe6b0 }, { x: 14, y: -22, scale: 0.5, tint: 0xffe6b0 }],
    draw: p => {
      block(p, 2, 14, w - 4, 82, paint(wall));
      p.rect(0, 10, w, 6, roof);
      p.rect(0, 10, w, 1, mix(roof, '#ffffff', 0.4));
      p.rect(mid - 13, 2, 26, 9, wall);
      p.rect(mid - 15, 0, 30, 3, roof);
      p.oval(mid, 7, 3, 3, '#7fa0a8');
      for (const [x, y] of panes) window(p, x, y, 14, 16, '#7a6a58', x);
      p.rect(mid - 9, 28, 18, 20, '#43606e');
      p.line(mid - 6, 44, mid + 3, 31, '#9fc4cc');
      for (let i = -13; i < 14; i += 3) p.rect(mid + i, 42, 1, 9, '#3a3a40');
      p.rect(mid - 15, 41, 30, 2, '#5a5a62');
      p.rect(mid - 17, 51, 34, 4, '#f6efdf');
      for (const x of [mid - 15, mid + 10]) {
        p.rect(x, 55, 5, 41, '#efe7d5');
        p.rect(x + 4, 55, 1, 41, '#b5a992');
      }
      p.box(mid - 8, 62, 16, 34, door, mix(door, '#ffffff', 0.35), mix(door, INK, 0.4));
      p.rect(mid - 1, 62, 1, 34, INK, 0.5);
      p.rect(mid + 2, 78, 1, 6, '#e8c86a');
      for (const x of [3, w - 14]) { p.oval(x + 5, 88, 6, 8, '#4f7a3c'); p.oval(x + 4, 85, 3, 4, '#7aa050'); }
      p.rect(mid - number.length * 2, 55, number.length * 4 + 1, 7, INK);
      p.text(mid - number.length * 2 + 1, 56, number, '#f0d890');
    },
    lit: p => {
      for (const [x, y] of panes) p.rect(x, y, 14, 16, '#ffe0a0', 0.5);
      p.rect(mid - 9, 28, 18, 14, '#ffe0a0', 0.6);
    },
  };
}

/** The builder’s dream, on four legs beside a hole. */
export const towerBoard: Piece = {
  w: 74, h: 52, shade: 60,
  draw: p => {
    for (const x of [8, 62]) p.rect(x, 34, 3, 18, '#6b5a4a');
    p.box(0, 0, 74, 36, '#2f6a8a', '#7ab0c8', '#1c4358');
    p.box(5, 8, 13, 26, '#e8eef0', '#ffffff', '#a9b9c0');
    p.box(20, 4, 10, 30, '#d4e0e4', '#ffffff', '#9fb0b8');
    for (let y = 8; y < 32; y += 4) p.rect(22, y, 6, 1, '#5f8796');
    title(p, 52, 6, 'SKY 2', '#f6d24a', INK);
    label(p, 52, 20, 'READY SOON', '#ffffff');
    label(p, 52, 27, 'SINCE 2011', '#bfe0ea');
  },
};
