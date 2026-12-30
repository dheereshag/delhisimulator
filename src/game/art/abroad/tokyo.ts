import { chance } from '../gali/masonry.ts';
import type { Sheets } from '../gali/openings.ts';
import { awning, INK, label, title, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { bin, parkBench } from '../trips/furniture.ts';
import { fade, GROUND, keeper, shelf, slabs, type Job, type Standing } from '../trips/kit.ts';
import { glassFront, halo, hanging, house, lampPost, lantern, lattice, LEAF, lightsOut, litter, mailBox, neon, pool, slate, snowOn, strips, tileRoof, towers, tree, type Backdrop, type Season } from './kit.ts';

const W = 1240;
/** Where the great crossing opens between the houses. */
export const CROSSING = { x: 342, w: 268 } as const;
/** The rails run over everything, behind the houses. */
export const RAILS = 84;

// --- Far away ---

const skyline = towers([
  { x: 0, w: 38, h: 118, wall: '#9aa3b4', glass: '#5f788c' }, { x: 44, w: 26, h: 142, wall: '#b8b4b8', glass: '#6d8494', crown: 'mast' }, { x: 76, w: 44, h: 98, wall: '#8a93a6', glass: '#56707f' },
  { x: 124, w: 34, h: 128, wall: '#a8a4ae', glass: '#647c8c', crown: 'step' }, { x: 170, w: 40, h: 100, wall: '#989fb0', glass: '#5d7585' },
  { x: 260, w: 32, h: 120, wall: '#a3a9b8', glass: '#64808f' }, { x: 296, w: 44, h: 146, wall: '#8f98ac', glass: '#587284', crown: 'step' }, { x: 344, w: 30, h: 110, wall: '#b4b0b6', glass: '#6d8592' },
  { x: 378, w: 46, h: 132, wall: '#99a1b3', glass: '#5c7788', crown: 'mast' }, { x: 428, w: 28, h: 154, wall: '#a9afbd', glass: '#66808f' }, { x: 460, w: 42, h: 112, wall: '#8c95a8', glass: '#56707f', crown: 'slope' },
  { x: 520, w: 36, h: 128, wall: '#a5a4b0', glass: '#60798a' }, { x: 720, w: 40, h: 104, wall: '#98a0b2', glass: '#5a7383' }, { x: 860, w: 34, h: 118, wall: '#a6abb9', glass: '#647d8c' }, { x: 960, w: 44, h: 96, wall: '#8d96a9', glass: '#587183' },
], 160, 0.6);

const viaduct: Job = ({ day: p, lit }) => {
  lit.clear(0, RAILS, W, 14);
  p.rect(0, RAILS, W, 12, '#7d858c');
  p.rect(0, RAILS, W, 2, '#c3cbd0');
  p.rect(0, RAILS + 10, W, 3, '#4b5358');
  for (let x = 14; x < W; x += 64) {
    lit.clear(x, RAILS, 10, 80);
    p.box(x, RAILS + 12, 10, 66, '#8d959b', '#c3cbd0', '#5b6368');
    p.rect(x + 24, RAILS - 16, 1, 16, '#4b5358');
    p.rect(x + 18, RAILS - 15, 8, 1, '#4b5358');
  }
};

// --- The station ---

const station: Job = s => {
  const { day: p, lit } = s;
  p.rect(0, 100, 152, 52, '#c9cbc8');
  p.specks(0, 100, 152, 52, ['#dfe2de', '#a8aca9'], 160, 3, 0.4);
  p.box(-1, 96, 156, 6, '#5f8f5a', '#9acb8e', '#3a5f3a');
  glassFront(s, 14, GROUND, 84, 36, '#dfe6e4', '#eaf4ff', (q) => {
    for (let x = 18; x < 94; x += 15) {
      q.box(x, 135, 6, 17, '#8d9aa2', '#d8e2e6', '#5b666c');
      q.rect(x + 1, 137, 4, 2, x === 48 ? '#e0453a' : '#4fc06a');
    }
    q.rect(14, 118, 84, 8, '#26303c');
    for (const [i, c] of ['#ffc04a', '#7fe08a', '#ffc04a', '#ff8a6a'].entries()) q.text(18 + i * 20, 120, ['0902', '0905', '0911', '0914'][i], c);
  });
  neon(s, 12, 100, 88, 'MAIN CROSSING', '#2f6a44', '#ffffff');
  mapBoard(p);
  lit.oval(56, 162, 60, 10, '#eaf4ff', 0.12);
};

function mapBoard(p: Pix): void {
  p.box(108, 112, 34, 28, '#f4f4ee', '#ffffff', '#8d9599');
  for (const [i, c] of ['#d8433a', '#3f7dc0', '#4fa05a', '#e0a030', '#8a5ab0'].entries()) {
    p.line(111, 116 + i * 5, 124, 122 + (i * 7) % 14, c);
    p.line(124, 122 + (i * 7) % 14, 139, 115 + (i * 9) % 21, c);
  }
  p.oval(125, 126, 2, 2, '#ffffff');
}

// --- Either side of the crossing ---

const PANES = { glass: '#48626f', frame: '#d8dce0' } as const;

const cornerHouse: Job = s => {
  const { day: p, lit } = s;
  house(s, { x: 158, w: 180, top: 6, base: GROUND, wall: ['#b9bcc4', '#dfe1e6', '#8a8d97'], panes: [9, 4, 12, 17], ...PANES, share: 0.7 });
  screen(s, 196, 12, 104, 48);
  glassFront(s, 164, GROUND, 104, 36, '#4a382e', '#ffd9a0', (q) => {
    for (let i = 0; i < 4; i++) {
      q.box(170 + i * 25, 138, 16, 3, '#c99a6b', '#f0cba0', '#7d5a3a');
      q.rect(177 + i * 25, 141, 2, 11, '#3a2a22');
      keeper(q, 173 + i * 25, 124, ['#e8e2d4', '#3f5a7a', '#c8606a', '#4a4a52'][i], { skin: '#e8c09c', hair: ['#2a2020', '#5a3a28', '#211b1a', '#8a8488'][i] });
      q.oval(178 + i * 25, 121, 4, 2, '#ffe6b0');
    }
  });
  neon(s, 164, 103, 104, 'COFFEE SECOND FLOOR', '#3a2a22', '#ffe6b0');
  hanging(s, 322, 24, 'BOOKS', '#2f5f9a', '#ffffff');
  glassFront(s, 276, GROUND, 56, 36, '#e8e0ea', '#ffd6ec', (q) => {
    for (let i = 0; i < 3; i++) {
      q.rect(281 + i * 17, 126, 9, 18, ['#c23a5a', '#26303c', '#e8c060'][i]);
      q.oval(285 + i * 17, 123, 3, 3, '#e8d8c8');
    }
  });
  neon(s, 276, 103, 56, 'GIFTS', '#c23a6a', '#ffffff');
  p.rect(158, 98, 180, 3, '#8a8d97');
  lit.clear(158, 150, 180, 2);
};

/** Eight metres of somebody drinking tea, very slowly. */
function screen({ day: p, lit }: Sheets, x: number, y: number, w: number, h: number): void {
  for (const q of [p, lit]) {
    q.box(x, y, w, h, '#1d2430', '#5b6a7a', INK);
    fade(q, x + 2, y + 2, w - 4, h - 4, '#ff6a9a', 0.95, 0.5);
    fade(q, x + 2, y + 2 + (h >> 1), w - 4, (h >> 1) - 4, '#ffd06a', 0, 0.85);
    q.oval(x + 26, y + 24, 9, 11, '#f0c8a4');
    q.rect(x + 16, y + 11, 20, 8, '#2a1c24');
    q.rect(x + 16, y + 18, 3, 14, '#2a1c24');
    q.rect(x + 20, y + 34, 14, 12, '#ffffff');
    q.rect(x + 22, y + 24, 3, 1, INK);
    q.rect(x + 29, y + 24, 3, 1, INK);
    q.box(x + 36, y + 24, 7, 11, '#4fae6a', '#a8e8a8', '#2a6a40');
    title(q, x + 72, y + 12, 'SLOW', '#ffffff', '#a8305a');
    title(q, x + 72, y + 26, 'TEA', '#ffffff', '#a8305a');
  }
  halo(lit, x, y, w, h, '#ff9ac0');
}

const crossingRoad: Job = ({ day: p, lit }) => {
  const { x, w } = CROSSING;
  const middle = x + w / 2;
  for (let i = 0; i < 22; i++) {
    const half = 30 + i * i * 0.21;
    p.rect(middle - half, 130 + i, half * 2, 1, '#565a63');
    lit.clear(middle - half - 5, 130 + i, half * 2 + 10, 1);
    if (i % 5 < 3) p.rect(middle - 1, 130 + i, 2, 1, '#e8e8e2');
    p.rect(middle - half - 5, 130 + i, 5, 1, '#a9adb0');
    p.rect(middle + half, 130 + i, 5, 1, '#a9adb0');
  }
};

/** The street beyond it: every house has something to say, and they all say it at once. */
const canyon: Job = (s) => {
  const { day: p, lit } = s;
  const signs = [['#e0347a', '#ffffff'], ['#2ab0c8', '#fff6d8'], ['#f0a02a', '#3a1a14'], ['#5a4ad0', '#ffffff'], ['#3f9a5a', '#fff6d8'], ['#d8402c', '#ffe9a0']] as const;
  for (let i = 0; i < 3; i++) for (const left of [true, false]) {
    const [w, top] = [38 - i * 9, 30 + i * 22];
    const x = left ? CROSSING.x + [0, 38, 67][i] : CROSSING.x + CROSSING.w - [38, 67, 87][i];
    house(s, { x, w, top, base: GROUND - 14 - i * 6, wall: [['#a8a2ae', '#c8c3cc', '#77717f'], ['#8f97a6', '#b5bcc8', '#636b7a'], ['#b0a79f', '#d0c8bf', '#7d756e']][(i + Number(left)) % 3] as [string, string, string], panes: [3 - Number(i > 1), 5 - i, 6, 7], glass: '#4a6270', share: 0.75, shop: 18 });
    const [board, ink] = signs[(i * 2 + Number(left)) % signs.length];
    const [other, pen] = signs[(i * 2 + Number(left) + 3) % signs.length];
    hanging(s, left ? x + w - 6 : x - 3, top + 6 + i * 4, [['HOTEL', 'SUSHI'], ['KARAOKE', 'HATS'], ['TEA', 'JAZZ']][i][Number(left)], board, ink);
    neon(s, x + 3, GROUND - 34 - i * 6, w - 8, ['OPEN', 'YES', ''][i], other, pen);
    p.rect(x, GROUND - 22 - i * 6, w, 8, '#2f2a38');
    lit.rect(x + 2, GROUND - 22 - i * 6, w - 4, 8, ['#ffd0a0', '#ff9ad0', '#a0e0ff'][i], 0.8);
  }
};

const gamesHouse: Job = s => {
  house(s, { x: 614, w: 78, top: 14, base: GROUND, wall: ['#5f5470', '#8a7ca0', '#3e364c'], panes: [4, 4, 12, 13], glass: '#3f4a63', frame: '#8a7ca0', lamps: ['#ff9ad0', '#8ad8ff', '#ffe08a'], share: 0.85 });
  neon(s, 618, 92, 70, 'GAMES', '#e0347a', '#fff0a0', true);
  hanging(s, 612, 22, 'PLAY', '#2ab0c8', '#ffffff');
  glassFront(s, 620, GROUND, 66, 36, '#2f2642', '#ff9ad8', (q) => {
    for (let i = 0; i < 3; i++) clawBox(q, 624 + i * 21, 122, ['#ff5a9a', '#4ac8e8', '#ffd04a'][i]);
  }, 0.06);
};

function clawBox(q: Pix, x: number, y: number, color: string): void {
  q.box(x, y, 17, 30, color, '#ffffff', INK);
  q.rect(x + 2, y + 4, 13, 15, '#e8f4ff');
  q.rect(x + 8, y + 4, 1, 5, '#7d868c');
  q.rect(x + 6, y + 8, 5, 2, '#b8c0c4');
  for (const [dx, c] of [[3, '#ff8a5a'], [7, '#8ad070'], [11, '#ffd06a']] as const) q.oval(x + dx + 1, y + 17, 2, 2, c);
  q.rect(x + 3, y + 21, 5, 2, '#26202e');
  q.oval(x + 12, y + 22, 1, 1, '#ff3a4a');
}

const store: Job = s => {
  const { day: p } = s;
  house(s, { x: 696, w: 128, top: 44, base: GROUND, wall: ['#d3cfc4', '#efece2', '#a39f94'], panes: [7, 2, 10, 14], ...PANES });
  glassFront(s, 700, GROUND, 120, 36, '#f4f8f4', '#f4ffff', (q) => {
    for (const y of [124, 132, 140, 148]) shelf(q, 704, y, 70, ['#e84a4a', '#4ab06a', '#f0c04a', '#4a8ad0', '#ffffff', '#f08a3a', '#b06ac0'], [3, 5]);
    q.box(782, 134, 34, 18, '#e8ece8', '#ffffff', '#a8b0a8');
    keeper(q, 794, 119, '#3f9a5a', { skin: '#e8c09c' });
    for (let i = 0; i < 4; i++) q.rect(784 + i * 5, 131, 4, 3, i % 2 ? '#f4e6bc' : '#3a3a34');
  });
  for (const q of [s.day, s.lit]) {
    q.rect(696, 102, 128, 13, '#ffffff');
    q.rect(696, 102, 128, 3, '#3f9a5a');
    q.rect(696, 112, 128, 2, '#f08a2a');
    label(q, 760, 106, 'DAY AND NIGHT AND DAY', '#2f6a44');
  }
  halo(s.lit, 696, 102, 128, 13, '#eaffef');
  p.rect(776, 116, 1, 36, '#a8b0a8');
};

// --- The side street ---

const WOOD = ['#6d4a36', '#94694c', '#432c20'] as const;

const noodles: Job = s => {
  const { day: p } = s;
  house(s, { x: 836, w: 84, top: 62, base: GROUND, wall: WOOD, panes: [3, 1, 18, 16], frame: '#432c20', glass: '#6d6a58' });
  tileRoof(p, 836, 54, 84, 8, ['#5b6570', '#8d99a4', '#3a424c']);
  glassFront(s, 840, GROUND, 76, 36, '#5a3424', '#ffb45a', (q) => {
    shelf(q, 844, 130, 68, ['#e8d8b8', '#b8483a', '#3f5a7a', '#d8a13f'], [4, 5]);
    keeper(q, 862, 124, '#f1efe8', { skin: '#dcb08a', cap: '#2f4a7a' });
    q.box(842, 140, 72, 5, '#b98a5e', '#e8bc8a', '#6b4a34');
    for (let i = 0; i < 4; i++) q.oval(850 + i * 17, 138, 4, 2, i % 2 ? '#c8342c' : '#f4ecd8');
  });
  for (const q of [s.day, s.lit]) strips(q, 842, 117, 72, 12, '#2f4a7a', '#ffffff');
  neon(s, 846, 102, 64, 'NOODLES', '#b8342c', '#fff0c8');
};

const curry: Job = s => {
  const { day: p } = s;
  house(s, { x: 928, w: 70, top: 74, base: GROUND, wall: ['#c8643a', '#ec9a68', '#8a3c22'], panes: [3, 1, 13, 13], frame: '#ffe2a0' });
  glassFront(s, 934, GROUND, 58, 36, '#6a2f2a', '#ffc873', (q) => {
    keeper(q, 958, 122, '#f4e6d0', { skin: '#96623e', hair: '#a39d95' });
    q.box(936, 138, 54, 14, '#8a4a2a', '#c98d5a', '#4a2414');
    for (let i = 0; i < 5; i++) q.oval(942 + i * 11, 136, 3, 2, ['#e8a02a', '#c8442a', '#5f8a3a', '#f0c860', '#a8582a'][i]);
  });
  awning(p, 931, 114, 64, 6, '#f08a2c', '#fff0c8');
  neon(s, 932, 101, 62, 'CURRY PALACE', '#8a2a3a', '#ffe27a');
};

const capsules: Job = s => {
  house(s, { x: 1006, w: 76, top: 30, base: GROUND, wall: ['#7d8a94', '#aab8c2', '#56626c'], panes: [6, 5, 7, 6], frame: '#c3cdd4', glass: '#35444f', share: 0.6 });
  glassFront(s, 1014, GROUND, 30, 34, '#3a4650', '#cfeaff', (q) => {
    keeper(q, 1026, 124, '#26303c', { skin: '#e8c09c' });
    q.box(1016, 138, 26, 14, '#aab8c2', '#e8f0f4', '#6d7a84');
  });
  neon(s, 1010, 104, 68, 'SLEEP IN A BOX', '#26406a', '#d8f0ff');
  lattice(s, 1052, 122, 24, 30, '#56626c', '#ffe6b0');
};

const alleyWires: Job = ({ day: p }) => {
  for (const [y, sag] of [[52, 9], [56, 13], [61, 10]] as const) {
    wire(p, 820, y, 926, y + 14, sag);
    wire(p, 926, y + 14, 1008, y - 8, sag);
  }
};

// --- The shrine at the end of it ---

const shrine = (season: Season): Job => s => {
  const { day: p, lit } = s;
  p.rect(1090, 70, 150, 82, '#33524a');
  for (let i = 0; i < 26; i++) p.oval(1092 + (i * 37) % 150, 72 + (i * 23) % 56, 11, 9, ['#2c5044', '#3f6f52', '#24463c'][i % 3]);
  p.box(1086, 128, 154, 24, '#8d938c', '#c3c9c0', '#5b625c');
  for (let x = 1090; x < 1240; x += 14) p.rect(x, 130, 1, 22, '#5b625c', 0.6);
  p.box(1150, 104, 62, 48, '#7a4a34', '#a87050', '#4a2a1e');
  lattice(s, 1160, 118, 42, 30, '#5a2a1e');
  tileRoof(p, 1152, 88, 58, 14, ['#4f7a6a', '#8ab8a0', '#2f5246'], season === 'winter');
  p.box(1156, 148, 50, 6, '#a8ada4', '#d8dcd2', '#6d746c');
  p.rect(1181, 104, 1, 24, '#d8a13f');
  p.oval(1181, 106, 3, 3, '#e8c060');
  p.rect(1158, 112, 46, 3, '#e8dcb8');
  for (let i = 0; i < 6; i++) p.line(1163 + i * 8, 115, 1160 + i * 8, 121, '#ffffff');
  lit.oval(1181, 140, 34, 18, '#ffb45a', 0.12);
};

// --- What it all stands on ---

const TAR = ['#5f636c', '#787d86', '#484b54'] as const;

const ground = (season: Season): Job => ({ day: p, lit }) => {
  slabs(p, 0, GROUND, W, 40, ['#b8b8b4', '#d3d4cf', '#8f908d'], [20, 10], 5);
  p.box(0, 191, W, 4, '#d8d8d2', '#ffffff', '#85867f');
  p.rect(0, 195, W, 105, TAR[0]);
  p.specks(0, 195, W, 105, [TAR[1], TAR[2], '#8a8f98'], 5200, 9, 0.5);
  crossingStripes(p);
  slabs(p, 1096, GROUND, 144, 148, ['#a9ada2', '#c9cdc1', '#7d8278'], [18, 12], 8);
  slabs(p, 806, 195, 290, 105, ['#8d8a88', '#aaa7a4', '#67656a'], [16, 8], 12);
  tactile(p);
  fade(p, 0, GROUND, W, 9, INK, 0.36, 0);
  underLights(lit);
  fallen(p, season);
};

/** Yellow tiles that tell feet where to go. */
function tactile(p: Pix): void {
  for (const [x, w] of [[0, 330], [622, 470]] as const) {
    p.rect(x, 176, w, 5, '#d8a92c');
    for (let i = 0; i < w; i += 4) p.rect(x + i, 177, 1, 3, '#f4d46a');
  }
}

function crossingStripes(p: Pix): void {
  const { x, w } = CROSSING;
  p.rect(x, GROUND, w, 148, TAR[0]);
  p.specks(x, GROUND, w, 148, [TAR[1], TAR[2]], 1500, 4, 0.5);
  for (let i = 0; i < 13; i++) p.rect(x + 6 + i * 20, 200, 11, 34, '#e8e8e2', 0.9);
  for (let i = 0; i < 6; i++) for (const left of [x - 44, x + w + 4]) p.rect(left, 200 + i * 16, 40, 9, '#e8e8e2', 0.9);
  for (let i = 0; i < 9; i++) {
    const at = 238 + i * 7;
    p.rect(x + 40 + i * 18, at, 15, 4, '#dcdcd6', 0.8);
    p.rect(x + w - 54 - i * 18, at, 15, 4, '#dcdcd6', 0.8);
  }
}

function underLights(lit: Pix): void {
  pool(lit, 60, 206, 70, 12, '#dcecff');
  pool(lit, 250, 208, 84, 13, '#ffb0c8', 0.13);
  pool(lit, 476, 226, 120, 34, '#ffd6e4', 0.07);
  pool(lit, 654, 206, 48, 11, '#ff8ac8', 0.18);
  pool(lit, 760, 206, 74, 12, '#eafff4', 0.16);
  pool(lit, 878, 204, 52, 11, '#ffb060', 0.17);
  pool(lit, 963, 204, 42, 10, '#ffa860', 0.16);
}

function fallen(p: Pix, season: Season): void {
  if (season === 'winter') {
    for (const [x, w] of [[158, 180], [614, 78], [696, 128]] as const) snowOn(p, x - 1, x === 158 ? 3 : x === 614 ? 11 : 41, w + 2);
    for (let x = 0; x < W; x += 6) if (x < CROSSING.x || x > CROSSING.x + CROSSING.w) p.rect(x, 193 - Math.round(chance(x, 3) * 3), 6, 2 + Math.round(chance(x, 3) * 3), '#eef3f8');
    p.rect(1096, 154, 144, 146, '#f0f4f8', 0.6);
    litter(p, 1096, 154, 144, 144, ['#ffffff', '#c8d6e6'], 160, 4);
  } else if (season === 'spring') litter(p, 1040, 160, 200, 136, ['#ffd6e4', '#f8b0cc', '#fff2f6'], 420, 2);
  else if (season === 'autumn') litter(p, 1060, 160, 180, 136, ['#e0603a', '#c8342c', '#eec24a'], 260, 2);
  else if (season === 'rainy') litter(p, 1096, 160, 144, 130, ['#5f9a50', '#7fb86a'], 60, 2);
}

// --- What stands about ---

/** Hot ones on the left, cold ones on the right, and soup in the middle for reasons nobody questions. */
const vending = (color: string, light: string): Piece => ({
  w: 24, h: 40, outline: true, shade: 22, solid: [[-10, -6, 20, 6]], lamps: [{ x: 0, y: -26, scale: 0.6, tint: 0xe8f4ff }],
  draw: p => machine(p, color, light, '#dfe8ec'),
  lit: p => machine(p, color, light, '#ffffff'),
});

function machine(p: Pix, color: string, light: string, glass: string): void {
  p.box(2, 1, 20, 38, color, light, INK);
  p.rect(4, 4, 16, 19, glass);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) p.rect(5 + i * 3, 6 + j * 6, 2, 4, ['#e84a3a', '#3f8fd0', '#f0c04a', '#4fae6a', '#7a4a34', '#ffffff'][(i * 2 + j) % 6]);
  p.rect(4, 11, 16, 1, '#3f7dc0');
  p.rect(4, 17, 16, 1, '#e0453a');
  p.rect(5, 26, 5, 3, '#26202e');
  p.rect(14, 26, 4, 5, light);
  p.rect(5, 33, 13, 4, '#26202e');
}

/** Choose first, pay first, sit down, say nothing. */
const ticketMachine: Piece = {
  w: 22, h: 36, outline: true, shade: 20, solid: [[-9, -5, 18, 5]], lamps: [{ x: 0, y: -22, scale: 0.4, tint: 0xffe0b0 }],
  draw: (p) => {
    p.box(2, 1, 18, 34, '#c8ccd0', '#ffffff', '#7d868c');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) p.box(4 + i * 5, 4 + j * 4, 4, 3, ['#f0c04a', '#f4f4f0', '#e8705a', '#8ac0e8'][(i + j) % 4], '#ffffff', '#8d959b');
    p.rect(5, 22, 7, 2, INK);
    p.rect(14, 21, 3, 4, '#e0453a');
    p.rect(5, 28, 12, 4, '#26202e');
    p.rect(8, 27, 5, 4, '#ffffff');
  },
};

const redGate = (season: Season): Piece => ({
  w: 84, h: 88, outline: true, shade: 0, solid: [[-34, -5, 8, 5], [26, -5, 8, 5]], lamps: [{ x: 0, y: -40, scale: 0.5, tint: 0xffb070 }],
  draw: (p) => {
    for (const x of [10, 66]) {
      p.box(x, 14, 8, 72, '#d0402c', '#f47a5a', '#8a2418');
      p.rect(x - 1, 78, 10, 8, '#2a2024');
    }
    p.rect(6, 26, 72, 5, '#c8382a');
    p.rect(6, 26, 72, 1, '#f47a5a');
    p.rect(38, 14, 8, 12, '#2f3a34');
    p.rect(40, 16, 4, 8, '#e8c060');
    for (let x = 0; x < 84; x++) {
      const lift = Math.round(((x - 42) / 42) ** 2 * 5);
      p.rect(x, 9 - lift, 1, 6, '#d0402c');
      p.rect(x, 6 - lift, 1, 3, '#2a2430');
      if (season === 'winter') p.rect(x, 4 - lift, 1, 2, '#ffffff');
    }
  },
});

const waterBasin: Piece = {
  w: 34, h: 22, outline: true, shade: 32, solid: [[-15, -7, 30, 7]],
  draw: (p) => {
    p.box(2, 9, 30, 12, '#8d938c', '#c9cdc4', '#5b625c');
    p.rect(5, 9, 24, 4, '#6fa8b8');
    p.rect(7, 10, 9, 1, '#d8f0f4');
    p.line(8, 6, 26, 6, '#c9a46a');
    for (const x of [12, 20]) {
      p.line(x, 5, x + 2, 2, '#d8b478');
      p.rect(x - 2, 5, 3, 2, '#b98a4e');
    }
  },
};

/** A crossing signal, with a small green person who has somewhere to be. */
const signal: Piece = {
  w: 15, h: 58, outline: true, shade: 8, solid: [[-2, -3, 4, 3]],
  draw: (p) => {
    p.rect(6, 16, 3, 40, '#5b646c');
    p.rect(6, 16, 1, 40, '#a3adb4');
    p.box(2, 1, 11, 18, '#2b3036', '#5b646c', INK);
  },
};

/** Things that nobody has ever stolen. Aman counts them. */
const umbrellas: Piece = {
  w: 20, h: 26, outline: true, shade: 16, solid: [[-7, -4, 14, 4]],
  draw: (p) => {
    for (const [i, c] of ['#dfe8ec', '#3f5a7a', '#dfe8ec', '#c8506a', '#e8d060'].entries()) {
      p.line(5 + i * 2.4, 14, 3 + i * 3.4, 4, c);
      p.line(6 + i * 2.4, 14, 4 + i * 3.4, 5, c);
      p.rect(3 + i * 3, 1 + i % 2, 2, 3, '#4a3428');
    }
    p.box(3, 13, 14, 12, '#4b545c', '#97a3ac', '#2a3036');
  },
};

const bicycle: Piece = {
  w: 36, h: 24, outline: true, shade: 30, solid: [[-14, -4, 28, 4]],
  draw: (p) => {
    for (const x of [9, 27]) {
      p.oval(x, 16, 7, 7, '#2a2a30');
      p.oval(x, 16, 5, 5, '#b8c0c4');
      p.line(x - 5, 16, x + 5, 16, '#7d868c');
      p.line(x, 11, x, 21, '#7d868c');
    }
    p.line(9, 16, 15, 7, '#4fa0b0');
    p.line(15, 7, 25, 8, '#4fa0b0');
    p.line(18, 16, 25, 8, '#4fa0b0');
    p.line(9, 16, 18, 16, '#4fa0b0');
    p.line(25, 8, 27, 16, '#4fa0b0');
    p.rect(12, 5, 6, 2, '#5a3a28');
    p.rect(24, 4, 5, 1, '#2a2a30');
    p.box(27, 4, 8, 6, '#d8b478', '#f0d8a8', '#8a6a3a');
  },
};

const HYDRANGEA: Piece = {
  w: 36, h: 22, outline: true, shade: 32, solid: [[-14, -6, 28, 6]],
  draw: (p) => {
    p.oval(18, 14, 16, 7, '#2f5f44');
    for (const [x, y, c] of [[8, 11, '#6f8ae0'], [17, 7, '#b08ae8'], [27, 11, '#8ab0f4'], [13, 15, '#d8a0e8'], [23, 15, '#6f8ae0']] as const) {
      p.oval(x, y, 4, 3, c);
      p.oval(x - 1, y - 1, 2, 1, '#e8ecff');
    }
  },
};

/** What the trees of the shrine wear in every part of the year. */
const CROWN = { spring: LEAF.pink, autumn: LEAF.red, winter: null, rainy: LEAF.green, summer: LEAF.green } as const;

const pieces = (season: Season): PieceSet => ({
  drinksRed: vending('#c8342c', '#f0786a'), drinksBlue: vending('#2f6ab0', '#7fb8e8'), drinksWhite: vending('#e8ecee', '#ffffff'),
  tickets: ticketMachine, gate: redGate(season), basin: waterBasin, signal, umbrellas, bicycle, hydrangea: HYDRANGEA, bench: parkBench, bin,
  lamp: lampPost(0xe8f0ff), lanternRed: lantern('#d8402c', '#ff9a6a', 0xff8a5a), lanternWhite: lantern('#f4e6c8', '#ffffff', 0xffdc9a), post: mailBox('#d8342c', '#ff7a6a', '#8a1a1a'),
  crown: tree(CROWN[season], 4, {}, season === 'winter'), menu: slate(['TODAY', 'HOT', 'SOUP']), cards: cardStand,
});

const cardStand: Piece = {
  w: 18, h: 32, outline: true, shade: 14, solid: [[-6, -4, 12, 4]],
  draw: (p) => {
    p.box(1, 2, 16, 24, '#d8dde0', '#ffffff', '#6d767c');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      p.rect(3 + i * 7, 4 + j * 5, 5, 4, ['#8ac0e8', '#f8c8d8', '#26304a', '#e8a13f'][(i + j) % 4]);
      p.rect(3 + i * 7, 7 + j * 5, 5, 1, ['#d0402c', '#5f9a50', '#ff6a9a', '#ffffff'][(i * 2 + j) % 4]);
    }
    p.rect(8, 26, 2, 5, '#5b646a');
  },
};

const at = (piece: string, xs: readonly number[], y: number): Standing[] => xs.map(x => ({ piece, x, y }));

const standing = (season: Season): Standing[] => [
  ...at('lamp', [148, 700, 1088], 194), ...at('signal', [336, 616], 198), { piece: 'drinksRed', x: 830, y: 170 }, { piece: 'drinksWhite', x: 1000, y: 168 }, { piece: 'drinksBlue', x: 1084, y: 168 },
  { piece: 'tickets', x: 922, y: 166 }, { piece: 'umbrellas', x: 688, y: 166 }, { piece: 'post', x: 292, y: 168 }, { piece: 'cards', x: 316, y: 168 }, { piece: 'bench', x: 120, y: 172 }, { piece: 'bin', x: 678, y: 184 },
  ...at('lanternRed', [838, 878, 918], 128), ...at('lanternWhite', [1106, 1236], 132), { piece: 'bicycle', x: 1034, y: 182 }, { piece: 'menu', x: 860, y: 174 },
  { piece: 'gate', x: 1140, y: 202 }, { piece: 'basin', x: 1212, y: 182 }, { piece: 'crown', x: 1218, y: 248 }, { piece: 'crown', x: 1102, y: 172 },
  ...(season === 'rainy' ? [...at('hydrangea', [1130, 1172], 262)] : []),
];

export const tokyo = (season: Season): Backdrop => ({
  w: W,
  far: [skyline, viaduct, lightsOut(128)],
  near: [canyon, crossingRoad, ground(season), station, cornerHouse, gamesHouse, store, noodles, curry, capsules, shrine(season), alleyWires],
  pieces: pieces(season), standing: standing(season),
});
