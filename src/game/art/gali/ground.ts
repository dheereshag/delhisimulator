import type { Pix } from '../pix.ts';
import type { Rect } from '../../map.ts';
import { chance, INK, stain } from './masonry.ts';
import { COURT, FIRST_CUT, FLOORS, FRONT, INNER, MIDDLE, MOUTH, POSTS, SECOND_CUT, YARD } from './plan.ts';

const STONE = ['#9a8b78', '#a39480', '#908170', '#978a7a'];
const CEMENT = ['#a19a8d', '#a8a194', '#999286'];

/** Bricks on edge, laid by the lane itself in the year the council said next year. */
function bricks(p: Pix, [left, top, w, h]: Rect): void {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [gx, gy] = [left + x, top + y];
    const row = Math.floor(gy / 5);
    const along = gx + (row % 2 ? 6 : 0);
    const seam = gy % 5 === 4 || along % 12 === 11;
    const tone = STONE[Math.floor(chance(Math.floor(along / 12), row, 2) * STONE.length)];
    p.dot(gx, gy, seam ? '#75685a' : tone);
    if (!seam && gy % 5 === 0) p.dot(gx, gy, '#b3a48e', 0.7);
  }
}

function cement(p: Pix, [left, top, w, h]: Rect, seed: number): void {
  p.rect(left, top, w, h, CEMENT[seed % 3]);
  p.specks(left, top, w, h, ['#b5aea0', '#857e73'], Math.round(w * h * 0.05), seed, 0.5);
  p.rect(left, top, w, 1, '#b9b2a4');
  p.rect(left, top + h - 1, w, 1, '#7a7368');
  crack(p, left + w * 0.3, top + 1, h - 2, seed);
}

function crack(p: Pix, x: number, y: number, long: number, seed: number): void {
  for (let i = 0; i < long; i++) {
    x += Math.round((chance(i, seed, 3) - 0.5) * 2.4);
    p.dot(x, y + i, '#5e574f');
    if (i % 3 === 0) p.dot(x + 1, y + i, '#bcb5a7', 0.6);
  }
}

/** Somewhere the bricks have gone, there is only Delhi. */
function mud(p: Pix, x: number, y: number, rx: number, ry: number): void {
  stain(p, x, y, rx, ry, '#77634c', 0.95);
  stain(p, x + 1, y + 1, rx - 3, ry - 1, '#68563f', 0.8, x + 4);
  p.specks(x - rx, y - ry, rx * 2, ry * 2, ['#8f7a5f', '#54452f'], rx * 2, x, 0.7);
}

/** An open drain with a slab wherever somebody needed to cross. */
export function drain(p: Pix, x: number, y: number, w: number, slabs: ReadonlyArray<readonly [at: number, wide: number]>): void {
  p.rect(x, y, w, 6, '#7d766b');
  p.rect(x, y, w, 1, '#aaa396');
  p.rect(x, y + 1, w, 4, '#20272a');
  p.rect(x, y + 3, w, 1, '#3a4a48');
  p.rect(x, y + 5, w, 1, '#928b7e');
  for (let i = 0; i < w; i += 5 + Math.floor(chance(i, y) * 11)) p.rect(x + i, y + 2 + (i % 2), 2 + (i % 3), 1, ['#4f6660', '#6b8a7a', '#c9bda8', '#b0563f'][Math.floor(chance(i, y, 2) * 4)]);
  for (const [at, wide] of slabs) {
    p.box(at, y, wide, 6, '#a8a194', '#cbc4b4', '#6d665c');
    for (let i = 12; i < wide; i += 13) p.rect(at + i, y + 1, 1, 4, '#6d665c');
    p.rect(at, y, 1, 6, '#857e73');
  }
}

export function manhole(p: Pix, x: number, y: number): void {
  p.oval(x, y, 7, 4, '#6d665c');
  p.oval(x, y, 6, 3, '#4a4744');
  for (let i = -4; i < 5; i += 2) p.rect(x + i, y - 2 + Math.abs(i) / 4, 1, 4, '#6b6763');
  p.rect(x - 1, y, 3, 1, '#8c8782');
}

function moss(p: Pix, x: number, y: number, w: number): void {
  for (let i = 0; i < w; i++) if (chance(x + i, y, 6) > 0.35) p.rect(x + i, y - Math.floor(chance(x + i, y, 7) * 3), 1, 1 + Math.floor(chance(x + i, y, 8) * 2), chance(x + i, y, 9) > 0.5 ? '#6b7a48' : '#55653c', 0.8);
}

/** Two pale ribbons where the scooters always go. */
function worn(p: Pix, [x, y, w, h]: Rect, across: boolean): void {
  for (const at of [0.42, 0.62]) {
    if (across) p.rect(x, y + Math.round(h * at), w, 3, '#c4b69e', 0.16);
    else p.rect(x + Math.round(w * at), y, 3, h, '#c4b69e', 0.16);
  }
}

/** Chalk: a hopscotch that is one square longer than anybody can jump. */
function hopscotch(p: Pix, x: number, y: number): void {
  for (let i = 0; i < 6; i++) {
    const wide = i % 3 === 1;
    for (const dy of wide ? [-4, 4] : [0]) {
      for (const [dx, sy, w, h] of [[0, 0, 8, 1], [0, 7, 8, 1], [0, 0, 1, 8], [8, 0, 1, 8]] as const) p.rect(x + i * 8 + dx, y + dy + sy, w, h, '#efe8da', 0.55);
      p.text(x + i * 8 + 3, y + dy + 2, String(i + (dy > 0 ? 2 : 1)), '#efe8da');
    }
  }
}

function yard(p: Pix): void {
  const [x, y, w, h] = YARD;
  p.rect(x, y, w, h, '#7d684c');
  p.specks(x, y, w, h, ['#94805f', '#66533a', '#b59b63'], 340, 5, 0.8);
  mud(p, x + 26, y + 24, 20, 8);
  for (let i = 0; i < 46; i++) p.line(x + 4 + chance(i, 1) * 30, y + 6 + chance(i, 2) * 9, x + 8 + chance(i, 3) * 30, y + 6 + chance(i, 4) * 9, i % 3 ? '#c9ab62' : '#a58a48');
  worn(p, [x + 40, y, 30, h], true);
}

function litter(p: Pix): void {
  for (const [x, y] of [[150, 172], [287, 174], [405, 158], [438, 236], [451, 311], [560, 398], [651, 376], [722, 440], [736, 500], [790, 564], [868, 532]] as const) {
    p.rect(x, y, 3, 2, ['#c94f3a', '#e6dcc0', '#5fa8c8'][x % 3]);
    p.dot(x + 1, y, '#ffffff', 0.6);
    p.rect(x, y + 2, 3, 1, INK, 0.3);
  }
}

/** The main road's own footpath and a slice of its tar, seen from the inside for once. */
function mouth(p: Pix): void {
  const [x, y, w, h] = MOUTH;
  const paving = y + 20;
  p.rect(x, paving, w, h - 20, '#a8a194');
  for (let i = 0; i < w; i += 7) p.rect(x + i, paving, 1, 12, '#8a8377');
  for (const row of [0, 6]) p.rect(x, paving + row, w, 1, '#8a8377');
  for (let i = 0; i < w; i += 8) p.rect(x + i, paving + 12, Math.min(8, w - i), 3, (i / 8) % 2 ? '#e6c93a' : '#33302f');
  p.rect(x, paving + 15, w, 13, '#4d4a50');
  p.specks(x, paving + 15, w, 13, ['#5a575e', '#423f45'], 60, 3);
}

export function paintGround(p: Pix): void {
  for (const floor of FLOORS) bricks(p, floor);
  yard(p);
  cement(p, [196, 156, 62, 22], 4);
  cement(p, [352, 155, 44, 23], 7);
  cement(p, [430, 218, 26, 36], 3);
  cement(p, [470, 352, 58, 28], 5);
  cement(p, [712, 424, 30, 44], 8);
  cement(p, [766, 528, 84, 44], 6);
  for (const [x, y, rx, ry] of [[312, 170, 15, 5], [443, 300, 9, 14], [628, 372, 16, 6], [727, 484, 10, 16], [852, 554, 16, 8]] as const) mud(p, x, y, rx, ry);
  for (const [floor, across] of [[INNER, true], [FIRST_CUT, false], [MIDDLE, true], [SECOND_CUT, false], [FRONT, true]] as const) worn(p, floor, across);
  drain(p, 134, INNER[1], 296, [[176, 34], [250, 26], [312, 22], [364, 24], [398, 32]]);
  drain(p, 456, MIDDLE[1], 244, [[462, 26], [528, 40], [650, 28], [688, 12]]);
  drain(p, 742, FRONT[1], 222, [[752, 36], [816, 34], [880, 26], [930, 34]]);
  for (const [x, y] of [[238, 167], [444, 212], [590, 366], [727, 408], [822, 552]] as const) manhole(p, x, y);
  hopscotch(p, 552, 386);
  edges(p);
  litter(p);
  mouth(p);
}

/** Shade under the south walls and moss where nobody treads. */
function edges(p: Pix): void {
  for (const [x, y, w, h] of FLOORS) {
    for (let i = 0; i < 5; i++) p.rect(x, y + i, w, 1, '#1f1a22', 0.24 - i * 0.045);
    if (w < 40) for (const side of [x, x + w - 3]) p.rect(side, y, 3, h, '#1f1a22', 0.18);
  }
  moss(p, 134, 177, 288);
  moss(p, 460, 379, 78);
  moss(p, 628, 379, 80);
  moss(p, 746, 571, 154);
  for (const { x, y } of POSTS) p.oval(x, y, 4, 2, '#1f1a22', 0.4);
  p.rect(COURT[0], COURT[1] - 2, COURT[2], 3, '#c4b69e', 0.12);
}
