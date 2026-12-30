import { folk, sprite, type Folk } from '../landmarks/folk.ts';
import { fauna } from '../landmarks/fauna.ts';
import type { Pix, Sprite } from '../pix.ts';
import { INK } from './masonry.ts';

/** People with names. Everybody can tell them apart from the other end of the lane. */
const LOOKS = {
  kanta: { top: '#8a2f4a', low: '#2f7a7a', wear: 'saree', drape: '#f0b83a', bun: true, hair: '#6f6864', skin: '#a06a44' },
  qadir: { top: '#dfe3d8', low: '#efe9d8', wear: 'dhoti', cap: '#f4f1e6', beard: '#d4cfc6', vest: '#3f4f5a', skin: '#a87048', glasses: true },
  ramphal: { top: '#e4dcc0', low: '#d8cfb4', wear: 'dhoti', turban: '#c0453a', beard: '#c9c2b6', skin: '#8f5b38' },
  baldev: { top: '#6f7f5a', low: '#5f564a', hair: '#c4beb4', skin: '#a87048', glasses: true, vest: '#8a7a5a' },
  shabnam: { top: '#3f4f8a', low: '#2f3a5f', wear: 'salwar', veil: '#e8b84a', skin: '#c28a60' },
  pinky: { top: '#e8609a', low: '#4a5fa8', wear: 'shorts', kid: true, longHair: true, band: '#f0e05a', skin: '#a87048' },
  harbans: { top: '#b5925a', low: '#7a6440', cap: '#5a4a34', hair: '#dcd8d0', skin: '#b07a52', bag: '#4a3426' },
  lovely: { top: '#c03f86', low: '#33284a', wear: 'salwar', longHair: true, hair: '#7a2f2a', drape: '#ffd6e4', skin: '#c99468' },
  ashok: { top: '#c9803a', low: '#4a4a55', skin: '#9c6843', beard: '#2a2220' },
  alok: { top: '#3a8fb0', low: '#4a4a55', skin: '#9c6843', beard: '#2a2220' },
  leela: { top: '#f1f4f2', low: '#eef1ee', wear: 'saree', vest: '#3f6f94', bun: true, skin: '#8f5b38' },
  firoz: { top: '#5f8a5a', low: '#4a4440', cap: '#dfe6ea', beard: '#3a302c', skin: '#96623e' },
  omprakash: { top: '#5f6a4a', low: '#454a38', cap: '#33382a', hair: '#8b8784', bag: '#33302f', skin: '#8f5b38' },
  sushma: { top: '#7a5aa0', low: '#a8486a', wear: 'saree', vest: '#8a7a68', bun: true, hair: '#8b8784', skin: '#b67d54', glasses: true },
  presser: { top: '#d8d2c0', low: '#59698a', hair: '#5a5450', band: '#c43c33', skin: '#8f5b38' },
  barber: { top: '#f1f4f2', low: '#4a5f7a', skin: '#a87048', hair: '#1d1719', beard: '#1d1719' },
  gasman: { top: '#d2403a', low: '#3a4a6a', cap: '#d2403a', skin: '#96623e' },
  rekha: { top: '#3f6fa0', low: '#4a4440', cap: '#f0c04a', vest: '#ff8a2a', longHair: true, skin: '#a87048' },
  tentman: { top: '#d8a04a', low: '#5a4a3a', band: '#c43c33', beard: '#5a5450', skin: '#96623e' },
  cook: { top: '#efe6cf', low: '#8a7a68', band: '#efe6cf', skin: '#96623e', beard: '#1d1719' },
  gudiya: { top: '#8fc0d8', low: '#e8a13f', wear: 'skirt', kid: true, longHair: true, skin: '#b67d54' },
  sonu: { top: '#e8e2d0', low: '#c43c33', wear: 'shorts', kid: true, skin: '#96623e' },
} satisfies Record<string, Folk>;
export type NeighbourId = keyof typeof LOOKS;

/** Horns like a pastry, eyes like a tax inspector. Frames: walk, walk, standing, chewing, lying, lying and chewing. */
const buffalo: Sprite = {
  w: 46, h: 30, frames: 6, outline: true,
  draw: (p, frame) => {
    const [hide, light, dark] = ['#3b3438', '#5d5458', '#262126'];
    const lying = frame >= 4;
    const top = lying ? 13 : 7;
    if (!lying) for (const [i, x] of [9, 14, 27, 32].entries()) p.rect(x + (frame === 1 ? (i % 2 ? 2 : -1) : 0), 19, 3, 9 - (frame === 1 && i % 3 === 0 ? 1 : 0), i % 2 ? hide : dark);
    else p.rect(8, 25, 28, 3, dark);
    p.oval(20, top + 7, 15, 7, hide);
    p.rect(7, top + 3, 26, 8, hide);
    p.rect(9, top + 1, 21, 2, light);
    p.rect(12, top + 12, 16, 2, dark);
    p.line(5, top + 3, 3, top + 13, dark);
    p.rect(2, top + 13, 3, 3, '#1d1719');
    p.rect(9, top + 4, 5, 6, light, 0.35);
    head(p, 33, lying ? 9 : 4, hide, light, frame % 2 === 1 && frame > 1);
  },
};

function head(p: Pix, x: number, y: number, hide: string, light: string, chewing: boolean): void {
  p.rect(x - 3, y + 3, 7, 9, hide);
  p.rect(x, y + 1, 7, 9, hide);
  p.rect(x + 4, y + 5, 6, 6, '#6a5c5c');
  p.dot(x + 9, y + 6, INK);
  p.rect(x + 5, y + 10 + Number(chewing), 5, 1, '#8a7674');
  p.dot(x + 4, y + 3, '#f0d9a0');
  for (const [dx, dy] of [[-1, 0], [-2, -1], [-3, -1], [-4, 0], [-5, 1], [-5, 2], [-4, 3], [-3, 3]] as const) p.rect(x + 2 + dx, y + dy, 2, 1, '#8d8377');
  p.rect(x - 1, y + 2, 1, 1, light);
  p.rect(x - 2, y + 11, 7, 1, '#c43c33');
  p.rect(x + 1, y + 12, 2, 2, '#e6b83a');
}

/** Five of them, and one opinion between them. Frames: asleep, asleep, looking up. */
const pups: Sprite = {
  w: 24, h: 12, frames: 3, outline: true,
  draw: (p, frame) => {
    for (const [i, [x, y, c]] of ([[2, 6, '#c9a26a'], [8, 5, '#6b4a34'], [13, 7, '#e6d9b6'], [18, 6, '#8a6a42'], [10, 8, '#c9a26a']] as const).entries()) {
      p.oval(x + 1, y + (frame === 1 && i % 2 ? 0 : 1), 2, 2, c);
      p.rect(x + 2, y - (frame === 2 ? 2 : 0), 3, 2, c);
      if (frame === 2) p.dot(x + 4, y - 2, INK);
    }
  },
};

export const people = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, sprite(look)])) as Record<NeighbourId, Sprite>;
export const animals = { buffalo, pups, ...Object.fromEntries(Object.entries(fauna).filter(([id]) => /dog|cat|pigeon|cow/.test(id))) } satisfies Record<string, Sprite>;
/** Borrowed from the rest of the city: whoever is late for school or carrying something. */
export const passers = { schoolboy: folk.schoolboy, schoolgirl: folk.schoolgirl, clerk: folk.clerk, student: folk.student, salwar: folk.salwar };
