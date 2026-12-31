import { chance } from '../gali/masonry.ts';
import { shineAt } from '../gali/openings.ts';
import { INK, label, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { parkBench } from '../trips/furniture.ts';
import { arch, fade, GROUND, keeper, slabs, type Job, type Standing } from '../trips/kit.ts';
import { glassFront, hanging, house, lampPost, lightsOut, mailBox, neon, peaks, pool, rackOf, ridge, slate, towers, type Backdrop } from './kit.ts';

const W = 1040;
const CREEK = { x: 432, w: 262, shore: 184 } as const;
/** Where the last street lamp gives up. */
export const SANDS = 806;

const SAND = ['#dcb27a', '#f4d4a0', '#b08650'] as const;
const CORAL = ['#d8c098', '#f0dcb8', '#a88e68'] as const;

// --- Far away ---

const newTown = towers([
  { x: 40, w: 28, h: 88, wall: '#c8bca8', glass: '#7fa0b0' }, { x: 120, w: 32, h: 104, wall: '#b8b0a4', glass: '#7094a6', crown: 'step' }, { x: 330, w: 26, h: 76, wall: '#c4b8a8', glass: '#7fa0b0' },
  { x: 372, w: 32, h: 112, wall: '#a8a8a8', glass: '#6a90a4', crown: 'slope' }, { x: 412, w: 24, h: 90, wall: '#c8bca8', glass: '#7fa0b0', crown: 'mast' }, { x: 474, w: 30, h: 100, wall: '#b4aca4', glass: '#7094a6', crown: 'step' },
  { x: 540, w: 26, h: 82, wall: '#c0b4a4', glass: '#7fa0b0' }, { x: 574, w: 34, h: 104, wall: '#aca8a4', glass: '#6a90a4', crown: 'slope' }, { x: 620, w: 24, h: 70, wall: '#c8bca8', glass: '#7fa0b0' },
], 140, 0.6);

/** So tall that the sun sets twice, if one is quick with the lift. */
const needle: Job = ({ day: p, lit }) => {
  for (let j = 0; j < 168; j++) {
    const half = j < 30 ? 1 : Math.round(1 + (Math.floor((j - 30) / 17)) * 1.35);
    const y = -28 + j;
    p.rect(520 - half, y, half * 2 + 1, 1, j % 6 ? '#b4c4cc' : '#7f98a6');
    p.rect(520 - half, y, 1, 1, '#f0f8fa');
    p.rect(520 + half, y, 1, 1, '#6d8694');
    if (j % 5 === 0 && j > 24) for (let i = -half + 1; i < half; i += 2) if (chance(i, j) > 0.3) lit.rect(520 + i, y, 1, 2, '#ffe9b0');
  }
  fade(p, 0, 60, W, 82, '#f4dcb8', 0, 0.4);
};

const farShore: Job = ({ day: p, lit }) => {
  p.rect(0, 126, W, 14, '#c0a47c');
  for (let x = 0; x < 760; x += 13) {
    const h = 7 + Math.round(chance(x, 1) * 10);
    p.rect(x, 138 - h, 12, h, chance(x, 2) > 0.5 ? '#d8c098' : '#c4a87c');
    p.rect(x, 138 - h, 12, 1, '#f0dcb8');
    if (chance(x, 3) > 0.45) lit.rect(x + 4, 141 - h, 3, 2, '#ffd890');
  }
  ridge(p, W, 140, x => x < 770 ? 0 : 20 + peaks(18, 60, 0.4)(x), SAND);
};

// --- The old houses ---

/** Two storeys of open mouth, to swallow whatever wind there is. */
function windTower(p: Pix, x: number, top: number): void {
  p.rect(x, top, 30, 60, CORAL[0]);
  p.rect(x, top, 2, 60, CORAL[1]);
  p.rect(x + 27, top, 3, 60, CORAL[2]);
  p.box(x - 1, top - 3, 32, 4, CORAL[1], '#ffffff', CORAL[2]);
  for (let i = 0; i < 4; i++) p.rect(x + 4 + i * 6, top + 7, 4, 25, '#5a4634');
  for (const y of [38, 46]) for (let i = 0; i < 3; i++) p.rect(x - 3, top + y, 36, 1, '#7a5a3a');
}

const station: Job = s => {
  const { day: p } = s;
  p.rect(0, 74, 128, 78, CORAL[0]);
  p.specks(0, 74, 128, 78, [CORAL[1], CORAL[2]], 260, 2, 0.4);
  p.box(-1, 71, 130, 4, CORAL[1], '#ffffff', CORAL[2]);
  windTower(p, 88, 18);
  for (let i = 0; i < 9; i++) p.rect(4 + i * 9, 66, 5, 5, CORAL[0]);
  glassFront(s, 14, GROUND, 66, 36, '#c8dce0', '#e8f8ff', (q) => {
    for (let i = 0; i < 4; i++) q.box(18 + i * 15, 134, 6, 18, '#8d9aa2', '#d8e2e6', '#5b666c');
    q.rect(14, 118, 66, 8, '#1f5a5a');
    label(q, 47, 120, 'GREEN LINE', '#c8ffd8');
  });
  neon(s, 18, 101, 58, 'OLD CREEK', '#2f7a6a', '#ffffff');
  arch(s, 103, GROUND, 18, 34, { stone: CORAL[0], light: CORAL[1], dark: CORAL[2] }, '#4a3626', '#ffc878');
};

interface Stall { x: number; w: number; name: string; board: string; ink: string; inside: string; goods: (q: Pix, x: number, w: number) => void }

const heaps = (colors: readonly string[]) => (q: Pix, x: number, w: number): void => {
  for (let j = 0; j < 2; j++) for (let i = 0; i < Math.floor(w / 13); i++) {
    const [cx, y, c] = [x + 7 + i * 13, 142 + j * 7, colors[(i + j * 3) % colors.length]];
    for (let k = 0; k < 6; k++) q.rect(cx - k, y - 6 + k, k * 2 + 1, 1, k < 2 ? '#ffffff' : c, k < 2 ? 0.6 : 1);
    q.rect(cx - 6, y, 13, 3, '#b8905a');
  }
};

const STALLS: readonly Stall[] = [
  { x: 136, w: 76, name: 'SPICES', board: '#a8541f', ink: '#fff0c8', inside: '#4a2f20', goods: (q, x, w) => {
    keeper(q, x + 30, 121, '#f4f4ee', { skin: '#a87048', cap: '#ffffff' });
    heaps(['#e8a02a', '#c8342a', '#7a3a1a', '#f0d060', '#5f7a3a', '#d8b090'])(q, x, w);
  } },
  { x: 220, w: 84, name: 'GOLD GOLD GOLD', board: '#2a2024', ink: '#ffd84a', inside: '#fff0c8', goods: (q, x, w) => {
    for (let i = 0; i < 6; i++) {
      const cx = x + 8 + i * 13;
      q.rect(cx - 5, 122, 11, 15, '#8a1a2a');
      q.oval(cx, 128, 4, 5, '#f0b82a');
      q.oval(cx, 127, 3, 4, '#8a1a2a');
      q.oval(cx, 134, 2, 2, '#ffe68a');
    }
    q.box(x, 141, w, 11, '#c89a4a', '#ffe6a0', '#7d5a24');
    for (let i = 2; i < w - 3; i += 4) q.rect(x + i, 139, 3, 2, '#ffd84a');
  } },
  { x: 312, w: 56, name: 'CLOTH', board: '#5a2f7a', ink: '#ffe0f4', inside: '#3a2a34', goods: (q, x) => {
    for (let i = 0; i < 8; i++) {
      q.rect(x + 2 + i * 7, 120, 5, 28 - i % 3 * 3, ['#c2266a', '#2f8a8a', '#e8a13f', '#4a5ac0', '#c8342c', '#5fa04a'][i % 6]);
      q.rect(x + 2 + i * 7, 120, 1, 28 - i % 3 * 3, '#ffffff', 0.35);
    }
  } },
];

const souk: Job = s => {
  const { day: p, lit } = s;
  p.rect(130, 60, 246, 92, CORAL[0]);
  p.specks(130, 60, 246, 92, [CORAL[1], CORAL[2]], 520, 4, 0.4);
  for (let i = 0; i < 7; i++) {
    p.rect(146 + i * 33, 76, 9, 13, '#5a4634');
    shineAt(s, 146 + i * 33, 76, 9, 13, '#ffcf80');
  }
  windTower(p, 196, 6);
  windTower(p, 330, 14);
  for (const { x, w, name, board, ink, inside, goods } of STALLS) {
    glassFront(s, x, GROUND, w, 34, inside, '#ffd070', q => goods(q, x, w));
    neon(s, x, 104, w, name, board, ink);
  }
  // The wooden roof over the lane, with holes in it for the light
  for (let j = 0; j < 9; j++) p.rect(126 - j, 92 + j, 254 + j * 2, 1, j % 3 ? '#7a5436' : '#a0744c');
  for (let x = 134; x < 372; x += 12) p.rect(x, 92, 2, 9, '#5a3a24');
  for (let i = 0; i < 8; i++) lit.oval(144 + i * 32, 103, 5, 3, '#ffc060', 0.4);
};

const lodgings: Job = s => {
  const { day: p } = s;
  house(s, { x: 700, w: 50, top: 60, base: GROUND, wall: ['#c89a78', '#e8c0a0', '#966c50'], panes: [2, 3, 12, 10], glass: '#4a6470', share: 0.8 });
  glassFront(s, 706, GROUND, 38, 34, '#4a3a34', '#ffe6c0', (q) => {
    for (const y of [130, 140]) q.box(708, y, 16, 5, '#e8ecf0', '#ffffff', '#5a6a7a');
    keeper(q, 731, 124, '#3f7a8a', { skin: '#8a5a3c' });
  });
  neon(s, 702, 104, 46, 'BED SPACE', '#26505a', '#ffffff');
  house(s, { x: 754, w: 52, top: 84, base: GROUND, wall: ['#7ab0a0', '#a8d8c8', '#548478'], panes: [2, 1, 12, 9], frame: '#ffffff' });
  glassFront(s, 758, GROUND, 44, 34, '#6a3a2a', '#ffc878', (q) => {
    keeper(q, 776, 121, '#ffffff', { skin: '#7d4e33', hair: '#4a4240' });
    q.box(758, 139, 44, 13, '#c8342c', '#f0786a', '#7a1a1a');
    for (let i = 0; i < 4; i++) q.oval(764 + i * 11, 137, 3, 2, ['#e8c060', '#c8782a', '#fff0d0', '#8a4a24'][i]);
  });
  neon(s, 756, 104, 48, 'CAFETERIA', '#c8342c', '#ffffff');
  hanging(s, 696, 40, 'BEDS', '#2f7a8a', '#ffffff');
  p.box(788, 60, 14, 24, '#c9ced0', '#eef2f2', '#7d868c');
};

// --- What it stands on ---

const ground: Job = ({ day: p, lit }) => {
  slabs(p, 0, GROUND, SANDS, 148, ['#c8ac84', '#e4cca4', '#987c58'], [20, 10], 4);
  p.clear(CREEK.x, 132, CREEK.w, CREEK.shore - 132);
  for (let i = 0; i < 3; i++) slabs(p, CREEK.x, CREEK.shore - 2 + i * 5, CREEK.w, 5, ['#b89c74', '#dcc49c', '#8a704e'], [26, 5], i);
  desert(p);
  fade(p, 130, GROUND, 246, 9, INK, 0.36, 0);
  fade(p, 700, GROUND, 106, 9, INK, 0.36, 0);
  for (const { x, w } of STALLS) pool(lit, x + w / 2, 172, w / 2 + 6, 11, '#ffc060', 0.17);
  pool(lit, 48, 172, 48, 11, '#e8f8ff');
  pool(lit, 754, 172, 54, 11, '#ffd8a0');
  pool(lit, 928, 232, 60, 24, '#ff9a40', 0.16);
};

function desert(p: Pix): void {
  p.rect(SANDS, 128, W - SANDS, 172, SAND[0]);
  for (let i = 0; i < 16; i++) {
    const y = 134 + i * 11;
    for (let x = SANDS; x < W; x++) {
      const wave = Math.round(Math.sin(x / 38 + i * 1.7) * 5 + Math.sin(x / 11 + i) * 1.3);
      p.rect(x, y + wave, 1, 2, SAND[1], 0.8);
      p.rect(x, y + wave + 2, 1, 3, SAND[2], 0.35);
    }
  }
  for (let j = 0; j < 172; j++) p.rect(SANDS - Math.round(chance(j >> 1, 6) * 26), 152 + Math.min(147, j), 28, 1, SAND[0], 0.85);
  p.specks(SANDS - 10, 152, W - SANDS + 10, 148, [SAND[1], SAND[2]], 700, 3, 0.6);
}

// --- What stands about ---

/** Wood, tar and somebody's grandfather's opinion. */
const dhow: Piece = {
  w: 128, h: 66, outline: true, shade: 0, lamps: [{ x: 38, y: -36, scale: 0.6, tint: 0xffd890 }, { x: -46, y: -26, scale: 0.3, tint: 0xffd890 }],
  draw: (p) => {
    for (let j = 0; j < 24; j++) {
      const [left, right] = [4 + Math.round(j * j * 0.05), 122 - Math.round(j * 0.7)];
      const rise = (x: number): number => Math.round(((x - 60) / 60) ** 2 * 9);
      for (let x = left; x < right; x++) p.dot(x, 41 + j - (j < 12 ? rise(x) : Math.round(rise(x) * (24 - j) / 12)), j < 2 ? '#e8c890' : j < 5 ? '#3f7a8a' : j % 5 === 4 ? '#5a3822' : '#8a5a34');
    }
    p.box(80, 18, 30, 20, '#f0e4c8', '#ffffff', '#a8926a');
    for (const x of [84, 94, 103]) p.rect(x, 23, 5, 6, '#3f5a68');
    p.rect(78, 15, 34, 4, '#3f7a8a');
    p.rect(44, 2, 3, 40, '#6d4a30');
    p.line(46, 4, 84, 16, '#4a3a30');
    p.line(44, 4, 8, 34, '#4a3a30');
    p.rect(47, 3, 12, 7, '#c8342c');
    p.rect(47, 6, 12, 4, '#3f9a5a');
    for (const [x, y, c] of [[24, 31, '#c8a06a'], [36, 33, '#8ab0c8'], [54, 33, '#c8a06a'], [62, 34, '#e8604a'], [30, 23, '#d8c090']] as const) p.box(x, y, 11, 9, c, '#ffffff', INK);
  },
  lit: (p) => {
    for (const x of [84, 94, 103]) p.rect(x, 23, 5, 6, '#ffdc90');
    p.oval(110, 14, 2, 2, '#fff0c0');
  },
};

const crates: Piece = {
  w: 40, h: 30, outline: true, shade: 36, solid: [[-17, -8, 34, 8]],
  draw: (p) => {
    p.box(2, 14, 17, 15, '#b8905a', '#e0bc84', '#7d5c34');
    p.box(20, 16, 17, 13, '#8ab0c8', '#c8e0ec', '#4f7488');
    p.box(8, 2, 16, 12, '#d8b478', '#f4dcac', '#94703c');
    label(p, 11, 19, 'TV', '#5a3a1a');
    label(p, 29, 20, 'FAN', '#24425a');
  },
};

const camel: Piece = {
  w: 60, h: 50, outline: true, shade: 48, solid: [[-20, -7, 40, 7]],
  draw: (p) => {
    const [mid, light, dark] = ['#c8965a', '#e8c08a', '#94683a'];
    p.oval(24, 25, 16, 8, mid);
    p.oval(24, 16, 8, 8, mid);
    p.oval(22, 14, 5, 4, light);
    p.rect(12, 21, 24, 2, light);
    for (const [x, c] of [[11, dark], [16, mid], [31, dark], [36, mid]] as const) p.rect(x, 30, 3, 19, c);
    p.line(38, 26, 47, 12, mid);
    for (const d of [1, 2, 3, 4]) p.line(38 + d * 0.5, 26 - d, 47 + d * 0.6, 12, mid);
    p.box(45, 6, 11, 6, mid, light, dark);
    p.rect(54, 9, 3, 2, dark);
    p.dot(49, 7, INK);
    p.rect(47, 4, 2, 3, dark);
    p.rect(16, 12, 17, 4, '#c8342c');
    for (let i = 0; i < 5; i++) p.rect(17 + i * 3, 16, 2, 7 + i % 2, ['#e8a02a', '#2f8a8a'][i % 2]);
  },
};

const tent: Piece = {
  w: 108, h: 62, outline: true, shade: 100, solid: [[-50, -22, 100, 14]], lamps: [{ x: 0, y: -26, scale: 0.9, tint: 0xffb060 }],
  draw: (p) => tented(p, '#3a2620'),
  lit: (p) => {
    for (let x = 0; x < 70; x++) p.rect(19 + x, 32, 1, 20, '#ffc070', 0.6);
    for (const x of [30, 54, 78]) p.oval(x, 33, 2, 3, '#fff0b8');
  },
};

function tented(p: Pix, inside: string): void {
  for (let x = 0; x < 104; x++) {
    const peak = Math.abs((x % 35) - 17);
    const y = 6 + Math.round(peak * 0.8);
    p.rect(2 + x, y, 1, 26 - Math.round(peak * 0.3), Math.floor(x / 9) % 2 ? '#2f2624' : '#d8c4a0');
  }
  p.rect(18, 28, 72, 26, inside);
  for (const x of [16, 53, 90]) p.rect(x, 24, 2, 34, '#8a6240');
  p.rect(20, 49, 68, 8, '#a8302a');
  for (let i = 0; i < 9; i++) p.box(22 + i * 7, 45, 6, 5, ['#e8a02a', '#2f8a8a', '#c2266a'][i % 3], '#ffffff', INK);
}

const fire: Piece = {
  w: 26, h: 20, outline: true, shade: 24, solid: [[-10, -5, 20, 5]], lamps: [{ x: 0, y: -8, scale: 1.2, tint: 0xff9a40 }],
  draw: (p) => {
    p.line(4, 17, 21, 12, '#6b4226');
    p.line(4, 12, 21, 17, '#8a5a34');
    for (let i = 0; i < 6; i++) p.oval(3 + i * 4, 17, 2, 1, '#8d857c');
  },
  lit: (p) => {
    for (const [x, h, c] of [[10, 9, '#ff7a2a'], [14, 13, '#ff9a3a'], [12, 8, '#ffd86a']] as const) p.oval(x, 13 - (h >> 2), 3, h >> 1, c);
  },
};

const perch: Piece = {
  w: 14, h: 24, outline: true, shade: 12, solid: [[-4, -3, 8, 3]],
  draw: (p) => {
    p.rect(6, 8, 2, 15, '#8a6240');
    p.rect(3, 6, 8, 3, '#3f7a4a');
    p.rect(5, 21, 4, 2, '#8a6240');
  },
};

const datePalm: Piece = {
  w: 50, h: 82, outline: true, shade: 26, solid: [[-4, -5, 8, 5]],
  draw: (p) => {
    for (let y = 24; y < 80; y++) p.rect(23, y, 5, 1, y % 4 ? '#8a6a48' : '#5f4630');
    for (const [dx, dy, c] of [[-22, 12, '#3f6a3a'], [21, 12, '#3f6a3a'], [-20, -2, '#5a8a48'], [20, -3, '#4a7a40'], [-11, -14, '#7aa858'], [12, -14, '#5a8a48'], [0, -18, '#7aa858']] as const) {
      for (let t = 0; t <= 1; t += 0.04) {
        const [x, y] = [25 + dx * t, 22 + dy * t - Math.sin(t * Math.PI) * 7];
        p.rect(x, y, 2, 3, c);
      }
    }
    for (const x of [20, 29]) p.oval(x, 28, 3, 4, '#c8742a');
  },
};

const pieces: PieceSet = {
  dhow, crates, camel, tent, fire, perch, palm: datePalm, lamp: lampPost(0xffe0a8), bench: parkBench, post: mailBox('#c8342c', '#f0786a', '#7a1a1a'), cards: rackOf(['#f0b82a', '#8ad0e8', '#dcb27a', '#c2266a']), menu: slate(['TEA', 'ONE', 'COIN']),
};

const at = (piece: string, xs: readonly number[], y: number): Standing[] => xs.map(x => ({ piece, x, y }));

const standing: Standing[] = [
  { piece: 'dhow', x: 506, y: 180 }, { piece: 'dhow', x: 638, y: 176, flip: false }, { piece: 'crates', x: 436, y: 198 }, { piece: 'crates', x: 476, y: 200 },
  ...at('lamp', [130, 420, 700], 200), ...at('palm', [388, 690], 176), { piece: 'palm', x: 250, y: 294 }, { piece: 'palm', x: 560, y: 296 }, { piece: 'bench', x: 588, y: 212 }, { piece: 'post', x: 128, y: 168 }, { piece: 'cards', x: 384, y: 192 }, { piece: 'menu', x: 806, y: 178 },
  { piece: 'tent', x: 930, y: 188 }, { piece: 'fire', x: 930, y: 222 }, { piece: 'camel', x: 1002, y: 226 }, { piece: 'perch', x: 868, y: 216 }, { piece: 'palm', x: 838, y: 160 },
];

export const dubai = (): Backdrop => ({
  w: W, far: [newTown, needle, farShore, lightsOut(139)], near: [ground, station, souk, lodgings], water: { axis: 140, top: 138 }, pieces, standing,
});
