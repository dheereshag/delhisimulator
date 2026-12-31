import { ring } from '../../district.ts';
import { mix } from '../figure/solid.ts';
import { INK, label } from '../landmarks/kit.ts';
import { Pix, type Sprite } from '../pix.ts';

/** The end of the runway, behind the city wall, where there was only forest. In world coordinates. */
export const FIELD = { x: 0, y: 1706, w: 412, h: 132 } as const;
/** Wheels meet the ground on this line. */
export const RUNWAY = 1790;
/** Where one can see over the wall. */
export const LOOKOUT = { x: 384, y: 1748 } as const;
const WALL = 862;

const outside = (x: number, y: number): boolean => Math.hypot(FIELD.x + x - ring.x, FIELD.y + y - ring.y) > WALL;

function ground(p: Pix): void {
  p.rect(0, 0, p.w, p.h, '#8f9a5c');
  p.specks(0, 0, p.w, p.h, ['#a3ab68', '#7c8a50', '#b8a870'], 900, 41);
  p.rect(0, 62, p.w, 44, '#4d4f58');
  p.rect(0, 62, p.w, 1, '#6a6d76');
  p.rect(0, 105, p.w, 2, '#3a3c44');
  p.specks(0, 64, p.w, 40, ['#565862', '#44464e'], 380, 9);
  for (let x = 8; x < p.w; x += 34) p.rect(x, 83, 18, 2, '#e8e4d2');
  for (let i = 0; i < 6; i++) p.rect(250, 67 + i * 6, 40, 3, '#e8e4d2');
  for (let i = 0; i < 12; i++) p.rect(130 + (i * 37) % 90, 72 + (i * 13) % 26, 26, 2, '#2c2d34', 0.45);
}

function town(p: Pix): void {
  p.rect(18, 14, 92, 26, '#c9cbc6');
  p.rect(18, 14, 92, 3, '#8d918f');
  p.rect(20, 20, 88, 12, '#5f7f86');
  for (let i = 0; i < 9; i++) p.rect(20 + i * 10, 20, 1, 12, '#c9cbc6');
  label(p, 64, 34, 'DELHI', '#1f6b57');
  p.rect(130, 2, 6, 38, '#d9d6c8');
  p.rect(135, 2, 1, 38, '#a5a294');
  p.rect(126, 0, 14, 9, '#4c5254');
  p.rect(127, 2, 12, 4, '#9fd0d8');
}

/** Grass, one runway and the far side of a building, as long as they are beyond the wall. */
export function paintField(): Pix {
  const p = new Pix(FIELD.w, FIELD.h);
  ground(p);
  town(p);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!outside(x, y)) p.clear(x, y, 1, 1);
  // The forest does not end with a ruler
  for (let x = 0; x < p.w; x++) for (const y of [0, p.h - 1]) {
    const bite = Math.round(3 + 3 * Math.sin(x * 0.31) + 2 * Math.sin(x * 0.83));
    p.clear(x, y ? p.h - bite : 0, 1, bite);
  }
  return p;
}

/** Runway lamps, for the night. */
export function lamps(): Pix {
  const p = new Pix(FIELD.w, FIELD.h);
  for (let x = 6; x < 330; x += 20) for (const y of [61, 107]) if (outside(x, y)) {
    p.oval(x, y, 3, 2, '#ffd98a', 0.25);
    p.rect(x, y, 1, 1, '#fff6d8');
  }
  for (let i = 0; i < 9; i++) p.rect(21 + i * 10, 21, 8, 10, i % 3 ? '#ffe2a0' : '#bfe6ff', 0.8);
  p.rect(127, 2, 12, 4, '#8fffe0', 0.8);
  p.rect(132, -1, 2, 2, '#ff5a4a');
  return p;
}

export const fieldSprites: Record<string, Sprite> = {
  roadsign: {
    w: 44, h: 40, outline: true,
    draw: p => {
      for (const x of [6, 36]) p.rect(x, 14, 2, 26, '#8d959a');
      p.rect(0, 0, 44, 22, '#1f5fa0');
      p.rect(1, 1, 42, 20, '#2f72b8');
      p.rect(1, 1, 42, 1, '#ffffff', 0.5);
      label(p, 22, 4, 'AIRPORT', '#ffffff');
      p.rect(14, 14, 14, 2, '#ffffff');
      p.line(14, 14, 18, 11, '#ffffff');
      p.line(14, 15, 18, 18, '#ffffff');
    },
  },
  crate: {
    w: 20, h: 12, outline: true,
    draw: p => {
      p.rect(0, 2, 20, 10, '#a87a48');
      for (let i = 0; i < 3; i++) p.rect(0, 2 + i * 4, 20, 1, i ? '#7d5630' : mix('#a87a48', '#ffffff', 0.4));
      p.rect(3, 2, 1, 10, INK, 0.3);
    },
  },
  blink: { w: 5, h: 5, draw: p => { p.oval(2, 2, 2, 2, '#ff6a5a', 0.45); p.rect(2, 2, 1, 1, '#ffffff'); } },
};
