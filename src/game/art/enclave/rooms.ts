import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';
import type { RoomId } from '../../life/enclave.ts';
import { label, title } from '../landmarks/kit.ts';
import { mix } from '../figure/solid.ts';
import type { Pix, Sprite } from '../pix.ts';
import { canopy } from './greens.ts';
import { skyline } from './skyline.ts';

const [, , W, H] = STAGES.hall.rect;
/** Inside of every room: back wall, floor, and a gap in the front wall for the door. */
export const ROOM = { left: 120, right: 560, top: 22, floor: 98, bottom: 236, door: 340 } as const;
/** How far down the sheet of the hall all of that is, so that the back wall stays in the picture. */
export const DROP = 22;

interface Style {
  wall: string;
  trim: string;
  floor: { kind: 'checks' | 'boards' | 'slabs' | 'carpet'; a: string; b: string };
  rug?: { at: Rect; color: string; edge: string };
  windows?: readonly number[];
  /** Whatever hangs on the wall, or is written on it. */
  wallArt?: (p: Pix) => void;
}

const shade = (color: string, amount: number): string => mix(color, amount < 0 ? '#1d1719' : '#ffffff', Math.abs(amount));

function floor(p: Pix, { kind, a, b }: Style['floor']): void {
  const { left, right, floor: top, bottom } = ROOM;
  const [w, h] = [right - left, bottom - top];
  p.rect(left, top, w, h, a);
  if (kind === 'checks') for (let y = 0; y < h; y += 12) for (let x = (y / 12 % 2) * 20; x < w; x += 40) p.rect(left + x, top + y, Math.min(20, w - x), Math.min(12, h - y), b);
  if (kind === 'boards') for (let y = 0; y < h; y += 7) {
    p.rect(left, top + y, w, 1, b);
    for (let x = (y * 13) % 46; x < w; x += 58) p.rect(left + x, top + y, 1, Math.min(7, h - y), b);
  }
  if (kind === 'slabs') for (let y = 0; y < h; y += 18) {
    p.rect(left, top + y, w, 1, b);
    for (let x = (y / 18 % 2) * 22; x < w; x += 44) p.rect(left + x, top + y, 1, Math.min(18, h - y), b);
  }
  if (kind === 'carpet') p.specks(left, top, w, h, [b, shade(a, 0.12)], 1500, 6);
  p.specks(left, top, w, h, [shade(a, 0.14), shade(a, -0.1)], 260, 11, 0.6);
}

function backWall(p: Pix, wall: string, trim: string): void {
  const { left, right, top, floor: foot } = ROOM;
  const w = right - left;
  p.rect(left, top, w, foot - top, wall);
  p.rect(left, top, w, 4, shade(trim, 0.3));
  p.rect(left, top + 4, w, 2, shade(trim, -0.25));
  p.rect(left, foot - 20, w, 1, trim);
  p.rect(left, foot - 6, w, 5, trim);
  p.rect(left, foot - 6, w, 1, shade(trim, 0.35));
  p.rect(left, foot - 1, w, 6, '#1d1719', 0.18);
  for (let x = left + 10; x < right - 14; x += 34) {
    p.rect(x, foot - 17, 26, 1, shade(wall, 0.2));
    p.rect(x, foot - 17, 1, 9, shade(wall, 0.2));
    p.rect(x, foot - 9, 26, 1, shade(wall, -0.2));
  }
}

function frontWall(p: Pix, wall: string, trim: string): void {
  const { left, right, top, bottom, door } = ROOM;
  for (const x of [left - 6, right]) {
    p.rect(x, top, 6, bottom - top + 6, shade(wall, -0.35));
    p.rect(x === right ? x : x + 5, top, 1, bottom - top, shade(wall, 0.1));
  }
  for (const [x, w] of [[left - 6, door - 18 - left + 6], [door + 18, right - door - 12]]) {
    p.rect(x, bottom, w, 6, shade(wall, -0.35));
    p.rect(x, bottom, w, 1, trim);
  }
  p.rect(door - 18, bottom - 4, 36, 10, '#8f2547');
  p.rect(door - 18, bottom - 4, 36, 1, '#d9637f');
}

/** Tall, with a garden in it that somebody else waters. */
function gardenWindow(p: Pix, x: number): void {
  p.rect(x - 2, 34, 44, 46, '#f1ead8');
  p.rect(x, 36, 40, 42, '#a8cfd0');
  p.oval(x + 9, 70, 10, 9, '#3a7048');
  p.oval(x + 30, 68, 11, 11, '#4d8049');
  p.oval(x + 26, 63, 5, 4, '#7ba75c');
  p.rect(x - 2, 78, 44, 3, '#f1ead8');
  p.rect(x + 19, 36, 2, 42, '#f1ead8');
  p.rect(x, 54, 40, 1, '#f1ead8');
  p.line(x + 14, 38, x + 6, 52, '#ffffff', 0.6);
}

function furnished(style: Style): (p: Pix) => void {
  return p => {
    floor(p, style.floor);
    backWall(p, style.wall, style.trim);
    for (const x of style.windows ?? []) gardenWindow(p, x);
    style.wallArt?.(p);
    if (style.rug) rug(p, style.rug);
    frontWall(p, style.wall, style.trim);
  };
}

function rug(p: Pix, { at: [x, y, w, h], color, edge }: NonNullable<Style['rug']>): void {
  p.rect(x + 2, y + h, w - 2, 2, '#1d1719', 0.2);
  p.rect(x, y, w, h, edge);
  p.rect(x + 3, y + 3, w - 6, h - 6, color);
  p.rect(x + 7, y + 7, w - 14, h - 14, shade(color, 0.12));
  p.rect(x + 9, y + 9, w - 18, h - 18, color);
  for (let i = x + 1; i < x + w; i += 4) for (const row of [y - 1, y + h]) p.dot(i, row, edge);
}

/** A picture of something, in a frame that cost more. */
function picture(p: Pix, x: number, y: number, w: number, h: number, colors: readonly [string, string, string]): void {
  p.box(x - 3, y - 3, w + 6, h + 6, '#b98f45', '#f0cf86', '#7a5a26');
  p.rect(x, y, w, h, colors[0]);
  p.rect(x, y + h * 0.6, w, Math.ceil(h * 0.4), colors[1]);
  p.oval(x + w * 0.65, y + h * 0.4, Math.max(2, h * 0.16), Math.max(2, h * 0.16), colors[2]);
}

function shelves(p: Pix, x: number, w: number, stock: readonly string[], back = '#5a4030'): void {
  p.rect(x, 32, w, 52, back);
  for (const y of [47, 64, 82]) {
    for (let i = 3; i < w - 6; i += 9) {
      const color = stock[(i + y) % stock.length];
      p.rect(x + i, y - 9 + i % 3, 6, 9 - i % 3, color);
      p.rect(x + i, y - 9 + i % 3, 1, 9 - i % 3, '#ffffff', 0.4);
    }
    p.rect(x, y, w, 2, shade(back, 0.35));
  }
}

const NOTICES = [[0, '#fff6e2'], [15, '#f2c4cf'], [30, '#fff6e2'], [45, '#d8ecd0']] as const;

const STYLES: Record<Exclude<RoomId, 'rooftop' | 'glasshouse'>, Style> = {
  valerian: {
    wall: '#3a3540', trim: '#c9a45a', floor: { kind: 'boards', a: '#8a6a4c', b: '#6f523a' }, rug: { at: [262, 146, 156, 70], color: '#6d2741', edge: '#c9a45a' },
    wallArt: p => {
      title(p, 340, 40, 'VALERIAN', '#f3dfae', '#1d1719');
      label(p, 340, 57, 'FOR THE EASILY WOKEN', '#b9a4b4');
      for (const x of [134, 472]) shelves(p, x, 76, ['#26304a', '#efe6d2', '#8f2547', '#b9a78a', '#33584a'], '#2a2630');
    },
  },
  bakery: {
    wall: '#a8bfa0', trim: '#f1ead8', floor: { kind: 'checks', a: '#efe6d2', b: '#d9c9a8' }, windows: [140, 500],
    wallArt: p => {
      shelves(p, 216, 248, ['#c98a4a', '#a8642f', '#e8b06a', '#b5713a'], '#7a5f42');
      p.rect(306, 26, 68, 9, '#33584a');
      label(p, 340, 28, 'DAILY SURNAMES', '#f1ead8');
    },
  },
  arcade: {
    wall: '#e4d6bb', trim: '#b3976c', floor: { kind: 'checks', a: '#f0ebe0', b: '#cfc4b0' }, windows: [320],
    wallArt: p => {
      for (const [x, text, color] of [[134, 'SHOES', '#d9637f'], [226, 'TIME', '#4a5f7a'], [392, 'AIR', '#a78fd0'], [474, 'SHUT', '#b3976c']] as const) {
        p.rect(x, 34, 74, 48, shade(color, -0.15));
        p.rect(x, 34, 74, 2, shade(color, 0.4));
        title(p, x + 37, 40, text, '#fff6e2');
        for (let i = 0; i < 6; i++) p.rect(x + 7 + i * 11, 62, 7, 9, shade(color, i % 2 ? 0.5 : 0.25));
        p.rect(x + 3, 71, 68, 2, '#fff6e2');
      }
    },
  },
  gallery: {
    wall: '#ece8df', trim: '#2c2a29', floor: { kind: 'boards', a: '#c9b08a', b: '#ad9470' },
    wallArt: p => {
      picture(p, 146, 40, 40, 30, ['#7f9fb8', '#4a5f6a', '#f0c84a']);
      picture(p, 212, 44, 26, 26, ['#d8402f', '#8f2547', '#ffffff']);
      picture(p, 440, 38, 30, 38, ['#cfc4b0', '#8a7f6c', '#26242a']);
      picture(p, 496, 44, 46, 24, ['#e9c46a', '#c96f4a', '#8f2547']);
      p.rect(268, 32, 144, 50, '#2c2a29');
      title(p, 340, 40, 'GOING', '#ece8df');
      title(p, 340, 56, 'GOING', '#8d877c');
      label(p, 340, 72, 'STAY SEATED AND STILL', '#c96f4a');
    },
  },
  palmyra: {
    wall: '#e9d9b4', trim: '#a07a34', floor: { kind: 'checks', a: '#f3ead6', b: '#c9a878' }, windows: [214, 426], rug: { at: [316, 110, 48, 126], color: '#a8343f', edge: '#e9c46a' },
    wallArt: p => {
      p.rect(312, 32, 56, 54, '#a07a34');
      for (const x of [315, 341]) p.box(x, 36, 24, 50, '#d9b45f', '#f6dc98', '#8a6a2a');
      p.rect(330, 26, 20, 8, '#2c2a29');
      label(p, 340, 28, 'LIFT', '#ffeab8');
      for (const [x, text] of [[142, 'SPOONS'], [496, 'SPA']] as const) {
        p.rect(x - 6, 36, 60, 12, '#6d2741');
        label(p, x + 24, 40, text, '#ffeab8');
      }
      picture(p, 148, 56, 36, 22, ['#c9d8d0', '#7f9a80', '#ffffff']);
      picture(p, 502, 56, 36, 22, ['#a8cfd0', '#63b4b4', '#ffffff']);
    },
  },
  club: {
    wall: '#33584a', trim: '#8a5a34', floor: { kind: 'boards', a: '#7a5236', b: '#5f3e28' }, rug: { at: [392, 142, 140, 74], color: '#26443a', edge: '#e9c46a' }, windows: [280, 356],
    wallArt: p => {
      picture(p, 420, 38, 30, 38, ['#5f4a3a', '#3a2f2a', '#dcb491']);
      picture(p, 476, 38, 30, 38, ['#4a4a55', '#2c2a34', '#cb9a72']);
      p.rect(140, 36, 78, 44, '#8a6a42');
      p.rect(142, 38, 74, 40, '#c9a878');
      for (const [x, color] of NOTICES) {
        p.rect(147 + x, 42 + x % 4, 12, 16, color);
        for (let y = 45; y < 55; y += 3) p.rect(149 + x, y + x % 4, 8, 1, '#8a7f6c');
      }
      label(p, 179, 68, 'NOT TODAY', '#5f3e28');
    },
  },
};

/** Glass on three sides, and a hundred people in pots. */
function glasshouse(p: Pix): void {
  const { left, right, top, floor: foot } = ROOM;
  canopy(p, W, foot);
  p.rect(0, 0, left, foot + 20, '#17131a');
  p.rect(right, 0, W - right, foot + 20, '#17131a');
  p.rect(0, 0, W, top, '#17131a');
  floor(p, { kind: 'slabs', a: '#b9b0a0', b: '#968d7e' });
  p.rect(left, top, right - left, foot - top, '#d8f0e8', 0.22);
  for (let x = left; x <= right; x += 22) p.rect(x, top, 2, foot - top, '#f2f6ee');
  for (const y of [top, top + 26, foot - 24]) p.rect(left, y, right - left, 2, '#f2f6ee');
  for (let x = left + 12; x < right; x += 66) p.line(x + 10, top + 4, x, top + 22, '#ffffff', 0.7);
  p.rect(left, foot - 3, right - left, 4, '#8a7f6c');
  frontWall(p, '#6f8a78', '#f2f6ee');
}

function rooftop(dark: boolean): (p: Pix) => void {
  return p => {
    const { left, right, top, floor: foot } = ROOM;
    skyline(p, [left, top, right - left, foot + 16 - top], dark);
    p.offset(0, DROP + 16);
    floor(p, { kind: 'boards', a: dark ? '#6f5644' : '#a07a5a', b: dark ? '#56412f' : '#825f42' });
    p.offset(0, DROP);
    p.rect(left, ROOM.bottom + 6, right - left, 12, '#17131a');
    p.rect(left, foot - 2, right - left, 17, '#cfeef0', 0.24);
    p.rect(left, foot - 4, right - left, 2, '#f2f6ee');
    for (let x = left; x <= right; x += 55) p.rect(x, foot - 4, 2, 20, '#d9d2bf');
    frontWall(p, dark ? '#5a4a55' : '#b0927a', '#e9c46a');
  };
}

const sheet = (draw: (p: Pix) => void): Sprite => ({
  w: W, h: H,
  draw: p => {
    p.rect(0, 0, W, H, '#17131a');
    p.offset(0, DROP);
    draw(p);
  },
});

export const roomSheets: Record<RoomId | 'rooftop-night', Sprite> = {
  ...Object.fromEntries(Object.entries(STYLES).map(([id, style]) => [id, sheet(furnished(style))])) as Record<keyof typeof STYLES, Sprite>,
  glasshouse: sheet(glasshouse), rooftop: sheet(rooftop(false)), 'rooftop-night': sheet(rooftop(true)),
};
