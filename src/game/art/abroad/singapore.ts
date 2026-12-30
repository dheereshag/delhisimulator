import { chance } from '../gali/masonry.ts';
import { INK, label, leaves, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { parkBench } from '../trips/furniture.ts';
import { fade, GROUND, keeper, lawn, shelf, slabs, treeLine, type Job, type Standing } from '../trips/kit.ts';
import { glassFront, house, lampPost, LEAF, lightsOut, mailBox, neon, pool, rackOf, slate, towers, tree, WIDE, type Backdrop } from './kit.ts';

const W = 1040;
const QUAY = { x: 566, w: 214, shore: 182 } as const;
/** The hall of stalls, open on all sides, with a roof for the rain at four. */
export const HALL = { x: 296, w: 262 } as const;

// --- Across the water ---

const banks = towers([
  { x: 330, w: 30, h: 96, wall: '#a9b4c4', glass: '#5a7a90' }, { x: 364, w: 34, h: 124, wall: '#c3cad4', glass: '#6a8a9c', crown: 'step' }, { x: 402, w: 26, h: 142, wall: '#8f9db2', glass: '#527288', crown: 'mast' },
  { x: 432, w: 38, h: 110, wall: '#b4bcc8', glass: '#5f8094', crown: 'slope' }, { x: 474, w: 28, h: 132, wall: '#9ba8bb', glass: '#567689' }, { x: 506, w: 34, h: 92, wall: '#c8ccd2', glass: '#6d8b9b', crown: 'step' },
  { x: 60, w: 36, h: 98, wall: '#a9b4c4', glass: '#5a7a90' }, { x: 104, w: 30, h: 120, wall: '#b4bcc8', glass: '#5f8094' }, { x: 160, w: 40, h: 88, wall: '#9ba8bb', glass: '#567689' }, { x: 760, w: 34, h: 82, wall: '#a9b4c4', glass: '#5a7a90' },
], 150, 0.65);

/** Three towers holding up a garden, as if it might get wet. */
const sky: Job = ({ day: p, lit }) => {
  for (const x of [590, 624, 658]) for (let j = 0; j < 92; j++) {
    const lean = Math.round((1 - j / 92) ** 2 * 6);
    p.rect(x + lean, 58 + j, 20, 1, j % 5 ? '#c9d0d8' : '#7f94a4');
    p.rect(x + lean, 58 + j, 2, 1, '#ffffff', 0.6);
    if (j % 5 === 2) for (let i = 0; i < 18; i += 3) if (chance(i, j, x) > 0.35) lit.rect(x + lean + i, 58 + j, 2, 2, '#ffe6a8', 0.9);
  }
  for (let i = 0; i < 120; i++) p.rect(578 + i, 52 - Math.round(Math.sin(i / 120 * Math.PI) * 4), 1, 7, i % 9 ? '#e8ecf0' : '#b0bac4');
  for (let i = 0; i < 20; i++) p.oval(586 + i * 5.4, 47 - Math.round(Math.sin(i / 20 * Math.PI) * 4), 3, 2, '#4f8a5a');
  lit.rect(578, 53, 120, 2, '#c8a0ff', 0.9);
  treeLine(p, 0, 152, W, 12, ['#4f8a5a', '#7fb870', '#376a48'], 4);
};

// --- Houses with shutters ---

interface Shop { x: number; wall: readonly [string, string, string]; shutter: string; name: string; board: string; ink: string }
const ROW: readonly Shop[] = [
  { x: 142, wall: ['#7fc0b8', '#b0e4dc', '#54908a'], shutter: '#f4f0e0', name: 'TEN BUNKS', board: '#26505a', ink: '#ffffff' },
  { x: 218, wall: ['#f0a0a0', '#ffc8c4', '#b86a6e'], shutter: '#3f8a7a', name: 'BANANA LEAF', board: '#8a2a3a', ink: '#ffe27a' },
];

const shophouse = ({ x, wall, shutter, name, board, ink }: Shop): Job => (s) => {
  const { day: p } = s;
  house(s, { x, w: 72, top: 52, base: GROUND, wall, panes: [3, 1, 14, 30], frame: '#ffffff', share: 1, shop: 52 });
  for (let i = 0; i < 3; i++) for (const side of [0, 10]) for (let y = 0; y < 30; y += 2) p.rect(x + 5 + i * 24 + side, 62 + y, 4, 1, shutter);
  p.rect(x, 46, 72, 4, '#ffffff');
  for (let i = 0; i < 9; i++) {
    p.box(x + 2 + i * 8, 100, 5, 5, ['#e8c04a', '#3f8a9a', '#e0607a'][i % 3], '#ffffff', INK);
  }
  for (const at of [x, x + 66]) p.box(at, 106, 6, 46, wall[1], '#ffffff', wall[2]);
  glassFront(s, x + 8, GROUND, 56, 34, '#4a3a34', '#ffd8a0', name === 'TEN BUNKS' ? bunks(x + 8) : leaf(x + 8));
  neon(s, x + 6, 107, 60, name, board, ink);
};

const bunks = (x: number) => (q: Pix): void => {
  for (const y of [128, 138, 148]) q.box(x + 3, y, 26, 5, '#e8ecf0', '#ffffff', '#5a6a7a');
  keeper(q, x + 38, 126, '#e07a4a', { skin: '#c99468' });
};
const leaf = (x: number) => (q: Pix): void => {
  keeper(q, x + 24, 122, '#ffffff', { skin: '#7d4e33', hair: '#d8d4cc' });
  for (const dx of [2, 30]) {
    q.box(x + dx, 140, 24, 12, '#8a5a3a', '#c98d5a', '#4a2c1a');
    q.oval(x + dx + 12, 139, 9, 2, '#5fa84a');
    for (const [i, c] of ['#ffffff', '#e8a02a', '#c8442a'].entries()) q.rect(x + dx + 6 + i * 5, 138, 3, 2, c);
  }
};

const station: Job = s => {
  const { day: p } = s;
  p.rect(0, 0, 134, GROUND, '#3f7a58');
  for (let i = 0; i < 70; i++) leaves(p, Math.round(chance(i, 1) * 134), Math.round(chance(i, 2) * 118), 12, 8, i % 3 ? LEAF.green : LEAF.dark, i);
  p.box(10, 104, 112, 8, '#e8ecee', '#ffffff', '#9aa4aa');
  glassFront(s, 18, GROUND, 96, 36, '#c9d6da', '#eaf6ff', (q) => {
    for (let i = 0; i < 8; i++) q.box(34, 126 + i * 4, 64, 4, i % 2 ? '#9aa4aa' : '#b4bec4', '#e8f0f4', '#6d767c');
    for (const x of [30, 98]) q.line(x, 122, x, 151, '#3a4248');
  });
  neon(s, 28, 104, 76, 'HARBOUR LINE', '#d8342c', '#ffffff');
};

// --- Where everybody eats ---

interface Stall { name: string; board: string; ink: string; stuff: readonly string[]; cook: string }
export const STALLS: readonly Stall[] = [
  { name: 'NOODLES', board: '#c8342c', ink: '#fff0c8', stuff: ['#e8c878', '#c8442a', '#4a3428'], cook: '#ffffff' },
  { name: 'RICE', board: '#2f7a5a', ink: '#ffffff', stuff: ['#fff6e0', '#e8b878', '#c8783a'], cook: '#e8d8a0' },
  { name: 'SATAY', board: '#e08a2a', ink: '#3a1a14', stuff: ['#a85a2a', '#c87a3a', '#8a3a1a'], cook: '#3f5a8a' },
  { name: 'JUICE', board: '#8ac84a', ink: '#24401a', stuff: ['#ff8a2a', '#ffd84a', '#e84a6a', '#7fc84a'], cook: '#ffb0c8' },
  { name: 'ICE', board: '#4ac0e0', ink: '#ffffff', stuff: ['#ff7ab0', '#7fe06a', '#8a4a2a', '#ffffff'], cook: '#c8a0e8' },
];

const hall: Job = s => {
  const { day: p, lit } = s;
  const { x, w } = HALL;
  p.rect(x, 76, w, 76, '#5b6460');
  for (const [i, { name, board, ink, stuff, cook }] of STALLS.entries()) {
    const at = x + 6 + i * 50;
    glassFront(s, at, GROUND - 6, 48, 32, '#f0f2ea', '#fff6dc', (q) => {
      keeper(q, at + 20, 119, cook, { skin: ['#d8a878', '#c08a5c', '#8a5a3c', '#e0b48a', '#c99468'][i] });
      shelf(q, at + 2, 122, 14, stuff, [3, 4]);
      shelf(q, at + 32, 122, 14, stuff, [3, 4]);
      q.box(at, 134, 48, 12, '#d8dce0', '#ffffff', '#8d969c');
      for (let k = 0; k < 6; k++) q.oval(at + 6 + k * 7, 133, 2, 2, stuff[k % stuff.length]);
    }, 0.06);
    neon(s, at, 101, 48, name, board, ink);
  }
  roof(p, x, w);
  for (let i = 0; i < 6; i++) lit.oval(x + 22 + i * 44, 98, 9, 3, '#fff6dc', 0.4);
  fade(lit, x, GROUND, w, 40, '#fff0c8', 0.24, 0.04);
};

function roof(p: Pix, x: number, w: number): void {
  for (let j = 0; j < 26; j++) p.rect(x - 10 + j * 0.5 - (j > 20 ? 4 : 0), 64 + j, w + 20 - j + (j > 20 ? 8 : 0), 1, j % 4 ? '#b8503a' : '#d8785a');
  p.rect(x - 8, 88, w + 16, 3, '#6d2a20');
  p.box(x + w / 2 - 50, 68, 100, 13, '#fff6e0', '#ffffff', '#b8a888');
  label(p, x + w / 2, 72, 'SMITH LANE FOOD CENTRE', '#8a2a1e');
}

// --- Gardens ---

const dome: Job = ({ day: p, lit }) => {
  p.rect(780, 60, 260, 92, '#3f7a58');
  for (let i = 0; i < 90; i++) leaves(p, 784 + Math.round(chance(i, 4) * 256), 96 + Math.round(chance(i, 5) * 52), 12, 8, i % 3 ? LEAF.green : LEAF.dark, i);
  p.clear(780, 0, 260, 84);
  for (let x = -74; x <= 74; x++) {
    const h = Math.round(Math.sqrt(1 - (x / 75) ** 2) * 62);
    p.rect(950 + x, 146 - h, 1, h, x % 12 ? '#a8d4dc' : '#f4fbfc', x % 12 ? 0.75 : 1);
    lit.rect(950 + x, 146 - h, 1, h, '#d0ffe8', 0.22);
  }
  for (let j = 10; j < 62; j += 11) {
    const half = Math.round(Math.sqrt(1 - (j / 63) ** 2) * 75);
    p.rect(950 - half, 146 - j, half * 2, 1, '#f4fbfc');
  }
  for (let i = 0; i < 12; i++) p.oval(890 + i * 11, 140 - (i * 7) % 14, 7, 8, ['#4f9a5a', '#7fc06a', '#e0607a'][i % 3], 0.6);
};

const ground: Job = ({ day: p, lit }) => {
  slabs(p, 0, GROUND, W, 44, ['#c8bcae', '#e0d6c8', '#9a8f82'], [18, 9], 4);
  slabs(p, HALL.x, GROUND - 6, HALL.w, 62, ['#d8cfc0', '#efe8dc', '#a89e8e'], [10, 10], 7);
  p.clear(QUAY.x, GROUND - 4, QUAY.w, QUAY.shore - GROUND);
  slabs(p, 0, 196, W, 104, ['#b8aca0', '#d3c8bc', '#8c8176'], [24, 12], 9);
  for (let i = 0; i < 4; i++) slabs(p, QUAY.x, QUAY.shore - 2 + i * 5, QUAY.w, 5, ['#d3cabc', '#f0e8dc', '#a0968a'], [30, 5], i);
  lawn(p, 786, 206, 254, 94, ['#5fa85a', '#8fd070', '#3f7a48'], 3);
  slabs(p, 786, 226, 254, 26, ['#d8cfc0', '#efe8dc', '#a89e8e'], [16, 8], 3);
  fade(p, 136, GROUND, 160, 9, INK, 0.36, 0);
  fade(p, 786, GROUND, 254, 10, INK, 0.3, 0);
  pool(lit, 66, 172, 60, 12, '#eaf6ff');
  for (const { x } of ROW) pool(lit, x + 36, 172, 38, 10, '#ffd8a0');
  pool(lit, 860, 216, 60, 18, '#c890ff', 0.12);
  pool(lit, 980, 216, 60, 18, '#80ffd0', 0.1);
};

// --- What stands about ---

/** Trees of steel with plants for bark. After dark they sing, at a quarter to eight and a quarter to nine. */
const steelTree = (tall: number, glowing: string): Piece => ({
  w: 74, h: tall, outline: true, shade: 26, solid: [[-6, -6, 12, 6]], lamps: [{ x: 0, y: 12 - tall, scale: 1.1, tint: 0xc890ff }],
  draw: (p) => {
    for (let y = 16; y < tall - 1; y++) {
      const half = 4 + Math.round(Math.max(0, 1 - y / 40) ** 2 * 8);
      p.rect(37 - half, y, half * 2, 1, (y * 7) % 5 < 2 ? '#4f9a5a' : (y * 3) % 7 < 2 ? '#c86a9a' : '#3f7a4c');
      p.rect(37 - half, y, 1, 1, '#a8d880');
    }
    for (let i = -8; i <= 8; i++) {
      p.line(37 + i, 22, 37 + i * 4.3, 6 + Math.abs(i) * 0.4, '#b06a8e');
    }
    for (const r of [16, 26, 35]) p.oval(37, 9, r, 1, '#c8809e');
  },
  lit: (p) => {
    for (let i = -8; i <= 8; i++) p.line(37 + i, 22, 37 + i * 4.3, 6 + Math.abs(i) * 0.4, i % 2 ? glowing : '#ffffff', 0.85);
    for (let y = 26; y < tall - 6; y += 7) for (const dx of [-3, 2]) p.rect(37 + dx, y + (dx > 0 ? 3 : 0), 2, 2, glowing);
  },
});

/** Bronze, and up to its knees in water. The real ones come at breakfast time. */
const otter: Piece = {
  w: 40, h: 50, outline: true, shade: 38, solid: [[-17, -9, 34, 9]], lamps: [{ x: 0, y: -26, scale: 0.6, tint: 0xa0e0ff }],
  draw: (p) => {
    p.box(3, 38, 34, 11, '#d8dce0', '#ffffff', '#8d969c');
    p.oval(20, 38, 15, 3, '#7fd0e0');
    p.oval(20, 27, 7, 11, '#8a7a5a');
    p.oval(18, 27, 4, 9, '#b8a880');
    p.oval(20, 12, 6, 5, '#8a7a5a');
    p.rect(17, 14, 6, 3, '#c8b890');
    for (const x of [17, 22]) p.dot(x, 11, INK);
    p.rect(19, 13, 2, 1, INK);
    for (const x of [14, 25]) p.oval(x, 8, 1, 1, '#8a7a5a');
    for (let i = 0; i < 9; i++) p.dot(24 + i, 14 + Math.round(i * i / 4), '#c8f0ff');
    p.line(26, 36, 33, 30, '#8a7a5a');
  },
};

const table = (cloth: string): Piece => ({
  w: 44, h: 22, outline: true, shade: 40, solid: [[-10, -8, 20, 7]],
  draw: (p) => {
    p.oval(22, 9, 12, 5, '#f4f0e4');
    p.oval(22, 8, 11, 4, '#ffffff');
    p.rect(20, 13, 4, 7, '#8d969c');
    for (const x of [4, 34]) {
      p.box(x, 11, 7, 3, cloth, '#ffffff', INK);
      p.rect(x + 2, 14, 3, 6, '#6d767c');
    }
    p.box(18, 5, 4, 3, '#ffffff', '#ffffff', '#c8ccd0');
  },
});

/** A packet of tissues on a table is worth more here than a signature. */
const tissue: Piece = { w: 9, h: 6, outline: true, draw: (p) => { p.box(1, 1, 7, 4, '#8ad0f0', '#ffffff', '#3f8ab0'); p.rect(3, 1, 3, 1, '#ffffff'); } };

const travellersPalm: Piece = {
  w: 56, h: 66, outline: true, shade: 26, solid: [[-4, -5, 8, 5]],
  draw: (p) => {
    p.rect(25, 36, 6, 29, '#8a6a4c');
    for (let i = -5; i <= 5; i++) {
      const [ex, ey] = [28 + Math.sin(i * 0.27) * 27, 40 - Math.cos(i * 0.27) * 36];
      for (const [d, c] of [[-1, '#3f7a48'], [0, '#6fb858'], [1, '#4f9a50'], [2, '#3f7a48']] as const) p.line(28, 38, ex + d, ey, c);
      p.oval(ex, ey + 3, 3, 4, '#6fb858');
    }
  },
};

const pieces: PieceSet = {
  steelHigh: steelTree(124, '#d8a0ff'), steelLow: steelTree(96, '#80ffd8'), otter, tableRed: table('#e0453a'), tableBlue: table('#3f8ac0'), tissue, palm: travellersPalm, lamp: lampPost(0xfff0d0), bench: parkBench,
  rain: tree(LEAF.green, 5, { w: 76, h: 82, crown: WIDE }), post: mailBox('#ffffff', '#ffffff', '#9aa4aa'), cards: rackOf(['#8ad0f0', '#c890ff', '#5fa85a', '#f0a0a0']), menu: slate(['NO', 'DURIAN', 'INSIDE']),
};

const at = (piece: string, xs: readonly number[], y: number): Standing[] => xs.map(x => ({ piece, x, y }));

const standing: Standing[] = [
  ...at('lamp', [138, 562, 784], 200), { piece: 'otter', x: 742, y: 214 }, ...at('tableRed', [330, 450], 184), ...at('tableBlue', [390, 512], 184), ...at('tableRed', [360, 482], 216), { piece: 'tissue', x: 390, y: 176 },
  { piece: 'palm', x: 124, y: 184 }, { piece: 'palm', x: 772, y: 184 }, { piece: 'steelHigh', x: 846, y: 206 }, { piece: 'steelLow', x: 910, y: 194 }, { piece: 'steelHigh', x: 990, y: 210 }, { piece: 'bench', x: 636, y: 212 }, { piece: 'bench', x: 930, y: 236 },
  { piece: 'post', x: 132, y: 212 }, { piece: 'cards', x: 292, y: 172 }, { piece: 'menu', x: 290, y: 218 }, { piece: 'rain', x: 230, y: 296 }, { piece: 'rain', x: 560, y: 298 }, { piece: 'palm', x: 820, y: 292 },
];

export const singapore = (): Backdrop => ({
  w: W, far: [banks, sky, lightsOut(148)], near: [ground, station, ...ROW.map(shophouse), hall, dome], water: { axis: 150, top: 146 }, pieces, standing,
});
