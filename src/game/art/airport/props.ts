import { INK, label, leaves } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';

const STEEL = ['#aeb6ba', '#d7dde0', '#6f787d'] as const;
const GREEN = '#1f6b57';

function cabinet(p: Pix, y: number, w: number, h: number, color: string, top: string): void {
  p.rect(0, y, w, h, color);
  p.rect(0, y, w, 4, top);
  p.rect(0, y, w, 1, '#ffffff', 0.5);
  p.rect(0, y + 4, w, 1, INK, 0.3);
  p.rect(0, y + h - 2, w, 2, INK, 0.35);
}

/** A counter with a screen, and beside it the scale that decides about mothers. */
function desk(p: Pix, open: boolean): void {
  cabinet(p, 10, 36, 18, open ? GREEN : '#7d8588', '#e6e3d8');
  p.rect(8, 4, 11, 8, '#23262e');
  p.rect(9, 5, 9, 5, open ? '#8fd0e0' : '#3a4048');
  p.rect(12, 12, 3, 2, '#23262e');
  if (open) label(p, 18, 19, 'BAGS', '#f2b33d');
  p.rect(38, 20, 24, 8, STEEL[2]);
  p.rect(38, 17, 24, 4, '#33383c');
  for (let i = 0; i < 6; i++) p.rect(39 + i * 4, 17, 1, 4, '#4d5459');
  p.rect(38, 17, 24, 1, STEEL[1]);
  p.rect(59, 5, 2, 13, STEEL[2]);
  p.rect(52, 0, 16, 8, INK);
  p.rect(53, 1, 14, 6, open ? '#2a1512' : '#1d2024');
}

function booth(p: Pix): void {
  cabinet(p, 14, 26, 18, '#4d6a7a', '#d9d4c4');
  p.rect(1, 0, 24, 3, STEEL[2]);
  p.rect(1, 3, 24, 11, '#bfe0e4', 0.45);
  p.rect(1, 3, 1, 11, STEEL[0]);
  p.rect(24, 3, 1, 11, STEEL[0]);
  p.rect(4, 11, 7, 3, '#8a2a34');
}

/** The tunnel into which everything goes and out of which most of it comes. */
function xray(p: Pix): void {
  p.rect(0, 18, 106, 14, STEEL[2]);
  p.rect(0, 15, 106, 5, '#2b3034');
  for (let i = 0; i < 106; i += 5) p.rect(i, 15, 1, 5, '#474e53');
  p.rect(0, 15, 106, 1, STEEL[1]);
  for (const x of [4, 50, 98]) p.rect(x, 30, 3, 5, '#4a5054');
  p.rect(34, 0, 42, 24, '#dfe3e2');
  p.rect(34, 0, 42, 3, '#ffffff');
  p.rect(34, 20, 42, 4, '#9aa3a6');
  p.rect(30, 8, 5, 12, '#23262a');
  p.rect(75, 8, 5, 12, '#23262a');
  for (let i = 0; i < 12; i += 2) p.rect(31, 8 + i, 3, 1, '#4d555a');
  label(p, 55, 6, 'X-RAY', '#5a6468');
  p.rect(48, 13, 14, 2, '#f0c04a');
}

const seats = (n: number, color: string, light: string): Sprite => ({
  w: n * 17 + 2, h: 20,
  draw: p => {
    for (let i = 0; i < n; i++) {
      p.rect(1 + i * 17, 1, 16, 10, color);
      p.rect(1 + i * 17, 1, 16, 2, light);
      p.rect(1 + i * 17, 11, 16, 5, light);
      p.rect(1 + i * 17, 15, 16, 1, INK, 0.35);
    }
    p.rect(0, 16, p.w, 1, STEEL[2]);
    for (const x of [3, p.w - 5]) p.rect(x, 16, 2, 4, STEEL[2]);
  },
});

const CASES = [['#26272e', '#3b3d47'], ['#2e2a2a', '#474141'], ['#1f242c', '#343c48'], ['#2a2c2c', '#434747']] as const;
export const BLACK_CASES = CASES.length;
export const TAG_COLORS: Record<string, string> = { scarf: '#ff8a2a', ribbon: '#d8322f', sticker: '#f7c23a' };

/** Standing on its wheels. */
function upright(p: Pix, [color, light]: readonly [string, string]): void {
  p.rect(5, 0, 1, 6, STEEL[0]);
  p.rect(10, 0, 1, 6, STEEL[0]);
  p.rect(5, 0, 6, 1, STEEL[1]);
  p.rect(2, 5, 12, 16, color);
  p.rect(2, 5, 12, 1, light);
  p.rect(2, 5, 1, 16, light);
  for (const x of [6, 9]) p.rect(x, 7, 1, 12, light);
  for (const x of [3, 11]) p.rect(x, 21, 2, 2, INK);
}

/** Lying on the belt with its handle to the left. */
function lying(p: Pix, [color, light]: readonly [string, string], n: number): void {
  const w = 20 + (n % 3) * 2;
  p.rect(2, 3, w, 11, color);
  p.rect(2, 3, w, 1, light);
  p.rect(2, 9, w, 1, INK);
  p.rect(2, 13, w, 1, INK, 0.5);
  p.rect(0, 7, 2, 4, STEEL[2]);
  p.rect(6 + n % 4, 4, 5, 3, light);
}

const flag = (color: string): Sprite => ({
  w: 10, h: 10, outline: true,
  draw: p => {
    p.rect(3, 1, 4, 3, color);
    p.rect(1, 3, 3, 4, color);
    p.rect(6, 3, 3, 6, color);
    p.rect(4, 2, 1, 1, '#ffffff', 0.6);
  },
});

/** Four wheels, three of them round. */
function trolley(p: Pix, laden: boolean): void {
  p.rect(2, 16, 22, 2, STEEL[0]);
  p.rect(2, 16, 22, 1, STEEL[1]);
  p.rect(2, 3, 2, 14, STEEL[0]);
  p.rect(0, 2, 5, 2, '#c43c33');
  for (const x of [4, 20]) p.oval(x, 20, 1, 1, INK);
  if (!laden) return;
  p.rect(6, 6, 17, 10, CASES[0][0]);
  p.rect(6, 6, 17, 1, CASES[0][1]);
  p.rect(6, 11, 17, 1, INK);
  p.rect(9, 1, 11, 5, '#7a4a34');
  p.rect(9, 1, 11, 1, '#a86a4a');
}

const rope = (w: number): Sprite => ({
  w, h: 16,
  draw: p => {
    for (let x = 2; x < w - 2; x++) p.rect(x, 4 + Math.sin(x / (w - 4) * Math.PI) * 4, 1, 2, '#2f5ab0');
    for (const x of [0, w - 3]) {
      p.rect(x, 1, 3, 13, STEEL[0]);
      p.rect(x, 1, 1, 13, STEEL[1]);
      p.rect(x - 1, 14, 5, 2, STEEL[2]);
    }
  },
});

/** The electric cart that beeps at everybody who can still walk. */
function buggy(p: Pix): void {
  p.rect(2, 14, 44, 8, '#e8b43a');
  p.rect(2, 14, 44, 1, '#ffe08a');
  p.rect(2, 20, 44, 2, INK, 0.35);
  for (const x of [9, 38]) p.oval(x, 23, 3, 3, INK);
  p.rect(24, 9, 14, 5, '#5a4a40');
  p.rect(22, 4, 3, 10, '#6a5648');
  p.rect(8, 11, 10, 3, '#5a4a40');
  p.rect(4, 5, 1, 9, STEEL[2]);
  p.rect(42, 0, 1, 14, STEEL[2]);
  p.rect(41, 0, 3, 2, '#ff8a2a');
}

function arch(p: Pix, light: string): void {
  p.rect(0, 3, 5, 41, '#dfe3e2');
  p.rect(27, 3, 5, 41, '#dfe3e2');
  p.rect(0, 0, 32, 8, '#cdd3d3');
  p.rect(0, 0, 32, 1, '#ffffff');
  p.rect(4, 8, 1, 36, '#8d979b');
  p.rect(27, 8, 1, 36, '#8d979b');
  p.rect(12, 3, 8, 3, light);
}

function plant(p: Pix): void {
  leaves(p, 8, 9, 8, 8, ['#2f5a3a', '#417a4c', '#5c9a5e', '#8fc07a'], 3);
  p.rect(4, 17, 9, 8, '#e2ded0');
  p.rect(4, 17, 9, 2, '#ffffff');
  p.rect(11, 19, 2, 6, '#b8b3a2');
}

const shopWindow = (name: string, color: string, ink: string): Sprite => ({
  w: 62, h: 60,
  draw: p => {
    p.rect(0, 0, 62, 60, INK);
    p.rect(1, 1, 60, 14, color);
    p.rect(1, 1, 60, 1, '#ffffff', 0.35);
    label(p, 31, 5, name, ink);
    p.rect(1, 15, 60, 27, '#ece8dc');
    p.rect(3, 17, 56, 23, '#bcd8dc');
    p.rect(1, 42, 60, 5, '#d9d4c4');
    p.rect(1, 47, 60, 12, color);
    p.rect(1, 47, 60, 1, INK, 0.4);
  },
});

const gateDesk: Sprite = {
  w: 40, h: 26,
  draw: p => {
    cabinet(p, 8, 40, 18, GREEN, '#e6e3d8');
    p.rect(26, 2, 10, 8, '#23262e');
    p.rect(27, 3, 8, 5, '#8fd0e0');
    label(p, 18, 17, 'LITE', '#f2b33d');
  },
};

const customsTable: Sprite = {
  w: 74, h: 24,
  draw: p => {
    p.rect(0, 4, 74, 7, STEEL[1]);
    p.rect(0, 4, 74, 1, '#ffffff');
    p.rect(0, 10, 74, 2, STEEL[2]);
    for (const x of [3, 68]) p.rect(x, 12, 3, 12, STEEL[2]);
    p.rect(8, 17, 58, 2, STEEL[0]);
    p.rect(50, 1, 9, 5, '#f6f3e8');
  },
};

const NAMEPLATE = ['AMMAN', 'MR ALMOND', 'AMANDA'] as const;
const placard = (text: string): Sprite => ({
  w: text.length * 4 + 8, h: 20,
  draw: p => {
    p.rect(p.w / 2 - 1, 9, 2, 11, '#a88a5a');
    p.rect(0, 0, p.w, 11, INK);
    p.rect(1, 1, p.w - 2, 9, '#fbf8ee');
    label(p, p.w / 2, 3, text, '#23262e');
  },
});

function dog(p: Pix, frame: number): void {
  p.rect(5, 5, 11, 5, '#c98f4a');
  p.rect(5, 5, 11, 1, '#e2b070');
  p.rect(8, 5, 5, 5, '#3c8fd0');
  p.rect(1, 2 + (frame === 2 ? 4 : 0), 6, 5, '#c98f4a');
  p.rect(0, 4 + (frame === 2 ? 4 : 0), 2, 2, INK);
  p.rect(5, 2 + (frame === 2 ? 4 : 0), 2, 4, '#7a4f28');
  for (const [x, lift] of [[5, frame === 1], [7, frame !== 1], [12, frame !== 1], [14, frame === 1]] as const) p.rect(x, 10, 2, lift ? 2 : 3, '#a8733a');
  p.rect(16, 3 - (frame === 1 ? 1 : 0), 2, 3, '#c98f4a');
}

const bucket: Sprite = {
  w: 14, h: 12, outline: true,
  draw: p => {
    p.rect(1, 3, 12, 8, '#8d979b');
    p.rect(1, 3, 12, 1, '#dfe5e6');
    p.rect(3, 1, 8, 3, '#6f787d');
  },
};

const stand: Sprite = {
  w: 30, h: 22,
  draw: p => {
    p.rect(0, 6, 30, 16, '#6a2436');
    p.rect(0, 6, 30, 3, '#c9a24a');
    p.rect(0, 9, 30, 1, INK, 0.4);
    p.rect(8, 0, 14, 7, '#23252e');
    label(p, 15, 13, 'NO', '#e2c676');
  },
};

const still = (w: number, h: number, draw: (p: Pix) => void, outline = false): Sprite => ({ w, h, draw, outline });

export const propSprites = (): Record<string, Sprite> => ({
  desk: still(68, 30, p => desk(p, false)),
  'desk-open': still(68, 30, p => desk(p, true)),
  booth: still(26, 32, booth),
  xray: still(106, 36, xray),
  arch: still(32, 44, p => arch(p, '#5a6468')),
  'arch-go': still(32, 44, p => arch(p, '#5aff9a')),
  'arch-no': still(32, 44, p => arch(p, '#ff5a4a')),
  seats: seats(4, '#33507a', '#4d6f9e'),
  'seats-short': seats(3, '#33507a', '#4d6f9e'),
  trolley: still(26, 22, p => trolley(p, false), true),
  'trolley-full': still(26, 22, p => trolley(p, true), true),
  buggy: still(48, 27, buggy, true),
  plant: still(17, 26, plant, true),
  rope: rope(46),
  'rope-red': rope(30),
  'gate-desk': gateDesk,
  'customs-table': customsTable,
  money: shopWindow('MONEY', '#c4552f', '#fff3d8'),
  phone: shopWindow('SIM CARDS', '#2f6fb0', '#ffffff'),
  lost: shopWindow('LOST BAGS', '#4a5460', '#f7d04a'),
  note: still(15, 11, p => {
    p.rect(0, 0, 15, 11, '#fbf8ee');
    for (let i = 0; i < 3; i++) p.rect(2, 2 + i * 2, 9 - i * 2, 1, '#a8322b');
    p.dot(11, 7, INK);
    p.dot(13, 7, INK);
    p.rect(11, 9, 3, 1, INK);
  }),
  bin: bucket,
  stand,
  /** His. Somebody has once dragged it down a staircase in Goa, and it has a mark there. */
  'bag-mine': still(28, 16, p => {
    lying(p, CASES[0], 0);
    p.rect(15, 5, 4, 1, '#8a8d9a');
    p.rect(17, 6, 3, 1, '#8a8d9a');
  }, true),
  dog: { w: 19, h: 13, frames: 3, outline: true, draw: dog },
  ...Object.fromEntries(CASES.flatMap((tone, i) => [
    [`case${i}`, still(16, 24, p => upright(p, tone), true)],
    [`bag${i}`, still(28, 16, p => lying(p, tone, i), true)],
  ])),
  ...Object.fromEntries(Object.entries(TAG_COLORS).map(([id, color]) => [`tag-${id}`, flag(color)])),
  ...Object.fromEntries(NAMEPLATE.map((text, i) => [`sign${i}`, placard(text)])),
});
