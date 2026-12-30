import { mix } from '../figure/solid.ts';
import { INK, label } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';

/** The view of a man without shoes: rollers, three trays, and a tunnel. */
export const TABLE = { w: 420, h: 250, belt: 86, deep: 84, tray: { w: 104, h: 62, y: 128 }, slots: [92, 210, 328] } as const;

/** Painted beyond the edge on every side, for windows of another shape. */
export const BLEED = 24;
const [LEFT, WIDE] = [-BLEED, TABLE.w + BLEED * 2];

const TILE = ['#c5cbca', '#cfd5d3'] as const;

function wall(p: Pix): void {
  p.rect(LEFT, LEFT, WIDE, 62 + BLEED, '#8fa3a2');
  for (let x = 0; x < WIDE; x += 30) p.rect(x, LEFT, 1, 62 + BLEED, '#7d9291');
  p.rect(LEFT, 56, WIDE, 6, '#5d7271');
  p.rect(LEFT, 62, WIDE, 30, '#aab4b2');
  for (const [x, w, text] of [[14, 74, 'LAPTOPS OUT'], [332, 74, 'LIQUIDS 100 ML']] as const) {
    p.rect(x - 1, 9, w + 2, 20, INK);
    p.rect(x, 10, w, 18, '#f0c04a');
    label(p, x + w / 2, 17, text, INK);
  }
}

function tunnel(p: Pix): void {
  p.rect(128, 4, 164, 86, INK);
  p.box(129, 5, 162, 84, '#dfe3e2', '#ffffff', '#8d9799');
  p.rect(136, 12, 148, 18, '#cdd4d3');
  label(p, 210, 18, 'X-RAY', '#5a6468');
  p.rect(150, 40, 120, 50, '#1b1e21');
  for (let x = 150; x < 270; x += 8) {
    p.rect(x, 40, 7, 46, x % 16 ? '#33383c' : '#3d4347');
    p.rect(x, 40, 1, 46, '#555d62');
  }
}

function rollers(p: Pix): void {
  const { belt, deep } = TABLE;
  p.rect(LEFT, belt - 3, WIDE, deep + 8, INK);
  p.rect(LEFT, belt - 2, WIDE, 4, '#aeb6ba');
  for (let y = belt + 3; y < belt + deep; y += 7) {
    p.rect(LEFT, y, WIDE, 6, '#6f787d');
    p.rect(LEFT, y, WIDE, 2, '#9aa3a7');
    for (let x = LEFT + (y % 3) * 9; x < WIDE; x += 34) p.rect(x, y + 1, 9, 1, '#c6ced1');
  }
  p.rect(LEFT, belt + deep, WIDE, 5, '#aeb6ba');
  p.rect(LEFT, belt + deep + 5, WIDE, 14, '#59626b');
}

export const checkpoint: Sprite = {
  w: WIDE, h: TABLE.h + BLEED * 2,
  draw: p => {
    p.offset(BLEED, BLEED);
    for (let y = 0; y < 290; y += 25) for (let x = -25; x < WIDE; x += 25) p.rect(x, y, 25, 25, TILE[Math.abs(x + y) / 25 % 2]);
    wall(p);
    tunnel(p);
    rollers(p);
  },
};

const PLASTIC = { battery: '#4d7f9a', rest: '#7d868a', bin: '#a8463a' } as const;
export type TrayId = keyof typeof PLASTIC;
export const TRAYS: readonly TrayId[] = ['battery', 'rest', 'bin'];
const WORDS: Record<TrayId, readonly [string, string]> = { battery: ['1', 'HAS A BATTERY'], rest: ['2', 'EVERYTHING ELSE'], bin: ['3', 'DOES NOT FLY'] };

export const traySprites: Sprite = {
  w: TABLE.tray.w, h: TABLE.tray.h, frames: 3, outline: true,
  draw: (p, frame) => {
    const id = TRAYS[frame];
    const color = PLASTIC[id];
    p.box(1, 1, 102, 60, color, mix(color, '#ffffff', 0.4), mix(color, INK, 0.5));
    p.rect(5, 5, 94, 40, mix(color, INK, 0.42));
    p.rect(5, 5, 94, 3, mix(color, INK, 0.6));
    p.rect(8, 9, 88, 33, mix(color, INK, 0.3));
    label(p, 52, 51, WORDS[id].join(' '), '#ffffff');
  },
};

/** What everybody finds out about him. Drawn over a figure at the same scale of three. */
export const shorts: Sprite = {
  w: 36, h: 24,
  draw: p => {
    p.rect(3, 0, 30, 15, '#f3ead2');
    p.rect(16, 11, 5, 5, '#c9bfa4');
    for (const [x, y] of [[7, 3], [15, 7], [25, 3], [28, 10], [7, 11]] as const) {
      p.rect(x, y, 2, 2, '#c43c33');
      p.rect(x + 3, y, 2, 2, '#c43c33');
      p.rect(x, y + 1, 5, 2, '#c43c33');
      p.rect(x + 1, y + 3, 3, 1, '#c43c33');
    }
    p.rect(5, 15, 10, 9, '#a87048');
    p.rect(21, 15, 10, 9, '#a87048');
  },
};
export const trousers: Sprite = { w: 36, h: 27, draw: p => {
  p.rect(2, 1, 32, 26, INK);
  p.rect(3, 2, 30, 13, '#34363f');
  p.rect(3, 2, 30, 2, '#50545f');
  p.rect(3, 15, 13, 11, '#34363f');
  p.rect(20, 15, 13, 11, '#34363f');
} };
