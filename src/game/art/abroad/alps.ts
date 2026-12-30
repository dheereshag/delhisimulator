import { chance } from '../gali/masonry.ts';
import { INK, label, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { oldLamp, parkBench } from '../trips/furniture.ts';
import { fade, GROUND, keeper, lawn, shelf, slabs, treeLine, type Job, type Standing } from '../trips/kit.ts';
import { fir, glassFront, house, LEAF, lightsOut, litter, mailBox, neon, peaks, pool, rackOf, ridge, slate, snowField, snowOn, tree, type Backdrop, type House, type Season } from './kit.ts';

const W = 1040;
/** The town below, the rock between, and the top. */
export const TOWN = { from: 0, to: 684 } as const;
export const TOP = { from: 742, to: W } as const;
const LAKE = { x: 398, w: 210, top: 125, shore: 186 } as const;

const MOUNT = {
  spring: ['#8a94a4', '#c3cdd8', '#626d7f'], summer: ['#8d96a2', '#c9ced2', '#677180'], rainy: ['#828d9c', '#b5c0cb', '#5d697a'],
  autumn: ['#9a94a0', '#d6cfd0', '#6d6a7c'], winter: ['#94a2b8', '#d5dfec', '#69788f'],
} as const;
const SLOPE = {
  spring: ['#6fa060', '#a5cc7c', '#4c7a4e'], summer: ['#5f9a58', '#96c470', '#3f7048'], rainy: ['#5f9468', '#8fbc84', '#3f6c52'],
  autumn: ['#a88a4a', '#d8b868', '#756038'], winter: ['#c8d6e6', '#ffffff', '#93a5bc'],
} as const;
/** How far down the snow comes. */
const SNOW_LINE = { spring: 74, summer: 46, rainy: 52, autumn: 60, winter: 140 } as const;

const mountains = (season: Season): Job => ({ day: p }) => {
  const line = SNOW_LINE[season];
  ridge(p, W, 128, peaks(138, 92, 0.35), MOUNT[season], (x, y) => y < line + (chance(x >> 2, 7) - 0.5) * 26);
  fade(p, 0, 40, W, 90, '#dfe8f2', 0, 0.4);
  ridge(p, W, 128, x => 34 + 18 * Math.sin(x / 71 + 0.6) + 7 * Math.sin(x / 27), SLOPE[season]);
  treeLine(p, 0, 128, W, 12, season === 'winter' ? ['#6d8a90', '#dfe8f0', '#4a666c'] : ['#3f6e54', '#5f9068', '#2c5342'], 3);
};

const villageLights: Job = ({ day: p, lit }) => {
  for (let i = 0; i < 26; i++) {
    const [x, y] = [Math.round(chance(i, 2) * W), 117 + Math.round(chance(i, 5) * 7)];
    p.rect(x, y, 5, 4, '#e8dccc');
    p.rect(x - 1, y - 2, 7, 2, '#8a4a34');
    lit.rect(x + 1, y + 1, 2, 2, '#ffdc8a');
  }
};

// --- The town ---

/** A steep roof with a wide edge, and whatever has fallen on it. */
function gable(p: Pix, x: number, w: number, top: number, h: number, color: string, light: string, snow: boolean): void {
  for (let j = 0; j < h; j++) {
    const half = Math.round((w / 2 + 6) * (j + 1) / h);
    p.rect(x + w / 2 - half, top + j, half * 2, 1, j % 3 ? color : light);
    if (snow) {
      p.rect(x + w / 2 - half, top + j, half * 2, 1, j % 4 ? '#f6f9fc' : '#dde7f1');
    }
  }
  p.rect(x - 7, top + h, w + 14, 2, INK, 0.55);
}

function flowers(p: Pix, x: number, y: number, w: number, season: Season): void {
  p.rect(x, y, w, 3, '#7a4a30');
  if (season === 'winter') return p.rect(x, y - 2, w, 2, '#ffffff');
  for (let i = 0; i < w; i += 2) p.rect(x + i, y - 2 - i % 3 % 2, 2, 2, ['#e0344a', '#ff7a8a', '#4f8a4a'][i / 2 % 3]);
}

interface Chalet extends House { roof: readonly [string, string]; name: string; board: string; ink: string }

const CHALETS: readonly Chalet[] = [
  { x: 156, w: 74, top: 62, base: GROUND, wall: ['#e8dcc4', '#faf2e2', '#b8a888'], panes: [3, 2, 9, 11], frame: '#7a4a30', roof: ['#8a4434', '#b0604a'], name: 'CHOCOLATE', board: '#4a2a1e', ink: '#ffe2b0' },
  { x: 238, w: 80, top: 70, base: GROUND, wall: ['#a8744a', '#cf9a68', '#744a2c'], panes: [3, 1, 11, 12], frame: '#f0e0c4', roof: ['#6d4634', '#93654c'], name: 'MELTED CHEESE', board: '#e8c04a', ink: '#5a2a14' },
  { x: 326, w: 72, top: 66, base: GROUND, wall: ['#d8866a', '#f0ae90', '#a05a44'], panes: [3, 2, 9, 9], frame: '#fff0dc', roof: ['#5b4a4a', '#806a68'], name: 'MOUNTAIN CURRY', board: '#8a2a3a', ink: '#ffe27a' },
];

const chalets = (season: Season): Job[] => CHALETS.map((one): Job => (s) => {
  const { day: p } = s;
  const { x, w, top, roof, name, board, ink } = one;
  house(s, { ...one, share: 0.8 });
  gable(p, x, w, top - 34, 34, ...roof, season === 'winter');
  p.box(x + w / 2 - 5, top - 16, 10, 10, '#4a3a34', '#8a7060', INK);
  for (let i = 0; i < 3; i++) flowers(p, Math.round(x + w / 3 * i + 4), top + Math.round((GROUND - 38 - top)) - 2, Math.round(w / 3) - 8, season);
  glassFront(s, x + 6, GROUND, w - 12, 30, '#5a3a2a', '#ffd090', q => INSIDE[name](q, x + 6, w - 12));
  neon(s, x + 4, GROUND - 42, w - 8, name, board, ink);
});

const INSIDE: Readonly<Record<string, (q: Pix, x: number, w: number) => void>> = {
  CHOCOLATE: (q, x, w) => {
    for (const y of [130, 138, 146]) shelf(q, x + 2, y, w - 22, ['#5a3020', '#8a5030', '#f4e6d0', '#c8342c', '#d8a13f'], [5, 4]);
    keeper(q, x + w - 14, 126, '#f1efe8', { skin: '#f0cdb0', hair: '#c8a060' });
  },
  'MELTED CHEESE': (q, x, w) => {
    for (const dx of [6, 40]) {
      q.box(x + dx, 140, 22, 3, '#c99a6b', '#f0cba0', '#7d5a3a');
      q.rect(x + dx + 10, 143, 2, 9, '#3a2a22');
      q.oval(x + dx + 11, 137, 5, 2, '#c8342c');
      q.oval(x + dx + 11, 135, 4, 1, '#ffd85a');
    }
    keeper(q, x + 32, 125, '#c8342c', { skin: '#eac4a4', hair: '#5a4030' });
    q.rect(x, 122, w, 1, '#ffe6b0');
  },
  'MOUNTAIN CURRY': (q, x, w) => {
    keeper(q, x + 26, 124, '#2f5a4a', { skin: '#8a5a3c', hair: '#d8d4cc' });
    q.box(x + 2, 140, w - 4, 12, '#8a4a2a', '#c98d5a', '#4a2414');
    for (let i = 0; i < 5; i++) q.oval(x + 9 + i * 11, 138, 3, 2, ['#e8a02a', '#c8442a', '#5f8a3a', '#f0c860', '#ffd85a'][i]);
  },
};

const station: Job = s => {
  const { day: p, lit } = s;
  p.box(0, 92, 148, 9, '#8d959b', '#d3dade', '#59626a');
  p.rect(0, 101, 148, 51, '#d8d4c8');
  p.specks(0, 101, 148, 51, ['#ece8dc', '#b8b3a4'], 150, 2, 0.4);
  for (const x of [8, 56, 104]) {
    p.rect(x, 112, 30, 26, '#4f6a78');
    lit.rect(x, 112, 30, 26, '#ffe0a0', 0.8);
    p.rect(x + 14, 112, 2, 26, '#e8e4d8');
  }
  p.oval(48, 105, 10, 10, INK);
  for (const q of [p, lit]) {
    q.oval(48, 105, 9, 9, '#ffffff');
    q.rect(48, 98, 1, 8, INK);
    q.line(48, 105, 53, 108, INK);
    q.oval(48, 105, 1, 1, '#d8342c');
  }
  neon(s, 78, 101, 52, 'LAKESIDE', '#2f5a9a', '#ffffff');
  pool(lit, 70, 172, 70, 12, '#ffe0a0');
};

// --- Up ---

const cableHouse: Job = s => {
  const { day: p } = s;
  house(s, { x: 612, w: 70, top: 78, base: GROUND, wall: ['#b8bec4', '#dfe4e8', '#858d95'], panes: [3, 1, 14, 10], share: 0.9, shop: 44 });
  p.rect(618, 110, 58, 42, '#2f3840');
  glassFront(s, 622, GROUND, 50, 34, '#3f4a54', '#dff0ff', (q) => {
    keeper(q, 632, 126, '#d8342c', { skin: '#eac4a4', cap: '#26303c' });
    q.box(624, 140, 22, 12, '#8d959b', '#d3dade', '#59626a');
  });
  neon(s, 614, 100, 66, 'TO THE TOP', '#d8342c', '#ffffff');
};

/** Where the rock begins and ends at one height. */
const edgesOf = (y: number): readonly [number, number] => [686 + Math.round(Math.sin(y / 11) * 4 + (300 - y) * 0.05), 745 + Math.round(Math.sin(y / 9 + 2) * 3)];

const rock = (season: Season): Job => ({ day: p }) => {
  for (let y = 0; y < 300; y++) {
    const [left, right] = edgesOf(y);
    p.rect(left, y, right - left, 1, '#7d8592');
    p.rect(left, y, 4, 1, '#a9b2bd');
    p.rect(right - 6, y, 6, 1, '#59616e');
  }
  for (let i = 0; i < 90; i++) {
    const y = Math.round(chance(i, 2) * 290);
    const [left, right] = edgesOf(y);
    const x = left + 5 + Math.round(chance(i, 1) * (right - left - 22));
    p.line(x, y, x + 6, y + 8, i % 2 ? '#59616e' : '#a9b2bd', 0.7);
    if (y < SNOW_LINE[season] + 60 || season === 'winter') p.rect(x, y, 9, 2, '#ffffff', 0.9);
  }
};

const cable: Job = ({ day: p }) => {
  for (const dy of [0, 5]) wire(p, 650, 74 + dy, 800, 26 + dy, 10, '#3a424c');
  p.box(690, 34, 6, 60, '#7d868e', '#b8c0c6', '#4b535b');
  p.rect(682, 34, 22, 4, '#4b535b');
};

/** Four thousand metres of nothing at all, and a hut with soup. */
const summit: Job = ({ day: p }) => {
  p.rect(744, 150, 296, 46, '#dfe8f2');
  for (let x = 744; x < W; x++) {
    const h = Math.round(crest(x));
    for (let j = 0; j < h; j++) p.dot(x, GROUND - h + j, crest(x - j * 0.6 + 3) > crest(x - j * 0.6 - 3) ? '#f4f8fc' : '#b9c9de');
    p.rect(x, GROUND - h, 1, 2, '#ffffff');
  }
};

const crest = (x: number): number => 26 + 30 * Math.abs(((x - 700) / 74) % 2 - 1) + 9 * Math.abs(((x - 690) / 21) % 2 - 1);

const hut: Job = s => {
  const { day: p, lit } = s;
  house(s, { x: 770, w: 84, top: 100, base: GROUND, wall: ['#8a5a3a', '#b8845a', '#5a3822'], panes: [1, 1, 2, 2], share: 0, shop: 50 });
  gable(p, 770, 84, 64, 34, '#ffffff', '#dfe8f2', true);
  for (let y = 104; y < GROUND; y += 6) p.rect(770, y, 84, 1, '#5a3822', 0.6);
  glassFront(s, 780, GROUND, 64, 26, '#5a3420', '#ffc070', (q) => {
    keeper(q, 806, 130, '#3f6a4a', { skin: '#eac4a4', hair: '#e8e4dc' });
    q.box(782, 143, 60, 9, '#8a6244', '#c99a6b', '#4a2f20');
  });
  neon(s, 788, 112, 48, 'SOUP AND BED', '#2f5a4a', '#fff0c8');
  p.rect(836, 52, 6, 22, '#7d6a5a');
  lit.oval(839, 50, 5, 3, '#ffb070', 0.2);
};

// --- Under his feet ---

const ground = (season: Season): Job => ({ day: p, lit }) => {
  slabs(p, 0, GROUND, 398, 44, ['#bdb6a6', '#d8d2c2', '#918a7a'], [16, 8], 4);
  slabs(p, 398, LAKE.shore, 340, 114, ['#bdb6a6', '#d8d2c2', '#918a7a'], [16, 8], 9);
  slabs(p, 598, GROUND, 90, 40, ['#aeb2b2', '#ccd0d0', '#84898a'], [20, 10], 9);
  lawn(p, 0, 196, 398, 104, season === 'winter' ? ['#eaf0f7', '#ffffff', '#c8d6e6'] : season === 'autumn' ? ['#a8a058', '#ccc478', '#7a7440'] : ['#7fb060', '#a8d07c', '#5a8a4a'], 3);
  slabs(p, 0, 226, 398, 30, ['#c8bfa8', '#e0d8c4', '#9a917a'], [14, 7], 6);
  p.box(398, LAKE.shore - 4, 200, 5, '#8d959b', '#d3dade', '#59626a');
  jetty(p);
  if (season === 'winter') winterTown(p);
  snowField(p, 738, GROUND, 302, 148, [[176, 20], [236, 26]]);
  for (const [x, w] of [[156, 242], [612, 70]] as const) fade(p, x, GROUND, w, 8, INK, 0.36, 0);
  for (const { x, w } of CHALETS) pool(lit, x + w / 2, 170, w / 2 + 6, 10, '#ffc878');
  pool(lit, 812, 172, 52, 11, '#ffb870');
  pool(lit, 646, 174, 44, 10, '#dff0ff');
  if (season === 'spring') litter(p, 0, 198, 398, 100, ['#ffffff', '#ffe06a', '#f0a0c0'], 260, 5);
  if (season === 'autumn') litter(p, 0, 160, 600, 138, ['#eec24a', '#c87a2c', '#e0a03a'], 300, 5);
};

function jetty(p: Pix): void {
  for (let i = 0; i < 9; i++) p.box(486, 146 + i * 5, 26, 5, i % 2 ? '#9a7454' : '#a8825e', '#cda47c', '#5f4430');
  for (const x of [484, 511]) for (const y of [142, 164]) p.box(x, y, 4, 20, '#7d5a40', '#b08a68', '#4a3322');
}

function winterTown(p: Pix): void {
  snowField(p, 0, 158, 740, 142, [[166, 24], [228, 26]]);
  p.clear(398, 158, 200, LAKE.shore - 162);
  p.box(398, LAKE.shore - 4, 200, 5, '#f4f8fc', '#ffffff', '#a8b8ca');
  jetty(p);
  snowOn(p, 0, 93, 148);
  snowOn(p, 611, 76, 72);
}

// --- What stands about ---

/** Three and a half metres of wood, for telling the next valley that supper is ready. */
const horn: Piece = {
  w: 60, h: 26, outline: true, shade: 48,
  draw: (p) => {
    for (let i = 0; i < 44; i++) p.rect(4 + i, 5 + Math.round(i * 0.36), 1, 2 + Math.round(i / 18), i % 9 ? '#c08a54' : '#8a5a34');
    p.oval(51, 20, 6, 5, '#d8a468');
    p.oval(53, 20, 3, 3, '#5a3420');
  },
};

const sledge: Piece = {
  w: 30, h: 16, outline: true, shade: 26, solid: [[-12, -4, 24, 4]],
  draw: (p) => {
    p.rect(3, 5, 22, 3, '#c8342c');
    p.rect(3, 5, 22, 1, '#f0786a');
    for (const x of [7, 14, 21]) p.rect(x, 8, 2, 4, '#8a5a34');
    p.rect(2, 12, 24, 2, '#b98a5e');
    p.line(26, 12, 28, 6, '#b98a5e');
  },
};

const signpost: Piece = {
  w: 40, h: 46, outline: true, shade: 10, solid: [[-2, -3, 4, 3]],
  draw: (p) => {
    p.rect(19, 4, 3, 41, '#7d6a5a');
    for (const [y, x, words] of [[5, 6, 'DOWN'], [15, 10, 'NORTH'], [25, 4, 'DELHI']] as const) {
      p.box(x, y, 28, 9, '#f0c83a', '#ffe88a', '#a8841a');
      label(p, x + 14, y + 2, words, INK);
    }
  },
};

const telescope: Piece = {
  w: 20, h: 32, outline: true, shade: 12, solid: [[-4, -3, 8, 3]],
  draw: (p) => {
    p.rect(9, 12, 3, 19, '#6d767e');
    p.box(3, 5, 14, 8, '#3f6a8a', '#8ab8d8', '#24425a');
    p.rect(1, 7, 3, 4, INK);
    p.rect(16, 6, 3, 6, '#d8e8f0');
  },
};

const rail: Piece = {
  w: 60, h: 18, outline: true, shade: 0, solid: [[-29, -3, 58, 3]],
  draw: (p) => {
    for (const x of [3, 29, 55]) p.rect(x, 2, 2, 15, '#8d959b');
    for (const y of [3, 9]) p.rect(1, y, 58, 1, '#c9d0d6');
  },
};

const pieces = (season: Season): PieceSet => {
  const snow = season === 'winter';
  return {
    fir: fir(62, snow), firHigh: fir(56, true), tree: tree(({ spring: LEAF.white, summer: LEAF.green, rainy: LEAF.green, autumn: LEAF.gold, winter: null } as const)[season], 3, {}, snow),
    lamp: oldLamp, bench: parkBench, horn, sledge, signpost, telescope, rail, post: mailBox('#f0c83a', '#ffe88a', '#a8841a'), cards: rackOf(['#8ac0e8', '#ffffff', '#c8342c', '#7fb060']), menu: slate(['CHEESE', 'IN A', 'POT']),
  };
};

const at = (piece: string, xs: readonly number[], y: number): Standing[] => xs.map(x => ({ piece, x, y }));

const standing: Standing[] = [
  ...at('lamp', [146, 408, 590], 196), { piece: 'bench', x: 446, y: 212 }, { piece: 'bench', x: 552, y: 212 }, { piece: 'post', x: 234, y: 168 }, { piece: 'cards', x: 152, y: 168 }, { piece: 'menu', x: 322, y: 172 },
  ...at('tree', [40, 372], 292), { piece: 'tree', x: 210, y: 296 }, ...at('fir', [602, 672], 286), { piece: 'fir', x: 640, y: 296 },
  ...at('firHigh', [756, 870], 172), { piece: 'signpost', x: 762, y: 214 }, { piece: 'sledge', x: 884, y: 196 }, { piece: 'horn', x: 952, y: 190 }, { piece: 'telescope', x: 1012, y: 182 }, ...at('rail', [974, 1012], 168), { piece: 'firHigh', x: 1022, y: 288 }, { piece: 'bench', x: 836, y: 246 },
];

export const alps = (season: Season): Backdrop => ({
  w: W, far: [mountains(season), villageLights, lightsOut(126)],
  near: [ground(season), station, ...chalets(season), cable, cableHouse, summit, rock(season), hut],
  water: { axis: 126, top: LAKE.top }, pieces: pieces(season), standing,
});
