import { CAMERA, GROUND, HOUSES, project, WINDOW, type Vec } from '../../minigames/cricket/field.ts';
import { bricks, INK, label, leaves, pot, wire } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { CANVAS } from './ground.ts';

/** Pixels on the screen of a spot on the plane of the front wall. */
export const front = (x: number, y: number, z: number = GROUND.front): [number, number] => {
  const at = project({ x, y, z } satisfies Vec);
  return [Math.round(at.x), Math.round(at.y)];
};

const WOOD = '#7c5236';

function curtained(p: Pix, x: number, y: number, w: number, h: number, cloth: string, glass = '#4b6674'): void {
  p.box(x - 1, y - 1, w + 2, h + 2, WOOD, '#a87048', '#4b2f22');
  p.rect(x, y, w, h, glass);
  const side = Math.floor(w * 0.3);
  for (const left of [x, x + w - side]) p.rect(left, y, side, h, cloth);
  p.rect(x + Math.floor(w / 2), y, 1, h, WOOD);
  p.rect(x + side + 1, y + 1, 1, Math.max(1, h - 4), '#8fb0b8');
}

function balcony(p: Pix, x: number, y: number, w: number, door: string): void {
  p.rect(x + 2, y - 16, w - 4, 16, '#5a4636');
  p.rect(x + 4, y - 14, Math.floor(w / 2) - 4, 14, door);
  p.rect(x + Math.floor(w / 2) + 1, y - 13, Math.floor(w / 2) - 6, 8, '#4b6674');
  p.rect(x, y, w, 2, '#e9d3ae');
  p.rect(x + 1, y + 2, w - 2, 1, INK, 0.35);
}

/** The Khannas, flat 402, long on. Their window is worth fifty rupees. */
function house402(p: Pix): void {
  const { x1, x2, top } = HOUSES.left;
  const [left, roof] = front(x1, top);
  const [right, foot] = front(x2, 0);
  const w = right - left;
  p.rect(left, roof, w, foot - roof, '#d7b48a');
  p.specks(left, roof, w, foot - roof, ['#e8cda6', '#b98f66'], 300, 7, 0.5);
  p.box(left - 2, roof - 3, w + 4, 5, '#e9d3ae', '#fff0d0', '#9a7750');
  for (let x = left + 2; x < right - 2; x += 6) p.rect(x, roof - 1, 3, 1, '#b98f66');
  for (const floor of [3.05, 6.4]) p.box(left - 1, front(0, floor)[1] - 2, w + 2, 4, '#c79a6c', '#e9d3ae', '#8b6343');
  p.rect(right - 2, roof, 2, foot - roof, '#9a7750');
  p.rect(left, roof, 1, foot - roof, '#f3dcb6');
  bricks(p, left + 2, foot - 9, 26, 8, '#9d5942', '#7b4233', '#b87257');
  groundFloor(p, left, foot);
  window402(p);
  for (const x of [8, 34]) curtained(p, left + x, front(0, 9)[1], 14, 14, '#d99a3f');
  balcony(p, left + 54, front(0, 6.6)[1], 34, '#7a3a34');
  for (const [x, y] of [[40, -20], [6, -30], [72, 10], [38, 24], [52, -44], [20, -4], [88, -8]]) {
    p.oval(left + x, y, 2, 2, '#9b4a37', 0.35);
    p.dot(left + x, y, '#8b3226');
  }
  waterTank(p, left + 12, roof - 3);
  p.rect(left + 70, roof - 11, 1, 8, INK);
  p.line(left + 66, roof - 10, left + 75, roof - 7, '#8d959c');
}

function groundFloor(p: Pix, left: number, foot: number): void {
  p.rect(left + 52, foot - 20, 17, 20, '#5a3d2c');
  p.box(left + 53, foot - 19, 15, 19, '#3f6b5c', '#6f9c88', '#27463b');
  p.rect(left + 60, foot - 18, 1, 18, '#27463b');
  p.rect(left + 58, foot - 10, 1, 3, '#e8c34a');
  p.box(left + 72, foot - 15, 5, 6, '#c43c33', '#ee7a6c', '#7a1f1b');
  p.box(left + 33, foot - 18, 13, 10, '#8a6a4a', '#b98f66', '#543a28');
  for (let i = 1; i < 12; i += 2) p.rect(left + 34 + i, foot - 17, 1, 8, '#3a3335');
}

function window402(p: Pix): void {
  const [left, top] = front(WINDOW.x1, WINDOW.y2);
  const [right, low] = front(WINDOW.x2, WINDOW.y1);
  curtained(p, left, top, right - left, low - top, '#c0564a');
  p.rect(left, top + Math.floor((low - top) / 2), right - left, 1, WOOD);
  p.box(left - 3, low + 1, right - left + 6, 3, '#e9d3ae', '#fff0d0', '#9a7750');
  for (const x of [left - 1, left + 8, right - 7]) pot(p, x, low - 6, '#4f8245', '#f06a8a');
  p.box(right + 4, top + 1, 15, 8, '#f3ead2', '#ffffff', '#8f8374');
  p.text(right + 6, top + 3, '402', '#7a1f1b');
}

function waterTank(p: Pix, x: number, y: number): void {
  p.rect(x + 2, y - 4, 2, 4, '#6b4a34');
  p.rect(x + 13, y - 4, 2, 4, '#6b4a34');
  p.rect(x, y - 16, 17, 12, '#26282e');
  p.rect(x + 1, y - 18, 15, 2, '#3a3d45');
  p.rect(x + 6, y - 20, 5, 2, '#26282e');
  for (let i = 0; i < 12; i += 3) p.rect(x, y - 15 + i, 17, 1, '#3f434c');
  p.rect(x + 2, y - 16, 2, 12, '#565b66');
}

/** The neighbours at long off, who prefer television. */
function houseRight(p: Pix): void {
  const { x1, x2, top } = HOUSES.right;
  const [left, roof] = front(x1, top);
  const [right, foot] = front(x2, 0);
  const w = right - left;
  p.rect(left, roof, w, foot - roof, '#cf8f7a');
  p.specks(left, roof, w, foot - roof, ['#e0a692', '#b57562'], 260, 3, 0.5);
  p.box(left - 1, roof - 3, w + 3, 5, '#f1dcc0', '#fff4de', '#a58668');
  p.box(left - 1, front(0, 4.2)[1] - 2, w + 2, 4, '#f1dcc0', '#fff4de', '#a58668');
  p.rect(left, roof, 2, foot - roof, '#e8b3a0');
  p.rect(right - 2, roof, 2, foot - roof, '#a5654f');
  balcony(p, left + 5, front(0, 4.4)[1], 42, '#2f5a78');
  curtained(p, left + 57, front(0, 7.4)[1], 16, 14, '#4f8f7a');
  p.box(left + 8, foot - 21, 15, 21, '#3a6f9a', '#6fa3c8', '#24486a');
  for (const y of [18, 11]) p.rect(left + 10, foot - y, 11, 5, '#2d5a80');
  curtained(p, left + 28, foot - 19, 18, 11, '#e0c98a');
  p.box(left + 51, foot - 21, 31, 11, '#f0c94a', '#ffe58a', '#9a7a1f');
  label(p, left + 67, foot - 18, 'TUITION', '#7a1f1b');
  for (const x of [27, 41]) pot(p, left + x, foot - 27, '#4f8245', '#ffd24a');
  p.rect(left + 60, roof - 14, 1, 11, INK);
  p.rect(left + 76, roof - 12, 1, 9, INK);
  wire(p, left + 60, roof - 13, left + 76, roof - 11, 2);
}

/** Bricks and plaster between the two houses, with the most ignored notice in Uttam Nagar. */
function frontWall(p: Pix): void {
  const [end, rim] = front(-GROUND.side - 0.2, GROUND.wall);
  p.rect(end, rim, -end * 2, front(0, 0)[1] - rim, '#b39c78');
  p.rect(end, rim - 1, -end * 2, 2, '#e8dabb');
  const [left, top] = front(HOUSES.left.x2, GROUND.wall);
  const [right, foot] = front(HOUSES.right.x1, 0);
  const w = right - left;
  p.rect(left, top, w, foot - top, '#c4ad87');
  p.specks(left, top, w, foot - top, ['#d9c6a0', '#a18a66'], 160, 3, 0.7);
  bricks(p, left + 58, top + 4, 22, 11, '#a7634a', '#82483a', '#c07a5c');
  p.rect(left, top - 1, w, 3, '#e8dabb');
  p.rect(left, top - 2, w, 1, '#fff3d6');
  p.rect(left, foot - 2, w, 2, '#8b7553');
  p.rect(left + 6, top + 4, 45, 11, '#f0e2bd');
  p.text(left + 9, top + 7, 'NO CRICKET', '#b03a30');
  p.oval(left + 46, top + 6, 2, 2, '#9b4a37', 0.5);
  for (const x of [88, 92, 96]) p.rect(left + x, top + 5, 1, 10, '#fff6dd');
}

/** What can be seen over the wall: the next lane, the water tower and the metro. */
function beyond(p: Pix): void {
  const box = (x: number, y: number, z: number, w: number, h: number): [number, number, number, number] => {
    const at = project({ x, y: y + h, z });
    return [Math.round(at.x), Math.round(at.y), Math.round(w * at.scale), Math.round(h * at.scale)];
  };
  const far = ['#b7a08e', '#c2a898', '#a99a98', '#bda58c', '#b39c98'];
  for (let i = 0; i < 40; i++) {
    const [x, y, w, h] = box(-92 + i * 4.7, 0, 110, 4.4 + i * 7 % 3, 9 + i * 13 % 15);
    p.rect(x, y, w, h, far[i % 5]);
    p.rect(x, y, w, 1, '#d8c4b0');
    for (let j = 3; j < h - 4; j += 4) for (let k = 2; k < w - 2; k += 3) p.dot(x + k, y + j, (i + j * k) % 5 ? '#97857c' : '#efd9a8');
  }
  viaduct(p, box);
  waterTower(p);
  for (const [x, w, h, color, light] of [[-34, 8, 8, '#b98f7a', '#d3ab94'], [-25, 9, 6.4, '#c9a878', '#e3c698'], [-15, 8, 7, '#a9967e', '#c9b69a'], [-6, 6, 5, '#c08a72', '#d9a78e'], [0.6, 7, 6.6, '#cbb48c', '#e6d0a8'],
    [8, 9, 7.2, '#b0846e', '#cda088'], [18, 8, 6, '#c4aa84', '#dfc7a0'], [27, 9, 7.6, '#b8967c', '#d2b196']] as const) {
    lane(p, ...box(x, 0, 41, w, h), color, light);
  }
  leaves(p, 26, -14, 19, 13, ['#2f5230', '#467441', '#6d9a52', '#9fc06a'], 2);
  leaves(p, 44, -8, 13, 10, ['#2f5230', '#467441', '#6d9a52', '#9fc06a'], 5);
}

function lane(p: Pix, x: number, y: number, w: number, h: number, color: string, light: string): void {
  p.rect(x, y, w, h, color);
  p.box(x - 1, y - 2, w + 2, 3, light, '#fff0d8', '#8a7460');
  for (let i = 5; i < w - 9; i += 14) {
    p.rect(x + i, y + 7, 8, 9, '#5d6f74');
    p.rect(x + i, y + 7, 8, 1, '#8fa8aa');
    p.rect(x + i + 4, y + 7, 1, 9, light);
  }
  if (w % 3) waterTank(p, x + 6, y - 2);
}

function viaduct(p: Pix, box: (x: number, y: number, z: number, w: number, h: number) => [number, number, number, number]): void {
  for (let x = -110; x < 120; x += 18) p.rect(...box(x, 0, 78, 1.6, 9), '#a59c98');
  const [x, y, w, h] = box(-120, 9, 78, 240, 1.3);
  p.rect(x, y, w, h, '#c0b7b0');
  p.rect(x, y, w, 1, '#e0d8d0');
  p.rect(x, y + h, w, 1, '#7f7672');
}

function waterTower(p: Pix): void {
  const at = project({ x: -6, y: 0, z: 62 });
  const [x, foot] = [Math.round(at.x), Math.round(at.y)];
  for (const dx of [-7, -2, 3, 8]) p.rect(x + dx, foot - 62, 2, 62, '#9a8f86');
  for (const dy of [22, 42]) p.rect(x - 7, foot - dy, 17, 1, '#9a8f86');
  p.oval(x + 1, foot - 68, 15, 7, '#d9d0c0');
  p.rect(x - 14, foot - 72, 31, 5, '#c43c33');
  p.oval(x + 1, foot - 74, 13, 4, '#efe6d4');
  p.rect(x + 9, foot - 72, 7, 5, '#9a2c26');
}

// --- The long sides, painted flat and then laid along the wall ---

const FLAT = 14;
const LONG = GROUND.front - GROUND.back + 6;

function sideWall(left: boolean): Pix {
  const p = new Pix(LONG * FLAT, Math.round(GROUND.wall * FLAT));
  const [color, light, dark] = left ? ['#a88f74', '#c4a986', '#7d6650'] : ['#d6c099', '#f0dcb4', '#a58c66'];
  p.rect(0, 0, p.w, p.h, color);
  p.specks(0, 0, p.w, p.h, [light, dark], 1400, 5, 0.6);
  for (let x = 30; x < p.w; x += 96) bricks(p, x, 8, 26, 13, '#a7634a', '#82483a', '#c07a5c');
  p.rect(0, 0, p.w, 3, light);
  p.rect(0, p.h - 3, p.w, 3, dark);
  for (const x of left ? [150, 154, 158] : [260, 264, 268]) p.rect(x, 8, 1, 15, '#fff6dd');
  p.rect(200, 7, 52, 13, left ? '#3a6f9a' : '#e8c34a');
  p.text(206, 11, left ? 'DAIRY 7 AM' : 'YOGA 6 AM', left ? '#ffffff' : '#7a1f1b');
  return p;
}

function sideHouses(left: boolean): Pix {
  const high = 9;
  const p = new Pix((LONG + 8) * FLAT, high * FLAT);
  const fronts = left ? [['#9c7f74', '#b89a8c'], ['#8f8a74', '#aca68e'], ['#a07a5c', '#bd9674'], ['#7f8488', '#9ca2a6']]
    : [['#d9a07a', '#f0be98'], ['#b9c0a0', '#d6dcbc'], ['#e0c28a', '#f5dcaa'], ['#c98a86', '#e4aaa4']];
  for (let i = 0; i * 118 < p.w; i++) {
    const [color, light] = fronts[i % 4];
    const top = [0, 22, 8, 30][i % 4];
    p.rect(i * 118, top, 118, p.h - top, color);
    p.box(i * 118, top, 118, 5, light, '#fff0d8', '#6d5a4a');
    for (const y of [top + 16, top + 58]) {
      p.rect(i * 118, y + 32, 118, 3, light);
      for (const x of [10, 48, 86]) curtained(p, i * 118 + x, y, 20, 22, ['#c0564a', '#4f8f7a', '#d99a3f', '#5a6fa8'][(i + x) % 4]);
    }
  }
  return p;
}

/** Lays a flat painting along x = `at`, from the back wall to the front one. */
function lay(p: Pix, flat: Pix, at: number, bottom: number): void {
  for (let sx = CANVAS.w / 2; sx > 0; sx--) {
    const deep = Math.abs(at) * CAMERA.zoom / sx;
    const z = deep + CAMERA.z;
    if (z > GROUND.front + (Math.abs(at) > GROUND.side ? 6 : 0) || z < GROUND.back - 2) continue;
    const along = Math.min(flat.w - 1, Math.floor((z - GROUND.back + 2) * FLAT));
    const u = at < 0 ? along : flat.w - 1 - along;
    const high = flat.h / FLAT + bottom;
    const [top, foot] = [(CAMERA.y - high), CAMERA.y - bottom].map(y => Math.round(y * CAMERA.zoom / deep));
    for (let sy = Math.max(top, -CANVAS.up); sy <= Math.min(foot, CANVAS.down - 1); sy++) {
      const v = Math.floor((high - CAMERA.y + (sy + 0.5) * deep / CAMERA.zoom) * FLAT);
      const k = (Math.min(flat.h - 1, Math.max(0, v)) * flat.w + u) * 4;
      if (flat.data[k + 3]) p.dot(at < 0 ? -sx : sx - 1, sy, '#' + ((flat.data[k] << 16 | flat.data[k + 1] << 8 | flat.data[k + 2]) >>> 0).toString(16).padStart(6, '0'));
    }
  }
}

/** Everything that stands around the ground, back to front. */
export function paintHouses(p: Pix): void {
  p.rect(-CANVAS.w / 2, 2, CANVAS.w, 40, '#a8957c');
  beyond(p);
  for (const left of [true, false]) {
    const way = left ? -1 : 1;
    lay(p, sideHouses(left), way * (GROUND.side + 4), 0);
    lay(p, sideWall(left), way * GROUND.side, 0);
  }
  frontWall(p);
  house402(p);
  houseRight(p);
}
