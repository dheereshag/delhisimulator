import type { TripId } from '../../life/outings/places.ts';
import { INK, title } from '../landmarks/kit.ts';
import { Pix, type Sprite } from '../pix.ts';

export const CARD = { w: 96, h: 64 } as const;
type Paint = (p: Pix) => void;

/** Bands of sky, as a printer with six inks sees them. */
function sky(p: Pix, bands: readonly string[], base = 46): void {
  const tall = Math.ceil(base / bands.length);
  for (const [i, color] of bands.entries()) p.rect(3, 3 + i * tall, CARD.w - 6, Math.min(tall, base - i * tall), color);
}

const oldDelhi: Paint = (p) => {
  sky(p, ['#e8906a', '#f0ac74', '#f8c884', '#fbe0a4']);
  p.oval(70, 26, 7, 7, '#fff4c8');
  for (const x of [22, 58]) {
    p.box(x, 20, 12, 28, '#b8463a', '#dc7a60', '#7f2a26');
    p.oval(x + 6, 17, 6, 4, '#f6efe0');
    p.rect(x + 6, 9, 1, 5, '#e8c24a');
  }
  p.box(3, 32, 90, 17, '#a83c34', '#d0685a', '#742622');
  for (let x = 5; x < 92; x += 6) p.rect(x, 29, 4, 4, '#a83c34');
  p.rect(40, 35, 12, 14, '#5a1c1c');
  p.oval(46, 35, 6, 4, '#5a1c1c');
  p.rect(46, 8, 1, 24, INK);
  for (const [i, color] of ['#f08a2c', '#ffffff', '#2f8a4a'].entries()) p.rect(47, 9 + i * 3, 13, 3, color);
  for (const [y, sag] of [[13, 6], [18, 9]] as const) for (let x = 3; x < 93; x++) p.dot(x, y + Math.sin((x - 3) / 90 * Math.PI) * sag, '#2a2326', 0.8);
};

const indiaGate: Paint = (p) => {
  sky(p, ['#1c2450', '#33386e', '#5a4a80', '#a06a80', '#e09a78']);
  for (const [x, y] of [[12, 9], [24, 14], [76, 8], [84, 17], [66, 13]] as const) p.dot(x, y, '#fff4c8');
  p.box(30, 13, 36, 35, '#e8b878', '#ffe0a8', '#a87848');
  p.box(27, 10, 42, 5, '#f0c888', '#fff0c0', '#b08050');
  p.rect(41, 24, 14, 24, '#4a3448');
  p.oval(48, 24, 7, 6, '#4a3448');
  p.rect(41, 45, 14, 3, '#ffb84a');
  p.rect(3, 48, 90, 2, '#3f6a4a');
  for (const [x, y, color] of [[14, 24, '#7fd0ff'], [80, 28, '#ffd06a'], [73, 20, '#7fd0ff']] as const) {
    p.oval(x, y, 3, 3, color, 0.3);
    p.rect(x - 2, y, 5, 1, color);
  }
};

const connaught: Paint = (p) => {
  sky(p, ['#6fb0d8', '#90c6e2', '#b8dcec', '#dcf0f4']);
  p.box(3, 16, 90, 8, '#f6f2e6', '#ffffff', '#c8c2b0');
  p.rect(3, 24, 90, 25, '#8a7f86');
  for (let x = 8; x < 92; x += 14) {
    p.box(x, 24, 5, 25, '#f6f2e6', '#ffffff', '#c8c2b0');
    p.rect(x + 3, 24, 2, 25, '#d8d2c2');
    p.rect(x - 1, 24, 7, 2, '#ffffff');
  }
  for (const [x, color] of [[17, '#e8482f'], [45, '#f0c04a'], [73, '#3f8f9a']] as const) p.rect(x, 29, 4, 3, color);
  p.oval(50, 10, 9, 3, '#ffffff');
  p.oval(57, 11, 7, 2, '#ffffff');
};

const lakeFort: Paint = (p) => {
  sky(p, ['#f4c890', '#f8d8a0', '#fbe6b8'], 28);
  for (let x = 10; x < 86; x += 9) p.oval(x, 28, 7, 6 + x % 4, '#6f9a5a');
  p.box(48, 14, 42, 20, '#c89a68', '#ecc890', '#8f6a44');
  for (let x = 52; x < 88; x += 9) {
    p.rect(x, 21, 5, 13, '#6a4a38');
    p.oval(x + 2, 21, 2, 2, '#6a4a38');
  }
  p.oval(58, 13, 7, 5, '#d8b080');
  p.rect(3, 34, 90, 15, '#5f9aa8');
  for (const [x, y, w] of [[8, 38, 16], [30, 42, 22], [60, 37, 18], [70, 44, 14], [14, 46, 12]] as const) p.rect(x, y, w, 1, '#a8d4d8');
  p.box(22, 38, 20, 4, '#b03a34', '#e07a68', '#7a2420');
  p.rect(24, 42, 16, 1, '#7a2420');
  p.box(12, 31, 8, 5, '#c08a54', '#e0b07a', '#8a5a34');
  p.oval(20, 28, 2, 2, '#c08a54');
  for (const x of [13, 18]) p.rect(x, 36, 1, 4, '#8a5a34');
};

const craftMarket: Paint = (p) => {
  sky(p, ['#c8502f', '#d8683a', '#e08048', '#e89858']);
  for (const [x, color, light] of [[10, '#2f7a6a', '#5fb09a'], [28, '#8a2f5a', '#c8608a'], [46, '#2f5a94', '#6f9ad0']] as const) {
    p.rect(x, 9, 13, 26, color);
    for (let y = 12; y < 34; y += 5) p.rect(x, y, 13, 2, light);
    for (let i = 0; i < 13; i += 2) p.rect(x + i, 35, 1, 3, light);
  }
  p.rect(5, 8, 58, 2, '#5f3a24');
  p.oval(77, 35, 11, 11, '#a85a38');
  p.oval(74, 32, 5, 6, '#d08a60');
  p.rect(73, 19, 9, 8, '#a85a38');
  p.box(70, 17, 15, 3, '#c07048', '#e09a70', '#7a3c24');
  for (let x = 68; x < 87; x += 4) p.rect(x, 35, 2, 2, '#ffe0a8');
  p.rect(3, 45, 90, 4, '#7a3c24');
};

const NAMES: Readonly<Record<TripId, readonly [Paint, string, string]>> = {
  chandni: [oldDelhi, 'OLD DELHI', '#a8322b'], indiagate: [indiaGate, 'INDIA GATE', '#33386e'], cp: [connaught, 'CONNAUGHT', '#2f6f94'], hauzkhas: [lakeFort, 'LAKE FORT', '#3f6a4a'], dillihaat: [craftMarket, 'CRAFTS', '#8a2f5a'],
};

/** Twenty rupees each. Every sky on them is better than on the day. */
export const postcards = Object.fromEntries(Object.entries(NAMES).map(([place, [paint, name, ink]]): [string, Sprite] => [place, {
  w: CARD.w, h: CARD.h,
  draw: (p: Pix) => {
    p.rect(0, 0, CARD.w, CARD.h, '#fffaf0');
    paint(p);
    p.rect(3, 49, 90, 12, '#fffaf0');
    title(p, CARD.w / 2, 51, name, ink);
  },
}])) as Readonly<Record<TripId, Sprite>>;
