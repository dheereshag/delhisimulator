import { INK } from '../landmarks/kit.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

/** Frames of the boat, from hard left to hard right. */
export const HEADINGS = 9;
const STEP = 13;

/** From above and a little behind: he rows with his back to where he is going, like everybody. */
const boat: Sprite = {
  w: 52, h: 58, frames: HEADINGS, outline: true,
  draw: (p, frame) => {
    const a = (frame - (HEADINGS - 1) / 2) * STEP * Math.PI / 180;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    const each = (y: number, half: number, color: string): void => { for (let x = -half; x <= half; x += 0.5) p.dot(26 + x * cos - y * sin, 29 + x * sin + y * cos, color); };
    for (let y = -24; y <= 20; y += 0.5) {
      const half = 11 * Math.sqrt(Math.max(0, 1 - ((y + 1) / 25) ** 4)) * (y < 0 ? 1 - (y / 30) ** 2 * 0.75 : 1);
      each(y, half, '#c8443c');
      if (half > 3) each(y, half - 2.2, Math.floor(y / 4) % 2 ? '#a8784e' : '#b88a5c');
    }
    for (const y of [-12, 3]) for (let i = 0; i < 4; i += 0.5) each(y + i, 8, '#8a5a3a');
  },
};

function lily(p: Pix, frame: number): void {
  for (const [x, y, r] of [[12, 12, 9], [26, 9, 7], [22, 20, 8]] as const) {
    p.oval(x, y, r, Math.round(r * 0.75), '#3f7a4a');
    p.oval(x - 1, y - 1, r - 2, Math.round(r * 0.75) - 2, '#5fa05a');
    p.line(x, y, x + r, y - 2, '#2f5a3a');
  }
  p.oval(24, 8 + frame, 3, 2, '#f0a0c0');
  p.oval(24, 7 + frame, 1, 1, '#fff0b0');
}

export const lakeSprites: SpriteSet = {
  boat,
  oar: { w: 24, h: 5, frames: 2, draw: (p, frame) => { p.rect(0, 2, 17, 1, '#c99a6b'); p.rect(16, 0, 8, 5, frame ? '#8fb8c8' : '#e2bc86'); p.rect(16, 0, 8, 1, '#fff0d0'); } },
  lily: { w: 36, h: 30, frames: 2, draw: lily },
  ducks: {
    w: 46, h: 18, frames: 2, outline: true,
    draw: (p, frame) => {
      for (const [x, y, r, color] of [[34, 10, 7, '#f4f1e6'], [18, 12, 3, '#f0d060'], [10, 12, 3, '#f0d060'], [3, 12, 2, '#f0d060']] as const) {
        const bob = Number((x + frame) % 2 === 0);
        p.oval(x, y + bob, r, Math.max(1, r >> 1), color);
        p.oval(x + r - 1, y + bob - (r >> 1) - 1, Math.max(1, r >> 1), Math.max(1, r >> 1), color);
        p.rect(x + r + (r >> 1), y + bob - (r >> 1) - 1, Math.max(1, r >> 1), 1, '#e8782a');
      }
    },
  },
  other: {
    w: 60, h: 34, outline: true,
    draw: (p) => {
      p.oval(29, 18, 27, 12, '#3f7a5a');
      p.oval(29, 17, 23, 9, '#a8784e');
      p.rect(18, 9, 4, 17, '#8a5a3a');
      p.rect(36, 9, 4, 17, '#8a5a3a');
      for (const [x, color, hair] of [[19, '#e0608a', '#2a2220'], [37, '#4a7ba8', '#2a2220']] as const) {
        p.oval(x, 18, 6, 5, color);
        p.oval(x, 15, 4, 4, hair);
      }
    },
  },
  pavilion: {
    w: 150, h: 70,
    draw: (p) => {
      p.box(8, 34, 134, 36, '#b89a78', '#e0c8a0', '#7a624a');
      for (let i = 0; i < 9; i++) p.rect(8, 40 + i * 4, 134, 1, '#8a7258', 0.5);
      for (const x of [26, 54, 88, 116]) p.box(x, 10, 7, 28, '#c8ac86', '#efdcb8', '#8a7258');
      p.box(20, 4, 110, 8, '#c8a07a', '#f0d8b0', '#8a6a4a');
      p.oval(75, 5, 26, 5, '#d8b48c');
      p.rect(61, 40, 28, 30, '#8a6a4a');
      p.rect(63, 40, 24, 30, '#a8845e');
      for (let i = 0; i < 6; i++) p.rect(63, 44 + i * 5, 24, 1, '#6a4e36');
    },
  },
  drop: { w: 3, h: 3, draw: p => { p.rect(0, 0, 3, 3, '#dff4ff'); p.dot(2, 2, INK, 0.2); } },
};
