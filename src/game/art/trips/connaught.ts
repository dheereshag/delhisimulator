import { chance } from '../gali/masonry.ts';
import { shineAt, type Sheets } from '../gali/openings.ts';
import { INK, label, title, type Piece, type PieceSet } from '../landmarks/kit.ts';
import { trees } from '../landmarks/trees.ts';
import type { Pix } from '../pix.ts';
import { bin, metroStair, oldLamp, parkBench, cardRack } from './furniture.ts';
import { fade, GROUND, keeper, lightRoom, shelf, slabs, STAGE, tinyFolk, treeLine, underWall, type Backdrop, type Job, type Standing } from './kit.ts';

const WHITE = { base: '#ddd6c6', light: '#f6f1e4', dark: '#aaa192', deep: '#7d766c' } as const;

// --- Far away ---

/** Offices beyond the circle, for people who can only see the columns from above. */
const towers: Job = ({ day: p, lit }) => {
  for (const [x, w, h, c, glass] of [[250, 34, 96, '#a89f98', '#6d8794'], [300, 26, 120, '#c0b6a8', '#7d95a0'], [352, 40, 82, '#9a9490', '#64808e'], [406, 24, 106, '#b5aca2', '#728c98'], [446, 36, 74, '#a39a92', '#6a8592']] as const) {
    p.rect(x, 158 - h, w, h, c);
    p.rect(x, 158 - h, 2, h, '#e4dccf');
    p.rect(x + w - 4, 158 - h, 4, h, INK, 0.18);
    p.rect(x + 5, 154 - h, w - 14, 4, '#7d766c');
    for (let y = 6; y < h; y += 6) {
      p.rect(x + 4, 158 - h + y, w - 10, 3, glass);
      for (let i = 0; i < w - 12; i += 4) if (chance(x + i, y) > 0.62) lit.rect(x + 4 + i, 158 - h + y, 3, 3, chance(i, y, x) > 0.5 ? '#ffe0a0' : '#cfe6ff', 0.85);
    }
  }
  fade(p, 0, 60, STAGE.w, 98, '#e8d8c4', 0, 0.35);
  treeLine(p, 0, 160, STAGE.w, 22, ['#6f8f62', '#9ab477', '#4f7050'], 6);
  for (const y of [148, 160]) lit.clear(0, y, STAGE.w, 12);
};

/** Sixty metres of pole. The flag needs a real wind, and on most days just hangs there thinking. */
const flagpole: Job = ({ day: p }) => {
  p.rect(388, 10, 2, 150, '#d8dde0');
  p.rect(389, 10, 1, 150, '#8f979c');
  p.oval(388, 9, 1, 1, '#e8c060');
};

// --- The circle ---

interface Unit { x: number; w: number; name: string; board: string; ink: string; inside: string; goods: (p: Pix, x: number, base: number, w: number) => void }

const books = ['#8e2f2a', '#2f5a72', '#d8a13f', '#efe3c4', '#4f7a4a', '#5a3a6a', '#c8603f'];

const UNITS: readonly Unit[] = [
  { x: 112, w: 78, name: 'GOOD SHIRTS', board: '#26303c', ink: '#f4e6bc', inside: '#3a3a44', goods: (p, x, base, w) => {
    for (let i = 0; i < 5; i++) {
      p.rect(x + 6 + i * 14, base - 26, 10, 12, ['#e8e6dc', '#8fb0d0', '#d8a0a0', '#c9d8b8', '#e8d8a0'][i]);
      p.rect(x + 10 + i * 14, base - 26, 2, 12, INK, 0.25);
    }
    p.box(x, base - 9, w, 9, '#8d7a64', '#c9b59a', '#4f4236');
  } },
  { x: 200, w: 78, name: 'OLD BOOKS', board: '#5a2a22', ink: '#ffe2a0', inside: '#35282a', goods: (p, x, base, w) => {
    for (const y of [28, 19, 10]) shelf(p, x + 2, base - y, w - 4, books, [2, 7]);
    for (let i = 0; i < 6; i++) p.box(x + 4 + i * 12, base - 6 - i % 2 * 2, 10, 6 + i % 2 * 2, books[i], '#ffffff', INK);
  } },
  { x: 288, w: 78, name: 'COLD MILK', board: '#f4f0e4', ink: '#2f6aa0', inside: '#dfe8ea', goods: (p, x, base, w) => {
    p.rect(x, base - 34, w, 34, '#c9d8dc');
    for (let i = 0; i < w; i += 6) p.rect(x + i, base - 34, 1, 34, '#a9bcc2');
    keeper(p, x + 14, base - 26, '#ffffff', { cap: '#f1efe8' });
    keeper(p, x + 48, base - 26, '#ffffff', { cap: '#f1efe8', skin: '#8a5a3c' });
    for (let i = 0; i < 9; i++) {
      p.rect(x + 4 + i * 8, base - 18, 4, 7, ['#f4a0b8', '#fff6e0', '#a86a3f', '#f4d060'][i % 4]);
      p.rect(x + 5 + i * 8, base - 20, 2, 2, '#ffffff');
    }
    p.box(x, base - 11, w, 11, '#ffffff', '#ffffff', '#a9bcc2');
    label(p, x + w / 2, base - 8, 'IN GLASS BOTTLES', '#2f6aa0');
  } },
  { x: 592, w: 118, name: '', board: '#8e1f2a', ink: '#ffe27a', inside: '#4a2226', goods: (p, x, base, w) => {
    for (const [i, c] of ['#d86a2f', '#3f7d96', '#c2266a'].entries()) {
      p.box(x + 6 + i * 38, base - 27, 30, 20, '#e8c060', '#fff0c8', '#8a5a2f');
      p.rect(x + 8 + i * 38, base - 25, 26, 16, c);
      p.oval(x + 16 + i * 38, base - 17, 3, 4, '#c98b62');
      p.oval(x + 27 + i * 38, base - 18, 3, 4, '#a87048');
      p.rect(x + 8 + i * 38, base - 12, 26, 3, '#fff0c8');
    }
    p.rect(x, base - 6, w, 6, '#3a1a1c');
  } },
  { x: 720, w: 78, name: 'LUTES AND CO', board: '#3a2a1f', ink: '#f0c878', inside: '#3f2c22', goods: (p, x, base, w) => {
    for (const [i, c] of ['#b5673f', '#d8a13f', '#8a4a2a', '#c98d4a'].entries()) {
      const cx = x + 11 + i * 18;
      p.oval(cx, base - 13, 6, 6, c);
      p.oval(cx - 1, base - 15, 3, 2, '#ffffff', 0.25);
      p.rect(cx - 1, base - 33, 2, 16, '#3a2218');
      p.oval(cx, base - 13, 1, 1, '#2a1812');
    }
    p.box(x, base - 6, w, 6, '#6b4a34', '#a67a4e', '#3a261a');
  } },
  { x: 808, w: 78, name: 'TEA AND TOAST', board: '#2f5a4a', ink: '#ffe9b8', inside: '#4a3a2c', goods: (p, x, base) => {
    for (const dx of [8, 44]) {
      p.box(x + dx, base - 13, 22, 3, '#f4f0e4', '#ffffff', '#b9a888');
      p.rect(x + dx + 10, base - 10, 2, 10, '#5b5458');
      p.oval(x + dx + 6, base - 15, 2, 1, '#ffffff');
      p.oval(x + dx + 15, base - 15, 3, 1, '#d8a860');
    }
    keeper(p, x + 32, base - 25, '#f1efe8', { cap: '#c8343f' });
    p.oval(x + 12, base - 29, 3, 3, '#ffdc9a');
    p.oval(x + 62, base - 29, 3, 3, '#ffdc9a');
  } },
  { x: 896, w: 138, name: '', board: '#26303c', ink: '#f4e6bc', inside: '#4a4640', goods: (p, x, base, w) => {
    // The empty curve where a whisper goes all the way round
    fade(p, x, base - 36, w, 36, '#8f877a', 0.2, 0.55);
    for (let i = 0; i < w; i += 23) p.rect(x + i, base - 36, 1, 36, INK, 0.25);
    for (const dx of [18, 72, 112]) p.box(x + dx, base - 26, 12, 26, '#5f4a3a', '#8d7058', '#33261f');
  } },
];

const ROAD = [462, 124] as const;

/** Upstairs: tall windows, thin pilasters, and air conditioners that were not in the drawings. */
function upstairs(s: Sheets, x: number, w: number): void {
  const { day: p } = s;
  p.rect(x, 24, w, 72, WHITE.base);
  p.specks(x, 24, w, 72, [WHITE.light, WHITE.dark], Math.round(w * 2.2), x, 0.35);
  const bays = Math.round(w / 32);
  for (let i = 0; i < bays; i++) {
    const cx = Math.round(x + w / bays * (i + 0.5));
    const warm = chance(i, x) > 0.4;
    p.box(cx - 8, 38, 16, 40, WHITE.light, '#ffffff', WHITE.dark);
    p.rect(cx - 6, 41, 12, 36, '#4f6a78');
    p.rect(cx - 6, 41, 12, 10, '#7d9cab');
    if (warm) shineAt(s, cx - 6, 41, 12, 36, chance(i, x, 3) > 0.5 ? '#ffd98a' : '#ffcb72');
    for (const at of [cx - 1, cx]) p.rect(at, 41, 1, 36, WHITE.light);
    for (const y of [51, 63]) p.rect(cx - 6, y, 12, 1, WHITE.light);
    p.box(cx - 10, 33, 20, 3, WHITE.light, '#ffffff', WHITE.deep);
    p.box(cx - 10, 78, 20, 3, WHITE.base, '#ffffff', WHITE.deep);
    if (chance(i, x, 5) > 0.66) p.box(cx - 5, 81, 11, 8, '#c9ced0', '#eef2f2', '#7d868c');
    const edge = Math.round(x + w / bays * i);
    p.rect(edge, 28, 4, 68, WHITE.light);
    p.rect(edge + 3, 28, 1, 68, WHITE.dark);
  }
  p.box(x - 3, 18, w + 6, 7, WHITE.base, '#ffffff', WHITE.deep);
  for (let i = 2; i < w; i += 7) p.rect(x + i, 25, 4, 2, WHITE.dark);
  for (let i = 0; i < w; i += 9) {
    p.rect(x + i + 2, 9, 4, 9, WHITE.base);
    p.rect(x + i + 2, 9, 1, 9, WHITE.light);
  }
  p.box(x - 1, 6, w + 2, 3, WHITE.base, '#ffffff', WHITE.dark);
}

/** Downstairs: the dark of the arcade, the shops in it, and the columns in front of everything. */
function arcade(s: Sheets, x: number, w: number): void {
  const { day: p, lit } = s;
  p.rect(x, 96, w, 56, '#5b5550');
  fade(p, x, 104, w, 14, INK, 0.5, 0.1);
  for (const unit of UNITS.filter(({ x: left }) => left >= x && left < x + w)) {
    p.rect(unit.x, GROUND - 36, unit.w, 36, unit.inside);
    unit.goods(p, unit.x, GROUND, unit.w);
    lightRoom(s, unit.x, GROUND, unit.w, 34, unit.inside, '#ffdc9a', () => unit.goods(lit, unit.x, GROUND, unit.w));
  }
  p.box(x - 2, 94, w + 4, 10, WHITE.base, '#ffffff', WHITE.deep);
  p.rect(x, 97, w, 1, WHITE.dark);
}

function column({ day: p, lit }: Sheets, x: number): void {
  lit.clear(x - 6, 103, 14, 50);
  p.rect(x - 4, 107, 9, 45, WHITE.base);
  p.rect(x - 4, 107, 3, 45, WHITE.light);
  p.rect(x + 2, 107, 3, 45, WHITE.dark);
  p.rect(x + 5, 109, 3, 43, INK, 0.28);
  p.box(x - 6, 103, 13, 4, WHITE.light, '#ffffff', WHITE.deep);
  p.box(x - 6, 148, 13, 5, WHITE.base, '#ffffff', WHITE.deep);
}

const block = (x: number, w: number): Job[] => [
  s => upstairs(s, x, w),
  s => arcade(s, x, w),
  s => {
    const { day: p } = s;
    for (let at = x + 6; at <= x + w - 4; at += 22) if (!UNITS.some(unit => at > unit.x + 14 && at < unit.x + unit.w - 14 && (at - x) % 44 > 22)) column(s, at);
    for (const { x: left, w: wide, name, board, ink } of UNITS) if (name && left >= x && left < x + w) hangingSign(p, left + wide / 2, name, board, ink);
  },
  ({ lit }) => {
    for (const { x: left, w: wide, name, board, ink } of UNITS) if (name && left >= x && left < x + w) hangingSign(lit, left + wide / 2, name, board, ink);
    fade(lit, x, GROUND, w, 26, '#ffdc9a', 0.32, 0);
    for (let at = x + 17; at < x + w; at += 44) {
      lit.oval(at, 28, 6, 5, '#ffcf8a', 0.14);
      fade(lit, at - 3, 24, 7, 70, '#ffcf8a', 0.02, 0.22);
    }
  },
];

function hangingSign(p: Pix, cx: number, name: string, color: string, ink: string): void {
  const w = name.length * 4 + 7;
  p.box(Math.round(cx - w / 2), 107, w, 9, color, '#ffffff', INK);
  label(p, cx, 109, name, ink);
}

/** One screen, one interval, and the same usher since the first talking picture. */
const cinema: Job = s => {
  const { day: p, lit } = s;
  for (const q of [p, lit]) {
    q.box(596, 82, 110, 23, '#8e1f2a', '#f08a86', '#4a1014');
    title(q, 651, 85, 'THE ROYAL', '#ffe9b0', '#4a1014');
    label(q, 651, 98, 'SHOW AT SIX', '#ffd36a');
  }
  for (let i = 0; i < 112; i += 6) for (const y of [81, 105]) {
    p.rect(596 + i, y, 2, 1, '#ffe9b0');
    lit.oval(597 + i, y, 2, 2, '#ffd36a', 0.3);
    lit.rect(596 + i, y, 2, 1, '#fff6d8');
  }
};

const road: Job = ({ day: p }) => {
  const [x, w] = ROAD;
  p.rect(x, 150, w, 2, '#8f8780');
  for (let i = 0; i < 12; i++) {
    const half = 20 + i * 4;
    p.rect(x + w / 2 - half, 140 + i, half * 2, 1, '#6d6a70');
    if (i % 4 < 2) p.rect(x + w / 2, 140 + i, 1 + (i >> 2), 1, '#e8dcc0');
  }
  tinyFolk(p, x + 4, 150, w - 10, 12, 3, 8);
};

const BRICK = ['#a8705c', '#c48a72', '#7d4f42'] as const;

const ground: Job = ({ day: p, lit }) => {
  slabs(p, 0, GROUND, STAGE.w, 46, ['#c9bda8', '#e2d8c4', '#968c7c'], [28, 14], 4);
  p.box(0, 198, STAGE.w, 4, '#e6decc', '#ffffff', '#8f877a');
  slabs(p, 0, 202, STAGE.w, 98, BRICK, [12, 6], 7);
  for (const y of [232, 278]) slabs(p, 0, y, STAGE.w, 6, ['#c9b8a4', '#e2d4c0', '#968478'], [24, 6], y);
  for (const [x, w] of [[106, 356], [586, 454]] as const) underWall(p, x, GROUND, w);
  p.box(0, 134, 106, 18, WHITE.base, '#ffffff', WHITE.deep);
  for (let i = 4; i < 102; i += 9) p.rect(i, 138, 5, 10, WHITE.dark);
  for (const x of [130, 440, 610, 900]) {
    lit.oval(x, 214, 46, 12, '#ffdca0', 0.13);
    lit.oval(x, 214, 24, 6, '#ffe8bc', 0.15);
  }
};

// --- What stands about ---

/** Eleven metres of second-hand opinions, laid out on a bedsheet. */
const bookstall: Piece = {
  w: 78, h: 30, outline: true, shade: 74, solid: [[-36, -11, 72, 11]], lamps: [{ x: 0, y: -28, scale: 0.5, tint: 0xffe0a8 }],
  draw: (p) => {
    p.rect(1, 17, 76, 12, '#3f4f7a');
    p.rect(1, 17, 76, 1, '#7d90c0');
    for (let i = 0; i < 10; i++) {
      const tall = 2 + Math.floor(chance(i, 8) * 4);
      for (let k = 0; k < tall; k++) p.box(3 + i * 7 + (k % 2), 19 - k * 3, 7, 3, books[(i * 3 + k) % books.length], '#ffffff', INK);
    }
    for (let i = 0; i < 9; i++) {
      p.box(4 + i * 8, 22, 6, 6, books[(i * 5 + 2) % books.length], '#fff6e0', INK);
      p.rect(5 + i * 8, 24, 4, 1, '#fff0c8');
    }
  },
};

const underground: Piece = {
  w: 82, h: 58, outline: true, shade: 78, solid: [[-39, -14, 14, 14], [25, -14, 14, 14], [-25, -14, 50, 6]], lamps: [{ x: 0, y: -26, scale: 0.7, tint: 0xffa0d0 }],
  draw: (p) => {
    p.box(2, 2, 78, 15, '#c2266a', '#ff9ac8', '#6a1038');
    title(p, 41, 5, 'BAZAAR', '#fff0c8', '#6a1038');
    p.rect(8, 17, 66, 40, '#2a2028');
    for (let i = 0; i < 8; i++) p.box(15, 24 + i * 4, 52, 4, i % 2 ? '#8f8488' : '#7d7276', '#c9bcc0', '#4b4044');
    fade(p, 15, 17, 52, 28, INK, 0.8, 0);
    for (const x of [3, 67]) {
      p.box(x, 17, 12, 40, '#d8d0c0', '#ffffff', '#8f877a');
      for (const [y, c] of [[22, '#e84a7a'], [32, '#3f7d96'], [42, '#f0c04a']] as const) p.box(x + 2, y, 8, 8, c, '#ffffff', INK);
    }
  },
  lit: (p) => {
    p.box(2, 2, 78, 15, '#e03a86', '#ffb0d8', '#6a1038');
    title(p, 41, 5, 'BAZAAR', '#fff6e0', '#6a1038');
    fade(p, 15, 22, 52, 34, '#ff9ad0', 0.5, 0.12);
  },
};

const amp: Piece = {
  w: 34, h: 18, outline: true, shade: 30,
  draw: (p) => {
    p.box(1, 3, 14, 14, '#26242a', '#5b5760', '#121014');
    p.oval(8, 10, 4, 4, '#4b4750');
    p.oval(8, 10, 2, 2, '#8f8a94');
    p.rect(3, 4, 4, 1, '#e0453a');
    p.box(18, 11, 15, 6, '#5a3a22', '#a67a4e', '#2f1d12');
    p.rect(20, 12, 11, 3, '#8e1f3a');
    for (const [x, c] of [[21, '#e8c060'], [24, '#d8dde0'], [28, '#e8c060']] as const) p.rect(x, 12, 2, 1, c);
  },
};

const planter: Piece = {
  w: 30, h: 28, outline: true, shade: 28, solid: [[-13, -8, 26, 8]],
  draw: (p) => {
    p.oval(15, 9, 12, 7, '#3f6f44');
    p.oval(13, 7, 9, 5, '#6fa04e');
    for (const [x, y, c] of [[7, 7, '#e84a7a'], [13, 4, '#ffd0e0'], [20, 7, '#e84a7a'], [16, 10, '#ffd0e0'], [10, 11, '#e84a7a']] as const) p.rect(x, y, 2, 2, c);
    p.box(3, 14, 24, 13, WHITE.base, '#ffffff', WHITE.deep);
    p.rect(5, 18, 20, 1, WHITE.dark);
  },
};

const pieces: PieceSet = {
  rack: cardRack,
  neem: trees.neem, spire: trees.spire, metro: metroStair('CONNAUGHT'), lamp: oldLamp, bench: parkBench, bin, bookstall, underground, amp, planter,
};

const standing: readonly Standing[] = [
  { piece: 'rack', x: 196, y: 212 },
  { piece: 'metro', x: 52, y: 172 }, { piece: 'bookstall', x: 238, y: 178 }, { piece: 'planter', x: 160, y: 200 }, { piece: 'planter', x: 380, y: 200 },
  ...[130, 440, 610, 900].map((x): Standing => ({ piece: 'lamp', x, y: 206 })), { piece: 'spire', x: 478, y: 168 }, { piece: 'spire', x: 570, y: 168 },
  { piece: 'bench', x: 524, y: 206 }, { piece: 'bench', x: 330, y: 206 }, { piece: 'amp', x: 700, y: 182 }, { piece: 'underground', x: 822, y: 240 },
  { piece: 'bench', x: 978, y: 200 }, { piece: 'bin', x: 412, y: 204 }, { piece: 'neem', x: 90, y: 292 }, { piece: 'neem', x: 640, y: 298 }, { piece: 'bench', x: 420, y: 284 },
];

export const connaught: Backdrop = {
  far: [towers, flagpole],
  near: [road, ...block(106, 356), ...block(586, 454), cinema, ground],
  pieces, standing,
};
