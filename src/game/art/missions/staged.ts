import { awning, board, INK, label, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

const WOOD = ['#c99a6b', '#e8c08a', '#8a5c34'] as const;

/** A cloth roof on four poles, open at the front, with a floor of carpet. */
function tent(p: Pix, w: number, h: number, cloth: string, stripe: string, name: string): void {
  for (const x of [3, w - 6]) p.box(x, 18, 3, h - 19, '#d8a83a', '#fff0a8', '#8a6414');
  p.rect(6, 28, w - 12, h - 40, '#5a2238');
  for (let x = 6; x < w - 8; x += 9) p.rect(x, 28, 4, h - 40, '#6f2c46');
  awning(p, 1, 10, w - 2, 16, cloth, stripe);
  board(p, w / 2 - 26, 1, 52, 11, '#fbf5e6', name, '#8a1f3a');
}

const LEVELS = [142, 108, 74, 40] as const;
/** Where the climb goes, floor by floor, measured from the top left of the picture. */
export const STAIRWELL = { w: 178, h: 156, levels: LEVELS, left: 34, right: 144, top: 12 } as const;

function flight(p: Pix, from: number, to: number, y: number): void {
  const steps = 11;
  for (let i = 0; i < steps; i++) {
    const x = from + (to - from) * (i + 0.5) / steps;
    p.rect(Math.round(x) - 5, Math.round(y - (i + 1) * 34 / steps), 11, 4, i % 2 ? '#a89c8c' : '#b8ac9a');
    p.rect(Math.round(x) - 5, Math.round(y - (i + 1) * 34 / steps), 11, 1, '#d8ccba');
  }
}

/** The window of the records room, with less and less of it. */
const shutter = (p: Pix, frame: number): void => {
  p.box(1, 1, 38, 45, '#7a8a78', '#a8b8a0', '#4a5848');
  board(p, 4, 3, 32, 9, '#26323a', 'RECORDS', '#ffe9a0');
  p.rect(6, 14, 28, 18, '#2c2630');
  p.box(4, 32, 32, 4, ...WOOD);
  for (let y = 0; y < frame * 3.6; y++) p.rect(6, 14 + y, 28, 1, y % 3 ? '#a8b0b4' : '#7d868c');
};

/** Larger things that stand about while a mission is on. */
export const staged: PieceSet = {
  stamps: { w: 36, h: 26, outline: true, draw: p => { p.box(1, 10, 34, 5, ...WOOD); for (const x of [3, 30]) p.rect(x, 15, 3, 10, WOOD[2]); for (const [x, color] of [[5, '#a83a5a'], [13, '#3f6fa0'], [21, '#3f8a5a'], [28, '#30283a']] as const) { p.rect(x, 7, 5, 3, color); p.rect(x + 1, 3, 2, 4, '#6b4a34'); } } },
  shutter: { w: 40, h: 47, frames: 6, outline: true, draw: shutter },
  tea: { w: 12, h: 11, outline: true, draw: p => { p.rect(1, 8, 10, 2, '#fbf5e6'); p.box(3, 2, 6, 7, '#c8d8dc', '#ffffff', '#8ea0a8'); p.rect(4, 4, 4, 4, '#b5703a'); } },
  /** Wheels ahead and lamps on, wheels turned aside, and on his way backwards. */
  carrier: {
    w: 34, h: 40, frames: 3, outline: true,
    draw: (p, frame) => {
      const turned = frame === 1 ? 3 : 0;
      for (const x of [4, 26]) p.rect(x, 30, 4, 8, INK);
      p.rect(15 + turned, 30, 4, 9, INK);
      p.rect(16 + turned, 32, 2, 5, '#5a5f66');
      p.box(2, 6, 30, 12, '#8a6a4a', '#c49a70', '#5a4028');
      for (const [x, color] of [[4, '#cbb083'], [12, '#b8d0a0'], [21, '#cbb083']] as const) p.oval(x + 4, 6, 4, 4, color);
      p.box(4, 14, 26, 18, '#d8b13a', '#ffe08a', '#8f701c');
      p.rect(7, 17, 20, 7, '#33475a');
      p.rect(8, 18, 8, 2, '#8fb8cc');
      p.rect(14, 19, 6, 5, '#8f5b38');
      p.rect(15, 21, 4, 1, frame === 1 ? '#2a2220' : '#fff6e2');
      for (const x of [6, 25]) p.oval(x + 1, 28, 1, 1, frame ? '#a89a6a' : '#fff6c8');
      label(p, 17, 26, 'HORN', '#8a1f1b');
    },
    lit: p => { for (const x of [7, 26]) { p.oval(x, 28, 4, 4, '#fff0b0', 0.4); p.rect(x - 1, 27, 2, 2, '#fffbe0'); } },
  },
  /** Yamuna Apartments with the wall taken away, so that everybody can see what it costs. */
  stairwell: {
    w: STAIRWELL.w, h: STAIRWELL.h, outline: true,
    draw: p => {
      p.box(1, 1, 176, 154, '#e0d3bb', '#fff3dc', '#a89a80');
      p.rect(6, 6, 166, 146, '#c8b89c');
      p.specks(6, 6, 166, 146, ['#bcab8e', '#d4c6aa'], 260, 7);
      LEVELS.forEach((y, i) => {
        p.rect(6, y, 166, 5, '#8f8474');
        p.rect(6, y, 166, 1, '#d0c4b0');
        const doorX = i % 2 ? 10 : 152;
        p.box(doorX, y - 24, 15, 24, ['#6b8a7a', '#8a5a3a', '#5a6a8a', '#8a3a4a'][i], '#ffffff', '#3a3028');
        p.dot(doorX + 12, y - 11, '#f0c04a');
        p.rect(doorX + 4, y - 21, 7, 7, '#fbf5e6');
        label(p, doorX + 8, y - 20, String(i + 1), '#5a3a2a');
      });
      for (let i = 0; i < 3; i++) flight(p, i % 2 ? 144 : 34, i % 2 ? 34 : 144, LEVELS[i]);
      board(p, 58, 9, 62, 10, '#f0c04a', 'LIFT IS RESTING', '#5a2a10');
    },
  },
  printshop: { w: 74, h: 56, outline: true, draw: p => { p.box(3, 10, 68, 45, '#c9c0ae', '#f0e8d6', '#8a8272'); awning(p, 1, 8, 72, 11, '#b5423a', '#efe9d8'); board(p, 8, 1, 58, 10, '#33405f', 'PRINT AND BIND', '#ffe9a0'); p.rect(9, 24, 34, 18, '#33363f'); p.box(12, 32, 20, 10, '#cfd6d8', '#ffffff', '#8d959c'); p.rect(16, 29, 12, 3, '#fbf5e6'); p.box(6, 42, 42, 4, ...WOOD); p.box(52, 26, 14, 29, '#6a5a4a', '#8a7a68', '#3a3028'); }, lit: p => { p.rect(9, 24, 34, 18, '#ffe9a0', 0.35); p.rect(14, 33, 16, 1, '#b8ffb0'); } },
  hedgeBox: { w: 46, h: 20, outline: true, draw: p => { p.box(1, 12, 44, 7, '#9a6a4a', '#c89a78', '#6a4430'); for (let x = 5; x < 44; x += 6) { p.oval(x, 8, 4, 5, x % 4 ? '#4f8245' : '#5f9450'); p.dot(x - 1, 5, '#a8d080'); } } },
  /** A lamp by a door: dark, and promised. */
  doorlamp: { w: 12, h: 28, frames: 2, outline: true, draw: (p, frame) => { p.box(5, 9, 2, 18, ...WOOD); p.box(2, 1, 8, 8, frame ? '#ffce5a' : '#5a5650', frame ? '#fff8d8' : '#8a857a', '#33302a'); } },
  shelter: { w: 84, h: 52, outline: true, draw: p => { for (const x of [5, 76]) p.box(x, 12, 3, 39, '#4a6a7a', '#8fb0c0', '#2c434e'); p.rect(8, 14, 68, 22, '#a8c8d4', 0.55); board(p, 1, 2, 82, 11, '#2f5f7a', 'NIGHT BUS', '#ffe9a0'); p.box(12, 38, 60, 4, ...WOOD); for (const x of [16, 66]) p.rect(x, 42, 2, 8, WOOD[2]); }, lit: p => { p.rect(8, 13, 68, 3, '#fff3c0'); p.rect(8, 16, 68, 24, '#ffe9a0', 0.2); } },
  marker: { w: 12, h: 26, frames: 2, outline: true, draw: (p, frame) => { for (let i = 0; i < 6; i++) p.rect(5, 4 + i * 4, 2, 4, i % 2 ? '#efe9d8' : '#d2352a'); if (frame) p.box(1, 1, 10, 7, '#3f8f5a', '#8fd0a0', '#28603a'); } },
  tentBig: { w: 118, h: 74, outline: true, draw: p => tent(p, 118, 74, '#c8342c', '#f0c04a', 'KAPOOR') },
  tentSmall: { w: 92, h: 66, outline: true, draw: p => tent(p, 92, 66, '#2f7f8c', '#f4e3c0', 'KAPOOR') },
  van: { w: 58, h: 42, outline: true, draw: p => { p.box(3, 6, 52, 28, '#e8e2d0', '#ffffff', '#a89a80'); p.rect(38, 11, 15, 10, '#6fa0b8'); p.rect(6, 10, 28, 20, '#5a4a40'); for (let i = 0; i < 6; i++) p.oval(10 + i % 3 * 9, 16 + Math.floor(i / 3) * 9, 3, 2, '#e8a13f'); for (const x of [13, 44]) { p.oval(x, 35, 5, 5, INK); p.oval(x, 35, 2, 2, '#8d959c'); } } },
  /** The shadow of a drop, the drop, and what a drop does. */
  drip: { w: 18, h: 12, frames: 4, draw: (p, frame) => { if (frame < 3) return p.oval(9, 7, 2 + frame * 2, 1 + frame, '#1f3a4a', 0.35 + frame * 0.1); for (const [x, y] of [[9, 3], [3, 5], [15, 5], [6, 8], [12, 8]]) p.rect(x, y, 2, 2, '#a8dcf0'); p.oval(9, 8, 6, 2, '#5a9ab8', 0.7); } },
  drop: { w: 5, h: 9, draw: p => { p.rect(2, 0, 1, 3, '#d8f0fa'); p.oval(2, 5, 1, 2, '#8fd0ec'); } },
  puddle: { w: 48, h: 16, frames: 2, draw: (p, frame) => { p.oval(24, 8, 22, 6, '#4a4a52', 0.8); p.oval(24, 8, 19, 5, '#5f7f8c'); p.rect(14 + frame * 5, 6, 12, 1, '#c8e0ea'); p.rect(24 - frame * 4, 10, 8, 1, '#a8c8d4'); } },
  spray: { w: 40, h: 34, frames: 3, draw: (p, frame) => { for (let i = 0; i < 26; i++) { const angle = -Math.PI * (0.12 + 0.76 * i / 25); const far = (6 + i * 7 % 9) * (frame + 1) * 0.72; p.rect(Math.round(20 + Math.cos(angle) * far), Math.round(32 + Math.sin(angle) * far * 1.2), 2, 2, i % 3 ? '#8a7a62' : '#c8d8dc'); } } },
  /** The needle is drawn over it. */
  scale: { w: 40, h: 46, outline: true, draw: p => { p.box(4, 40, 32, 5, '#5a5f66', '#8d959c', '#33363f'); p.box(18, 22, 4, 18, '#6d747b', '#aeb9c0', '#33363f'); p.oval(20, 13, 11, 11, '#c8342c'); p.oval(20, 13, 9, 9, '#fbf5e6'); p.rect(26, 8, 3, 6, '#7fc06a'); label(p, 20, 18, '23', '#5a3a2a'); } },
  fuseBox: { w: 20, h: 60, frames: 2, outline: true, draw: (p, frame) => { p.box(8, 1, 4, 58, '#6b5a4a', '#9a8468', '#3f342a'); p.box(1, 22, 18, 18, '#6f8a78', '#a8c0ac', '#46584c'); p.rect(4, 25, 12, 12, '#26323a'); p.rect(6, 30, 8, 2, frame ? '#ffce5a' : '#5a5f66'); for (const x of [4, 14]) p.rect(x, 29, 2, 4, '#c8842c'); } },
  poster: { w: 24, h: 32, frames: 2, outline: true, draw: (p, frame) => { const [back, light, wear] = frame ? ['#5a7a9a', '#a8c4dc', '#efe6cf'] : ['#c25a7a', '#f0a0b8', '#f0c04a']; p.box(1, 1, 22, 30, back, light, INK); p.oval(12, 12, 5, 6, '#a87048'); p.rect(7, 6, 10, 4, frame ? '#a9a5a2' : '#4a3a36'); p.rect(6, 17, 12, 6, wear); if (frame) p.rect(9, 14, 6, 1, '#77726d'); else p.rect(10, 14, 4, 1, '#c8342c'); label(p, 13, 25, frame ? 'ORDER' : 'WATER', '#fff6e2'); } },
  ballot: { w: 30, h: 34, outline: true, draw: p => { p.box(3, 14, 24, 19, '#8a6a4a', '#c49a70', '#5a4028'); p.rect(9, 13, 12, 2, INK); p.rect(11, 3, 9, 11, '#fbf5e6'); p.line(13, 6, 17, 10, '#3f6fa0'); label(p, 15, 21, 'VOTE', '#fff3d1'); } },
  counter: { w: 46, h: 34, frames: 5, outline: true, draw: (p, frame) => { p.box(1, 14, 44, 19, '#7a6a55', '#b8a488', '#4a3f32'); p.rect(3, 18, 40, 13, '#8a7a64'); p.box(6, 6, 12, 8, '#fbf5e6', '#ffffff', '#cbbf9f'); p.box(26, 3, 14, 11, '#4a5058', '#8d959c', '#26282e'); p.rect(28, 5, 10, 7, '#7fb8c8'); if (frame === 4) return board(p, 9, 19, 28, 10, '#3f8f5a', 'DONE', '#ffffff'); board(p, 15, 19, 16, 10, '#f0c04a', String(frame + 1), '#5a2a10'); } },
  bicycle: { w: 34, h: 24, frames: 2, outline: true, draw: (p, frame) => { for (const x of [7, 26]) { p.oval(x, 16, 6, 6, '#33363f'); p.oval(x, 16, 4, 4, '#8fa0a8'); p.line(x - 3 * (1 - frame), 16 - 3, x + 3 * (1 - frame), 16 + 3, '#33363f'); } p.line(7, 16, 14, 8, '#d2352a'); p.line(14, 8, 24, 8, '#d2352a'); p.line(24, 7, 26, 16, '#d2352a'); p.line(14, 8, 17, 16, '#d2352a'); p.line(17, 16, 24, 8, '#d2352a'); p.rect(11, 5, 6, 2, INK); p.rect(23, 4, 5, 2, '#5a5f66'); p.rect(2, 8, 8, 4, '#fbf5e6'); } },
};
