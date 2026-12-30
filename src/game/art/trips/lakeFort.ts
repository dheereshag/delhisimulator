import { chance } from '../gali/masonry.ts';
import type { Sheets } from '../gali/openings.ts';
import { archRows, finial, INK, type Piece, type PieceSet } from '../landmarks/kit.ts';
import { trees } from '../landmarks/trees.ts';
import type { Pix } from '../pix.ts';
import { bin, bush, metroStair, oldLamp, parkBench, pushCart, cardRack } from './furniture.ts';
import { fade, lawn, onlyOn, slabs, STAGE, treeLine, type Backdrop, type Job, type Standing } from './kit.ts';

const GRASS = ['#7f9f52', '#a9c26a', '#587a42'] as const;
const STONE = { base: '#b39c80', light: '#d8c4a4', dark: '#83705c', deep: '#4f4238' } as const;

// --- The other side of the water ---

const farBank: Job = ({ day: p, lit }) => {
  for (const [x, w, h] of [[60, 40, 34], [250, 26, 44], [470, 50, 30], [640, 30, 40], [840, 44, 36]] as const) {
    p.rect(x, 112 - h, w, h, '#c4b4a4');
    p.rect(x, 112 - h, w, 1, '#e4d8c8');
    for (let y = 5; y < h; y += 6) for (let i = 3; i < w - 4; i += 6) {
      p.rect(x + i, 112 - h + y, 3, 3, '#8f9aa0');
      if (chance(x + i, y) > 0.55) lit.rect(x + i, 112 - h + y, 3, 3, '#ffd98a', 0.9);
    }
  }
  treeLine(p, 0, 116, STAGE.w, 34, ['#7f9f7a', '#a9bf8c', '#648a6c'], 13);
  fade(p, 0, 66, STAGE.w, 50, '#f4e4c8', 0, 0.3);
  tombAcross(p, lit, 330, 114);
  treeLine(p, 0, 120, 300, 24, ['#577f4e', '#8bab5e', '#3b5f42'], 4);
  treeLine(p, 372, 120, 668, 26, ['#577f4e', '#8bab5e', '#3b5f42'], 8);
  onlyOn({ day: p, lit }, ['#8f9aa0', '#5f5046']);
  p.rect(0, 117, STAGE.w, 4, '#7d6f52');
  p.rect(0, 117, STAGE.w, 1, '#b3a070');
};

function tombAcross(p: Pix, lit: Pix, x: number, base: number): void {
  p.rect(x - 20, base - 24, 40, 26, '#c0a688');
  p.rect(x - 20, base - 24, 3, 26, '#e2cba8');
  p.box(x - 22, base - 27, 44, 4, '#cfb596', '#eedcbc', '#8f7a64');
  p.oval(x, base - 30, 14, 11, '#b59c82');
  p.oval(x - 4, base - 33, 7, 6, '#dcc6a6');
  p.rect(x - 14, base - 28, 28, 4, '#a68e76');
  finial(p, x, base - 41, '#eedcbc', '#8f7a64');
  for (const dx of [-12, 0, 12]) for (const [i, half] of archRows(6, 14).entries()) {
    p.rect(x + dx - half, base - 13 + i, half * 2, 1, '#5f5046');
    lit.rect(x + dx - half, base - 13 + i, half * 2, 1, '#ff9a4a', 0.5);
  }
}

// --- The water ---

const LAKE = [120, 118, 920, 68] as const;

const water: Job = ({ day: p, lit }) => {
  const [x, y, w, h] = LAKE;
  p.rect(x, y, w, h, '#4a7f80', 0.6);
  fade(p, x, y, w, 12, '#2f4f3a', 0.5, 0);
  fade(p, x, y + h - 20, w, 20, '#25505a', 0, 0.45);
  for (let i = 0; i < 150; i++) {
    const [px, py] = [x + Math.floor(chance(i, 1) * w), y + 6 + Math.floor(chance(i, 2) ** 0.7 * (h - 8))];
    p.rect(px, py, 4 + Math.floor(chance(i, 3) * 11), 1, i % 3 ? '#b9dcd4' : '#2f5f66', 0.32);
  }
  for (const [px, py] of [[180, 172], [206, 178], [500, 176], [905, 174], [930, 179], [1000, 172]] as const) {
    for (const [dx, dy, r] of [[0, 0, 5], [9, 2, 4], [-7, 3, 4]] as const) {
      p.oval(px + dx, py + dy, r, 2, '#3f7a4a');
      p.oval(px + dx - 1, py + dy, r - 2, 1, '#6fa85a');
    }
    p.oval(px + 2, py - 2, 2, 1, '#f4a0c0');
    p.dot(px + 2, py - 3, '#ffe0ec');
  }
  for (const px of [300, 440, 900]) fade(lit, px, y + 6, 4, 34, '#ffb45a', 0.4, 0);
};

// --- The college of the fourteenth century ---

/** Weathered blocks, the warm side towards the lake. */
function masonry(p: Pix, x: number, y: number, w: number, h: number, seed: number): void {
  slabs(p, x, y, w, h, [STONE.base, STONE.light, STONE.dark], [15, 8], seed);
  for (let i = 0; i < w * h / 260; i++) {
    const [px, py] = [x + Math.floor(chance(i, seed) * (w - 8)), y + Math.floor(chance(i, seed, 2) * (h - 4))];
    p.oval(px + 3, py + 2, 4, 2, ['#8a8f6a', '#6d6152', '#cdb894'][i % 3], 0.35);
  }
}

function opening(s: Sheets, cx: number, base: number, w: number, h: number, through = false, lamp = true): void {
  const { day: p, lit } = s;
  for (const [i, half] of archRows(w + 5, h + 3).entries()) p.rect(cx - half, base - h - 3 + i, half * 2, 1, i % 4 ? STONE.light : STONE.base);
  for (const [i, half] of archRows(w, h).entries()) {
    const y = base - h + i;
    if (through) {
      p.clear(cx - half, y, half * 2, 1);
      if (y >= LAKE[1]) p.rect(cx - half, y, half * 2, 1, '#4a7f80', 0.6);
      p.rect(cx - half, y, Math.min(3, half), 1, STONE.deep);
    } else {
      p.rect(cx - half, y, half * 2, 1, STONE.deep);
      p.rect(cx - half, y, Math.min(3, half), 1, INK, 0.5);
      if (lamp) lit.rect(cx - half, y, half * 2, 1, '#ff9a4a', 0.12 + 0.4 * i / h);
    }
  }
}

const RUIN = { x: 588, w: 272, base: 178 } as const;

const ruin: Job = s => {
  const { day: p, lit } = s;
  const { x, w, base } = RUIN;
  masonry(p, x, 62, w, base - 62, 6);
  p.box(x - 4, 116, w + 8, 4, STONE.base, STONE.light, STONE.deep);
  p.box(x - 4, 58, w + 8, 5, STONE.base, STONE.light, STONE.deep);
  for (let i = 0; i < w; i += 10) if (chance(i, 4) > 0.25) p.box(x + i, 51, 7, 7, STONE.base, STONE.light, STONE.dark);
  for (let i = 0; i < 6; i++) opening(s, x + 24 + i * 45, 112, 26, 40, true);
  for (let i = 0; i < 6; i++) opening(s, x + 24 + i * 45, base, 30, 46, i === 2);
  for (let i = 0; i < 6; i++) fade(lit, x + 2 + i * 45, 120, 6, 56, '#ffb45a', 0.03, 0.3);
  // A corner that came down, and the fig tree that did it
  for (let i = 0; i < 34; i++) p.clear(x + w - 34 + i, 50, 1, Math.round(i * 0.9 + chance(i, 2) * 6));
  for (const [dx, dy, r] of [[-20, 12, 9], [-9, 20, 8], [-28, 18, 7]] as const) {
    p.oval(x + w + dx, 50 + dy, r, r - 2, '#4f7443');
    p.oval(x + w + dx - 2, 48 + dy, r - 3, r - 4, '#86a854');
  }
  for (let i = 0; i < 26; i++) p.dot(x + w - 16 + Math.sin(i / 3) * 2, 72 + i, '#5b4736');
};

/** The tower room on the corner, domed, where the headmaster could see everybody arriving late. */
const pavilion: Job = s => {
  const { day: p, lit } = s;
  const x = 566;
  masonry(p, x - 26, 100, 52, 80, 9);
  p.rect(x - 26, 100, 4, 80, STONE.light, 0.6);
  for (const dx of [-22, -8, 6, 18]) p.box(x + dx, 70, 5, 30, STONE.base, STONE.light, STONE.dark);
  p.box(x - 29, 64, 58, 7, STONE.base, STONE.light, STONE.deep);
  p.box(x - 29, 98, 58, 4, STONE.base, STONE.light, STONE.deep);
  p.oval(x, 58, 20, 16, STONE.base);
  p.oval(x - 5, 54, 11, 10, STONE.light);
  p.rect(x - 22, 62, 44, 3, STONE.dark);
  finial(p, x, 42, STONE.light, STONE.dark);
  opening(s, x, 178, 24, 44);
  fade(lit, x - 24, 66, 48, 34, '#ffb45a', 0.32, 0.1);
};

// --- The near bank ---

const bank: Job = ({ day: p, lit }) => {
  lawn(p, 0, 186, STAGE.w, 114, GRASS, 6);
  lawn(p, 0, 121, 120, 65, GRASS, 3);
  for (let i = 0; i < 920; i++) p.rect(120 + i, 184 + Math.round(Math.sin(i / 17) + chance(i, 3)), 1, 4, i % 3 ? '#8d7a55' : '#b39d70');
  p.rect(118, 118, 3, 68, '#8d7a55');
  for (let x = 0; x < STAGE.w; x += 1) {
    const mid = 236 + Math.round(Math.sin(x / 70) * 7);
    p.rect(x, mid - 13, 1, 26, '#c9b48c');
    p.rect(x, mid - 13, 1, 1, '#e4d2aa');
    p.rect(x, mid + 12, 1, 1, '#93805f');
  }
  p.specks(0, 226, STAGE.w, 22, ['#e4d2aa', '#a8946c', '#8d7a58'], 1500, 4, 0.6);
  slabs(p, 6, 158, 92, 40, ['#c9b59c', '#e6d6bc', '#937f6c'], [18, 10], 5);
  for (let i = 0; i < 60; i++) {
    const [x, y] = [Math.floor(chance(i, 21) * STAGE.w), 262 + Math.floor(chance(i, 22) * 34)];
    p.rect(x, y, 2, 2, ['#f4f0e4', '#f0cd46', '#e07a9a'][i % 3]);
  }
  for (const x of [286, 524, 890]) {
    lit.oval(x, 214, 40, 10, '#ffcf7a', 0.13);
    lit.oval(x, 214, 20, 5, '#ffe0a0', 0.15);
  }
};

/** Planks out over the water, flat enough to walk on. */
const pier: Job = ({ day: p }) => {
  for (const [y, reach] of [[166, 9], [184, 10]] as const) for (const x of [359, 397]) p.rect(x, y, 4, reach, '#4f3422');
  p.rect(361, 206, 38, 2, INK, 0.3);
  for (let i = 0; i < 9; i++) {
    p.box(361, 161 + i * 5, 38, 5, i % 2 ? '#a0785a' : '#946c4e', '#c99a72', '#5f402c');
    for (const x of [364, 395]) p.dot(x, 163 + i * 5, '#4f3422');
  }
  for (const x of [359, 397]) for (const y of [156, 176]) {
    p.rect(x, y, 4, 9, '#7a563c');
    p.rect(x, y, 1, 9, '#b98a62');
    p.rect(x, y, 4, 1, '#d8ac78');
    p.rect(x - 1, y + 4, 6, 2, '#e0d0a8');
  }
};

// --- What stands about ---

/** A wooden boat seen from the bank, with its name on the side. */
export const rowBoat = (color: string, light: string, name: string, cover = false): Piece => ({
  w: 52, h: 20, outline: true, shade: 0,
  draw: (p) => {
    for (let i = 0; i < 10; i++) p.rect(2 + Math.round(i * i * 0.09), 7 + i, 48 - Math.round(i * i * 0.18), 1, i > 7 ? '#3a2a26' : color);
    p.rect(2, 6, 48, 2, light);
    p.rect(8, 4, 36, 3, '#6b4a34');
    for (const x of [14, 28]) p.rect(x, 3, 8, 2, '#c99a6b');
    p.text(26 - name.length * 2, 10, name, '#fff6e0');
    if (cover) for (let i = 0; i < 40; i++) p.rect(6 + i, 1 + Math.round(Math.abs(Math.sin(i / 6)) * 2), 1, 6, i % 9 ? '#4f6a78' : '#7d9cab');
  },
});

const fence: Piece = {
  w: 60, h: 20, outline: true, shade: 0,
  draw: (p) => {
    for (const x of [2, 29, 56]) p.box(x, 1, 3, 18, '#8d6244', '#c99a6b', '#5f402c');
    for (const y of [5, 12]) p.box(0, y, 60, 2, '#a0785a', '#d0a47c', '#5f402c');
  },
};

const easel: Piece = {
  w: 26, h: 34, outline: true, shade: 18, solid: [[-9, -3, 18, 3]],
  draw: (p) => {
    p.line(13, 1, 3, 33, '#8d6244');
    p.line(13, 1, 23, 33, '#8d6244');
    p.line(14, 1, 14, 28, '#6b4a34');
    p.box(3, 7, 20, 15, '#fbf6e8', '#ffffff', '#b9a888');
    p.rect(4, 8, 18, 5, '#9fc8dc');
    p.rect(4, 13, 18, 4, '#6f9a6a');
    p.rect(4, 17, 18, 4, '#5f8f9a');
    p.rect(9, 11, 7, 4, '#c0a688');
    p.rect(2, 22, 22, 2, '#a0785a');
  },
};

/** Steps going down between bushes that somebody has been careful not to cut. */
const well: Piece = {
  w: 64, h: 42, shade: 0,
  draw: (p) => {
    p.box(6, 10, 52, 30, STONE.dark, STONE.light, STONE.deep);
    for (let i = 0; i < 6; i++) p.box(11 + i * 3, 14 + i * 4, 42 - i * 6, 4, [STONE.base, STONE.dark][i % 2], STONE.light, STONE.deep);
    p.rect(26, 34, 12, 5, '#1f3f44');
    p.rect(28, 35, 5, 1, '#8fd0d0');
    fade(p, 11, 24, 42, 16, INK, 0, 0.45);
  },
};

const chaat = pushCart({
  color: '#d8812f', sign: 'ROAST YAM', ink: '#7a2f1f', umbrella: ['#c8342c', '#f4e0b0'],
  load: (p) => {
    p.box(7, 30, 34, 6, '#5b5458', '#8f8a90', '#26242a');
    for (let i = 0; i < 6; i++) p.oval(11 + i * 5, 29 - i % 2, 3, 2, i % 2 ? '#a8522f' : '#c96a3a');
    p.rect(20, 32, 8, 2, '#ff8a2a');
  },
});

const pieces: PieceSet = {
  rack: cardRack,
  neem: trees.neem, dusty: trees.peepal, gold: trees.amaltas, grey: trees.eucalyptus, metro: metroStair('LAKE FORT'), lamp: oldLamp, bench: parkBench, bin, bush,
  fence, easel, well, potato: chaat, boatRed: rowBoat('#b03a34', '#e07a68', 'ONE HOUR'), boatGreen: rowBoat('#3f7a5a', '#7fb890', 'SLOWLY'), boatMeera: rowBoat('#2f5f8a', '#7fb0d8', 'MEERA', true),
};

const standing: readonly Standing[] = [
  { piece: 'rack', x: 192, y: 214 },
  { piece: 'metro', x: 52, y: 178 }, { piece: 'grey', x: 142, y: 208 }, { piece: 'dusty', x: 8, y: 262 },
  { piece: 'bench', x: 250, y: 212 }, { piece: 'bench', x: 470, y: 212 }, { piece: 'lamp', x: 286, y: 210 }, { piece: 'lamp', x: 524, y: 208 }, { piece: 'lamp', x: 890, y: 208 },
  { piece: 'easel', x: 700, y: 214 }, { piece: 'easel', x: 762, y: 220 }, { piece: 'potato', x: 610, y: 222 }, { piece: 'bench', x: 826, y: 212 },
  { piece: 'well', x: 982, y: 232 }, { piece: 'bush', x: 944, y: 226 }, { piece: 'bush', x: 1020, y: 224 }, { piece: 'bush', x: 958, y: 246 }, { piece: 'neem', x: 1018, y: 262 }, { piece: 'gold', x: 930, y: 200 },
  { piece: 'neem', x: 330, y: 298 }, { piece: 'dusty', x: 640, y: 298 }, { piece: 'bin', x: 500, y: 212 },
];

export const lakeFort: Backdrop = { far: [farBank], near: [water, ruin, pavilion, bank, pier], pieces, standing, water: { axis: 119, top: 121 } };
