import type { Pix } from '../pix.ts';
import { bed, canopy, hedge } from './greens.ts';
import { FOUNTAIN, FRONTS, GATE, GREEN, HEDGES, ROWS, SERVICE, SHEET, WALL } from './plan.ts';

const LAWN = ['#6f9c50', '#7aa858'] as const;
const STONE = { base: '#d3c9b6', light: '#e6decd', joint: '#b3a893', edge: '#f1ebdd' } as const;
const TAR = { base: '#4b4a55', light: '#54535f', edge: '#403f4a', line: '#d9d2bf' } as const;

/** Mown in stripes, both ways, before seven in the morning. */
export function lawn(p: Pix, x: number, y: number, w: number, h: number, stripe = 12): void {
  for (let i = 0; i < w; i += stripe) p.rect(x + i, y, Math.min(stripe, w - i), h, LAWN[(i / stripe) % 2]);
  p.specks(x, y, w, h, ['#86b562', '#639047', '#93c06c'], Math.round(w * h / 38), Math.round(x + w), 0.8);
}

/** Pale stone in courses, washed before anybody is up. */
export function paving(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, STONE.base);
  for (let row = 0; row * 7 < h; row++) {
    p.rect(x, y + row * 7, w, 1, STONE.joint, 0.55);
    for (let i = row % 2 ? 8 : 0; i < w; i += 16) {
      p.rect(x + i, y + row * 7, 1, Math.min(7, h - row * 7), STONE.joint, 0.55);
      if ((i + row * 48) % 5 === 0) p.rect(x + i + 1, y + row * 7 + 1, Math.min(15, w - i - 1), Math.min(6, h - row * 7 - 1), STONE.light, 0.6);
    }
  }
}

function tarmac(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, TAR.base);
  p.specks(x, y, w, h, [TAR.light, TAR.edge], Math.round(w * h / 22), Math.round(x + h));
}

function kerb(p: Pix, x: number, y: number, w: number): void {
  p.rect(x, y, w, 2, STONE.edge);
  p.rect(x, y + 2, w, 1, '#8f8675');
}

function avenue(p: Pix): void {
  const { fronts, avenue: top, kerb: bottom, green, lanes } = ROWS;
  paving(p, 0, fronts, SHEET.w, top - fronts);
  tarmac(p, 0, top, SHEET.w, bottom - top);
  paving(p, 0, bottom, SHEET.w, green - bottom);
  kerb(p, 0, top - 2, SHEET.w);
  kerb(p, 0, bottom - 1, SHEET.w);
  p.rect(0, top + 1, SHEET.w, 5, '#2c2b36', 0.22);
  for (let x = 6; x < SHEET.w; x += 34) p.rect(x, (lanes[0] + lanes[1]) / 2, 16, 1, TAR.line, 0.75);
  // The one zebra crossing in the city where cars stop
  for (let y = top + 5; y < bottom - 4; y += 8) p.rect(FRONTS.arcade.door - 13, y, 26, 4, '#efe9db', 0.85);
}

/** Paths from the pavement to the front doors. */
function paths(p: Pix): void {
  for (const { door } of Object.values(FRONTS)) p.rect(door - 12, ROWS.fronts, 24, 1, STONE.edge);
}

function outside(p: Pix): void {
  p.rect(0, ROWS.green, WALL.x, SHEET.h - ROWS.green, '#8a9a58');
  p.specks(0, ROWS.green, WALL.x, SHEET.h - ROWS.green, ['#9fae68', '#74864a', '#b3b374'], 900, 5);
}

/** Concrete, patched, and used more than everything else here put together. */
function serviceLane(p: Pix): void {
  const { top, bottom, turn } = SERVICE;
  const right = turn + 13;
  p.rect(0, top, right, bottom - top, '#a39a8c');
  p.rect(turn - 13, ROWS.kerb + 2, 26, bottom - ROWS.kerb - 2, '#a39a8c');
  p.specks(0, top, right, bottom - top, ['#b6ad9e', '#8d8477', '#968d80'], 900, 8);
  p.specks(turn - 13, ROWS.kerb + 2, 26, top - ROWS.kerb, ['#b6ad9e', '#8d8477'], 160, 9);
  for (const [x, w] of [[24, 14], [150, 22], [246, 12]] as const) p.rect(x, top + 8, w, 9, '#7f776c');
  for (let x = 4; x < right; x += 4) p.dot(x, SERVICE.y + Math.sin(x / 19) * 2, '#8d8477');
}

/** Round stone, laid in rings, so that the fountain has somewhere to be important. */
function plaza(p: Pix): void {
  const { x, y, r } = GREEN.plaza;
  const flat = 0.78;
  for (const [size, color] of [[r, STONE.joint], [r - 2, STONE.light], [r - 9, STONE.base], [r - 11, STONE.light], [r - 25, STONE.joint], [r - 26, STONE.base]] as const) p.oval(x, y, size, Math.round(size * flat), color);
  for (let i = 0; i < 24; i++) {
    const [dx, dy] = [Math.cos(i * Math.PI / 12), Math.sin(i * Math.PI / 12) * flat];
    p.line(x + dx * (r - 25), y + dy * (r - 25), x + dx * (r - 11), y + dy * (r - 11), STONE.joint, 0.7);
  }
  p.oval(FOUNTAIN.x + 2, FOUNTAIN.y + 3, 33, 13, '#6d6455', 0.4);
}

function pool(p: Pix): void {
  const [x, y, w, h] = GREEN.pool;
  paving(p, x - 6, y - 5, w + 12, h + 10);
  p.rect(x, y, w, h, '#8f8675');
  p.rect(x + 2, y + 3, w - 4, h - 5, '#2f7f8c');
  p.rect(x + 2, y + 3, w - 4, 5, '#1f5f70');
  for (let row = 10; row < h - 6; row += 5) for (let i = (row * 7) % 23; i < w - 20; i += 26) p.rect(x + 5 + i, y + row, 10 + (i + row) % 9, 1, '#63b4b4', 0.7);
  // The hotel, upside down and slightly better looking
  for (let i = 0; i < 9; i++) p.rect(x + 28 + i * 16, y + 6, 7, 20 + (i % 3) * 5, '#f3dfb2', 0.2);
  p.rect(x + 2, y + h - 2, w - 4, 1, STONE.edge);
}

function golf(p: Pix): void {
  const [x, y, w, h] = GREEN.golf;
  lawn(p, x, y, w, h, 9);
  p.oval(x + 150, y + 44, 48, 26, '#5f9048');
  p.oval(x + 150, y + 43, 45, 24, '#94cc72');
  p.oval(x + 144, y + 38, 26, 11, '#a5d981');
  p.oval(x + 84, y + 78, 21, 8, '#c9b27c');
  p.oval(x + 84, y + 77, 19, 6, '#eedcaa');
  p.rect(x + 10, y + 40, 30, 20, '#5f9048');
  p.rect(x + 12, y + 41, 26, 17, '#85bb63');
}

function paddock(p: Pix): void {
  const [x, y, w, h] = GREEN.paddock;
  p.oval(x + w / 2, y + h / 2, w / 2 - 2, h / 2 - 4, '#a98a5c');
  p.oval(x + w / 2, y + h / 2 - 1, w / 2 - 4, h / 2 - 6, '#cdaf7e');
  p.oval(x + w / 2, y + h / 2, w / 2 - 26, h / 2 - 25, LAWN[1]);
  p.specks(x + 20, y + 16, w - 40, h - 32, ['#bd9d6b', '#dcc295'], 220, 21, 0.6);
}

const ROSES = ['#f2c4cf', '#ffffff', '#d9637f'] as const;
const LAVENDER = ['#a78fd0', '#c9b6ea', '#8a6fb8'] as const;

function greens(p: Pix): void {
  lawn(p, WALL.x + WALL.w, ROWS.green, SHEET.w - WALL.x, SHEET.h - ROWS.green);
  bed(p, 560, 392, 212, 10, LAVENDER);
  bed(p, 1246, 330, 60, 12, ROSES);
  bed(p, 1246, 366, 60, 12, ROSES);
  bed(p, 1330, 348, 52, 12, ROSES);
  const [x, y, w, h] = GREEN.dogs;
  p.rect(x + 16, y + 18, w - 46, h - 40, '#86b562', 0.5);
  for (const [left, top, right, bottom] of [[640, 294, 690, 392], [1300, 294, 1318, 408], [1104, 294, 1136, 312]]) paving(p, left + 8, top, right - left - 16, bottom - top);
}

function wall(p: Pix): void {
  const { x, w } = WALL;
  for (const [top, bottom] of [[0, GATE.top], [GATE.bottom, SERVICE.top], [SERVICE.bottom, SHEET.h]]) {
    p.rect(x + w, top + 4, 5, bottom - top, '#16302a', 0.28);
    p.rect(x, top, w, bottom - top, '#e9dfc9');
    p.rect(x, top, 2, bottom - top, '#fbf5e6');
    p.rect(x + w - 2, top, 2, bottom - top, '#bdb09a');
    for (let y = top + 18; y < bottom - 6; y += 26) p.rect(x, y, w, 1, '#cfc3ab');
  }
}

export function paintGardens(p: Pix): void {
  canopy(p, SHEET.w, ROWS.fronts - 20);
}

export function paintAvenue(p: Pix): void {
  avenue(p);
  paths(p);
}

export function paintGreens(p: Pix): void {
  greens(p);
  plaza(p);
  pool(p);
  golf(p);
  paddock(p);
}

export function paintEdges(p: Pix): void {
  outside(p);
  serviceLane(p);
  for (const [x, y, w, h] of HEDGES) hedge(p, x, y, w, h);
  wall(p);
}
