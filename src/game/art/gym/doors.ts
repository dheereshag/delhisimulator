import { ring } from '../../district.ts';
import { mix } from '../figure/solid.ts';
import { INK, title, type Piece } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { burst } from './sets.ts';

/** How each gym meets the street. */
export const FRONT = {
  /** Middle of the feet of the iron stairs, on the plan of the lane. */
  stairs: { x: 706, y: 351 },
  /** Top left corner of FitTown's window on the first floor over the mobile shop. */
  window: { x: 595, y: 206 },
  stairway: { x: 670, y: 260 },
  /** Top left corners of TwentyFour's building and of the ground in front of it. */
  building: { x: 1704, y: 578 },
  plot: { x: 1580, y: 686 },
} as const;

const RUST = ['#5a3428', '#7a4a34', '#a26a48', '#c08a5c'] as const;

/** Every step was somebody's first weld. */
const stairs: Piece = {
  w: 36, h: 118, outline: true,
  draw: p => {
    p.rect(17, 14, 3, 103, RUST[1]);
    p.rect(17, 14, 1, 103, RUST[2]);
    for (let i = 0; i < 17; i++) {
      const turn = i * 0.62;
      const [x, y] = [Math.round(18 + Math.cos(turn) * 7), 112 - i * 6];
      const wide = 7 + Math.round(Math.abs(Math.cos(turn)) * 7);
      p.rect(Math.min(18, x) - (x < 18 ? wide - 7 : 0), y, wide + 3, 2, Math.sin(turn) > 0 ? RUST[3] : RUST[1]);
      p.rect(Math.min(18, x) - (x < 18 ? wide - 7 : 0), y + 2, wide + 3, 1, RUST[0]);
      const rail = Math.round(18 + Math.cos(turn) * 13);
      p.rect(rail, y - 9, 1, 10, RUST[Math.sin(turn) > 0 ? 2 : 0]);
      p.line(rail, y - 9, Math.round(18 + Math.cos(turn + 0.62) * 13), y - 15, RUST[Math.sin(turn) > 0 ? 3 : 1]);
    }
    p.rect(4, 0, 29, 14, '#2b2c30');
    p.rect(4, 0, 29, 1, RUST[2]);
    title(p, 16, 2, 'GYM', '#f0e2c4');
    p.rect(29, 5, 1, 6, '#f0c04a');
    p.rect(28, 5, 3, 1, '#f0c04a');
    p.dot(29, 4, '#f0c04a');
  },
};

function silhouettes(p: Pix, lit: boolean): void {
  for (const [x, kind] of [[8, 0], [27, 1], [47, 0], [64, 2]] as const) {
    const color = lit ? '#7a3a52' : '#5f6d7c';
    p.rect(x + 3, 19, 4, 4, color);
    p.rect(x + 2, 23, 6, 8, color);
    if (kind === 1) p.rect(x - 4, 20, 18, 1, color);
    if (kind === 1) for (const dx of [-5, 13]) p.rect(x + dx, 17, 2, 7, color);
    if (kind === 2) p.rect(x + 8, 22, 3, 1, color);
  }
}

const window: Piece = {
  w: 82, h: 42,
  draw: p => {
    p.rect(0, 0, 82, 42, INK);
    p.rect(1, 1, 80, 14, '#e2701f');
    p.rect(1, 1, 80, 2, '#ff9a4a');
    title(p, 31, 4, 'FITTOWN', '#ffffff', '#a3440f');
    p.rect(1, 16, 80, 25, '#a8bccb');
    silhouettes(p, false);
    for (let i = 0; i < 25; i++) for (const x of [20, 58]) p.rect(x - (i >> 1), 16 + i, 4, 1, '#ffffff', 0.35);
    for (const x of [27, 54]) p.rect(x, 16, 1, 25, '#4c5560');
    p.rect(1, 38, 80, 3, '#d93a7c');
    burst(p, 71, 10, 10, '#d93a7c', ['FREE']);
  },
  lit: p => {
    p.rect(1, 1, 80, 14, '#ff8a34', 0.8);
    title(p, 31, 4, 'FITTOWN', '#ffffff');
    p.rect(1, 16, 80, 22, '#ffe0c0');
    silhouettes(p, true);
    burst(p, 71, 10, 10, '#ff5a9a', ['FREE']);
    p.rect(1, 38, 80, 3, '#ff5a9a');
  },
};

/** The board over the stairway, pointing at the only free machine: the stairs. */
const stairway: Piece = {
  w: 17, h: 11,
  draw: p => {
    p.rect(0, 0, 17, 11, INK);
    p.rect(1, 1, 15, 9, '#e2701f');
    p.text(2, 3, 'GYM', '#ffffff');
    p.rect(14, 3, 1, 5, '#ffffff');
    p.rect(13, 4, 1, 1, '#ffffff');
  },
};

const BIG = { w: 240, h: 112 } as const;

function digits(p: Pix, x: number, y: number, size: number): void {
  const rows = [[7, 1, 7, 4, 7], [5, 5, 7, 1, 1]];
  rows.forEach((digit, d) => digit.forEach((bits, j) => [4, 2, 1].forEach((bit, i) => {
    if (bits & bit) p.rect(x + (d * 4 + i) * size, y + j * size, size, size, '#eaffff');
  })));
}

export const LAMPS = [{ x: 0, y: -40, scale: 2.4 }, { x: -80, y: -30, scale: 1.4 }, { x: 80, y: -30, scale: 1.4 }] as const;
export const COLD = 0xbff3ff;

/** One big lit box. By day it reflects the houses, and by night it is the only thing awake for a mile. */
const building: Piece = {
  ...BIG,
  draw: p => {
    p.rect(0, 0, 240, 112, INK);
    p.rect(1, 1, 238, 38, '#3b4954');
    p.rect(1, 1, 238, 2, '#6d818f');
    for (let x = 14; x < 232; x += 46) {
      p.rect(x, 10, 30, 18, '#2b363f');
      p.rect(x + 2, 12, 26, 3, '#54656f');
      p.oval(x + 15, 21, 5, 4, '#1a2229');
    }
    p.rect(1, 38, 238, 4, '#c4e2ee');
    p.rect(1, 42, 238, 69, '#16212b');
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) glass(p, 5 + i * 39, false);
    door(p, false);
    digits(p, 105, 46, 4);
    p.rect(1, 108, 238, 3, '#0c141c');
  },
  lit: p => {
    p.rect(1, 38, 238, 4, '#eaffff');
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) glass(p, 5 + i * 39, true);
    door(p, true);
    for (const r of [2, 5]) p.rect(105 - r, 46 - r, 28 + r * 2, 20 + r * 2, '#bff3ff', 0.12);
    digits(p, 105, 46, 4);
  },
};

function glass(p: Pix, x: number, lit: boolean): void {
  const [top, low] = lit ? ['#cdf4ff', '#5f9cb4'] : ['#8fb4c4', '#3a5262'];
  for (let j = 0; j < 58; j++) p.rect(x, 48 + j, 34, 1, mix(top, low, j / 58));
  const color = lit ? '#3d6b80' : '#5a7787';
  p.rect(x + 8, 80, 18, 3, color);
  p.rect(x + 22, 68, 3, 14, color);
  if (x % 2) {
    p.rect(x + 12, 62, 4, 4, color);
    p.rect(x + 11, 66, 6, 14, color);
  }
  for (let j = 0; j < 58; j++) p.rect(x + 26 - (j >> 1), 48 + j, 3, 1, '#ffffff', 0.22);
}

function door(p: Pix, lit: boolean): void {
  for (let j = 0; j < 38; j++) p.rect(103, 71 + j, 34, 1, mix(lit ? '#eaffff' : '#a9cfdd', lit ? '#9fd8ea' : '#54707f', j / 38));
  p.rect(119, 71, 2, 38, '#16212b');
  p.rect(116, 86, 1, 10, '#ffffff');
  p.rect(123, 86, 1, 10, '#ffffff');
  p.rect(141, 85, 6, 9, INK);
  p.rect(142, 86, 4, 3, lit ? '#6fe0a0' : '#4a9a70');
}

/** The far kerb of the ring road’s footpath. */
const KERB = 797;

/** Pale paving that has eaten a piece of the boundary wall. Its near edge follows the ring. */
const plot: Piece = {
  w: 384, h: 70,
  draw: p => {
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const far = Math.hypot(FRONT.plot.x + x - ring.x, FRONT.plot.y + y - ring.y);
      if (far < KERB) continue;
      const seam = (x + (Math.floor(y / 10) % 2) * 9) % 18 === 0 || y % 10 === 0;
      p.dot(x, y, far < KERB + 3 ? '#8b9aa3' : far < KERB + 5 ? '#dfe8ec' : seam ? '#9ba8ae' : (x * 5 + y * 11) % 23 ? '#b9c4c8' : '#c9d3d6');
    }
    for (let i = 0; i < 4; i++) p.rect(248 + i * 28, 40, 1, 24, '#ffffff');
    p.rect(248, 64, 85, 1, '#ffffff');
    for (let x = 0; x < 376; x++) p.rect(x, 0, 1, 3, '#1d1719', p.data[x * 4 + 3] ? 0.25 : 0);
    p.rect(380, 0, 4, 70, '#6d818f');
    p.rect(146, 66, 238, 4, '#6d818f');
    p.rect(146, 66, 238, 1, '#c4d4da');
  },
};

export const entrances = { stairs, window, stairway, building, plot } satisfies Record<string, Piece>;
