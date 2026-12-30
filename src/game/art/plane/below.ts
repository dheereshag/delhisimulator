import { mix } from '../figure/solid.ts';
import { chance } from '../gali/masonry.ts';
import { Pix } from '../pix.ts';
import { CABIN } from './cabin.ts';

/** Everything between Delhi and the other place, one below the other. The plane flies down the picture. */
export const BELOW = { h: 1500, fields: 0, hills: 300, peaks: 480, valley: 860, coast: 980 } as const;
const W = CABIN.w;

const wave = (x: number, seed: number): number => Math.sin(x * 0.021 + seed) * 16 + Math.sin(x * 0.053 + seed * 2.3) * 9 + Math.sin(x * 0.13 + seed) * 3;

/** Small fields, every one with an owner and a quarrel. */
function fields(p: Pix, lit: Pix): void {
  p.rect(0, 0, W, 360, '#8f9a5a');
  for (let y = 0; y < 360; y += 18) for (let x = -20; x < W; x += 30) {
    const roll = chance(x, y);
    const left = x + (y / 18 % 2) * 13;
    p.rect(left, y, 28, 16, roll < 0.3 ? '#b8a45c' : roll < 0.55 ? '#7f9a4e' : roll < 0.8 ? '#a3ad62' : '#8a7a4a');
    if (roll > 0.6) for (let i = 0; i < 5; i++) p.rect(left + 2, y + 2 + i * 3, 24, 1, '#6f8544', 0.5);
  }
  for (let y = 0; y < 330; y++) p.rect(470 + Math.sin(y * 0.02) * 40, y, 13, 1, y % 7 ? '#7f9aa0' : '#a5bcc0');
  for (let y = 0; y < 320; y++) p.rect(130 + y * 0.2, y, 2, 1, '#cfc4a0');
  for (let i = 0; i < 90; i++) {
    const [x, y] = [90 + chance(i, 1) * 120, 20 + chance(i, 2) * 90];
    p.rect(x, y, 3, 3, i % 2 ? '#d8cbb0' : '#b89a80');
    if (i % 2) lit.rect(x, y, 2, 2, '#ffd98a');
  }
  for (let i = 0; i < 26; i++) lit.rect(134 + i * 2.4, 14 + i * 12, 1, 1, '#ffb45a');
}

function hills(p: Pix): void {
  for (let y = BELOW.hills; y < BELOW.peaks + 40; y++) for (let x = 0; x < W; x++) {
    if (y < BELOW.hills + 30 + wave(x, 1)) continue;
    const ridge = Math.sin(x * 0.05 + Math.sin(y * 0.03) * 2) + Math.sin(y * 0.11 + x * 0.02);
    p.dot(x, y, ridge > 0.7 ? '#7f9a5c' : ridge > -0.3 ? '#5f8050' : '#47683f');
  }
}

/** Snow with the sun on one side. Nobody on board says anything while these go by. */
function peaks(p: Pix): void {
  for (let x = 0; x < W; x++) p.rect(x, BELOW.peaks + wave(x, 2) + 6, 1, BELOW.valley - BELOW.peaks, '#6f7a88');
  for (let row = 0; row < 13; row++) for (let i = 0; i < 12; i++) {
    const x = i * 58 + (row % 2) * 29 + chance(i, row) * 20 - 20;
    const y = BELOW.peaks - 14 + row * 30;
    const tall = 34 + chance(row, i) * 30 - Math.abs(row - 6) * 2;
    peak(p, x, y, tall);
  }
}

function peak(p: Pix, x: number, y: number, tall: number): void {
  for (let j = 0; j < tall; j++) {
    const half = j * 0.95 + 1;
    const snow = j < tall * 0.62 + Math.sin(j * 1.7) * 3;
    const crooked = Math.sin(j * 0.5 + x) * 2.4;
    p.rect(x - half + crooked, y + j, half, 1, snow ? '#f6fafd' : '#8a94a2');
    p.rect(x + crooked, y + j, half, 1, snow ? '#b3c5da' : '#59636f');
    if (j % 7 === 3) p.rect(x - half * 0.6 + crooked, y + j, half * 0.3, 1, snow ? '#d5e2ee' : '#a4adb8');
  }
}

function valley(p: Pix, lit: Pix): void {
  p.rect(0, BELOW.valley, W, BELOW.coast - BELOW.valley + 60, '#c2a878');
  p.specks(0, BELOW.valley, W, 180, ['#d2ba8c', '#a98f62', '#b59a6c'], 2600, 19);
  for (let y = BELOW.valley; y < BELOW.coast + 60; y++) p.rect(210 + Math.sin(y * 0.05) * 26, y, 5, 1, '#6f9a8c');
  for (let i = 0; i < 40; i++) {
    const [x, y] = [380 + chance(i, 5) * 90, BELOW.valley + 30 + chance(i, 6) * 60];
    p.rect(x, y, 3, 3, '#e6d8b8');
    lit.rect(x, y, 2, 2, '#ffe2a0');
  }
}

function sea(p: Pix, lit: Pix): void {
  for (let y = BELOW.coast; y < BELOW.h; y++) for (let x = 0; x < W; x++) {
    const shore = y - (BELOW.coast + 34 + wave(x, 4));
    if (shore < 0) continue;
    const deep = Math.min(1, shore / 150);
    p.dot(x, y, shore < 4 ? '#f4efdc' : mix('#4fb0b4', '#1f5a86', deep));
  }
  for (let i = 0; i < 520; i++) {
    const [x, y] = [chance(i, 7) * W, BELOW.coast + 90 + chance(i, 8) * (BELOW.h - BELOW.coast - 90)];
    p.rect(x, y, 4 + chance(i, 9) * 5, 1, '#8fcad6', 0.4);
  }
  for (const [x, y, r] of [[120, 1190, 26], [170, 1214, 12], [520, 1270, 34], [470, 1330, 10], [90, 1400, 18]] as const) {
    p.oval(x, y, r + 7, r * 0.7 + 6, '#6fc4c0', 0.7);
    p.oval(x, y, r + 2, r * 0.7 + 2, '#efe2bc');
    p.oval(x - 1, y - 1, r - 2, r * 0.7 - 2, '#5f9a58');
    p.oval(x - 3, y - 3, r * 0.5, r * 0.3, '#7fb86a');
    lit.rect(x, y, 2, 2, '#ffd98a');
  }
  ship(p, lit, 380, 1160);
  ship(p, lit, 540, 1420);
}

function ship(p: Pix, lit: Pix, x: number, y: number): void {
  for (let i = 0; i < 26; i++) p.rect(x + 3 - i * 0.14, y - i * 1.3, 2 + i * 0.35, 1, '#e8f6f8', 0.5 - i * 0.017);
  p.rect(x, y, 7, 14, '#a8322b');
  p.rect(x + 1, y + 1, 5, 8, '#e0c08a');
  p.rect(x + 1, y + 14, 5, 3, '#a8322b');
  lit.rect(x + 3, y + 12, 1, 2, '#fff6d8');
}

/** The land by day, and what of it can be seen at night. */
export function paintBelow(): { land: Pix; lit: Pix } {
  const land = new Pix(W, BELOW.h);
  const lit = new Pix(W, BELOW.h);
  fields(land, lit);
  valley(land, lit);
  hills(land);
  peaks(land);
  sea(land, lit);
  return { land, lit };
}

/** One cloud from above, white and lumpy. */
export function paintCloud(seed: number, w: number, h: number): Pix {
  const p = new Pix(w, h);
  for (let i = 0; i < 16; i++) {
    const [x, y] = [w * (0.2 + 0.6 * chance(i, seed)), h * (0.3 + 0.4 * chance(seed, i))];
    p.oval(x + 2, y + 3, w * 0.17, h * 0.22, '#c6d4e2', 0.9);
  }
  for (let i = 0; i < 16; i++) {
    const [x, y] = [w * (0.2 + 0.6 * chance(i, seed)), h * (0.3 + 0.4 * chance(seed, i))];
    p.oval(x, y, w * 0.15, h * 0.2, '#ffffff');
  }
  return p;
}
