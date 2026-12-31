import { mix } from '../figure/solid.ts';
import { INK, label } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';
import { BED, type Piece } from '../../life/property/loading.ts';

/** Pixels for one square of the back of the tempo. */
export const CELL = 24;
export const VIEW = { w: 426, h: 250, bed: { x: 44, y: 66 } } as const;

/** Seen from the roof across the lane: the open back, its painted sides, and the cabin where the driver has started to hum. */
export const bed: Sprite = {
  w: VIEW.w, h: VIEW.h,
  draw: p => {
    p.rect(0, 0, VIEW.w, VIEW.h, '#7d7268');
    p.specks(0, 0, VIEW.w, VIEW.h, ['#8c8176', '#6c6259'], 1400, 5);
    p.rect(0, 0, VIEW.w, 26, '#a89880');
    for (let x = 0; x < VIEW.w; x += 34) p.rect(x, 0, 1, 26, '#8d7e69');
    p.rect(0, 26, VIEW.w, 3, INK, 0.35);
    const [x, y, w, h] = [VIEW.bed.x, VIEW.bed.y, BED.w * CELL, BED.h * CELL];
    p.rect(x - 4, y + 4, w + 78, h + 14, INK, 0.3);
    for (const wx of [x + 24, x + 60, x + w + 24]) for (const wy of [y - 15, y + h + 7]) p.rect(wx, wy, 26, 8, '#1d1b20');
    p.box(x - 10, y - 10, w + 20, h + 20, '#c8663a', '#f0a070', '#8a4020');
    for (let i = 0; i < w; i += 16) for (const wy of [y - 8, y + h + 3]) { p.rect(x + i, wy, 8, 4, '#f2bd37'); p.rect(x + i + 2, wy + 1, 3, 2, '#c43c33'); }
    p.rect(x, y, w, h, '#a07a52');
    for (let j = 0; j < h; j += 8) p.rect(x, y + j, w, 1, '#86633f');
    for (let i = 1; i < BED.w; i++) for (let j = 1; j < BED.h; j++) p.rect(x + i * CELL - 1, y + j * CELL - 1, 2, 2, '#6b4d30');
    p.box(x + w + 12, y - 6, 52, h + 12, '#2c6f9a', '#7ab0d0', '#1b4866');
    p.box(x + w + 40, y + 2, 15, h - 4, '#26414c', '#8fc0c4', '#182a32');
    p.rect(x + w + 16, y + 6, 20, h - 12, '#3a80ac');
    label(p, x + w + 26, y + h / 2 - 6, 'HORN', '#f2bd37');
    label(p, x + w + 26, y + h / 2 + 3, 'OK', '#fff1cf');
  },
};

const DETAILS: Record<string, (p: Pix, w: number, h: number) => void> = {
  mattress: (p, w, h) => { for (let i = 6; i < w; i += 9) p.rect(i, 3, 2, h - 6, '#ffffff', 0.5); },
  trunk: (p, w, h) => { p.rect(w / 2 - 4, h / 2 - 3, 8, 6, '#e8c86a'); p.rect(8, 2, 2, h - 4, '#2f465c'); p.rect(w - 10, 2, 2, h - 4, '#2f465c'); },
  clothes: (p, w, h) => { p.oval(w / 2, h / 2, 4, 4, '#f0c0b0'); p.line(4, 4, w - 5, h - 5, '#a85a5a'); p.line(w - 5, 4, 4, h - 5, '#a85a5a'); },
  cups: p => { for (const [x, y] of [[8, 8], [16, 8], [8, 16], [16, 16]]) { p.oval(x, y, 3, 3, '#ffffff'); p.oval(x, y, 1, 1, '#8a5a3c'); } },
  god: (p, w) => { p.rect(5, 5, w - 10, 14, '#8a4a2c'); p.rect(8, 8, 8, 8, '#f6d24a'); p.dot(12, 12, '#d2453a'); },
  fridge: (p, w, h) => { p.rect(5, 5, w - 10, 12, '#e87a68'); p.rect(w - 10, 8, 2, h - 18, '#f2f2ee'); },
  cooler: (p, w, h) => { for (let y = 8; y < h - 8; y += 5) p.rect(8, y, w - 16, 2, '#5f6a72'); },
  beanbag: (p, w, h) => { p.oval(w / 2, h / 2, w / 2 - 5, h / 2 - 5, '#5fb0a8'); p.oval(w / 2 - 4, h / 2 - 4, 6, 5, '#8fd0c8'); },
  guitar: (p, _w, h) => { p.oval(14, h / 2, 10, 8, '#a8652c'); p.oval(14, h / 2, 3, 3, '#3a2418'); p.rect(22, h / 2 - 1, 44, 3, '#5a3420'); },
  bookshelf: (p, w, h) => { for (let x = 5; x < w - 6; x += 5) p.rect(x, 6, 4, h - 12, ['#c4453a', '#3f7d96', '#e0b13a', '#6fa58a'][x % 4]); },
  desk: (p, w, h) => { for (let y = 5; y < h; y += 6) p.rect(3, y, w - 6, 1, '#8a5a3c'); },
  tv: (p, w, h) => { p.rect(5, 5, w - 10, h - 10, '#46607a'); p.line(9, h - 7, 20, 6, '#a9c8d8'); },
  plant: p => { p.oval(12, 12, 8, 8, '#4f8245'); p.oval(9, 9, 4, 3, '#8fc070'); p.oval(15, 14, 4, 3, '#a9d080'); },
};

/** One thing of his, seen from above. */
export function thing({ id, w, h, color }: Piece): Sprite {
  const [wide, tall] = [w * CELL - 2, h * CELL - 2];
  return {
    w: wide, h: tall,
    draw: p => {
      p.box(0, 0, wide, tall, color, mix(color, '#ffffff', 0.45), mix(color, INK, 0.4));
      DETAILS[id]?.(p, wide, tall);
      for (const [x, y, rw, rh] of [[0, 0, wide, 1], [0, tall - 1, wide, 1], [0, 0, 1, tall], [wide - 1, 0, 1, tall]]) p.rect(x, y, rw, rh, INK, 0.7);
    },
  };
}
