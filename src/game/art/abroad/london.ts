import { chance } from '../gali/masonry.ts';
import { shineAt, type Sheets } from '../gali/openings.ts';
import { awning, bricks, INK, label, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { oldLamp, parkBench } from '../trips/furniture.ts';
import { fade, GROUND, keeper, lawn, shelf, slabs, treeLine, type Job, type Standing } from '../trips/kit.ts';
import { glassFront, house, LEAF, lightsOut, litter, mailBox, neon, pool, rackOf, slate, snowField, snowOn, towers, tree, WIDE, type Backdrop, type Season } from './kit.ts';

const W = 1040;
/** The beach that is there twice a day, and what the river has left on it since the Romans. */
export const SHORE = { x: 424, w: 232, top: 178, wall: 206 } as const;
export const PARK = 806;

// --- The other side ---

const city = towers([
  { x: 20, w: 30, h: 70, wall: '#8d949c', glass: '#5a707c' }, { x: 90, w: 34, h: 92, wall: '#9aa0a6', glass: '#647a86', crown: 'slope' }, { x: 350, w: 30, h: 82, wall: '#8a929a', glass: '#566c78' },
  { x: 700, w: 34, h: 78, wall: '#9aa0a6', glass: '#647a86', crown: 'step' }, { x: 748, w: 26, h: 100, wall: '#8d949c', glass: '#5a707c', crown: 'slope' }, { x: 900, w: 30, h: 60, wall: '#9aa0a6', glass: '#647a86' },
], 140, 0.55);

/** The dome, the tall glass thing next to it, and a wheel that has never gone anywhere. */
const landmarks: Job = ({ day: p, lit }) => {
  for (let j = 0; j < 108; j++) {
    const half = Math.round(j * 0.16);
    p.rect(470 - half, 32 + j, half * 2 + 1, 1, j % 4 ? '#9ab4c0' : '#c8dce4');
    p.rect(470 + (half >> 1), 32 + j, half >> 1, 1, '#6d8896');
    if (j % 4 === 1) for (let i = -half + 1; i < half - 1; i += 3) if (chance(i, j) > 0.4) lit.rect(470 + i, 32 + j, 2, 2, '#fff0c0');
  }
  p.rect(518, 104, 54, 36, '#c4beb0');
  for (let i = 0; i < 6; i++) p.rect(521 + i * 9, 110, 4, 24, '#e4dfd2');
  p.rect(532, 92, 26, 13, '#d4cec0');
  for (let j = 0; j < 20; j++) {
    const half = Math.round(Math.sqrt(1 - ((19 - j) / 20) ** 2) * 14);
    p.rect(545 - half, 73 + j, half * 2, 1, '#8a9c9c');
    p.rect(545 - half, 73 + j, Math.max(1, half >> 1), 1, '#b4c4c2');
  }
  p.rect(543, 62, 4, 11, '#d4cec0');
  p.rect(545, 55, 1, 8, '#e8c060');
  lit.oval(545, 86, 16, 12, '#ffd890', 0.4);
  wheel(p, lit, 610, 92, 38);
};

function wheel(p: Pix, lit: Pix, cx: number, cy: number, r: number): void {
  for (let i = 0; i < 180; i++) {
    const [x, y] = [cx + Math.cos(i / 28.65) * r, cy + Math.sin(i / 28.65) * r];
    p.dot(x, y, '#e8ecf0');
    if (i % 9 === 0) {
      p.line(cx, cy, x, y, '#aab4bc', 0.6);
      p.oval(x, y, 2, 1, '#f4f8fa');
      lit.oval(x, y, 2, 2, '#ff7ac0', 0.8);
    }
  }
  p.line(cx, cy, cx - 13, 140, '#c8d0d8');
  p.line(cx, cy, cx + 13, 140, '#c8d0d8');
}

const farBank: Job = ({ day: p, lit }) => {
  treeLine(p, 0, 140, W, 14, ['#5f7a5a', '#829a72', '#465f48'], 7);
  p.rect(0, 136, W, 5, '#8d8a80');
  for (let x = 6; x < W; x += 22) lit.oval(x, 135, 1, 1, '#ffe6b0');
};

// --- Our side ---

const BRICK = ['#9a5240', '#6d3a30', '#b8705a'] as const;

const station: Job = s => {
  const { day: p, lit } = s;
  p.rect(0, 58, 132, 94, '#8a2424');
  for (let y = 58; y < GROUND; y += 5) p.rect(0, y, 132, 1, '#6a1818', 0.7);
  p.box(-1, 54, 134, 5, '#c8b898', '#e8dcc4', '#8a7c62');
  for (const cx of [24, 66, 108]) for (let j = 0; j < 26; j++) {
    const half = Math.round(Math.min(15, Math.sqrt((j + 1) / 14) * 15));
    p.rect(cx - half, 66 + j, half * 2, 1, '#4a5f6a');
    lit.rect(cx - half, 66 + j, half * 2, 1, '#ffe0a0', 0.8);
  }
  glassFront(s, 30, GROUND, 72, 36, '#d8dcd8', '#f4faff', (q) => {
    for (let i = 0; i < 4; i++) q.box(38 + i * 16, 134, 6, 18, '#8d9aa2', '#d8e2e6', '#5b666c');
    for (let y = 118; y < 132; y += 4) q.rect(30, y, 72, 1, '#b8c0bc');
  });
  neon(s, 34, 101, 64, 'RIVERSIDE', '#26409a', '#ffffff');
  for (const q of [p, lit]) {
    q.box(5, 103, 18, 18, '#2a6a58', '#4a9a80', INK);
    for (const [i, h] of [3, 7, 10, 7, 3].entries()) q.rect(8 + i * 3, 117 - h, 1, h, '#ffe08a');
    q.rect(7, 118, 14, 1, '#ffffff');
  }
};

interface Arch { x: number; name: string; board: string; ink: string; cloth: readonly [string, string]; goods: (q: Pix, x: number) => void }

const ARCHES: readonly Arch[] = [
  { x: 142, name: 'CHEESE', board: '#e8c04a', ink: '#4a2a14', cloth: ['#e8c04a', '#fff6e0'], goods: (q, x) => {
    for (let i = 0; i < 5; i++) q.box(x + 3 + i * 10, 134 - i % 2 * 5, 9, 7, i % 2 ? '#f4d878' : '#e8a84a', '#fff6d0', '#a87828');
    keeper(q, x + 22, 119, '#e8ece8', { skin: '#eac4a4', hair: '#a8622a' });
  } },
  { x: 208, name: 'PIES', board: '#2f5a4a', ink: '#ffffff', cloth: ['#2f7a5a', '#fff6e0'], goods: (q, x) => {
    for (let i = 0; i < 6; i++) q.oval(x + 6 + i * 8, 136, 4, 2, i % 2 ? '#d89a4a' : '#c0783a');
    keeper(q, x + 24, 120, '#c8506a', { skin: '#7d4e33', hair: '#2a2020' });
  } },
  { x: 274, name: 'RECORDS', board: '#3a2a5a', ink: '#ffd0f0', cloth: ['#5a4a8a', '#e8d8ff'], goods: (q, x) => {
    shelf(q, x + 2, 132, 52, ['#e84a7a', '#2a2a30', '#f0c04a', '#3f8ac0', '#ffffff'], [6, 7]);
    keeper(q, x + 30, 119, '#26262c', { skin: '#dcb08a', hair: '#e0407a' });
  } },
  { x: 340, name: 'BUNKS', board: '#26505a', ink: '#ffffff', cloth: ['#c8342c', '#fff6e0'], goods: (q, x) => {
    for (const y of [126, 137]) q.box(x + 4, y, 26, 6, '#e8ecf0', '#ffffff', '#5a6a7a');
    keeper(q, x + 38, 121, '#e08a3a', { skin: '#c99468', hair: '#2a2020' });
  } },
];

/** Trains above, lunch below. */
const railway: Job = s => {
  const { day: p } = s;
  bricks(p, 136, 66, 270, 86, ...BRICK);
  p.box(134, 60, 274, 7, '#8d857c', '#c0b8ac', '#5b544c');
  for (let x = 140; x < 404; x += 12) p.rect(x, 52, 1, 9, '#4b4a4c');
  p.rect(136, 52, 270, 1, '#4b4a4c');
  for (const one of ARCHES) market(s, one);
};

function market(s: Sheets, { x, name, board, ink, cloth, goods }: Arch): void {
  const { day: p, lit } = s;
  for (let j = 0; j < 66; j++) {
    const half = Math.round(Math.min(29, Math.sqrt((j + 1) / 30) * 29));
    p.rect(x + 28 - half - 2, 86 + j, half * 2 + 4, 1, '#c88a70');
    p.rect(x + 28 - half, 86 + j, half * 2, 1, '#33262a');
    lit.rect(x + 28 - half, 86 + j, half * 2, 1, '#ffb85a', 0.1 + 0.25 * j / 66);
  }
  glassFront(s, x, GROUND, 56, 36, '#3a2a2a', '#ffcf80', (q) => {
    goods(q, x);
    q.box(x, 139, 56, 13, '#8a6244', '#c99a6b', '#4a2f20');
  });
  awning(p, x - 2, 112, 60, 6, ...cloth);
  neon(s, x + 2, 99, 52, name, board, ink);
}

const curryHouse: Job = s => {
  house(s, { x: 668, w: 72, top: 44, base: GROUND, wall: ['#a8604a', '#cc8468', '#74402f'], panes: [3, 2, 11, 15], frame: '#f0ece0', share: 0.7 });
  glassFront(s, 674, GROUND, 60, 36, '#5a2a30', '#ffc070', (q) => {
    keeper(q, 700, 121, '#26262c', { skin: '#8a5a3c', hair: '#e0dcd4' });
    for (const x of [677, 712]) {
      q.box(x, 140, 18, 3, '#ffffff', '#ffffff', '#c8c0b0');
      q.rect(x + 8, 143, 2, 9, '#3a2a22');
      q.rect(x + 7, 136, 4, 4, '#e8a02a');
    }
  });
  neon(s, 670, 102, 68, 'THE NEW BOMBAY', '#26262c', '#ffd070');
};

const terrace: Job = s => {
  const { day: p } = s;
  house(s, { x: 742, w: 60, top: 60, base: GROUND, wall: ['#d8d0c0', '#f0eadc', '#a69e8e'], panes: [3, 2, 9, 13], frame: '#ffffff', share: 0.6, shop: 40 });
  for (const x of [748, 776]) {
    p.box(x, 122, 14, 30, x === 748 ? '#2f5a9a' : '#c8342c', '#ffffff', INK);
    p.rect(x + 3, 126, 8, 7, '#f0e8c8');
    s.lit.rect(x + 3, 126, 8, 7, '#ffe0a0', 0.8);
    p.rect(x - 2, 150, 18, 3, '#c8c0b0');
  }
  shineAt(s, 764, 128, 9, 14, '#ffd890');
  for (const x of [750, 762, 786]) p.box(x, 48, 5, 10, '#a8604a', '#cc8468', '#74402f');
};

const PARKS = {
  spring: ['#6fa858', '#a0d078', '#4a7a40'], summer: ['#7aa850', '#b0cc70', '#55803a'], rainy: ['#5f9a58', '#8cc478', '#3f7044'], autumn: ['#8a9a50', '#b8bc68', '#66703a'], winter: ['#a8b8a0', '#d0dccc', '#7d8f7c'],
} as const;

const park = (season: Season): Job => ({ day: p, lit }) => {
  lawn(p, PARK, 132, W - PARK, 86, PARKS[season], 5);
  treeLine(p, PARK, 140, W - PARK, 34, ({ spring: ['#7fae68', '#b4d888', '#567f4c'], summer: ['#5f9450', '#8fbc68', '#3f6c3c'], rainy: ['#578a58', '#82b478', '#3a6444'], autumn: ['#c08030', '#e8b048', '#8a5420'], winter: ['#8a8f92', '#b4babc', '#66696d'] } as const)[season], 5);
  for (let x = PARK; x < W; x += 6) p.rect(x, 138, 1, 14, '#2a3036');
  p.rect(PARK, 140, W - PARK, 1, '#2a3036');
  slabs(p, PARK, 218, W - PARK, 12, ['#b8ae9c', '#d4ccbc', '#8c8474'], [12, 6], 5);
  // The pond, and what the ducks think of it
  p.oval(948, 184, 66, 18, '#8a8474');
  p.oval(948, 184, 62, 15, '#6f93a0');
  p.oval(938, 180, 40, 6, '#a4c4cc', 0.7);
  lit.oval(948, 186, 50, 9, '#ffe6b0', 0.08);
};

const ground = (season: Season): Job => ({ day: p, lit }) => {
  slabs(p, 0, GROUND, PARK, 54, ['#a8a49c', '#c6c2ba', '#7d7a74'], [22, 11], 4);
  p.clear(SHORE.x, 138, SHORE.w, SHORE.wall - 138);
  shore(p);
  slabs(p, 0, 206, W, 26, ['#a8a49c', '#c6c2ba', '#7d7a74'], [22, 11], 8);
  p.box(0, 230, W, 4, '#c8c4bc', '#ffffff', '#6d6a64');
  p.rect(0, 234, W, 66, '#565a60');
  p.specks(0, 234, W, 66, ['#6d727a', '#43474d'], 3000, 4, 0.5);
  for (let x = 10; x < W; x += 46) p.rect(x, 264, 24, 3, '#e8e8e2', 0.85);
  p.rect(0, 294, W, 2, '#e0c040', 0.8);
  fade(p, 0, GROUND, 408, 9, INK, 0.36, 0);
  fade(p, 668, GROUND, 136, 9, INK, 0.36, 0);
  if (season === 'winter') frost(p);
  if (season === 'autumn') litter(p, 690, 156, 350, 78, ['#eec24a', '#c87a2c', '#a8542a'], 360, 5);
  pool(lit, 66, 172, 56, 12, '#f4faff');
  for (const { x } of ARCHES) pool(lit, x + 28, 172, 32, 10, '#ffc070', 0.17);
  pool(lit, 704, 172, 44, 11, '#ffc070');
};

/** Pebbles, clay pipes and mud, between a wall and a brown river. */
function shore(p: Pix): void {
  const { x, w, top, wall } = SHORE;
  for (let i = 0; i < w; i++) {
    const edge = top - 4 + Math.round(Math.sin(i / 17) * 2);
    p.rect(x + i, edge, 1, wall - edge, '#8f826a');
    p.rect(x + i, edge, 1, 2, '#c4b898');
  }
  p.specks(x, top, w, wall - top, ['#b8aa8c', '#6a5f4c', '#a8a49c', '#d8cfb8'], 700, 6, 0.9);
  p.box(x - 5, 146, 5, 60, '#8d8a84', '#c0bcb4', '#5b5852');
  p.box(x + w, 146, 5, 60, '#8d8a84', '#c0bcb4', '#5b5852');
  for (let i = 0; i < 6; i++) p.box(x + 6, 184 + i * 4, 34, 4, i % 2 ? '#a8a49c' : '#97938b', '#d0ccc4', '#6d6a64');
}

function frost(p: Pix): void {
  snowField(p, PARK, 152, W - PARK, 66, [[176, 20]]);
  p.oval(948, 184, 62, 15, '#b8ccd8');
  for (const [x, w, y] of [[0, 132, 55], [134, 274, 61], [667, 74, 42], [741, 62, 58]] as const) snowOn(p, x, y, w);
  for (let x = 0; x < W; x += 7) p.rect(x, 229 - Math.round(chance(x, 2) * 2), 7, 3, '#eef3f8');
}

// --- What stands about ---

const phoneBox: Piece = {
  w: 22, h: 46, outline: true, shade: 20, solid: [[-9, -6, 18, 6]], lamps: [{ x: 0, y: -36, scale: 0.4, tint: 0xfff0c8 }],
  draw: p => phone(p, '#a8c4cc'),
  lit: p => phone(p, '#fff0c8'),
};

function phone(p: Pix, glass: string): void {
  p.box(2, 4, 18, 41, '#d0342c', '#f4786a', '#8a1a1a');
  p.rect(4, 2, 14, 3, '#d0342c');
  p.rect(4, 7, 14, 4, '#fff6e0');
  for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) p.rect(5 + i * 4, 13 + j * 4, 3, 3, glass);
}

const busStop: Piece = {
  w: 46, h: 46, outline: true, shade: 42, solid: [[-21, -5, 42, 5]], lamps: [{ x: 0, y: -36, scale: 0.5, tint: 0xf0f8ff }],
  draw: (p) => {
    p.box(1, 6, 44, 4, '#d0342c', '#f4786a', '#8a1a1a');
    for (const x of [2, 42]) p.rect(x, 10, 2, 35, '#3a4046');
    p.rect(4, 12, 24, 26, '#b8d4dc', 0.75);
    p.box(29, 12, 12, 24, '#fff6e0', '#ffffff', '#8d857c');
    for (let y = 15; y < 33; y += 3) p.rect(31, y, 8, 1, '#26409a');
    p.box(5, 34, 22, 3, '#d0342c', '#f4786a', '#8a1a1a');
    p.oval(23, 4, 4, 3, '#ffffff');
  },
};

const deckchair = (cloth: string): Piece => ({
  w: 24, h: 24, outline: true, shade: 20, solid: [[-8, -4, 16, 4]],
  draw: (p) => {
    p.line(4, 22, 18, 3, '#a87848');
    p.line(5, 6, 20, 22, '#a87848');
    for (let i = 0; i < 12; i++) p.rect(8 + i * 0.8, 17 - i * 1.1, 6, 2, i % 3 ? cloth : '#ffffff');
  },
});

const piano: Piece = {
  w: 40, h: 32, outline: true, shade: 38, solid: [[-18, -8, 36, 8]],
  draw: (p) => {
    p.box(2, 2, 36, 28, '#3f7ac0', '#8ac0f0', '#24487a');
    for (const [x, y, c] of [[7, 8, '#ffd84a'], [15, 5, '#ff7ab0'], [26, 8, '#7fe08a'], [32, 5, '#ffd84a']] as const) p.oval(x, y, 2, 2, c);
    p.rect(4, 15, 32, 4, '#ffffff');
    for (let x = 6; x < 36; x += 3) p.rect(x, 15, 1, 2, INK);
    label(p, 20, 22, 'PLAY ME', '#ffffff');
  },
};

const pieces = (season: Season): PieceSet => ({
  phone: phoneBox, stop: busStop, chairGreen: deckchair('#3f9a5a'), chairRed: deckchair('#c8342c'), piano, lamp: oldLamp, bench: parkBench, post: mailBox('#d0342c', '#f4786a', '#8a1a1a'), cards: rackOf(['#d0342c', '#26409a', '#ffffff', '#8ab0c0']),
  menu: slate(['PIE', 'AND', 'PEAS']), plane: tree(({ spring: LEAF.green, summer: LEAF.olive, rainy: LEAF.green, autumn: LEAF.gold, winter: null } as const)[season], 5, { w: 76, h: 84, crown: WIDE, bark: '#8a8070' }, season === 'winter'),
});

const at = (piece: string, xs: readonly number[], y: number): Standing[] => xs.map(x => ({ piece, x, y }));

const standing: Standing[] = [
  ...at('lamp', [136, 414, 664, 806], 214), { piece: 'phone', x: 118, y: 172 }, { piece: 'post', x: 402, y: 172 }, { piece: 'cards', x: 134, y: 172 }, { piece: 'menu', x: 268, y: 172 }, { piece: 'stop', x: 744, y: 222 }, { piece: 'piano', x: 376, y: 184 },
  { piece: 'plane', x: 846, y: 176 }, { piece: 'plane', x: 1016, y: 172 }, { piece: 'bench', x: 872, y: 214 }, { piece: 'chairGreen', x: 966, y: 218 }, { piece: 'chairRed', x: 992, y: 220 }, { piece: 'bench', x: 560, y: 222 },
];

export const london = (season: Season): Backdrop => ({
  w: W, far: [city, landmarks, farBank, lightsOut(141)], near: [ground(season), station, railway, curryHouse, terrace, park(season)], water: { axis: 140, top: 138 }, pieces: pieces(season), standing,
});
