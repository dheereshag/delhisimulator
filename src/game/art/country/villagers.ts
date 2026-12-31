import { folk, sprite, type Folk } from '../landmarks/folk.ts';
import { fauna } from '../landmarks/fauna.ts';
import { animals as lane } from '../gali/neighbours.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

/** Seventeen people with names, and a few who are only passing through somebody else's story. */
const LOOKS = {
  dharampal: { top: '#f1f4f2', low: '#efe9d8', wear: 'dhoti', turban: '#f4eedb', beard: '#e4e0d8', skin: '#96623e' },
  bimla: { top: '#c9803a', low: '#3f6f94', wear: 'saree', drape: '#f0d27a', bun: true, hair: '#7a736c', skin: '#a87048', glasses: true },
  munni: { top: '#8fc0d8', low: '#33507a', wear: 'skirt', kid: true, longHair: true, band: '#e8482f', skin: '#9c6843', bag: '#c43c33' },
  salma: { top: '#3f8f7a', low: '#e8e2d0', wear: 'salwar', veil: '#e8a0b8', skin: '#b67d54' },
  pooja: { top: '#c43c4a', low: '#2f3a5f', wear: 'shorts', bun: true, skin: '#96623e', band: '#f4eedb' },
  harpal: { top: '#e8e2d0', low: '#6d6a5a', vest: '#7a5a3c', hair: '#dcd8d0', glasses: true, skin: '#a06a44' },
  phoolwati: { top: '#f1ecdc', low: '#a5382f', wear: 'saree', drape: '#f1ecdc', bun: true, hair: '#efece6', skin: '#8f5b38' },
  girdhari: { top: '#f0b078', low: '#f4eedb', wear: 'dhoti', skin: '#a87048', hair: '#c4beb4', drape: '#e8862a' },
  yusuf: { top: '#eef0e4', low: '#dfe3d8', wear: 'dhoti', cap: '#f4f7f0', beard: '#d4cfc6', vest: '#4f9a7c', skin: '#a06a44' },
  lalit: { top: '#e8d24a', low: '#4a5f8a', skin: '#a87048', hair: '#1d1719', beard: '#3a302c' },
  kamla: { top: '#5f3f7a', low: '#3f7a5a', wear: 'saree', drape: '#8fc06a', bun: true, hair: '#211b1a', skin: '#7f5032' },
  jagdish: { top: '#c4ccd2', low: '#6b5a4a', vest: '#6d6a4a', hair: '#8b8784', glasses: true, skin: '#b07a52', bag: '#5b4636' },
  tony: { top: '#f4eedb', low: '#e8e2d0', hair: '#1d1719', glasses: true, skin: '#c28a60', beard: '#1d1719', vest: '#c9a02f' },
  rathi: { top: '#9fb8c8', low: '#4a4a55', hair: '#6b645e', glasses: true, skin: '#b67d54' },
  meena: { top: '#d2603a', low: '#5f3f2a', wear: 'saree', drape: '#d2603a', band: '#e8d49a', bun: true, skin: '#7a4a2c' },
  suresh: { top: '#7a8a9a', low: '#6b5a4a', band: '#c43c33', beard: '#2a2220', skin: '#7a4a2c' },
  balli: { top: '#e8862a', low: '#34507a', turban: '#2f6fb0', beard: '#2a2220', skin: '#a87048' },
  bittu: { top: '#e8608a', low: '#f1ecdc', hair: '#1d1719', glasses: true, skin: '#c99468' },
  minister: { top: '#ffffff', low: '#f4f7f0', wear: 'dhoti', vest: '#c9a878', cap: '#ffffff', skin: '#b67d54', glasses: true },
  trader1: { top: '#6f8fb8', low: '#e8e2d0', wear: 'dhoti', turban: '#e8482f', beard: '#4a4240', skin: '#96623e' },
  trader2: { top: '#e8d8b0', low: '#6d6a5a', cap: '#6d5a4a', beard: '#c9c2b6', skin: '#a87048' },
  trader3: { top: '#8a5a9a', low: '#4a4a55', wear: 'saree', drape: '#f0c04a', bun: true, skin: '#a06a44' },
  farmer1: { top: '#dfe6ea', low: '#e4dcc0', wear: 'dhoti', turban: '#e8a13f', beard: '#8b8784', skin: '#8f5b38' },
  inspector: { top: '#c9bd98', low: '#5b5346', hair: '#4a4440', glasses: true, bag: '#7a5232', skin: '#a87048' },
  farmer2: { top: '#5f93b8', low: '#5f564a', cap: '#c9b184', skin: '#96623e' },
  woman1: { top: '#e85a7a', low: '#3f7a9a', wear: 'saree', drape: '#f0c04a', bun: true, skin: '#8f5b38' },
  woman2: { top: '#f0a03a', low: '#7a3a8a', wear: 'salwar', veil: '#c43c4a', skin: '#a06a44' },
  boy1: { top: '#c43c33', low: '#4a5f8a', wear: 'shorts', kid: true, skin: '#8f5b38' },
  boy2: { top: '#f0c04a', low: '#5b4636', wear: 'shorts', kid: true, skin: '#a87048' },
  girl1: { top: '#5fae5a', low: '#e8608a', wear: 'skirt', kid: true, longHair: true, skin: '#96623e' },
} satisfies Record<string, Folk>;
export type VillagerId = keyof typeof LOOKS;

/** Pecking, pecking, standing. Three hens and one manager. */
const hen = (body: string, light: string): Sprite => ({
  w: 14, h: 13, frames: 3, outline: true,
  draw: (p, frame) => {
    p.oval(6, 7, 4, 3, body);
    p.rect(4, 6, 4, 2, light);
    p.rect(1, 4, 3, 4, body);
    const [x, y] = frame === 1 ? [11, 9] : [10, 3];
    p.rect(9, frame === 1 ? 7 : 4, 2, 3, body);
    p.rect(x - 1, y, 3, 2, body);
    p.dot(x + 2, y + 1, '#f0a83a');
    p.rect(x - 1, y - 1, 2, 1, '#e8482f');
    p.rect(frame === 0 ? 5 : 4, 10, 1, 2, '#f0a83a');
    p.rect(frame === 0 ? 7 : 8, 10, 1, 2, '#f0a83a');
  },
});

/** Walk, walk, standing, chewing. All knees. */
const calf: Sprite = {
  w: 26, h: 20, frames: 4, outline: true,
  draw: (p, frame) => {
    const [hide, light] = ['#54474a', '#7a6a6a'];
    for (const [i, x] of [5, 8, 15, 18].entries()) p.rect(x + (frame === 1 ? (i % 2 ? 1 : -1) : 0), 12, 2, 7, hide);
    p.oval(11, 9, 8, 3, hide);
    p.rect(5, 6, 13, 1, light);
    p.rect(17, 3, 5, 6, hide);
    p.rect(21, 5, 3, 3, '#8a7674');
    p.rect(17, 2, 2, 2, light);
    p.dot(21, 4, '#f0d9a0');
    if (frame === 3) p.rect(21, 8, 3, 1, '#a89494');
    p.line(3, 7, 2, 12, hide);
  },
};

/** Walk, walk, standing, eating somebody's homework. */
const goat: Sprite = {
  w: 22, h: 18, frames: 4, outline: true,
  draw: (p, frame) => {
    const [coat, light, dark] = ['#e6dcc8', '#fbf5e6', '#b3a58c'];
    for (const [i, x] of [4, 7, 12, 15].entries()) p.rect(x + (frame === 1 ? (i % 2 ? 1 : -1) : 0), 11, 1, 6, dark);
    p.oval(9, 9, 6, 3, coat);
    p.rect(5, 6, 8, 1, light);
    const y = frame === 3 ? 8 : 3;
    p.rect(13, 5, 3, 4, coat);
    p.rect(14, y, 5, 4, coat);
    p.rect(13, y - 2, 1, 3, '#6b5a4a');
    p.rect(12, y + 1, 2, 1, dark);
    p.rect(17, y + 4, 1, 2, light);
    p.dot(17, y + 1, '#1d1719');
    if (frame === 3) p.rect(18, y + 3, 3, 2, '#ffffff');
  },
};

/** In the pond only the opinions show. Frames: still, blinking, one ear. */
const bathing: Sprite = {
  w: 40, h: 18, frames: 3,
  draw: (p, frame) => {
    p.oval(17, 12, 14, 5, '#262126');
    p.oval(16, 10, 12, 4, '#3b3438');
    p.rect(9, 7, 13, 1, '#6d646a');
    p.rect(27, 4, 7, 9, '#3b3438');
    p.rect(32, 8, 5, 4, '#6a5c5c');
    if (frame !== 1) p.dot(32, 6, '#f0d9a0');
    for (const [dx, dy] of [[-1, 0], [-3, -1], [-5, 0], [-5, 2]] as const) p.rect(29 + dx, 4 + dy, 3, 1, '#8d8377');
    if (frame === 2) p.rect(24, 6, 3, 2, '#5d5458');
    p.rect(2, 15, 34, 1, '#a9c8c4', 0.8);
    p.rect(6, 17, 24, 1, '#c4dcd0', 0.5);
  },
};

/** Two frames of wings and one of eating. */
const crow = (body: string, light: string): Sprite => ({
  w: 16, h: 12, frames: 3,
  draw: (p, frame) => {
    if (frame < 2) {
      p.rect(5, 5, 6, 2, body);
      p.rect(11, 5, 2, 1, light);
      for (let i = 0; i < 5; i++) { p.dot(7 - i, 5 + (frame ? i : -i), body); p.dot(9 + i, 5 + (frame ? i : -i), body); p.dot(7 - i, 6 + (frame ? i : -i), light); }
      return;
    }
    p.oval(7, 8, 3, 2, body);
    p.rect(9, 7, 3, 2, body);
    p.dot(12, 9, '#f0a83a');
    p.rect(5, 6, 3, 1, light);
    p.rect(7, 10, 1, 2, body);
  },
});

/** A buffalo that belongs to him, or the other way about: the same animal with a brass bell and a blue rope. */
const madam: Sprite = {
  ...lane.buffalo,
  draw: (p: Pix, frame: number) => {
    lane.buffalo.draw(p, frame);
    const y = frame >= 4 ? 21 : 16;
    p.rect(31, y - 1, 7, 1, '#2f8fd0');
    p.rect(34, y, 3, 3, '#ffd24a');
  },
};

/** Over whoever has something to tell him. */
const speech: Sprite = {
  w: 13, h: 11, outline: true,
  draw: p => {
    p.rect(1, 1, 11, 6, '#fff6e2');
    p.rect(3, 7, 3, 1, '#fff6e2');
    p.rect(3, 8, 2, 1, '#fff6e2');
    for (const x of [3, 6, 9]) p.rect(x, 3, 1, 2, '#c4502e');
  },
};

export const villagers = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, sprite(look)])) as Record<VillagerId, Sprite>;
export const beasts = {
  buffalo: lane.buffalo, madam, calf, goat, bathing, 'hen-red': hen('#a5522f', '#d08050'), 'hen-white': hen('#e8e2d0', '#ffffff'), crow: crow('#2c2a33', '#5b5866'), egret: crow('#f1f4f2', '#cfd8d8'),
  ...Object.fromEntries(Object.entries(fauna).filter(([id]) => /dog|cow|goat/.test(id))),
} satisfies SpriteSet;
export const visitors = { schoolboy: folk.schoolboy, schoolgirl: folk.schoolgirl, speech };
