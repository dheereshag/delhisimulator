import { chance } from '../gali/masonry.ts';
import type { Sheets } from '../gali/openings.ts';
import { bulbs, INK, label, shine, title, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import { trees } from '../landmarks/trees.ts';
import type { Pix } from '../pix.ts';
import { bin, metroStair, oldLamp, parkBench, cardRack } from './furniture.ts';
import { fade, GROUND, keeper, lightRoom, onlyOn, shelf, slabs, STAGE, treeLine, underWall, type Backdrop, type Job, type Standing } from './kit.ts';

const MUD = { base: '#b5714a', light: '#d6986a', dark: '#844c32' } as const;
const STRAW = ['#c9a45c', '#e8cc86', '#96753a', '#7a5c2e'] as const;

// --- Over the wall ---

const skyline: Job = ({ day: p, lit }) => {
  for (let i = 0; i < 40; i++) {
    const [x, w, h] = [i * 27 - 8, 16 + Math.floor(chance(i, 3) * 14), 34 + Math.floor(chance(i, 5) * 34)];
    p.rect(x, 130 - h, w, h, ['#b3a698', '#a3988e', '#c4b6a4'][i % 3]);
    p.rect(x, 130 - h, w, 1, '#e0d4c2');
    for (let y = 5; y < h - 4; y += 7) for (let k = 3; k < w - 3; k += 5) {
      p.rect(x + k, 130 - h + y, 2, 3, '#7d8288');
      if (chance(x + k, y) > 0.6) lit.rect(x + k, 130 - h + y, 2, 3, '#ffd98a', 0.9);
    }
  }
  fade(p, 0, 60, STAGE.w, 70, '#ecd8c0', 0, 0.4);
  treeLine(p, 0, 140, STAGE.w, 44, ['#6a8f56', '#97b767', '#476a45'], 12);
  onlyOn({ day: p, lit }, ['#7d8288']);
};

// --- Huts ---

/** Thatch: bundles in rows, longer at the edge, with a ridge somebody plaited. */
function thatch(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let j = 0; j < h; j++) {
    const inset = Math.round((h - j) * 0.55);
    for (let i = inset; i < w - inset; i++) {
      const strand = chance(i >> 1, j >> 3, x);
      p.dot(x + i, y + j, strand > 0.7 ? STRAW[1] : strand < 0.2 ? STRAW[2] : STRAW[0]);
    }
    if (j % 8 === 7) p.rect(x + inset, y + j, w - inset * 2, 1, STRAW[3], 0.7);
  }
  for (let i = 0; i < w; i += 2) p.rect(x + i, y + h, 1, 1 + Math.floor(chance(i, x) * 4), STRAW[i % 4 ? 0 : 2]);
  p.box(x + Math.round(h * 0.55) - 2, y - 2, w - Math.round(h * 1.1) + 4, 4, STRAW[1], '#fff0b8', STRAW[2]);
}

/** White figures on mud: a dance, a deer, a sun. Painted with rice and a stick, and never the same twice. */
function folkArt(p: Pix, x: number, y: number, w: number, seed: number): void {
  const white = '#f6ecd8';
  for (let i = 0; i < w; i += 5) p.line(x + i, y, x + i + 2, y + 3, white);
  p.rect(x, y + 4, w, 1, white);
  for (let i = 0; i * 13 + 10 < w; i++) {
    const [cx, cy] = [x + 6 + i * 13, y + 10];
    if ((i + seed) % 4 === 3) {
      p.oval(cx, cy + 4, 2, 2, white);
      for (const [dx, dy] of [[-5, 4], [5, 4], [0, -1], [0, 9], [-3, 1], [3, 1], [-3, 7], [3, 7]] as const) p.dot(cx + dx, cy + dy, white);
      continue;
    }
    p.rect(cx - 1, cy, 2, 2, white);
    for (const [j, half] of [2, 1, 0, 1, 2].entries()) p.rect(cx - half, cy + 3 + j, half * 2 + 1, 1, white);
    p.line(cx - 2, cy + 3, cx - 5, cy + (i % 2 ? 0 : 6), white);
    p.line(cx + 2, cy + 3, cx + 5, cy + (i % 2 ? 6 : 0), white);
    p.line(cx - 1, cy + 8, cx - 3, cy + 12, white);
    p.line(cx + 1, cy + 8, cx + 3, cy + 12, white);
  }
}

interface Hut { x: number; w: number; name: string; board: string; ink: string; inside: string; goods: (p: Pix, x: number, base: number, w: number) => void }

function hut(s: Sheets, { x, w, name, board, ink, inside, goods }: Hut): void {
  const { day: p, lit } = s;
  p.rect(x, 86, w, 66, MUD.base);
  p.specks(x, 86, w, 66, [MUD.light, MUD.dark], w * 4, x, 0.4);
  p.rect(x, 86, 3, 66, MUD.light);
  p.rect(x + w - 4, 86, 4, 66, MUD.dark);
  p.rect(x + 7, GROUND - 38, w - 14, 38, inside);
  goods(p, x + 7, GROUND, w - 14);
  p.rect(x + 7, GROUND - 38, w - 14, 6, INK, 0.4);
  lightRoom(s, x + 7, GROUND, w - 14, 36, inside, '#ffcf84', () => goods(lit, x + 7, GROUND, w - 14));
  for (const at of [x + 4, x + w - 7]) p.box(at, GROUND - 42, 3, 42, '#7a5236', '#a67a4e', '#4a301d');
  thatch(p, x - 7, 62, w + 14, 30);
  for (const q of [p, lit]) {
    q.box(Math.round(x + w / 2 - name.length * 2 - 4), 98, name.length * 4 + 7, 10, board, '#ffffff', INK);
    label(q, x + w / 2, 101, name, ink);
  }
}

const cloths = ['#c8342c', '#2f6a8a', '#e0a21f', '#8e1f5a', '#efe3c4', '#4f7a4a', '#e07a3a', '#5a4a8a'];

/** A kitchen from somewhere two days away by train. */
const kitchen = (shirt: string, pots: readonly string[], dish: string) => (p: Pix, x: number, base: number, w: number): void => {
  shelf(p, x + 2, base - 24, w - 4, ['#c9ced0', '#e8c060', '#b5673f', '#e4e9ea'], [5, 6]);
  keeper(p, x + Math.round(w * 0.4), base - 26, shirt, { cap: '#f1efe8' });
  p.box(x, base - 11, w, 11, '#8a5a3a', '#c98d5a', '#4a2c1c');
  for (const [i, c] of pots.entries()) {
    p.box(x + 4 + i * 15, base - 17, 12, 6, '#7d868c', '#d5dadb', '#4b5358');
    p.oval(x + 10 + i * 15, base - 17, 5, 1, c);
  }
  p.oval(x + w - 9, base - 13, 6, 2, '#5f8f3f');
  p.oval(x + w - 9, base - 14, 4, 1, dish);
};

const HUTS: readonly Hut[] = [
  { x: 118, w: 74, name: 'SHAWLS', board: '#5a2a5a', ink: '#ffe2f0', inside: '#3a2a34', goods: (p, x, base, w) => {
    for (let i = 0; i < 7; i++) {
      p.rect(x + 2 + i * 8, base - 34, 7, 20 + i % 3 * 2, cloths[(i * 3) % 8]);
      p.rect(x + 2 + i * 8, base - 22, 7, 1, '#fff0c8');
      p.rect(x + 2 + i * 8, base - 19, 7, 2, cloths[(i * 3 + 4) % 8]);
    }
    p.box(x, base - 10, w, 10, '#8a5a3a', '#c98d5a', '#4a2c1c');
    for (let i = 0; i < 6; i++) p.box(x + 3 + i * 9, base - 14, 8, 4, cloths[i], '#ffffff', INK);
  } },
  { x: 206, w: 70, name: 'CLAY', board: '#7a3a22', ink: '#ffdcb8', inside: '#4a3226', goods: (p, x, base, w) => {
    for (const y of [27, 14]) shelf(p, x + 2, base - y, w - 4, ['#c06a3f', '#a8522f', '#d88a5a', '#3f6f7a'], [6, 8]);
    for (const [dx, r] of [[9, 6], [24, 8], [43, 7]] as const) {
      p.oval(x + dx, base - r, r, r - 1, '#b5673f');
      p.oval(x + dx - 2, base - r - 2, r - 4, r - 4, '#d88a5a');
      p.rect(x + dx - 3, base - r * 2, 6, 2, '#8a4a2c');
    }
  } },
  { x: 290, w: 78, name: 'MOUNTAIN KITCHEN', board: '#2f5a6a', ink: '#e8f4f0', inside: '#33302f', goods: kitchen('#c9603f', ['#e8e0cc', '#c8342c', '#d8a13f'], '#f4ecd8') },
  { x: 382, w: 74, name: 'COCONUT COAST', board: '#2f7a4a', ink: '#fff6d0', inside: '#2f3a30', goods: kitchen('#f1efe8', ['#e8b04a', '#f4f0e4', '#7a9a3a'], '#ffffff') },
  { x: 612, w: 74, name: 'RIVER DELTA', board: '#a8342c', ink: '#ffe9b0', inside: '#3a2a2a', goods: kitchen('#d8a13f', ['#d86a2f', '#f0c84a', '#6b3a22'], '#f0c84a') },
  { x: 700, w: 78, name: 'DESERT TABLE', board: '#c9792a', ink: '#4a1f12', inside: '#40302a', goods: kitchen('#c2266a', ['#8a2f1f', '#e0a21f', '#d8c08a'], '#d8a860') },
  { x: 792, w: 74, name: 'PAINTED TOYS', board: '#e0a21f', ink: '#7a1f3a', inside: '#3a2f3a', goods: (p, x, base, w) => {
    for (const [j, y] of [28, 16, 4].entries()) {
      p.rect(x + 1, base - y, w - 2, 1, '#a67a4e');
      for (let i = 0; i < 6; i++) {
        const [cx, c] = [x + 6 + i * 10, cloths[(i * 2 + j * 3) % 8]];
        if ((i + j) % 3) {
          p.rect(cx - 2, base - y - 5, 5, 5, c);
          p.oval(cx, base - y - 7, 2, 1, '#f0d0a0');
          p.dot(cx, base - y - 3, '#fff0c8');
        } else {
          p.oval(cx, base - y - 3, 4, 2, c);
          p.rect(cx + 3, base - y - 7, 2, 4, c);
          for (const dx of [-3, 2]) p.rect(cx + dx, base - y - 1, 1, 1, INK);
        }
      }
    }
  } },
];

const huts: readonly Job[] = HUTS.map(each => s => hut(s, each));

/** The wall round it all, and the gate where they take thirty rupees for the whole country. */
const wall: Job = ({ day: p, lit }) => {
  p.rect(0, 112, STAGE.w, 40, MUD.base);
  p.specks(0, 112, STAGE.w, 40, [MUD.light, MUD.dark], 2600, 3, 0.4);
  p.box(0, 108, STAGE.w, 5, '#d8c09a', '#f4e4c4', MUD.dark);
  folkArt(p, 456, 124, 156, 2);
  folkArt(p, 872, 124, 168, 1);
  folkArt(p, 2, 124, 110, 3);
  fade(lit, 456, 114, 156, 36, '#ffb45a', 0.28, 0.06);
  fade(lit, 872, 114, 168, 36, '#ffb45a', 0.28, 0.06);
};

const TERRACOTTA = ['#c07a56', '#dc9c76', '#8f5238'] as const;

const ground: Job = ({ day: p, lit }) => {
  slabs(p, 0, GROUND, STAGE.w, 148, TERRACOTTA, [13, 13], 11);
  for (let a = 0; a < 900; a++) for (const [r, color] of [[62, '#f0dcb8'], [59, '#f0dcb8'], [52, '#7a3a2a']] as const) {
    p.dot(534 + Math.cos(a / 900 * Math.PI * 2) * r, 236 + Math.sin(a / 900 * Math.PI * 2) * r * 0.42, color, 0.8);
  }
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const [x, y] = [534 + Math.cos(a) * 44, 236 + Math.sin(a) * 18];
    p.oval(x, y, 3, 1, ['#e0a21f', '#c8342c', '#f4ecd8', '#e07a9a'][i % 4], 0.9);
  }
  underWall(p, 0, GROUND, STAGE.w);
  for (let i = 0; i < 90; i++) p.rect(Math.floor(chance(i, 1) * STAGE.w), 160 + Math.floor(chance(i, 2) * 136), 2, 1, ['#e0a21f', '#e8812f', '#8a9a4a'][i % 3], 0.75);
  for (const { x, w } of HUTS) fade(lit, x + 4, GROUND, w - 8, 24, '#ffcf84', 0.3, 0);
  lit.oval(534, 236, 74, 32, '#ffb45a', 0.12);
  lit.oval(534, 236, 50, 20, '#ffd090', 0.14);
};

// --- What stands about ---

const FLAGS = ['#e0457a', '#f0b02f', '#3f9a8a', '#e8702f', '#5a5ab0', '#f4ecd8'];

/** Paper flags from pole to pole. Every one of them was cut by somebody's aunt. */
const bunting: Piece = {
  w: 220, h: 34,
  draw: (p) => {
    wire(p, 0, 2, 219, 2, 18);
    for (const [i, [x, y]] of bulbs(0, 2, 219, 2, 18, 9).entries()) for (let j = 0; j < 8; j++) p.rect(x - 3 + (j >> 1), y + 1 + j, 7 - (j >> 1) * 2, 1, FLAGS[i % 6]);
  },
  lit: p => shine(p, bulbs(0, 2, 219, 2, 18, 18)),
};

const stage: Piece = {
  w: 132, h: 98, shade: 0, solid: [[-66, -28, 132, 22]], lamps: [{ x: 0, y: -58, scale: 1.3, tint: 0xffd090 }],
  draw: (p) => {
    for (const x of [8, 120]) p.box(x, 24, 5, 52, '#7a5236', '#b5845a', '#4a301d');
    p.rect(13, 30, 107, 44, '#6a2438');
    for (let i = 0; i < 107; i += 7) p.rect(13 + i, 30, 3, 44, '#8a3048');
    thatch(p, 0, 2, 132, 24);
    p.box(2, 70, 128, 9, '#c98d5a', '#f0c08a', '#7a4a2c');
    p.rect(2, 79, 128, 18, MUD.base);
    p.rect(2, 79, 128, 2, INK, 0.35);
    folkArt(p, 4, 82, 124, 0);
    title(p, 66, 36, 'DANCE', '#ffd98a', '#3a0f1c');
  },
  lit: (p) => {
    fade(p, 13, 30, 107, 44, '#ffb45a', 0.42, 0.12);
    title(p, 66, 36, 'DANCE', '#fff0c0', '#3a0f1c');
    for (let x = 12; x < 122; x += 9) p.oval(x, 70, 2, 1, '#fff3c8', 0.9);
  },
};

const wheel: Piece = {
  w: 34, h: 22, outline: true, shade: 32, solid: [[-14, -7, 28, 7]],
  draw: (p) => {
    p.oval(17, 14, 15, 6, '#5f5046');
    p.oval(17, 12, 15, 6, '#9a8a78');
    p.oval(17, 12, 12, 4, '#7d6e60');
    p.rect(13, 4, 8, 8, '#b5673f');
    p.rect(13, 4, 2, 8, '#d88a5a');
    p.oval(17, 4, 5, 1, '#d88a5a');
    p.oval(17, 4, 3, 1, '#6a3420');
  },
};

const loom: Piece = {
  w: 42, h: 36, outline: true, shade: 38, solid: [[-18, -8, 36, 8]],
  draw: (p) => {
    for (const x of [3, 36]) p.box(x, 1, 3, 34, '#7a5236', '#b5845a', '#4a301d');
    for (const y of [2, 26]) p.box(3, y, 36, 3, '#8d6244', '#c99a6b', '#4a301d');
    for (let i = 0; i < 28; i++) p.rect(7 + i, 5, 1, 21, i % 2 ? '#f4ecd8' : '#d8ccb0');
    for (const [j, c] of cloths.slice(0, 5).entries()) p.rect(7, 14 + j * 2, 28, 2, c);
  },
};

/** A box with a curtain. Two kings, a camel and a disagreement. */
const puppets: Piece = {
  w: 48, h: 58, outline: true, shade: 44, solid: [[-22, -9, 44, 9]], lamps: [{ x: 0, y: -30, scale: 0.45, tint: 0xffc890 }],
  draw: (p) => {
    p.box(2, 4, 44, 52, '#8e1f3a', '#e0607a', '#4a0f20');
    for (let i = 0; i < 44; i += 6) p.rect(2 + i, 4, 3, 52, '#c8343f');
    p.box(6, 15, 36, 25, '#241a24', '#e8c060', '#8a5a2f');
    for (const [x, c, h] of [[13, '#e0a21f', '#c8342c'], [27, '#3f9a8a', '#8e1f5a']] as const) {
      p.rect(x + 2, 15, 1, 7, '#d8d0c0');
      p.rect(x, 22, 6, 4, '#c98b62');
      p.rect(x, 20, 6, 3, h);
      for (let j = 0; j < 11; j++) p.rect(x - 1 - (j >> 2), 26 + j, 8 + (j >> 2) * 2, 1, j % 3 ? c : '#fff0c8');
      p.dot(x + 1, 24, INK);
      p.dot(x + 4, 24, INK);
    }
    label(p, 24, 7, 'TWO KINGS', '#ffe2a0');
    for (let i = 0; i < 44; i += 4) p.rect(2 + i, 2, 3, 3, i % 8 ? '#e8c060' : '#fff0c8');
    label(p, 24, 46, 'FROM 4', '#ffe2a0');
  },
};

const gate: Piece = {
  w: 60, h: 74, outline: true, shade: 0, solid: [[-28, -10, 9, 10], [19, -10, 9, 10]],
  draw: (p) => {
    for (const x of [2, 49]) {
      p.box(x, 18, 9, 55, MUD.base, MUD.light, MUD.dark);
      for (let y = 24; y < 68; y += 9) p.rect(x + 1, y, 7, 2, '#f6ecd8');
    }
    p.box(0, 4, 60, 15, '#c8342c', '#f08a6a', '#6a1a14');
    label(p, 30, 7, 'CRAFT MARKET', '#fff0c8');
    label(p, 30, 13, 'ENTRY 30', '#ffd36a');
    for (let i = 0; i < 60; i += 5) p.rect(i, 1, 4, 3, FLAGS[(i / 5) % 6]);
  },
  lit: (p) => {
    p.box(0, 4, 60, 15, '#d8443a', '#ff9a7a', '#6a1a14');
    label(p, 30, 7, 'CRAFT MARKET', '#fff6dc');
    label(p, 30, 13, 'ENTRY 30', '#ffe08a');
  },
};

const mat: Piece = {
  w: 46, h: 22, outline: true, shade: 0,
  draw: (p) => {
    p.box(2, 3, 42, 18, '#a8342c', '#e07a5a', '#5f1a14');
    p.rect(5, 6, 36, 12, '#e0a21f');
    p.rect(8, 8, 30, 8, '#2f5a72');
    for (let i = 0; i < 5; i++) p.oval(12 + i * 6, 12, 1, 1, '#fff0c8');
  },
};

const pieces: PieceSet = {
  rack: cardRack,
  banyan: trees.banyan, neem: trees.neem, palm: trees.palm, metro: metroStair('CRAFT MARKET'), lamp: oldLamp, bench: parkBench, bin,
  gate, stage, wheel, loom, puppets, mat, bunting,
};

const standing: readonly Standing[] = [
  { piece: 'rack', x: 206, y: 206 },
  { piece: 'metro', x: 50, y: 178 }, { piece: 'gate', x: 110, y: 226 }, { piece: 'stage', x: 534, y: 184 }, { piece: 'wheel', x: 250, y: 190 }, { piece: 'loom', x: 168, y: 172 },
  { piece: 'puppets', x: 912, y: 182 }, { piece: 'mat', x: 912, y: 212 }, { piece: 'banyan', x: 996, y: 262 }, { piece: 'bench', x: 420, y: 204 }, { piece: 'bench', x: 650, y: 204 },
  { piece: 'lamp', x: 340, y: 200 }, { piece: 'lamp', x: 742, y: 200 }, { piece: 'bin', x: 690, y: 202 }, { piece: 'neem', x: 330, y: 298 }, { piece: 'palm', x: 764, y: 298 }, { piece: 'bench', x: 848, y: 268 },
];

export const craftMarket: Backdrop = { far: [skyline], near: [wall, ...huts, ground], pieces, standing };
