import type { PotId } from '../../minigames/golgappa/contest.ts';
import { bulbs, INK, label, shine, title, wire } from '../landmarks/kit.ts';
import { Pix, type Sprite } from '../pix.ts';

/** The whole picture, painted once. Its middle bottom sits on the middle bottom of the screen. */
export const STREET = { w: 600, h: 340 } as const;
/** From the bottom of the screen up to the top of the steel, and to the ground everybody stands on behind it. */
export const STEEL = 74;
/** How far each eater stands from the middle. */
export const APART = 112;

const SHOPS = [[0, 118, '#4a3b52'], [84, 150, '#3d3a55'], [176, 126, '#533f4c'], [262, 164, '#3f3850'], [352, 134, '#4c4258'], [440, 156, '#3c3950'], [530, 122, '#523e50']] as const;

/** Food Street behind the cart: roofs, windows, and three strings of bulbs somebody pays for. */
export function paintStreet(day: number): Pix {
  const { w, h } = STREET;
  const p = new Pix(w, h);
  const [high, low] = day > 0.45 ? ['#86b4cf', '#f3d9b0'] : ['#1a1b36', '#4a3560'];
  for (let y = 0; y < h; y++) p.rect(0, y, w, 1, high);
  for (let y = 60; y < h; y += 4) p.rect(0, y, w, 4, low, Math.min(1, (y - 60) / 110));
  for (const [x, tall, wall] of SHOPS) house(p, x, h - STEEL - tall, tall, wall, day);
  for (const [x, y, sag] of [[0, 96, 26], [200, 88, 30], [400, 92, 26]] as const) {
    wire(p, x, y, x + 200, y, sag);
    shine(p, bulbs(x, y, x + 200, y, sag, 11), ['#ffe9a0', '#ffd06a', '#fff6d8']);
  }
  p.rect(0, h - STEEL - 8, w, 8, '#2a2130');
  return p;
}

function house(p: Pix, x: number, y: number, tall: number, wall: string, day: number): void {
  p.rect(x, y, 98, tall, wall);
  p.rect(x, y, 98, 3, '#6d5a70');
  p.rect(x + 95, y, 3, tall, '#2a2336');
  for (let row = 0; row < Math.floor(tall / 34); row++) for (let i = 0; i < 4; i++) {
    const lit = (x + row * 7 + i * 5) % 3 !== 0;
    p.rect(x + 8 + i * 22, y + 12 + row * 32, 13, 18, '#241c2c');
    p.rect(x + 9 + i * 22, y + 13 + row * 32, 11, 16, day > 0.45 ? '#6d8a96' : lit ? '#f2b45a' : '#38304a');
    p.rect(x + 14 + i * 22, y + 13 + row * 32, 1, 16, '#241c2c');
  }
}

/** The steel counter in front of everybody, with the price painted on it by a steady hand. */
export const counter: Sprite = {
  w: STREET.w, h: STEEL + 2,
  draw: p => {
    const { w } = STREET;
    p.rect(0, 0, w, 14, '#aab6bd');
    p.rect(0, 0, w, 1, '#eef5f6');
    p.rect(0, 1, w, 3, '#c9d3d8');
    p.rect(0, 12, w, 2, '#6f7b84');
    for (let x = 9; x < w; x += 37) p.rect(x, 5 + x % 4, 16, 1, '#d8e2e6');
    p.rect(0, 14, w, STEEL - 12, '#a02c34');
    p.rect(0, 14, w, 2, INK);
    for (let x = 0; x < w; x += 12) p.oval(x + 6, 17, 6, 4, x % 24 ? '#f1dfb8' : '#d8434a');
    for (const x of [192, 408]) {
      p.box(x - 46, 28, 92, 34, '#f1dfb8', '#fff4d8', '#b99a62');
      p.rect(x - 44, 30, 88, 30, '#7a2030');
      title(p, x, 35, x < 300 ? 'SIX FOR 30' : 'ONE MORE', '#ffd06a');
      label(p, x, 50, x < 300 ? 'THE LAST ONE IS FREE' : 'YOU WILL COME BACK', '#f1dfb8');
    }
  },
};

/** A glass case with two hundred shells in it, for the middle of the counter. */
export const glass: Sprite = {
  w: 92, h: 32, outline: true,
  draw: p => {
    p.rect(2, 2, 88, 28, '#5b7480');
    p.rect(4, 4, 84, 25, '#33434e');
    for (let row = 0; row < 3; row++) for (let i = 0; i < 12 - row; i++) {
      const [x, y] = [8 + i * 7 + row * 3.5 | 0, 25 - row * 6];
      p.oval(x, y, 3, 3, '#c98a3a');
      p.oval(x, y - 1, 2, 2, '#e8b45c');
      p.dot(x - 1, y - 2, '#fbe2a0');
    }
    p.line(12, 5, 4, 19, '#a8c4cc');
    p.line(16, 5, 5, 25, '#7f9ba6');
    p.box(0, 0, 92, 4, '#8b3a2c', '#c86a4a', '#5a2018');
  },
};

const LIQUID: Record<PotId, readonly [face: string, light: string]> = {
  sweet: ['#8a4a22', '#c07a3c'], mint: ['#4f8f3a', '#9cd06a'], chilli: ['#c4311f', '#ff8a4a'],
};
const POT_NAMES: Record<PotId, string> = { sweet: 'SWEET', mint: 'MINT', chilli: 'HOT' };
const POT_FRAMES = 3;

const pot = (id: PotId): Sprite => ({
  w: 26, h: 26, frames: POT_FRAMES, outline: true,
  draw: (p, frame) => {
    const [face, light] = LIQUID[id];
    p.rect(2, 6, 22, 14, '#8d9aa2');
    p.oval(13, 19, 10, 5, '#8d9aa2');
    p.rect(3, 7, 3, 13, '#dfe8ea');
    p.rect(20, 7, 3, 13, '#5f6b74');
    p.oval(13, 6, 11, 4, '#c9d3d8');
    p.oval(13, 6, 9, 3, face);
    for (const [x, y] of [[8 + frame, 5], [15 - frame, 7], [18, 5 + frame % 2]]) p.rect(x, y, 3, 1, light);
    p.rect(2, 12, 22, 7, '#fff4d8');
    label(p, 13, 13, POT_NAMES[id], face);
  },
});
export const pots: Record<PotId, Sprite> = { sweet: pot('sweet'), mint: pot('mint'), chilli: pot('chilli') };

/** Dried leaves pressed into a bowl, with what is waiting in it. */
export const leaf: Sprite = {
  w: 30, h: 20, frames: 5, outline: true,
  draw: (p, waiting) => {
    for (let i = 0; i < waiting; i++) shell(p, [8, 20, 14, 14][i], [8, 8, 9, 4][i], 4);
    p.oval(15, 13, 13, 4, '#6f7a35');
    p.oval(15, 15, 11, 3, '#535c26');
    for (const x of [5, 11, 18, 24]) p.line(x, 11, 15, 17, '#8f9a4a');
  },
};

function shell(p: Pix, x: number, y: number, r: number): void {
  p.oval(x, y, r, r, '#c98a3a');
  p.oval(x, y - 1, r - 1, r - 1, '#e8b45c');
  p.rect(x - 2, y - r + 1, 2, 1, '#fbe2a0');
}

/** What he is holding, before and after the water. One frame each: dry, sweet, mint, chilli. */
export const held: Sprite = {
  w: 13, h: 13, frames: 4, outline: true,
  draw: (p, frame) => {
    shell(p, 6, 6, 5);
    p.oval(6, 3, 3, 1, frame ? LIQUID[(['sweet', 'mint', 'chilli'] as const)[frame - 1]][0] : '#8a5a22');
  },
};

export const GAUGE = { steps: 12, w: 34, h: 36 } as const;
const [RADIUS, MIDDLE] = [14, 19] as const;

/** The shell held up to the light: twelve levels for each water. The gold on both sides is where it ought to stop. */
const gauge = (id: PotId, good: number): Sprite => ({
  w: GAUGE.w, h: GAUGE.h, frames: GAUGE.steps + 1, outline: true,
  draw: (p, step) => {
    const [face, light] = LIQUID[id];
    const level = MIDDLE + RADIUS - 2 - step / GAUGE.steps * (RADIUS * 2 - 5);
    const [low, high] = [good + 0.02, 0.97].map(fill => Math.round(MIDDLE + RADIUS - 2 - fill * (RADIUS * 2 - 5)));
    p.oval(15, MIDDLE, RADIUS, RADIUS, '#c98a3a');
    p.oval(15, MIDDLE, RADIUS - 2, RADIUS - 2, '#7a4a20');
    for (let y = 0; y < RADIUS * 2; y++) {
      const at = MIDDLE - RADIUS + 2 + y;
      const half = Math.floor(Math.sqrt(Math.max(0, (RADIUS - 2) ** 2 - (at - MIDDLE) ** 2)));
      if (at >= level && half) p.rect(15 - half, at, half * 2 + 1, 1, at - level < 1 ? light : face);
    }
    p.oval(15, MIDDLE - RADIUS + 2, 6, 2, '#3a2412');
    p.line(5, 14, 8, 10, '#fbe2a0');
    for (const x of [0, 29]) p.rect(x, high, 3, low - high + 1, '#ffd23f');
  },
});
export const gauges = (good: number): Record<PotId, Sprite> => ({ sweet: gauge('sweet', good), mint: gauge('mint', good), chilli: gauge('chilli', good) });

/** A tumbler of buttermilk, for emergencies: full, and not. */
export const buttermilk: Sprite = {
  w: 14, h: 20, frames: 2, outline: true,
  draw: (p, empty) => {
    p.rect(2, 2, 10, 17, '#9fb4bc');
    p.rect(3, empty ? 16 : 5, 8, empty ? 2 : 13, '#f8f4e6');
    p.rect(3, 3, 1, 15, '#e8f4f6');
    if (!empty) p.rect(5, 4, 2, 1, '#6f9a4a');
  },
};

/** A slate on a string, for the count. */
export function slate(name: string, score: number, ahead: boolean): Pix {
  const p = new Pix(Math.max(46, name.length * 4 + 10), 34);
  p.box(0, 4, p.w, 30, '#7a4a2b', '#a87048', '#4a2a18');
  p.rect(3, 7, p.w - 6, 24, '#26302e');
  p.line(p.w / 2 - 8, 4, p.w / 2, 0, '#cbb889');
  p.line(p.w / 2 + 8, 4, p.w / 2, 0, '#cbb889');
  label(p, p.w >> 1, 9, name, '#a9b8ae');
  title(p, p.w >> 1, 17, String(score), ahead ? '#ffd23f' : '#f1ecdc');
  return p;
}

const HEADS = ['#241b2e', '#2b2036', '#1f1826'];
/** Everybody who has stopped to watch, as shapes against the shops. Frame 1 has its hands up. */
export const watchers: Sprite = {
  w: STREET.w, h: 62, frames: 2,
  draw: (p, up) => {
    for (let i = 0; i < 26; i++) {
      const [x, y] = [8 + i * 23 + i * 7 % 9, 20 + i * 13 % 12];
      const color = HEADS[i % 3];
      p.oval(x, y, 7, 8, color);
      p.rect(x - 11, y + 9, 23, 60, color);
      p.oval(x, y + 11, 11, 5, color);
      if (i % 4 === 1) p.oval(x, y - 8, 4, 3, color);
      if (!up || i % 3 === 0) continue;
      for (const side of [-1, 1]) {
        p.line(x + side * 10, y + 12, x + side * 13, y - 8, color);
        p.rect(x + side * 13 - 2, y - 13, 4, 6, color);
      }
    }
  },
};
