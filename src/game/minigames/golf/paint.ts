import { canopy } from '../../art/enclave/greens.ts';
import { lawn } from '../../art/enclave/ground.ts';
import { Pix, type SpriteSet } from '../../art/pix.ts';
import { BOUNDS, SHEET, type Hole } from './course.ts';

/** A hole from above, mown by three men and one opinion. */
export function paintHole({ green, fairway, sand, water, tee }: Hole): Pix {
  const p = new Pix(SHEET.w, SHEET.h);
  p.rect(0, 0, SHEET.w, SHEET.h, '#4e7d45');
  p.specks(0, 0, SHEET.w, SHEET.h, ['#5b8c4d', '#41703e', '#6a9a56'], 5200, 3);
  mown(p, fairway);
  for (const [x, y, rx, ry] of water) pond(p, x, y, rx, ry);
  for (const [x, y, rx, ry] of sand) bunker(p, x, y, rx, ry);
  const [x, y, rx, ry] = green;
  p.oval(x, y + 2, rx + 3, ry + 3, '#3d6b3d');
  p.oval(x, y, rx + 2, ry + 2, '#83b85e');
  p.oval(x, y, rx, ry, '#9bd070');
  p.oval(x - 4, y - 3, Math.round(rx * 0.6), Math.round(ry * 0.5), '#a8da7c');
  p.rect(tee.x - 9, tee.y - 6, 18, 13, '#3d6b3d');
  p.rect(tee.x - 8, tee.y - 6, 16, 11, '#8fc466');
  for (const dy of [-5, 4]) p.rect(tee.x + 5, tee.y + dy, 2, 2, '#d8402f');
  border(p);
  return p;
}

/** Stripes only where the ovals are. */
function mown(p: Pix, ovals: Hole['fairway']): void {
  const stripes = new Pix(SHEET.w, SHEET.h);
  lawn(stripes, 0, 0, SHEET.w, SHEET.h, 14);
  const shape = new Pix(SHEET.w, SHEET.h);
  for (const [x, y, rx, ry] of ovals) shape.oval(x, y, rx, ry, '#ffffff');
  for (let i = 0; i < shape.data.length; i += 4) if (shape.data[i + 3]) p.data.set(stripes.data.subarray(i, i + 4), i);
}

function pond(p: Pix, x: number, y: number, rx: number, ry: number): void {
  p.oval(x, y + 1, rx + 3, ry + 3, '#c9b98a');
  p.oval(x, y, rx, ry, '#3f8f98');
  p.oval(x - 6, y - 3, Math.round(rx * 0.7), Math.round(ry * 0.5), '#58b0b4');
  for (const [dx, dy, w] of [[-16, -4, 14], [8, 3, 18], [-6, 7, 10]]) p.rect(x + dx, y + dy, w, 1, '#c8efe8', 0.7);
}

function bunker(p: Pix, x: number, y: number, rx: number, ry: number): void {
  p.oval(x, y, rx + 1, ry + 1, '#b59a63');
  p.oval(x, y + 1, rx, ry, '#ecd9a4');
  p.specks(x - rx * 0.6, y - ry * 0.5, rx * 1.2, ry, ['#fff0c4', '#d3bb82'], 40, rx);
}

/** A hedge all round, because the ball is not a member. */
function border(p: Pix): void {
  const [left, top] = [BOUNDS.left - 10, BOUNDS.top - 10];
  const [right, bottom] = [BOUNDS.right + 10, BOUNDS.bottom + 10];
  const leaves = new Pix(SHEET.w, SHEET.h);
  canopy(leaves, SHEET.w, SHEET.h);
  for (let y = 0; y < SHEET.h; y++) for (let x = 0; x < SHEET.w; x++) {
    if (x >= left && x < right && y >= top && y < bottom) continue;
    const i = (y * SHEET.w + x) * 4;
    if (leaves.data[i + 3]) p.data.set(leaves.data.subarray(i, i + 4), i);
  }
  p.rect(left, top, right - left, 4, '#1d3324', 0.35);
}

export const golfSprites: SpriteSet = {
  ball: { w: 5, h: 5, draw: p => { p.oval(2, 2, 2, 2, '#c8cfd2'); p.rect(1, 1, 2, 2, '#ffffff'); } },
  shade: { w: 7, h: 3, draw: p => p.oval(3, 1, 3, 1, '#16301c') },
  cup: {
    w: 14, h: 30, frames: 2, outline: true,
    draw: (p, frame) => {
      p.oval(3, 27, 3, 1, '#1d1719');
      p.rect(3, 2, 1, 25, '#f6efdf');
      p.rect(4, 2, 8 - frame, 3, '#d8402f');
      p.rect(4, 5 - frame, 6, 2, '#a82c22');
    },
  },
  tree: {
    w: 34, h: 40, outline: true,
    draw: p => {
      p.rect(15, 26, 4, 12, '#6d4526');
      p.oval(17, 16, 14, 13, '#2f5f3e');
      p.oval(15, 13, 11, 9, '#478450');
      p.specks(6, 5, 20, 16, ['#7cb069', '#5a985a'], 50, 4);
    },
  },
  peacock: {
    w: 28, h: 26, frames: 3, outline: true,
    draw: (p, frame) => {
      if (frame === 2) for (let i = 0; i <= 8; i++) {
        const angle = Math.PI * (1.08 + i * 0.105);
        const [x, y] = [13 + Math.cos(angle) * 11, 15 + Math.sin(angle) * 11];
        p.line(13, 17, x, y, '#2f8a6a');
        p.rect(x - 1, y - 1, 2, 2, i % 2 ? '#f0c84a' : '#3f7fd0');
      } else for (let i = 0; i < 4; i++) p.line(11, 14 + i, 1, 16 + i * 2, i % 2 ? '#2f8a6a' : '#3f9f7a');
      p.oval(14, 16, 4, 3, '#2f62b8');
      p.rect(16, 7, 2, 8, '#3f7fd0');
      p.rect(16, 5, 4, 3, '#3f7fd0');
      p.dot(18, 6, '#ffffff');
      p.rect(20, 6, 1, 1, '#f0c84a');
      p.rect(17, 3, 1, 2, '#8fd0ff');
      for (const [x, lift] of [[13, frame === 1], [16, frame === 0]] as const) p.rect(x, 19, 1, lift ? 4 : 5, '#8a7a5a');
    },
  },
};
