import type { HouseLook } from '../../life/farm.ts';
import { INK } from '../landmarks/kit.ts';
import { planks } from '../furniture/surfaces.ts';
import type { Pix } from '../pix.ts';
import { furnish } from './furnishings.ts';

/** What hangs, stands or grows in there, which is whatever has happened to him. */
export type Keepsake = 'kitchen' | 'stairs' | 'garland' | 'plumb' | 'cutting' | 'register' | 'onions' | 'wedding' | 'calf';

export const INTERIOR = { w: 680, h: 300 } as const;
/** The room inside the stage: its left and right walls, where the back wall meets the floor, and the front edge. */
export const ROOM = { left: 168, right: 512, top: 74, floor: 138, bottom: 236, door: 340 } as const;
/** Where light comes from at night. */
export const LAMPS = [{ x: 340, y: 112, scale: 5.4, tint: 0xffcf8a }, { x: 431, y: 124, scale: 2, tint: 0xff9a4a }, { x: 214, y: 150, scale: 2.2, tint: 0xffd9a0 }] as const;
/** Where he stands for each thing. */
export const INSIDE = { bed: { x: 246, y: 168 }, stove: { x: 442, y: 150 }, wall: { x: 340, y: 150 }, stairs: { x: 492, y: 172 }, door: { x: 340, y: 230 } } as const;

const PAINT: Record<HouseLook['wall'], readonly [base: string, light: string, dark: string]> = {
  lime: ['#e8e0cc', '#f8f2e2', '#b8ae96'], butter: ['#ecd08a', '#fae6b0', '#b89a54'], sky: ['#a6c6d2', '#cce2ea', '#7097a8'], rose: ['#e4b4a8', '#f6d2c8', '#b07a6e'], brick: ['#b0654a', '#d08a6c', '#7c4130'],
};

function shell(p: Pix, look: HouseLook): void {
  const { left, right, top, floor, bottom } = ROOM;
  const [base, light, dark] = PAINT[look.wall];
  p.rect(0, 0, INTERIOR.w, INTERIOR.h, '#171219');
  p.rect(left - 8, top - 12, right - left + 16, bottom - top + 18, '#3a2c28');
  planks(p, left, floor, right - left, bottom - floor);
  // Boards are longer than rooms
  p.rect(right, floor, 8, bottom - floor, '#3a2c28');
  p.rect(right + 8, floor, 20, bottom - floor, '#171219');
  p.rect(left, top, right - left, floor - top, base);
  p.rect(left, top, right - left, 3, light);
  p.specks(left, top + 4, right - left, floor - top - 14, [light, dark], 160, 7, 0.35);
  p.rect(left, floor - 9, right - left, 9, dark);
  p.rect(left, floor, right - left, 5, INK, 0.2);
  for (let x = left + 20; x < right; x += 62) p.box(x, top - 8, 7, 14, '#8d6244', '#b98a5e', '#5f3f2a');
}

/** The view from the window: his own field, and whatever hour it is. */
function outlook(p: Pix, lit: Pix, x: number): void {
  p.box(x, 86, 40, 30, '#7a5232', '#a5733f', '#4f3420');
  p.rect(x + 4, 90, 32, 12, '#a9d0dc');
  p.rect(x + 4, 102, 32, 10, '#86a552');
  for (const y of [104, 107, 110]) p.rect(x + 4, y, 32, 1, '#6b4d33');
  p.rect(x + 19, 90, 2, 22, '#7a5232');
  p.rect(x + 4, 90, 32, 1, '#e8f6f8');
  lit.rect(x + 4, 90, 32, 22, '#22304e', 0.85);
}

function bed(p: Pix): void {
  p.rect(186, 176, 62, 6, INK, 0.25);
  p.box(184, 134, 60, 42, '#8d6244', '#c79a6c', '#5f3f2a');
  p.rect(188, 137, 52, 34, '#f4eee0');
  p.rect(188, 146, 52, 25, '#5f8ab0');
  for (let y = 150; y < 171; y += 6) p.rect(188, y, 52, 2, '#f0c04a');
  p.box(190, 138, 20, 9, '#ffffff', '#ffffff', '#c9c0ae');
}

function rug(p: Pix): void {
  p.oval(340, 192, 52, 17, '#8e2f3a');
  p.oval(340, 192, 45, 13, '#d9a441');
  p.oval(340, 192, 38, 10, '#8e2f3a');
  p.oval(340, 192, 12, 4, '#f4eedb');
}

function kitchen(p: Pix): void {
  p.box(412, 122, 70, 22, '#a89e90', '#d4c9b6', '#7d7466');
  p.box(420, 113, 22, 9, '#c4ccd2', '#ffffff', '#7d878e');
  p.oval(431, 111, 7, 4, '#5b5548');
  p.rect(424, 119, 4, 1, '#58b8f0');
  p.box(410, 92, 74, 3, '#8d6244', '#c79a6c', '#5f3f2a');
  for (const [i, c] of ['#c43c33', '#e8a13f', '#3f8f7a', '#e8e0cc', '#5f8ab0', '#d9a441'].entries()) p.box(414 + i * 11, 83, 8, 9, c, '#ffffff', INK);
  p.oval(468, 116, 8, 7, '#b5603f');
  p.rect(462, 109, 12, 2, '#d88a62');
}

function stairs(p: Pix): void {
  for (let i = 0; i < 9; i++) p.box(480 + i * 3, 156 - i * 10, 32 - i * 3, 12, '#a5733f', '#d9ae78', '#6b4a2c');
}

function lamp(p: Pix, lit: Pix): void {
  p.rect(339, 62, 1, 22, INK);
  p.oval(340, 86, 7, 4, '#d9a441');
  p.rect(337, 88, 6, 3, '#fff2c0');
  lit.oval(340, 88, 5, 3, '#fff2c0');
}

const frame = (p: Pix, x: number, y: number, w: number, h: number): void => p.box(x, y, w, h, '#8d6244', '#c79a6c', '#5f3f2a');

const KEEPSAKES: Record<Exclude<Keepsake, 'kitchen' | 'stairs'>, (p: Pix) => void> = {
  garland: p => { for (let i = 0; i < 20; i++) p.oval(312 + i * 3, 78 + Math.sin(i / 19 * Math.PI) * 6, 1, 1, i % 2 ? '#f08a2a' : '#ffd24a'); },
  plumb: p => { p.rect(396, 80, 1, 34, '#e8e0cc'); p.box(393, 113, 7, 9, '#c9a03a', '#ffe08a', '#8a6a1f'); },
  cutting: p => { frame(p, 346, 92, 26, 22); p.rect(349, 95, 20, 16, '#f4eedb'); p.rect(351, 97, 16, 2, INK); p.rect(351, 101, 8, 8, '#8b8794'); for (const y of [101, 104, 107]) p.rect(361, y, 6, 1, '#8b8794'); },
  register: p => { p.box(260, 124, 30, 5, '#8d6244', '#c79a6c', '#5f3f2a'); p.box(266, 114, 18, 10, '#26549a', '#6f9ad0', '#173a70'); p.rect(269, 117, 12, 3, '#fff6e2'); },
  onions: p => { p.rect(306, 84, 1, 26, '#c9a060'); for (const [x, y] of [[303, 90], [309, 93], [303, 97], [309, 101], [303, 105], [307, 110]]) p.oval(x, y, 3, 3, '#b85a7a'); },
  wedding: p => { frame(p, 314, 92, 26, 22); p.rect(317, 95, 20, 16, '#ffd8a0'); p.rect(320, 101, 6, 10, '#c43c33'); p.oval(323, 99, 2, 2, '#8a5a3c'); p.rect(328, 100, 6, 11, '#f4eedb'); p.oval(331, 98, 2, 2, '#a5714a'); },
  calf: p => { frame(p, 374, 92, 16, 18); p.rect(376, 94, 12, 14, '#a9d0dc'); p.oval(382, 102, 4, 4, '#54474a'); p.rect(378, 99, 8, 1, '#7a6a6a'); },
};

/** One room, a lamp, and a wall that fills up. */
export function interior(day: Pix, lit: Pix, look: HouseLook, kept: ReadonlySet<Keepsake>): void {
  shell(day, look);
  outlook(day, lit, 204);
  bed(day);
  furnish(day);
  rug(day);
  if (kept.has('kitchen')) kitchen(day);
  if (kept.has('stairs')) stairs(day);
  for (const [id, draw] of Object.entries(KEEPSAKES)) if (kept.has(id as Keepsake)) draw(day);
  lamp(day, lit);
  day.rect(ROOM.door - 18, ROOM.bottom, 36, 6, '#a5733f');
  day.rect(ROOM.door - 18, ROOM.bottom, 36, 1, '#d9ae78');
}
