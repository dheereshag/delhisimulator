import type { Pix } from '../pix.ts';
import { bare, chance, damp, INK, stain, type Wash } from './masonry.ts';

/** What the walls were painted by the tenant before the tenant before him. */
export const WALLS = {
  room: { base: '#8fae9f', light: '#aac5b3', dark: '#637f74' },
  hall: { base: '#bfae8b', light: '#d8c9a5', dark: '#8c7a58' },
} as const satisfies Record<string, Wash>;
export const DADO = { base: '#8a4a3c', light: '#a9675a', dark: '#5f3029' } as const satisfies Wash;
const DADO_TALL = 11;

/** Two-tile-high wall: limewash above, and red below where shoulders and buckets go. */
export function wall(p: Pix, x: number, y: number, w: number, wash: Wash, seed: number): void {
  const foot = y + 32 - DADO_TALL;
  p.rect(x, y, w, 32, wash.base);
  p.specks(x, y, w, 32 - DADO_TALL, [wash.light, wash.dark], Math.round(w * 0.9), seed, 0.3);
  p.rect(x, y, w, 2, wash.dark, 0.55);
  p.rect(x, foot, w, DADO_TALL, DADO.base);
  p.rect(x, foot, w, 1, DADO.light);
  p.specks(x, foot + 1, w, DADO_TALL - 1, [DADO.light, DADO.dark], Math.round(w * 0.4), seed + 1, 0.4);
  p.rect(x, y + 30, w, 2, INK, 0.3);
}

/** Cement, poured in one afternoon and walked on the same evening. */
export function cement(p: Pix, x: number, y: number, w: number, h: number, seed: number): void {
  p.rect(x, y, w, h, '#8b8378');
  p.specks(x, y, w, h, ['#9a9286', '#79726a', '#a39a8c'], Math.round(w * h * 0.07), seed, 0.5);
  for (let i = 0; i < 6; i++) p.rect(x, y + i, w, 1, INK, 0.3 - i * 0.05);
  for (let i = 0; i < w * h / 700; i++) {
    let [cx, cy] = [x + 4 + chance(i, seed) * (w - 12), y + 6 + chance(i, seed, 2) * (h - 12)];
    for (let step = 0; step < 14; step++) {
      p.dot(Math.round(cx), Math.round(cy), '#5f584f', 0.7);
      cx = Math.min(x + w - 2, cx + 1);
      cy = Math.max(y + 2, Math.min(y + h - 2, cy + Math.round((chance(i, step, seed) - 0.5) * 2.6)));
    }
  }
}

/** Where everybody has always walked, the floor shines. */
function track(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let i = 0; i < h; i++) p.rect(x + Math.round(Math.sin(i * 0.3) * 1.5), y + i, w, 1, '#aea595', 0.32);
}

/** Last month's news, holding the damp in. The newest sheet has gone on crooked. */
function newspaper(p: Pix, x: number, y: number, w: number, h: number, tilt = 0): void {
  p.rect(x + 1, y + 1, w, h, INK, 0.25);
  for (let i = 0; i < w; i++) p.rect(x + i, y + Math.round(i * tilt), 1, h, i % 9 === 8 ? '#cfc6ae' : '#e4dcc4');
  p.rect(x + 1, y + 1, w - 3, 2, '#4a4644');
  for (let row = 5; row < h - 1; row += 2) for (let i = 1; i < w - 2; i += 5) p.rect(x + i, y + row + Math.round(i * tilt), 3, 1, '#8a857a');
  p.rect(x + w - 6, y + 5 + Math.round((w - 6) * tilt), 4, 4, '#7a756c');
}

/** A paint tin that got a second job. */
export function plant(p: Pix, x: number, y: number, tin: string): void {
  p.oval(x, y, 5, 1, INK, 0.35);
  p.box(x - 3, y - 6, 7, 6, tin, '#e8e2d0', INK);
  p.rect(x - 3, y - 4, 7, 1, '#e8e2d0', 0.6);
  for (const [dx, tall, c] of [[-3, 6, '#4f7a42'], [-1, 9, '#6a9650'], [1, 11, '#55803f'], [3, 7, '#6a9650']] as const) {
    p.line(x, y - 6, x + dx, y - 6 - tall, '#3f5a34');
    p.oval(x + dx, y - 6 - tall, 1, 2, c);
  }
}

export function sack(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y + 1, w, h, INK, 0.3);
  p.rect(x, y, w, h, '#a48a5c');
  for (let i = 0; i < w; i += 2) for (let j = i % 4 ? 0 : 1; j < h; j += 2) p.dot(x + i, y + j, '#8a7248');
  p.rect(x, y, w, 1, '#c4aa78');
}

/** Two wires, four people's idea of where they should go. */
function wiring(p: Pix, points: ReadonlyArray<readonly [number, number]>): void {
  for (const [i, [x, y]] of points.slice(1).entries()) {
    p.line(points[i][0], points[i][1] + 1, x, y + 1, INK, 0.25);
    p.line(points[i][0], points[i][1], x, y, '#4a423c');
  }
}

/** Lines of a hand that learned to write on a slate, for a font that has only capitals. */
function chalked(p: Pix, x: number, y: number, lines: readonly string[], ink = '#f1ead6'): void {
  for (const [i, line] of lines.entries()) p.text(x, y + i * 6, line, ink);
}

/** Everything he has not finished reading, tied with string so that it cannot be started again. */
export function books(p: Pix, x: number, y: number): void {
  p.rect(x, y, 15, 1, INK, 0.35);
  for (const [i, [dx, c]] of ([[0, '#b0563f'], [0, '#3f6f96'], [1, '#d8a13f'], [-1, '#5f7a52']] as const).entries()) {
    p.rect(x + dx, y - 3 - i * 3, 13, 3, c);
    p.rect(x + dx, y - 1 - i * 3, 13, 1, INK, 0.35);
    p.rect(x + dx + 12, y - 3 - i * 3, 1, 2, '#efe6cc');
  }
  p.rect(x + 5, y - 12, 1, 12, '#efe6cc');
}

export function paintRoom(p: Pix): void {
  wall(p, 32, 64, 144, WALLS.room, 5);
  stain(p, 160, 72, 12, 6, '#4f6a58', 0.3, 2);
  stain(p, 124, 84, 9, 5, '#4f6a58', 0.26, 4);
  bare(p, 171, 90, 6, 5, WALLS.room, 9);
  bare(p, 35, 71, 4, 6, WALLS.room, 3);
  damp(p, 32, 96, 144, 12, 6);
  newspaper(p, 148, 70, 17, 13, 0.06);
  newspaper(p, 134, 86, 12, 9, -0.05);
  wiring(p, [[60, 66], [60, 69], [68, 69], [68, 82]]);
  wiring(p, [[75, 82], [75, 67], [113, 67], [113, 64]]);
  chalked(p, 48, 74, ['28', '29']);
  p.rect(48, 80, 7, 1, '#f1ead6', 0.8);
  cement(p, 32, 96, 144, 64, 4);
  track(p, 98, 112, 12, 48);
  p.rect(140, 126, 25, 17, '#9d9486');
  for (const [x, y, w, h] of [[140, 126, 25, 1], [140, 142, 25, 1], [140, 126, 1, 17], [164, 126, 1, 17]] as const) p.rect(x, y, w, h, '#6d665c', 0.7);
  sack(p, 94, 150, 20, 8);
  plant(p, 40, 146, '#b5563f');
  books(p, 150, 156);
  p.rect(32, 96, 2, 64, INK, 0.25);
  p.rect(174, 96, 2, 64, INK, 0.22);
}

/** The landlady's whole constitution, in enamel. */
function houseRules(p: Pix): void {
  p.rect(67, 180, 20, 16, INK, 0.35);
  p.box(66, 178, 20, 16, '#2f4f6a', '#7f9fb8', '#1f3448');
  chalked(p, 68, 180, ['RENT', '1ST']);
}

function bicycle(p: Pix, x: number, y: number): void {
  for (const dx of [0, 17]) {
    p.oval(x + dx, y, 5, 5, '#2a2426');
    p.oval(x + dx, y, 4, 4, '#b5a78a');
    p.line(x + dx - 3, y, x + dx + 3, y, '#7a7268');
    p.line(x + dx, y - 3, x + dx, y + 3, '#7a7268');
  }
  for (const [a, b, c, d] of [[0, 0, 5, -8], [5, -8, 14, -8], [14, -8, 17, 0], [5, -8, 9, 0], [9, 0, 14, -8], [0, 0, 9, 0]] as const) p.line(x + a, y + b, x + c, y + d, '#2f6a5a');
  p.rect(x + 3, y - 11, 6, 2, '#3a2a24');
  p.line(x + 14, y - 8, x + 14, y - 12, '#8f9aa0');
  p.rect(x + 12, y - 13, 6, 1, '#8f9aa0');
}

/** The queue for the washroom, for people who have better things to do than stand in it. */
function bucketQueue(p: Pix): void {
  for (const [i, c] of ['#c43c33', '#3a78a8', '#d0a03c', '#5f8658'].entries()) {
    const [x, y] = [245 + (i % 2), 214 + i * 10];
    p.rect(x, y + 6, 9, 2, INK, 0.3);
    p.box(x, y, 8, 7, c, '#e8e2d0', INK);
    p.rect(x + 1, y + 1, 6, 1, i % 2 ? '#8fc4d8' : '#2a2426');
    p.rect(x + 2, y + 4, 4, 2, '#f1ead6');
  }
}

export function paintPassage(p: Pix): void {
  wall(p, 32, 176, 224, WALLS.hall, 8);
  stain(p, 92, 186, 7, 6, '#7a6a44', 0.3, 3);
  stain(p, 170, 184, 12, 5, '#6f6a48', 0.28, 6);
  bare(p, 147, 201, 7, 5, WALLS.hall, 2);
  bare(p, 252, 184, 5, 8, WALLS.hall, 7);
  damp(p, 32, 208, 224, 13, 9);
  wiring(p, [[127, 186], [127, 179], [158, 179], [158, 181]]);
  wiring(p, [[129, 186], [129, 178], [200, 178], [200, 177]]);
  wiring(p, [[125, 186], [122, 178], [120, 178]]);
  houseRules(p);
  chalked(p, 38, 181, ['UP'], '#8a4a3c');
  cement(p, 32, 208, 224, 48, 12);
  track(p, 98, 208, 12, 28);
  for (let y = 236; y < 256; y++) p.rect(103 + (y - 236), y, 14, 1, '#aea595', 0.3);
  stain(p, 47, 249, 13, 5, '#5a5a58', 0.4, 4);
  stain(p, 236, 214, 12, 4, '#5a5a58', 0.35, 5);
  sack(p, 94, 209, 20, 7);
  sack(p, 182, 209, 18, 7);
  bicycle(p, 150, 213);
  plant(p, 176, 214, '#3f6f96');
  bucketQueue(p);
}
