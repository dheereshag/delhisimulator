import { chance } from '../gali/masonry.ts';
import { INK, label, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { parkBench } from '../trips/furniture.ts';
import { fade, GROUND, keeper, shelf, slabs, treeLine, type Job, type Standing } from '../trips/kit.ts';
import { glassFront, lantern, lattice, LEAF, litter, mailBox, neon, pool, rackOf, ridge, slate, snowField, snowOn, strips, tileRoof, tree, WIDE, type Backdrop, type Season } from './kit.ts';

const W = 1040;
/** The stream comes out of the hills here and goes under a small bridge. */
export const STREAM = { x: 596, w: 116, top: 176 } as const;
/** Fifteen stones in here. From no place can one see all of them. */
export const GARDEN = { x: 726, y: 168, w: 176, h: 56 } as const;

const HILLS = {
  spring: ['#7fa07a', '#b0c79a', '#58785f'], summer: ['#5f9068', '#8fb880', '#3f6a50'], rainy: ['#6a9080', '#98b8a4', '#48705f'],
  autumn: ['#b0744a', '#dca05a', '#7d4a38'], winter: ['#a3b0c0', '#dfe8f0', '#7d8ba0'],
} as const;
const GROVE = {
  spring: ['#e8b0c8', '#ffe0ec', '#b880a0'], summer: ['#4f8a58', '#8abf70', '#336048'], rainy: ['#4f8a68', '#8ab890', '#336050'],
  autumn: ['#c8542f', '#f09a4a', '#8a3226'], winter: ['#c8d4e0', '#ffffff', '#8f9db0'],
} as const;

const hills = (season: Season): Job => ({ day: p }) => {
  const [mid, light, dark] = HILLS[season];
  ridge(p, W, 176, x => 78 + 20 * Math.sin(x / 90) + 10 * Math.sin(x / 37 + 2), [mid, light, dark]);
  fade(p, 0, 70, W, 100, '#f0ece4', 0.1, 0.45);
  ridge(p, W, 176, x => 46 + 14 * Math.sin(x / 63 + 1) + 6 * Math.sin(x / 23), [dark, mid, dark]);
  treeLine(p, 0, 168, W, 26, GROVE[season], 8);
  pagoda(p, 486, 160);
};

/** Five roofs, each a little smaller than the one that carries it. */
function pagoda(p: Pix, x: number, base: number): void {
  for (let i = 0; i < 5; i++) {
    const [w, y] = [40 - i * 5, base - 14 - i * 17];
    p.rect(x - w / 2 + 5, y, w - 10, 14, '#7d3f30');
    p.rect(x - w / 2 + 7, y + 2, w - 14, 8, '#e0cfae');
    for (let j = 0; j < 5; j++) p.rect(x - w / 2 - j, y - 5 + j, w + j * 2, 1, j % 2 ? '#3f4a50' : '#5b6870');
  }
  p.rect(x, base - 112, 1, 26, '#c9a050');
}

// --- Bamboo ---

const bamboo: Job = ({ day: p, lit }) => {
  p.rect(0, 0, 168, GROUND, '#2f5a48');
  fade(p, 0, 0, 168, GROUND, '#bfe08a', 0.42, 0);
  for (const [layer, tones] of [['#4f8460', '#6aa070'], ['#6a9f60', '#94c878'], ['#86b85c', '#c4e088']].entries()) {
    for (let i = 0; i < 24 - layer * 5; i++) {
      const x = Math.floor(chance(i, layer, 5) * 170) - 2;
      const w = 2 + layer;
      if (x > 62 && x < 96 && layer) continue;
      p.rect(x, 0, w, GROUND, tones[0]);
      p.rect(x, 0, 1, GROUND, tones[1]);
      for (let y = Math.floor(chance(i, 9) * 16); y < GROUND; y += 15 + layer * 2) {
        p.rect(x, y, w, 1, '#2f5a48');
        p.rect(x, y + 1, w, 1, '#dcecb0', 0.6);
      }
    }
  }
  for (let i = 0; i < 260; i++) {
    const [x, y] = [chance(i, 3) * 172, chance(i, 4) * 66];
    p.line(x, y, x + 5, y + 3 + (i % 3), ['#5a9a58', '#8ac468', '#c8e488'][i % 3], 0.85);
  }
  for (let i = 0; i < 44; i++) p.rect(79 - i * 0.8 - 3, GROUND - 44 + i, i * 1.6 + 8, 1, i % 4 ? '#b9a884' : '#a3936f');
  for (const x of [34, 122]) for (let i = 0; i < 12; i++) p.line(x + i * 2, 128, x + i * 2 + 1, 151, '#a88a54');
  lit.oval(79, 136, 30, 16, '#ffdc9a', 0.14);
};

// --- The old street ---

const DARK_WOOD = ['#5a3d2e', '#7d5a44', '#38241a'] as const;
const PALE = ['#e4d8c0', '#f6eedc', '#b4a68a'] as const;

interface Old { x: number; w: number; name: string; board: string; ink: string; tones: readonly [string, string, string]; roof: readonly [string, string, string]; high?: boolean }

const ROOF = ['#56616c', '#8794a0', '#36404a'] as const;
const HOUSES = {
  sweets: { x: 176, w: 88, name: 'SWEETS SINCE 1802', board: '#3a2a22', ink: '#ffe2a0', tones: DARK_WOOD, roof: ROOF, high: true },
  tea: { x: 278, w: 104, name: 'TEA ROOM', board: '#2f4a3a', ink: '#f0e8c8', tones: PALE, roof: ['#5f5648', '#958a74', '#3c352b'] },
  bath: { x: 398, w: 118, name: 'HOT WATER', board: '#2f5a8a', ink: '#ffffff', tones: ['#c9beac', '#e4dccc', '#948a78'], roof: ['#4a6a7a', '#7fa0b0', '#2f4854'], high: true },
  curry: { x: 924, w: 100, name: 'UNCLE MOHAN', board: '#a8342c', ink: '#ffe27a', tones: DARK_WOOD, roof: ROOF, high: true },
} as const satisfies Record<string, Old>;

const oldHouse = ({ x, w, tones, roof, high, name, board, ink }: Old, season: Season, front: Job): Job => (s) => {
  const { day: p } = s;
  const eaves = high ? 92 : 98;
  if (high) {
    p.rect(x + 6, 50, w - 12, 44, tones[0]);
    p.specks(x + 6, 50, w - 12, 44, [tones[1], tones[2]], 60, x, 0.4);
    lattice(s, x + 14, 64, w - 28, 16, tones[2] === PALE[2] ? '#5a3d2e' : tones[2], '#ffcf80');
    tileRoof(p, x + 6, 40, w - 12, 12, roof, season === 'winter');
  }
  p.rect(x, eaves, w, GROUND - eaves, tones[0]);
  p.specks(x, eaves, w, GROUND - eaves, [tones[1], tones[2]], 120, x + 1, 0.35);
  front(s);
  tileRoof(p, x, eaves - 2, w, 11, roof, season === 'winter');
  neon(s, Math.round(x + w / 2 - name.length * 2 - 5), eaves + 11, name.length * 4 + 9, name, board, ink);
  for (const at of [x, x + w - 4]) p.box(at, eaves + 10, 4, GROUND - eaves - 10, '#4a3022', '#7d5a44', '#2a1a12');
};

const sweets: Job = s => glassFront(s, 184, GROUND, 72, 32, '#5f4434', '#ffd08a', (q) => {
  keeper(q, 232, 121, '#8a5a78', { skin: '#e8c4a0', hair: '#8b8784' });
  for (const y of [131, 141]) shelf(q, 188, y, 38, ['#f8b8cc', '#c8e0a0', '#ffffff', '#f0d080', '#b8705a'], [4, 3]);
  q.box(184, 143, 72, 9, '#8a6244', '#c99a6b', '#4a2f20');
});

const teaRoom: Job = s => {
  const { day: p } = s;
  lattice(s, 288, 122, 30, 26, '#6d4a36');
  lattice(s, 344, 122, 30, 26, '#6d4a36');
  p.rect(320, 120, 22, 32, '#2a1c18');
  s.lit.rect(320, 122, 22, 26, '#ffcf80', 0.5);
  for (const q of [s.day, s.lit]) strips(q, 320, 120, 22, 11, '#5f7a4a', '#f0e8c8');
};

const bathHouse: Job = s => {
  const { day: p, lit } = s;
  for (const [x, c] of [[412, '#2f5a9a'], [462, '#c8425a']] as const) {
    p.rect(x, 120, 38, 32, '#3a2a24');
    lit.rect(x, 122, 38, 27, '#ffdca0', 0.55);
    for (const q of [p, lit]) {
      strips(q, x, 120, 38, 15, c, '#ffffff');
      steam(q, x + 19, 125);
    }
  }
  p.box(451, 128, 10, 24, '#8a6244', '#c99a6b', '#4a2f20');
};

/** Three wavy lines, which mean the same thing on every map of the country. */
function steam(p: Pix, x: number, y: number): void {
  for (const dx of [-4, 0, 4]) for (let i = 0; i < 6; i++) p.dot(x + dx + (i % 4 < 2 ? 0 : 1), y + i, '#ffffff');
}

const chimney: Job = ({ day: p }) => {
  p.box(504, 8, 9, 86, '#a8705c', '#c9927a', '#74483a');
  for (let y = 12; y < 92; y += 5) p.rect(504, y, 9, 1, '#74483a', 0.6);
  p.rect(502, 6, 13, 3, '#5a3a30');
};

const uncle: Job = s => glassFront(s, 934, GROUND, 80, 32, '#6a3a2a', '#ffc070', (q) => {
  keeper(q, 968, 122, '#f4e6d0', { skin: '#8a5a3c', hair: '#c8c2b8' });
  q.box(938, 139, 72, 13, '#8a4a2a', '#c98d5a', '#4a2414');
  for (let i = 0; i < 6; i++) q.oval(944 + i * 12, 137, 3, 2, ['#e8a02a', '#c8442a', '#5f8a3a', '#f0c860', '#a8582a', '#f4ecd8'][i]);
  label(q, 974, 143, 'SIT ANYWHERE', '#ffe2a0');
});

// --- Behind the stream and round the garden ---

const wall: Job = ({ day: p }) => {
  p.rect(722, 116, 196, 36, '#d8c8a4');
  p.specks(722, 116, 196, 36, ['#eadcbc', '#b09c74'], 260, 6, 0.4);
  tileRoof(p, 724, 108, 190, 7, ROOF);
  for (let x = 734; x < 910; x += 34) p.rect(x, 120, 2, 32, '#8a6e4c', 0.5);
};

const banks = (season: Season): Job => ({ day: p }) => {
  p.rect(518, 128, 206, 26, GROVE[season][2]);
  for (let i = 0; i < 40; i++) p.oval(520 + (i * 31) % 204, 126 + (i * 13) % 20, 9, 6, GROVE[season][i % 3 === 0 ? 1 : 0]);
};

const stream = (season: Season): Job => ({ day: p, lit }) => {
  const { x, w, top } = STREAM;
  p.rect(x, 142, w, 158, '#4f8a98');
  fade(p, x, 142, w, 158, '#a8dce0', 0.5, 0.05);
  for (let i = 0; i < 120; i++) p.rect(x + 8 + chance(i, 1) * (w - 24), 144 + chance(i, 2) * 152, 6 + chance(i, 3) * 9, 1, i % 3 ? '#d8f4f4' : '#2f6474', 0.55);
  for (const side of [x - 4, x + w - 5]) for (let y = 142; y < 300; y += 8) p.oval(side + 4 + Math.round(chance(y, side) * 4), y + 4, 7, 5, ['#8d9490', '#a8b0aa', '#6d7672'][(y >> 3) % 3]);
  if (season === 'winter') for (const side of [x - 4, x + w - 5]) for (let y = 142; y < 300; y += 11) p.oval(side + 3, y + 2, 6, 2, '#ffffff');
  bridge(p, top);
  lit.oval(x + w / 2, 230, 40, 16, '#ffd08a', 0.08);
};

function bridge(p: Pix, top: number): void {
  const { x, w } = STREAM;
  p.rect(x - 10, top + 58, w + 20, 5, INK, 0.3);
  for (let i = 0; i < w + 20; i++) {
    const lift = Math.round(Math.sin(i / (w + 20) * Math.PI) * 6);
    p.rect(x - 10 + i, top + 14 - lift, 1, 44 + lift, i % 7 ? '#a87852' : '#7d5438');
    p.rect(x - 10 + i, top + 14 - lift, 1, 1, '#dcae80');
    p.rect(x - 10 + i, top + 6 - lift, 1, 2, '#c8402c');
    p.rect(x - 10 + i, top + 55, 1, 3, '#5a3a26');
    if (i % 16 === 0) p.rect(x - 10 + i, top + 4 - lift, 3, 12, '#a83022');
  }
}

/** Gravel, combed every morning before anybody comes. */
const garden = (season: Season): Job => ({ day: p }) => {
  const { x, y, w, h } = GARDEN;
  p.box(x - 5, y - 7, w + 10, h + 14, '#8a6244', '#b98a5e', '#553828');
  p.rect(x, y, w, h, season === 'winter' ? '#f0f4f8' : '#dcd8cc');
  for (let j = 3; j < h; j += 4) p.rect(x, y + j, w, 1, '#a9a498', 0.8);
  for (const [cx, cy, r] of [[26, 18, 8], [76, 36, 11], [124, 16, 7], [154, 38, 9]] as const) {
    for (let k = 3; k > 0; k--) p.oval(x + cx, y + cy + 2, r + k * 4, Math.round((r + k * 4) * 0.6), k % 2 ? '#a9a498' : season === 'winter' ? '#f0f4f8' : '#dcd8cc');
    p.oval(x + cx, y + cy + 3, r, Math.round(r * 0.6), '#5f8058');
    p.oval(x + cx, y + cy, r - 2, Math.round(r * 0.75), '#6d7278');
    p.oval(x + cx - 2, y + cy - 2, r - 5, Math.round(r * 0.35), '#a3a9ae');
    if (season === 'winter') p.oval(x + cx - 1, y + cy - 3, r - 3, 2, '#ffffff');
  }
};

const ground = (season: Season): Job => ({ day: p, lit }) => {
  slabs(p, 0, GROUND, W, 148, ['#a59d90', '#c4bcae', '#7a7368'], [22, 11], 6);
  p.rect(0, GROUND, 176, 148, '#b5a582');
  p.specks(0, GROUND, 176, 148, ['#cdbf9c', '#8f8060', '#7f9a58'], 900, 2, 0.6);
  if (season === 'winter') snowField(p, 0, GROUND, W, 148, [[196, 30], [246, 24]]);
  fade(p, 176, GROUND, 344, 9, INK, 0.36, 0);
  pool(lit, 220, 170, 44, 10, '#ffc070');
  pool(lit, 330, 170, 40, 10, '#ffd08a');
  pool(lit, 456, 172, 56, 11, '#ffd8a0');
  pool(lit, 974, 172, 48, 10, '#ffb860', 0.18);
  if (season === 'spring') litter(p, 180, 156, 860, 140, ['#ffd6e4', '#f8b0cc', '#fff2f6'], 900, 5);
  if (season === 'autumn') litter(p, 180, 156, 860, 140, ['#e0603a', '#c8342c', '#eec24a'], 760, 5);
};

const snowCaps = (season: Season): Job => ({ day: p }) => {
  if (season !== 'winter') return;
  snowOn(p, 720, 110, 200);
  for (let i = 0; i < 60; i++) p.rect(chance(i, 1) * 168, chance(i, 2) * 80, 7, 2, '#ffffff', 0.9);
};

// --- What stands about ---

const stoneLamp = (snow: boolean): Piece => ({
  w: 21, h: 40, outline: true, shade: 18, solid: [[-6, -5, 12, 5]], lamps: [{ x: 0, y: -25, scale: 0.5, tint: 0xffc070 }],
  draw: (p) => {
    const [mid, light, dark] = ['#9aa098', '#c9cfc6', '#686e67'];
    p.box(4, 34, 13, 5, mid, light, dark);
    p.box(8, 20, 5, 14, mid, light, dark);
    p.box(5, 10, 11, 10, mid, light, dark);
    p.rect(8, 13, 5, 5, '#3a2a22');
    for (let i = 0; i < 5; i++) p.rect(8 - i * 1.6, 4 + i, 5 + i * 3.2, 1, i % 2 ? mid : light);
    p.rect(9, 1, 3, 3, dark);
    if (snow) p.rect(4, 4, 12, 3, '#ffffff');
  },
  lit: p => p.rect(8, 13, 5, 5, '#ffd890'),
});

/** For feet, forty degrees, free of charge. */
const footBath: Piece = {
  w: 62, h: 20, outline: true, shade: 58, solid: [[-29, -11, 58, 11]], lamps: [{ x: 0, y: -10, scale: 0.3, tint: 0xc8f0ff }],
  draw: (p) => {
    p.box(1, 5, 60, 14, '#8d6a4c', '#c99a6b', '#553828');
    p.rect(5, 8, 52, 7, '#7fc8d0');
    p.rect(8, 9, 20, 1, '#e8ffff');
    p.rect(34, 12, 16, 1, '#e8ffff');
  },
};

const rake: Piece = {
  w: 12, h: 36, outline: true, shade: 0,
  draw: (p) => {
    p.line(6, 1, 6, 28, '#b98a5e');
    p.rect(1, 28, 11, 3, '#8a6244');
    for (let i = 0; i < 4; i++) p.rect(1 + i * 3, 31, 2, 4, '#8a6244');
  },
};

const bell: Piece = {
  w: 34, h: 44, outline: true, shade: 32, solid: [[-15, -6, 6, 6], [9, -6, 6, 6]],
  draw: (p) => {
    tileRoof(p, 9, 3, 16, 7, ROOF);
    for (const x of [4, 27]) p.box(x, 11, 3, 32, '#7d4a34', '#a87050', '#4a2a1e');
    p.box(12, 14, 10, 17, '#5f7a68', '#94b09a', '#3a5044');
    p.rect(11, 29, 12, 2, '#3a5044');
    p.line(22, 26, 31, 24, '#b98a5e');
  },
};

const CROWN = { spring: LEAF.pink, autumn: LEAF.red, winter: null, rainy: LEAF.green, summer: LEAF.green } as const;

const pieces = (season: Season): PieceSet => ({
  big: tree(CROWN[season], 6, { w: 76, h: 80, crown: WIDE }, season === 'winter'), small: tree(CROWN[season], 2, {}, season === 'winter'),
  stone: stoneLamp(season === 'winter'), feet: footBath, rake, bell, bench: parkBench, lanternRed: lantern('#d8402c', '#ff9a6a', 0xff8a5a), lanternWhite: lantern('#f4e6c8', '#ffffff', 0xffdc9a),
  post: mailBox('#d8342c', '#ff7a6a', '#8a1a1a'), cards: rackOf(['#f8c8d8', '#8ac0e8', '#e0603a', '#dfe8f0']), menu: slate(['TEA', 'AND', 'QUIET']),
});

const at = (piece: string, xs: readonly number[], y: number): Standing[] => xs.map(x => ({ piece, x, y }));

const standing: Standing[] = [
  { piece: 'big', x: 546, y: 176 }, { piece: 'small', x: 748, y: 146 }, { piece: 'big', x: 890, y: 148 }, { piece: 'small', x: 560, y: 292 }, { piece: 'big', x: 960, y: 290 }, { piece: 'small', x: 196, y: 288 },
  ...at('stone', [188, 392, 582, 726, 912], 170), ...at('lanternRed', [182, 258], 126), ...at('lanternWhite', [282, 378], 128), ...at('lanternRed', [928, 1020], 126),
  { piece: 'feet', x: 456, y: 212 }, { piece: 'rake', x: 904, y: 232 }, { piece: 'bell', x: 1016, y: 214 }, { piece: 'bench', x: 812, y: 250 }, { piece: 'post', x: 270, y: 170 }, { piece: 'cards', x: 172, y: 172 }, { piece: 'menu', x: 388, y: 186 }, { piece: 'bench', x: 520, y: 240 },
];

export const kyoto = (season: Season): Backdrop => ({
  w: W, far: [hills(season)],
  near: [ground(season), banks(season), bamboo, chimney, oldHouse(HOUSES.sweets, season, sweets), oldHouse(HOUSES.tea, season, teaRoom), oldHouse(HOUSES.bath, season, bathHouse), wall, oldHouse(HOUSES.curry, season, uncle), stream(season), garden(season), snowCaps(season)],
  pieces: pieces(season), standing,
});
