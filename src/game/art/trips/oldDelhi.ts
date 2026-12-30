import { bare, chance, damp, drips, meters, pipe, plastered, slab, stain, WASH, type Wash } from '../gali/masonry.ts';
import { door, hangings, PAINTS, poster, type Sheets } from '../gali/openings.ts';
import { archRows, bricks, bulbs, finial, INK, label, shine, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { metroStair, cardRack } from './furniture.ts';
import { arch, fade, GROUND, keeper, shelf, shopFront, signBoard, slabs, STAGE, tinyFolk, treeLine, underWall, type Backdrop, type Frame, type Job, type Standing } from './kit.ts';

const RED: Frame = { stone: '#a8553f', light: '#cf7c5c', dark: '#6d3226' };
const HAZE = ['#a8968a', '#bdaa9a', '#8f7f78'] as const;

// --- Far away ---

/** A dome striped in black and white, like everything the emperor paid for by the metre. */
function dome(p: Pix, cx: number, base: number, r: number): void {
  for (let i = 0; i < r * 1.5; i++) {
    const t = i / (r * 1.5);
    const half = Math.round(r * (t < 0.7 ? Math.sqrt(1 - (1 - t / 0.7) ** 2) : 1 - (t - 0.7) * 0.6));
    for (let x = -half; x <= half; x++) {
      const stripe = Math.abs(Math.round(x / Math.max(1, half) * 5)) % 2;
      p.dot(cx + x, base - Math.round(r * 1.5) + i, stripe ? '#8f8a90' : x < 0 ? '#ddd3c6' : '#c4b8ae');
    }
  }
  p.rect(cx - Math.round(r * 0.7), base, Math.round(r * 1.4), 4, '#b98a74');
  finial(p, cx, base - Math.round(r * 1.5), '#e8c878', '#a88a4a');
}

function minaret(p: Pix, x: number, base: number, h: number): void {
  for (let i = 0; i < h; i++) p.rect(x - 3, base - i, 7, 1, Math.floor(i / 5) % 2 ? '#c9b8a8' : '#b06a54');
  p.rect(x + 2, base - h, 2, h, INK, 0.18);
  for (const at of [0.42, 0.78, 1]) p.box(x - 5, base - Math.round(h * at), 11, 3, '#d8c8b4', '#efe3d0', '#8f7466');
  p.rect(x - 3, base - h - 8, 1, 8, '#b98a74');
  p.rect(x + 3, base - h - 8, 1, 8, '#b98a74');
  p.oval(x, base - h - 10, 4, 4, '#ddd3c6');
  finial(p, x, base - h - 13, '#e8c878', '#a88a4a');
}

const mosque: Job = ({ day: p, lit }) => {
  const [x, base] = [512, 138];
  p.rect(x - 62, base - 24, 124, 40, '#a85e4a');
  p.rect(x - 62, base - 24, 124, 2, '#d08a70');
  for (let i = -5; i <= 5; i++) {
    const [w, h] = i ? [7, 14] : [18, 34];
    if (!i) p.rect(x - 13, base - 44, 26, 60, '#b06a54');
    for (let j = 0; j < h; j++) p.rect(x + i * 11 - Math.min(w, j + 1) / 2, base + 14 - h + j, Math.min(w, j + 1), 1, '#5f3630');
    lit.rect(x + i * 11 - w / 2 + 1, base + 6 - (i ? 0 : 8), w - 2, i ? 7 : 16, '#ffb65a', 0.5);
  }
  dome(p, x - 36, base - 24, 12);
  dome(p, x + 36, base - 24, 12);
  dome(p, x, base - 42, 16);
  minaret(p, x - 72, base + 10, 78);
  minaret(p, x + 72, base + 10, 78);
  for (const dx of [-72, 72]) for (const dy of [34, 62, 78]) shine(lit, [[x + dx, base + 8 - dy]], ['#ffce5a']);
};

/** The red wall behind which the emperors kept the shade. */
const fort: Job = ({ day: p, lit }) => {
  const [x, base] = [690, 146];
  bricks(p, x, base - 32, 350, 34, '#a14e3c', '#833c30', '#bb6950');
  p.rect(x, base - 32, 350, 2, '#cf8468');
  for (let i = 0; i < 350; i += 9) p.oval(x + i + 3, base - 34, 3, 3, '#a8553f');
  fade(p, x, base - 30, 350, 32, INK, 0, 0.3);
  for (const cx of [x + 86, x + 146]) {
    p.rect(cx - 14, base - 58, 28, 60, '#ad5743');
    p.rect(cx - 14, base - 58, 6, 60, '#cc7a5e');
    p.rect(cx + 9, base - 58, 5, 60, '#7d392d');
    for (const y of [50, 34, 18]) p.rect(cx - 14, base - y, 28, 1, '#e0a184');
    p.box(cx - 16, base - 62, 32, 4, '#c26f56', '#e6a88c', '#7d392d');
    for (const dx of [-11, 0, 11]) p.rect(cx + dx - 1, base - 72, 2, 10, '#c9a88e');
    p.oval(cx, base - 75, 12, 5, '#e6d6c0');
    p.oval(cx - 3, base - 77, 6, 2, '#fbf1df');
    finial(p, cx, base - 79, '#e8c878', '#a88a4a');
    lit.rect(cx - 14, base - 30, 28, 30, '#ff8a4a', 0.28);
    lit.rect(cx - 14, base - 58, 28, 28, '#ff8a4a', 0.12);
  }
  p.rect(x + 100, base - 44, 32, 46, '#96463a');
  for (let i = 0; i < 26; i++) p.rect(x + 116 - Math.min(9, i + 1), base - 26 + i, Math.min(9, i + 1) * 2, 1, '#4a2520');
  lit.rect(x + 108, base - 16, 16, 16, '#ffb65a', 0.6);
  p.rect(x + 116, base - 82, 1, 38, '#d8d0c4');
  for (const [i, color] of ['#e8812f', '#f4f0e4', '#3f8f4a'].entries()) p.rect(x + 117, base - 82 + i * 3, 17, 3, color);
};

const town: Job = ({ day: p, lit }) => {
  for (let i = 0; i < 90; i++) {
    const w = 10 + Math.floor(chance(i, 2) * 18);
    const h = 18 + Math.floor(chance(i, 3) * 26);
    const x = i * 12 - 10;
    p.rect(x, 150 - h, w, h + 26, HAZE[i % 3]);
    p.rect(x, 150 - h, w, 1, '#d8c8b6');
    p.rect(x + w - 2, 150 - h, 2, h, INK, 0.12);
    if (i % 3 === 0) p.box(x + 3, 145 - h, 6, 5, '#5f5a62', '#8a8590', '#3f3a42');
    for (let k = 0; k < 3; k++) {
      const [wx, wy] = [x + 2 + Math.floor(chance(i, k) * (w - 5)), 154 - h + k * 7];
      p.rect(wx, wy, 2, 3, '#6d5f60');
      if (chance(i, k, 9) > 0.4) lit.rect(wx, wy, 2, 3, '#ffcf7a', 0.9);
    }
  }
  treeLine(p, 0, 156, 120, 16, ['#6f8358', '#96a56c', '#4d6248'], 3);
};

// --- The street ---

interface House { x: number; w: number; top: number; wash: Wash; seed: number; frame: Frame }

const HOUSES: readonly House[] = [
  { x: 112, w: 122, top: 14, wash: WASH.rose, seed: 3, frame: { stone: '#d8b8a0', light: '#f2ddc4', dark: '#8a5a50' } },
  { x: 254, w: 158, top: -4, wash: WASH.ochre, seed: 8, frame: { stone: '#e2cf9c', light: '#fbeec4', dark: '#8a6a3a' } },
  { x: 474, w: 128, top: 26, wash: WASH.sea, seed: 5, frame: { stone: '#c4d8c8', light: '#e6f2e4', dark: '#42706c' } },
];

/** A floor of arched shutters over a carved balcony that has outlived three building codes. */
function storey(s: Sheets, { x, w, wash, seed, frame }: House, y: number, h: number): void {
  const { day: p } = s;
  slab(p, x - 2, y + h, w + 4, wash);
  const bays = Math.floor(w / 27);
  const gap = w / bays;
  for (let i = 0; i < bays; i++) {
    const cx = Math.round(x + gap * (i + 0.5));
    const lamp = chance(seed + i, y) > 0.35 ? ['#ffcb72', '#ffd98a', '#ffb65a'][i % 3] : undefined;
    arch(s, cx, y + h - 5, 11, h - 13, frame, chance(i, y, seed) > 0.5 ? '#2b2830' : wash.dark, lamp);
    if (chance(i, y, seed + 1) > 0.45) for (const side of [-1, 1]) {
      p.rect(cx + side * 9 - 2, y + 11, 4, h - 17, PAINTS.green.leaf);
      for (let j = 0; j < h - 19; j += 2) p.rect(cx + side * 9 - 2, y + 12 + j, 4, 1, PAINTS.green.dark);
    }
    p.rect(Math.round(x + gap * i), y, 3, h, frame.stone);
    p.rect(Math.round(x + gap * i), y, 1, h, frame.light);
    p.rect(Math.round(x + gap * i) + 2, y, 1, h, frame.dark, 0.7);
  }
  if (seed % 2) balconyRail(p, x + 8, y + h - 9, w - 16, seed);
}

function balconyRail(p: Pix, x: number, y: number, w: number, seed: number): void {
  p.rect(x, y, w, 1, '#8c6a4c');
  for (let i = 0; i < w; i += 4) {
    p.rect(x + i, y + 1, 1, 8, '#4a3428');
    p.oval(x + i + 2, y + 5, 1, 1, '#6d4c36');
  }
  hangings(p, x + 14, y, w - 40, seed);
  p.rect(x, y + 9, w, 2, '#a07c58');
  fade(p, x, y + 11, w, 5, INK, 0.35, 0);
  for (let i = 4; i < w; i += 22) p.line(x + i, y + 16, x + i + 4, y + 11, '#6d4c36');
}

function house(s: Sheets, each: House): void {
  const { x, w, top, wash, seed, frame } = each;
  const { day: p } = s;
  plastered(p, x, top, w, GROUND - top, wash, seed);
  const floors = Math.round((104 - top) / 36);
  const tall = (100 - top) / floors;
  for (let i = 0; i < floors; i++) storey(s, each, Math.round(top + 4 + i * tall), Math.round(tall) - 3);
  p.box(x - 3, top, w + 6, 4, frame.stone, frame.light, frame.dark);
  for (let i = 0; i < w; i += 6) p.rect(x + i, top - 5, 4, 5, frame.stone);
  stain(p, x + w - 24, 58, 11, 17, '#3f4a40', 0.16, seed);
  bare(p, x + 20, 88, 8, 5, wash, seed);
  drips(p, x, top + 4, w, seed);
  damp(p, x, GROUND, w, 12, seed);
  pipe(p, x + w - 7, top, GROUND, '#5b5750');
}

const houses: readonly Job[] = HOUSES.map(each => s => house(s, each));

// --- What they sell ---

const cards: Job = s => shopFront(s, {
  x: 116, w: 54, base: GROUND, sign: 'WEDDING CARDS', board: '#8e1f3a', ink: '#ffe27a', cloth: ['#c8342c', '#fff0c8'],
  goods: (p, x, base, w) => {
    for (const [i, y] of [22, 14].entries()) shelf(p, x + 1, base - y, w - 2, ['#c8342c', '#d8a13f', '#8e1f5a', '#efe3c4', '#e07a3a'], [5 + i, 7]);
    keeper(p, x + 34, base - 27, '#efe3c4', { cap: '#d8d0c0' });
    p.box(x, base - 11, w, 11, '#7a4a32', '#b57c54', '#3f261a');
    for (let i = 3; i < w - 6; i += 8) p.box(x + i, base - 9, 6, 7, ['#d8a13f', '#c8342c', '#f1dcc0'][i % 3], '#fff0c8', '#7a2f2a');
  },
});

/** The alcove where Naseem has had his desk since the emergency of a wet spring. */
const letters: Job = s => {
  const { day: p } = s;
  p.rect(184, 106, 48, 46, '#7d4b44');
  arch(s, 208, GROUND, 38, 38, { stone: '#d8b8a0', light: '#f2ddc4', dark: '#8a5a50' }, '#3a2a2c', '#ffb65a');
  for (const [x, y, c] of [[194, 128, '#efe3c4'], [202, 124, '#e0cf9a'], [211, 127, '#d8c8b0'], [219, 124, '#efe3c4']] as const) poster(p, x - 2, y, c);
  signBoard(s, 180, 100, 56, 'LETTERS', '#2f5a6a', '#ffeec4');
};

/** Three griddles, five generations, one recipe that is written on the wall and still nobody gets it right. */
const bread: Job = s => {
  shopFront(s, {
    x: 258, w: 82, base: GROUND, h: 38, sign: 'STUFFED BREAD LANE', board: '#c8342c', ink: '#ffe27a', cloth: ['#e58c2f', '#fff0c8'], inside: '#4a2f26',
    goods: (q, x, base, w) => {
      for (let i = 0; i < 4; i++) q.box(x + 4 + i * 12, base - 32, 9, 8, ['#d8c8a8', '#c8b48c'][i % 2], '#fbf1df', '#7d6344');
      shelf(q, x + 52, base - 20, 26, ['#c9ced0', '#e4e9ea', '#a9b0b4'], [4, 6]);
      keeper(q, x + 12, base - 27, '#efe3c4', { cap: '#f1efe8' });
      keeper(q, x + 34, base - 26, '#c9603f');
      q.box(x, base - 12, w, 12, '#8a4a34', '#d08255', '#4a241a');
      for (const dx of [4, 25, 46]) {
        q.oval(x + dx + 8, base - 13, 9, 3, '#17191d');
        q.oval(x + dx + 8, base - 14, 6, 2, '#e0a044');
        q.rect(x + dx + 4, base - 15, 4, 1, '#ffd98a');
        q.rect(x + dx + 3, base - 6, 10, 5, '#2b1a16');
        q.rect(x + dx + 5, base - 4, 6, 2, '#ff8a2a');
      }
      for (let i = 0; i < 5; i++) q.oval(x + 70, base - 14 - i * 2, 7, 1, i % 2 ? '#e9b04e' : '#c98d3a');
    },
  });
  for (const x of [265, 286, 307]) s.lit.rect(x, GROUND - 5, 8, 3, '#ff9a3a', 0.9);
};

const syrup: Job = s => shopFront(s, {
  x: 350, w: 56, base: GROUND, sign: 'SYRUP SPIRALS', board: '#e58c2f', ink: '#5a1f1b', cloth: ['#c2266a', '#fff0c8'],
  goods: (p, x, base, w) => {
    keeper(p, x + 9, base - 27, '#f1efe8', { cap: '#e8e2d0', skin: '#96623e' });
    shelf(p, x + 28, base - 22, 24, ['#f08a1f', '#e8b04a', '#fff0c8'], [5, 5]);
    p.box(x, base - 12, w, 12, '#a85a3e', '#e08a68', '#5a2a1c');
    p.oval(x + 18, base - 13, 14, 3, '#17191d');
    p.oval(x + 18, base - 14, 11, 2, '#c8842a');
    for (const dx of [11, 18, 25]) p.oval(x + dx, base - 14, 2, 1, '#ff9a2a');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) p.oval(x + 38 + i * 4 + r * 2, base - 14 - r * 3, 2, 1, r % 2 ? '#ffb84a' : '#f08a1f');
    p.box(x + 4, base - 8, w - 8, 6, '#ffe2a0', '#ffffff', '#c98d4a');
    label(p, x + w / 2, base - 8, 'SINCE 1884', '#8e1f1b');
  },
});

/** A cut between two houses, with an old blue door that is somebody's whole inheritance. */
const cut: Job = s => {
  const { day: p, lit } = s;
  p.rect(412, 30, 62, 122, '#5a4038');
  bricks(p, 412, 34, 62, 118, '#7d4a3a', '#5f362b', '#96604a');
  fade(p, 412, 34, 62, 118, INK, 0.34, 0.1);
  for (const [y, w] of [[40, 62], [47, 62]] as const) p.rect(412, y, w, 1, '#2a2326');
  arch(s, 443, GROUND, 28, 46, { stone: '#c9a878', light: '#ecd0a0', dark: '#5f4028' }, '#2f5a72');
  p.rect(442, 113, 1, 39, INK, 0.8);
  for (const x of [432, 446]) for (const y of [118, 130, 141]) {
    p.box(x, y, 8, 8, '#3f7490', '#7fb0c8', '#1f3f54');
    p.dot(x + 4, y + 4, '#d8b35e');
  }
  lit.rect(440, 116, 5, 34, '#ffc873', 0.14);
  p.oval(424, 60, 9, 6, '#4f7443');
  p.oval(421, 57, 6, 4, '#7c9a4e');
  p.rect(460, 88, 9, 12, '#e0cf9a');
  p.text(461, 90, 'NO', '#7a2f2a');
};

const fabric: Job = s => shopFront(s, {
  x: 478, w: 56, base: GROUND, sign: 'TURBANS, LACE', board: '#2f6a5a', ink: '#ffe9b8', cloth: ['#3f7058', '#f0e2b8'], inside: '#2f2a34',
  goods: (p, x, base, w) => {
    const bolts = ['#c8342c', '#d8a13f', '#8e1f5a', '#3f7d96', '#efe3c4', '#e07a9a', '#4f8a5a', '#e8812f'];
    for (let i = 0; i < w - 4; i += 5) {
      p.rect(x + 2 + i, base - 32, 4, 17 + (i % 3) * 2, bolts[(i / 5) % bolts.length]);
      p.rect(x + 2 + i, base - 32, 1, 17, '#ffffff', 0.25);
    }
    keeper(p, x + 24, base - 25, '#efe3c4', { cap: '#d8812f' });
    p.box(x, base - 10, w, 10, '#6b4a34', '#a67a4e', '#3a261a');
    for (let i = 0; i < 6; i++) p.oval(x + 6 + i * 9, base - 12, 4, 2, bolts[i]);
  },
});

const brass: Job = s => shopFront(s, {
  x: 544, w: 52, base: GROUND, sign: 'OLD BRASS', board: '#5a3a22', ink: '#ffd36a', cloth: ['#8a5a2f', '#f0d8a0'], inside: '#2f2420', lamp: '#ffd36a',
  goods: (p, x, base, w) => {
    for (const y of [23, 13]) shelf(p, x + 2, base - y, w - 4, ['#d8a13f', '#b9803a', '#e8c060', '#a8652f'], [4, 6]);
    for (const [dx, y] of [[8, 29], [22, 31], [40, 29]] as const) {
      p.line(x + dx, base - 34, x + dx, base - y - 2, '#8a5a2f');
      p.oval(x + dx, base - y, 3, 2, '#e8c060');
      p.dot(x + dx - 1, base - y - 1, '#fff6d0');
    }
    keeper(p, x + 28, base - 21, '#6a5aa8');
    p.oval(x + 9, base - 5, 7, 5, '#c98d3a');
    p.oval(x + 8, base - 7, 4, 2, '#ffe09a');
    p.oval(x + 41, base - 4, 6, 4, '#a8652f');
  },
});

const HEAPS = ['#c8342c', '#e0a21f', '#8a4a1f', '#d86a2f', '#6b7a34', '#b98a5a', '#7a2f22'];

/** Sacks with their collars rolled down, each heap brushed to a point. */
function sacks(p: Pix, x: number, base: number, count: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    const cx = x + i * 13 + 6;
    const color = HEAPS[(i + seed) % HEAPS.length];
    p.box(cx - 6, base - 9, 12, 9, '#b59a6c', '#dcc494', '#7d6844');
    for (let r = 0; r < 6; r++) p.rect(cx - r, base - 15 + r, r * 2 + 1, 1, color);
    p.line(cx - 1, base - 14, cx - 4, base - 10, '#ffffff', 0.3);
  }
}

/** Asia's largest spice market, and the reason the whole street speaks through its nose. */
const spice: Job = s => {
  const { day: p, lit } = s;
  bricks(p, 684, 20, 214, 132, '#a3604a', '#7f4536', '#c07d62');
  stain(p, 730, 70, 20, 22, '#4a3a34', 0.14);
  p.box(680, 16, 222, 5, '#d8b8a0', '#f2ddc4', '#8a5a50');
  for (let i = 0; i < 214; i += 8) p.oval(688 + i, 13, 3, 4, '#c98a70');
  for (const x of [708, 746, 836, 874]) {
    arch(s, x, 92, 15, 34, RED, '#33282c', x % 4 ? '#ffb65a' : undefined);
    p.box(x - 12, 93, 24, 3, '#d8b8a0', '#f2ddc4', '#7d4539');
  }
  p.rect(764, 10, 54, 142, '#b26c54');
  p.rect(764, 10, 3, 142, '#dba088');
  p.rect(815, 10, 3, 142, '#7a4034');
  arch(s, 791, GROUND, 38, 82, { stone: '#e0c4a8', light: '#fbeacb', dark: '#7d4539' }, '#30242a', '#ff9a4a');
  for (let i = 0; i < 9; i++) p.box(774 + i, 148 - i * 4, 34 - i * 2, 4, '#9a7a68', '#cbb09a', '#5f463c');
  lit.rect(776, 114, 30, 36, '#ffb65a', 0.25);
  signBoard(s, 763, 54, 56, 'SPICE MARKET', '#7a1f1b', '#ffd36a');
  for (const [x, name] of [[688, 'CHILLIES'], [824, 'CLOVES']] as const) shopFront(s, {
    x, w: 70, base: GROUND, h: 36, sign: name, board: '#e0a21f', ink: '#5a1f1b', cloth: ['#7a3540', '#f0d8a0'],
    goods: (q, left, base, w) => {
      shelf(q, left + 2, base - 24, w - 4, ['#c8342c', '#e0a21f', '#d8c8a0', '#8a4a1f'], [6, 7]);
      keeper(q, left + (x % 3 ? 12 : 48), base - 29, x % 3 ? '#7a8a9a' : '#d8a13f');
      sacks(q, left - 1, base, 5, x);
    },
  });
};

const gaps: Job = s => {
  const { day: p } = s;
  // The alley beside the letter-writer: one person wide, two if they are fond of each other.
  p.rect(234, 0, 20, 152, '#3a2c30');
  fade(p, 234, 20, 20, 132, '#c98a5a', 0, 0.35);
  p.rect(238, 60, 12, 92, '#6d5148', 0.6);
  p.rect(241, 96, 6, 56, '#d8a878', 0.5);
  s.lit.rect(238, 100, 12, 50, '#ffb65a', 0.35);
  for (const y of [36, 58, 74]) p.line(234, y, 254, y + 3, '#1d1719');
  hangings(p, 236, 60, 17, 7);
  door(s, 177, GROUND, PAINTS.maroon, false, 12, 30);
  // Low walls where the street opens on the mosque and on the fort
  for (const [x, w] of [[0, 112], [602, 82], [898, 142]] as const) {
    p.box(x, 134, w, 18, '#b0705a', '#dba088', '#6d3c30');
    for (let i = 4; i < w - 4; i += 12) p.rect(x + i, 139, 7, 8, '#7a4538');
  }
  meters(p, 398, 110, 2);
};

const wires: Job = ({ day: p }) => {
  for (const [x1, y1, x2, y2, sag] of [
    [0, 84, 112, 66, 10], [0, 90, 112, 70, 14], [112, 40, 254, 52, 9], [112, 44, 254, 58, 12], [234, 30, 412, 60, 7], [254, 64, 474, 58, 10],
    [412, 50, 602, 66, 12], [412, 54, 684, 60, 16], [474, 70, 684, 48, 9], [602, 62, 764, 42, 10], [684, 56, 900, 62, 12], [900, 58, 1040, 80, 12],
    [900, 62, 1040, 88, 16], [602, 58, 764, 74, 20],
  ] as const) wire(p, x1, y1, x2, y2, sag, '#2a2326');
  for (const x of [252, 472, 680]) {
    p.rect(x, 40, 3, 112, '#4b4340');
    p.rect(x, 40, 1, 112, '#7d736c');
    for (let i = 0; i < 22; i++) p.line(x - 6 + chance(i, x) * 15, 52 + chance(i, x, 2) * 16, x - 6 + chance(i, x, 3) * 15, 52 + chance(i, x, 4) * 16, '#1d1719');
    p.box(x - 5, 72, 12, 9, '#7d868c', '#b9c0c4', '#4b5358');
  }
};

const STONE = ['#b59a80', '#d2b99c', '#8b715e'] as const;

const ground: Job = ({ day: p, lit }) => {
  slabs(p, 0, GROUND, STAGE.w, 58, STONE, [22, 11], 2);
  p.rect(0, 210, STAGE.w, 3, '#d8c4a8');
  p.rect(0, 213, STAGE.w, 2, '#6d5a4e');
  slabs(p, 0, 215, STAGE.w, 60, ['#8f7b6e', '#ab9686', '#6b5a52'], [14, 8], 5);
  p.rect(0, 275, STAGE.w, 2, '#d8c4a8');
  slabs(p, 0, 277, STAGE.w, 23, STONE, [22, 11], 9);
  underWall(p, 112, GROUND, 490);
  underWall(p, 684, GROUND, 214);
  underWall(p, 0, GROUND, 112);
  underWall(p, 602, GROUND, 82);
  underWall(p, 898, GROUND, 142);
  p.specks(684, 153, 214, 20, ['#c8342c', '#e0a21f', '#d86a2f'], 90, 4, 0.8);
  for (const x of [150, 420, 760, 960]) {
    p.oval(x, 246, 15, 3, '#5f4e48', 0.5);
    p.oval(x + 3, 247, 9, 2, '#8fa0a8', 0.5);
  }
  for (const [x, w, color] of [[116, 54, '#ffc873'], [258, 82, '#ffb050'], [350, 56, '#ffc873'], [478, 56, '#ffd98a'], [544, 52, '#ffd36a'], [688, 70, '#ffc873'], [764, 54, '#ff9a4a'], [824, 70, '#ffc873']] as const) fade(lit, x, GROUND, w, 26, color, 0.3, 0);
};

// --- What stands about ---

const desk: Piece = {
  w: 34, h: 24, outline: true, shade: 32, solid: [[-15, -8, 30, 8]], lamps: [{ x: -10, y: -18, scale: 0.32, tint: 0xffd9a0 }],
  draw: (p) => {
    p.box(1, 10, 32, 5, '#8d6244', '#c99a6b', '#4f3422');
    for (const x of [2, 29]) p.rect(x, 15, 3, 8, '#5f402c');
    p.rect(6, 15, 22, 5, '#6d4a33');
    p.box(13, 4, 12, 7, '#2f3a42', '#6d7c88', '#171c22');
    p.rect(15, 2, 8, 3, '#fbf4e0');
    p.rect(14, 8, 10, 2, '#b9c0c4');
    p.rect(27, 7, 5, 3, '#efe3c4');
    p.rect(3, 5, 1, 5, '#d8a13f');
    p.oval(4, 4, 3, 1, '#e8c060');
    p.rect(8, 8, 3, 2, '#2f5a72');
  },
};

/** A cycle rickshaw at rest: red hood, brass flowers and a seat that has heard everything. */
export function rickshawBody(p: Pix, ox: number, oy: number, turn = 0): void {
  const wheel = (cx: number, cy: number, r: number): void => {
    for (let a = 0; a < 40; a++) p.dot(ox + cx + Math.cos(a / 40 * Math.PI * 2) * r, oy + cy + Math.sin(a / 40 * Math.PI * 2) * r, '#26201f');
    for (let k = 0; k < 4; k++) {
      const a = turn + k * Math.PI / 4;
      p.line(ox + cx - Math.cos(a) * (r - 1), oy + cy - Math.sin(a) * (r - 1), ox + cx + Math.cos(a) * (r - 1), oy + cy + Math.sin(a) * (r - 1), '#9aa3a8', 0.8);
    }
    p.dot(ox + cx, oy + cy, '#e8c060');
  };
  wheel(13, 27, 8);
  wheel(47, 28, 7);
  p.line(ox + 13, oy + 27, ox + 32, oy + 24, '#2f7a4a');
  p.line(ox + 32, oy + 24, ox + 44, oy + 13, '#2f7a4a');
  p.line(ox + 44, oy + 13, ox + 47, oy + 28, '#2f7a4a');
  p.line(ox + 34, oy + 13, ox + 32, oy + 27, '#2f7a4a');
  p.rect(ox + 31, oy + 11, 7, 2, '#3a2a26');
  p.line(ox + 42, oy + 10, ox + 47, oy + 11, '#d8dde0');
  p.box(ox + 3, oy + 15, 20, 6, '#a82f3a', '#e0606a', '#5f1a22');
  p.box(ox + 2, oy + 21, 23, 4, '#3f7d96', '#7fb8cc', '#24505f');
  for (const dx of [5, 11, 17]) p.dot(ox + dx, oy + 23, '#ffe27a');
  // The hood, folded forward like an eyebrow
  for (let i = 0; i < 13; i++) p.rect(ox + 1, oy + 2 + i, Math.round(17 - i * i * 0.07), 1, i % 4 === 3 ? '#8e1f2a' : '#c8343f');
  p.rect(ox + 1, oy + 1, 17, 1, '#f08a86');
  for (let i = 0; i < 17; i += 3) p.rect(ox + 1 + i, oy + 15, 1, 2, '#ffd36a');
  p.oval(ox + 9, oy + 7, 2, 2, '#ffd36a');
  p.dot(ox + 9, oy + 7, '#c8342c');
}

const rickshaw: Piece = { w: 58, h: 38, outline: true, shade: 54, solid: [[-26, -9, 52, 9]], draw: p => rickshawBody(p, 1, 1) };

const sackPile: Piece = {
  w: 44, h: 26, outline: true, shade: 42, solid: [[-20, -10, 40, 10]],
  draw: p => {
    for (const [x, y] of [[2, 14], [16, 15], [29, 14], [9, 5], [23, 5]] as const) {
      p.box(x, y, 14, 10, '#b59a6c', '#dcc494', '#7d6844');
      p.rect(x + 4, y + 3, 5, 3, '#8a5a3f', 0.6);
      p.dot(x, y, '#7d6844');
    }
  },
};

const handcart: Piece = {
  w: 60, h: 28, outline: true, shade: 56, solid: [[-26, -10, 52, 10]],
  draw: (p) => {
    p.box(6, 14, 48, 4, '#8d6244', '#c99a6b', '#4f3422');
    p.line(54, 16, 59, 12, '#8d6244');
    for (const x of [18, 42]) {
      p.oval(x, 21, 6, 6, '#26201f');
      p.oval(x, 21, 4, 4, '#a0714f');
      p.oval(x, 21, 1, 1, '#26201f');
    }
    for (const [i, c] of ['#d8c8a0', '#c9b48a', '#b59a6c'].entries()) p.box(9 + i * 14, 5, 13, 9, c, '#fbf1df', '#7d6844');
    p.box(16, 0, 13, 6, '#b59a6c', '#dcc494', '#7d6844');
  },
};

const grain: Piece = {
  w: 26, h: 16, outline: true, shade: 24, solid: [[-10, -5, 20, 5]],
  draw: (p) => {
    p.box(2, 7, 22, 8, '#b59a6c', '#dcc494', '#7d6844');
    p.oval(13, 7, 9, 3, '#e6c878');
    p.oval(11, 6, 5, 1, '#fbe6a8');
    p.oval(17, 5, 3, 1, '#8a5a2f');
  },
};

const crates: Piece = {
  w: 30, h: 22, outline: true, shade: 28, solid: [[-13, -8, 26, 8]],
  draw: p => {
    for (const [x, y] of [[1, 11], [15, 12], [7, 2]] as const) {
      p.box(x, y, 14, 9, '#a67a4e', '#d8ac78', '#5f402c');
      p.rect(x, y + 4, 14, 1, '#6d4a33');
    }
    for (const x of [10, 13, 16]) p.oval(x, 2, 1, 1, '#e8812f');
  },
};

const garland: Piece = {
  w: 200, h: 20,
  draw: (p) => {
    wire(p, 0, 1, 199, 1, 14);
    for (const [i, [x, y]] of bulbs(0, 1, 199, 1, 14, 9).entries()) {
      p.rect(x - 2, y, 5, 4, ['#c8342c', '#d8a13f', '#3f8f5a', '#3f7d96', '#e07a9a'][i % 5]);
      p.dot(x, y + 4, ['#c8342c', '#d8a13f', '#3f8f5a', '#3f7d96', '#e07a9a'][i % 5]);
    }
  },
  lit: p => shine(p, bulbs(0, 1, 199, 1, 14, 18)),
};

/** The blue door from four to six: two leaves folded back, a passage, and at the end of it a lemon tree in the sun. */
const openDoor: Piece = {
  w: 28, h: 46,
  draw: (p) => {
    for (const [y, half] of archRows(28, 46).entries()) p.rect(14 - half, y, half * 2, 1, '#241c22');
    for (const [y, half] of archRows(14, 27).entries()) p.rect(14 - half, 11 + y, half * 2, 1, y < 17 ? '#f3dfae' : '#c9a06a');
    p.rect(13, 23, 2, 12, '#6d4a33');
    p.oval(14, 21, 5, 5, '#3f7a42');
    p.oval(13, 19, 3, 3, '#6ba454');
    for (const [x, y] of [[11, 21], [16, 23], [14, 18]] as const) p.dot(x, y, '#ffe04a');
    for (let i = 0; i < 8; i++) p.rect(7 - i * 0.6, 38 + i, 14 + i * 1.2, 1, i % 3 ? '#8a6444' : '#a67c54');
    for (const x of [0, 24]) {
      p.box(x, 12, 4, 34, '#3f7490', '#7fb0c8', '#1f3f54');
      for (const y of [22, 33]) p.rect(x + 1, y, 2, 1, '#1f3f54');
    }
  },
};

/** Three men and as many quilts, tucked in up to the chin. Hung over the people themselves. */
const quilts: Piece = {
  w: 54, h: 14,
  draw: (p) => {
    for (const [x, y, base, patch] of [[1, 1, '#a82f4a', '#f0b84a'], [19, 3, '#2f6a7a', '#f0e2b8'], [37, 1, '#8a5a2f', '#5fb0a0']] as const) {
      for (let j = 0; j < 11; j++) p.rect(x + Math.max(0, 3 - j), y + j, 16 - Math.max(0, 3 - j) * 2, 1, INK);
      for (let j = 1; j < 10; j++) p.rect(x + 1 + Math.max(0, 3 - j), y + j, 14 - Math.max(0, 3 - j) * 2, 1, base);
      for (let j = 2; j < 9; j += 3) for (let i = 3 + j % 2; i < 13; i += 4) p.rect(x + i, y + j, 2, 2, patch);
      p.rect(x + 5, y + 1, 6, 1, '#fff6e0');
    }
  },
};

const FLAMES = [[5, 8, 4], [7, 5, 6], [4, 7, 7]] as const;
/** Half an oil drum, with somebody's old chair in it. */
const drumFire: Piece = {
  w: 20, h: 24, frames: FLAMES.length, shade: 18,
  draw: (p, frame) => {
    for (const [i, tall] of FLAMES[frame].entries()) {
      p.oval(5 + i * 5, 14 - tall / 2, 3, tall, '#e8602a');
      p.oval(5 + i * 5, 15 - tall / 2, 2, Math.max(2, tall - 2), '#ffb03a');
      p.dot(5 + i * 5, 13, '#fff2b0');
    }
    p.line(4, 14, 9, 8, '#5f402c');
    p.box(2, 14, 16, 9, '#4a4048', '#7a6a70', '#241f26');
    for (const x of [5, 9, 13]) p.rect(x, 18, 2, 2, '#ff8a3a');
  },
};

const pieces: PieceSet = { openDoor, quilts, drumFire,  rack: cardRack, desk, rickshaw, sackPile, handcart, grain, metro: metroStair('OLD DELHI'), crates, garland };

const standing: readonly Standing[] = [
  { piece: 'rack', x: 116, y: 172 },
  { piece: 'metro', x: 50, y: 166 }, { piece: 'desk', x: 208, y: 166 }, { piece: 'openDoor', x: 443, y: GROUND }, { piece: 'crates', x: 424, y: 162 },
  { piece: 'rickshaw', x: 636, y: 176 }, { piece: 'rickshaw', x: 664, y: 192 },
  { piece: 'sackPile', x: 716, y: 170 }, { piece: 'handcart', x: 872, y: 180 }, { piece: 'grain', x: 988, y: 178 },
];

const crowdFar: Job = ({ day: p }) => {
  tinyFolk(p, 604, 134, 78, 9, 4, 8);
  tinyFolk(p, 900, 134, 138, 13, 6, 8);
};

export const oldDelhi: Backdrop = {
  far: [town, mosque, fort],
  near: [crowdFar, ...houses, gaps, spice, cards, letters, bread, syrup, cut, fabric, brass, wires, ground],
  pieces, standing,
};
