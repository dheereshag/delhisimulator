import type { DishId, StallId } from '../../life/treats/food.ts';
import type { Pix, Sprite } from '../pix.ts';

/** A dish on the counter, right in front of him. Frame 0 is all of it and frame 4 is the plate. */
export const DISH = { w: 64, h: 34, bites: 4 } as const;
/** `left` counts from 4 down to nothing. */
type Serve = (p: Pix, left: number) => void;

const MIDDLE = 32;

function steel(p: Pix, half = 28): void {
  p.oval(MIDDLE, 26, half, 6, '#7d8a93');
  p.oval(MIDDLE, 25, half, 6, '#c9d3d8');
  p.oval(MIDDLE, 25, half - 3, 4, '#aab6bd');
  p.rect(MIDDLE - half + 5, 22, 8, 1, '#eef5f6');
}

function leafPlate(p: Pix): void {
  p.oval(MIDDLE, 26, 25, 6, '#535c26');
  p.oval(MIDDLE, 25, 25, 6, '#7d8a3f');
  for (let x = 12; x < 54; x += 7) p.line(MIDDLE, 25, x, 22 + x % 7, '#94a052');
}

function bowl(p: Pix, x: number, w: number, soup: string, light: string, full: boolean): void {
  p.oval(x, 25, w, 6, '#7d8a93');
  p.rect(x - w, 19, w * 2 + 1, 6, '#aab6bd');
  p.oval(x, 19, w, 4, '#dfe8ea');
  p.oval(x, 19, w - 2, 3, full ? soup : '#8d9aa2');
  if (full) for (const [dx, dy] of [[-w / 2, -1], [2, 1], [w / 2 - 2, -1]]) p.rect(x + dx, 19 + dy, 3, 1, light);
}

function chutney(p: Pix, x: number, color: string): void {
  p.oval(x, 27, 5, 3, '#dfe8ea');
  p.oval(x, 26, 4, 2, color);
}

function dumpling(p: Pix, x: number, y: number, face: string, light: string): void {
  p.oval(x, y, 6, 4, face);
  p.oval(x, y - 1, 5, 3, light);
  p.rect(x - 1, y - 5, 2, 2, light);
  for (const dx of [-3, 0, 3]) p.line(x, y - 3, x + dx, y + 1, face);
}

/** Pieces in a heap, taken from the top. */
function heap(count: number, places: readonly (readonly [x: number, y: number])[], piece: (x: number, y: number) => void): void {
  places.slice(0, count).forEach(([x, y]) => piece(x, y));
}

const EIGHT = [[14, 22], [26, 21], [38, 21], [50, 22], [20, 24], [32, 25], [44, 24], [32, 17]] as const;

const momos = (face: string, light: string): Serve => (p, left) => {
  steel(p);
  heap(left * 2, EIGHT, (x, y) => dumpling(p, x, y, face, light));
  chutney(p, 56, '#c4311f');
};

function shellPuff(p: Pix, x: number, y: number): void {
  p.oval(x, y, 5, 5, '#c98a3a');
  p.oval(x, y - 1, 4, 4, '#e8b45c');
  p.oval(x, y - 3, 2, 1, '#4f6a2a');
}

function spiral(p: Pix, x: number, y: number): void {
  for (const [r, color] of [[7, '#c4551a'], [6, '#ff9a2e'], [4, '#c4551a'], [3, '#ffb84a'], [1, '#c4551a']] as const) p.oval(x, y, r, Math.max(1, Math.round(r * 0.6)), color);
  p.rect(x - 3, y - 3, 3, 1, '#ffe08a');
}

function tumbler(p: Pix, left: number, body: string, drink: string, foam: string): void {
  p.oval(MIDDLE, 30, 10, 3, body);
  for (let y = 6; y < 30; y++) p.rect(MIDDLE - 9 - Math.round((30 - y) / 8), y, 19 + Math.round((30 - y) / 4), 1, body);
  p.oval(MIDDLE, 6, 12, 3, '#efd9b8');
  if (!left) return p.oval(MIDDLE, 6, 10, 2, '#5a2f1c');
  p.oval(MIDDLE, 6, 10, 2, drink);
  if (left > 2) p.oval(MIDDLE - 1, 4, 8, 2, foam);
}

const SERVE: Record<DishId, Serve> = {
  bread: (p, left) => {
    steel(p);
    if (left) {
      p.oval(20, 16, 15, 3 + left * 2, '#c98a3a');
      p.oval(20, 15, 14, 2 + left * 2, '#efc06a');
      p.rect(11, 10, 9, 1, '#fbe6ae');
    }
    bowl(p, 47, 11, '#7a3a1a', '#d9a04a', left > 0);
    if (left > 1) for (const x of [41, 46, 51]) p.oval(x, 18, 2, 1, '#e0b060');
  },
  flatbread: (p, left) => {
    steel(p);
    for (let i = 0; i < left; i++) {
      const [x, y] = [18 + i * 9, 23 - i * 2];
      p.oval(x, y, 12, 4, '#a86a2a');
      p.oval(x, y - 1, 11, 3, '#dba850');
      for (const dx of [-6, 1, 6]) p.rect(x + dx, y - 2 + (dx & 1), 3, 1, '#8a4a1c');
    }
    if (left > 1) p.box(29, 12, 8, 5, '#fbf3c8', '#ffffff', '#d9cc8a');
  },
  lassi: (p, left) => tumbler(p, left, '#b0623a', '#f6efd8', '#ffffff'),
  momos: momos('#cfc3a8', '#f7f0de'),
  crisp: momos('#a8622a', '#e0a04e'),
  soup: (p, left) => {
    bowl(p, MIDDLE, 24, '#c9843a', '#f0c06a', left > 0);
    if (left) {
      for (let i = 0; i < left * 3; i++) p.line(13 + i * 3, 19 - i % 2, 19 + i * 3, 17 + i % 3, '#f6e0a0');
      p.oval(42, 17, 5, 2, '#fbf6ea');
      p.oval(42, 17, 2, 1, '#f0a02a');
      for (const x of [20, 29, 36]) p.rect(x, 17, 2, 1, '#4f8f3a');
    }
  },
  puffs: (p, left) => {
    leafPlate(p);
    heap(Math.ceil(left * 1.5), [[16, 21], [27, 20], [38, 20], [49, 21], [22, 24], [42, 24]], (x, y) => shellPuff(p, x, y));
  },
  crisps: (p, left) => {
    leafPlate(p);
    if (!left) return;
    p.oval(MIDDLE, 20, 8 + left * 3, 2 + left, '#d9a04a');
    p.oval(MIDDLE, 18, 6 + left * 3, 1 + left, '#fbf6ea');
    for (let i = 0; i < left * 3; i++) p.line(16 + i * 3, 16 + i % 3, 19 + i * 3, 18 + i % 2, ['#7a2f1a', '#4f8f3a', '#c4311f'][i % 3]);
  },
  kulfi: (p, left) => {
    p.rect(28, 28, 4, 5, '#c99a5a');
    p.rect(30, 20, 2, 12, '#e0b878');
    if (!left) return;
    const top = 26 - left * 5;
    p.box(24, top, 14, 27 - top, '#ecd9a4', '#fff6d8', '#c9ae70');
    p.oval(31, top, 6, 2, '#ecd9a4');
    for (let i = 0; i < left * 2; i++) p.rect(26 + i * 5 % 9, top + 3 + i * 2, 2, 1, '#6f9a4a');
  },
  falooda: (p, left) => {
    tumbler(p, left, '#e9b8c4', '#e0608a', '#fff0f4');
    if (left > 1) p.oval(MIDDLE, 2, 5, 2, '#fff6e2');
    if (left > 2) p.rect(MIDDLE + 5, 0, 1, 8, '#c43c33');
  },
  spirals: (p, left) => {
    leafPlate(p);
    heap(left, [[19, 21], [44, 21], [32, 23], [31, 16]], (x, y) => spiral(p, x, y));
  },
  carrot: (p, left) => {
    bowl(p, MIDDLE, 18, '#d9582a', '#ff9a4a', left > 0);
    if (!left) return;
    p.oval(MIDDLE, 17, 10 + left, 1 + left, '#d9582a');
    for (let i = 0; i < left * 4; i++) p.rect(21 + i * 7 % 23, 14 + i * 3 % 5, 2, 1, i % 3 ? '#ff9a4a' : '#fbf0d0');
  },
  milk: (p, left) => {
    bowl(p, MIDDLE, 20, '#c9842a', '#f0c06a', true);
    heap(Math.ceil(left / 2), [[24, 16], [40, 16]], (x, y) => {
      p.oval(x, y, 7, 5, '#5a2412');
      p.oval(x - 1, y - 1, 5, 3, '#8a3f1e');
      p.rect(x - 4, y - 3, 3, 1, '#e0a878');
    });
  },
  leaf: (p, left) => betel(p, left),
  fire: (p, left) => {
    betel(p, left);
    if (left < 2) return;
    for (const [x, h, color] of [[26, 9, '#ff7a1a'], [32, 14, '#ff7a1a'], [38, 8, '#ff7a1a'], [29, 7, '#ffd23f'], [33, 9, '#ffd23f'], [32, 4, '#fff6d8']] as const) p.oval(x, 14 - (h >> 1), 2, h >> 1, color);
  },
};

function betel(p: Pix, left: number): void {
  p.oval(MIDDLE, 27, 18, 5, '#dfe8ea');
  p.oval(MIDDLE, 26, 15, 3, '#c9d3d8');
  if (left < 2) return;
  for (let y = 0; y < 12; y++) p.rect(MIDDLE - y, 14 + y, y * 2 + 1, 1, y < 2 ? '#7fbf5a' : '#3f7f3a');
  p.line(MIDDLE, 15, MIDDLE, 25, '#7fbf5a');
  p.rect(MIDDLE - 1, 19, 3, 3, '#e8e2d0');
  p.dot(MIDDLE, 20, '#c4311f');
}

export const dishes = Object.fromEntries(Object.entries(SERVE).map(([id, serve]) =>
  [id, { w: DISH.w, h: DISH.h, frames: DISH.bites + 1, outline: true, draw: (p, frame) => serve(p, DISH.bites - frame) } satisfies Sprite])) as Record<DishId, Sprite>;

/** Wall, tiles and awning of each stall. */
const WALLS: Record<StallId, readonly [wall: string, tile: string, cloth: string]> = {
  chole: ['#8a4a2a', '#a05c36', '#e8782a'], momo: ['#2f4a6a', '#3a5a80', '#d8434a'], golgappa: ['#5a3a5a', '#6d4a6d', '#4f8f3a'],
  kulfi: ['#3f7a7a', '#4f9090', '#e0608a'], jalebi: ['#8a5a1a', '#a87028', '#c43c33'], paan: ['#2f5a3a', '#3c7049', '#d9a432'],
};

/** What he is looking at while he eats: the wall of one stall, and somebody else's counter. */
export const PANEL = { w: 152, h: 120, top: 5, counter: 26 } as const;
export const backOf = (stall: StallId): Sprite => ({
  ...PANEL,
  draw: p => {
    const [wall, tile, cloth] = WALLS[stall];
    p.rect(1, 0, PANEL.w - 2, PANEL.h, '#1d1719');
    p.rect(0, 1, PANEL.w, PANEL.h - 2, '#1d1719');
    p.rect(2, 2, PANEL.w - 4, PANEL.h - 4, '#f1dfb8');
    p.rect(4, 4, PANEL.w - 8, PANEL.h - 8, wall);
    for (let y = 4; y < PANEL.h - 30; y += 12) for (let x = 4 + y % 8; x < PANEL.w - 16; x += 24) p.rect(x + 1, y + 1, 11, 11, tile);
    for (let x = 4; x < PANEL.w - 6; x += 12) {
      p.rect(x, 4, Math.min(12, PANEL.w - 4 - x), 8, x % 24 === 4 ? cloth : '#f6e8cc');
      p.oval(x + 5, 12, 5, 3, x % 24 === 4 ? cloth : '#f6e8cc');
    }
  },
});

export const front: Sprite = {
  w: PANEL.w - 8, h: PANEL.counter,
  draw: p => {
    p.rect(0, 0, p.w, PANEL.counter, '#8d9aa2');
    p.rect(0, 0, p.w, 2, '#eef5f6');
    p.rect(0, 2, p.w, 12, '#b9c4ca');
    p.rect(0, 14, p.w, 1, '#5f6b74');
    for (let x = 6; x < p.w; x += 31) p.rect(x, 5 + x % 5, 14, 1, '#d8e2e6');
  },
};

export const steam: Sprite = {
  w: 9, h: 9, frames: 3,
  draw: (p, frame) => p.oval(4, 4, 2 + frame, 2 + frame, '#ffffff', 0.34 - frame * 0.08),
};
