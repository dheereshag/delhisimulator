import type { Pix } from '../pix.ts';
import { INK, leaves, type Piece, type PieceSet } from './kit.ts';

const NEEM = ['#23483a', '#356a40', '#5f9448', '#a5c25a'] as const;
const DUSTY = ['#33503a', '#4f7443', '#7c9a4e', '#b7bf6b'] as const;
const FLAME = ['#8e2f22', '#c9472b', '#ee7437', '#ffb45c'] as const;
const GOLD = ['#8b7a22', '#c9a42c', '#f0cd46', '#fff09a'] as const;
const SPIRE = ['#1f4437', '#2f6440', '#4f8a47', '#8fb858'] as const;
const GREY = ['#48605a', '#6b8574', '#94aa8a', '#c3cfa6'] as const;

function trunk(p: Pix, x: number, y: number, w: number, h: number, painted = true): void {
  p.rect(x, y, w, h, '#6b4a34');
  p.rect(x, y, Math.max(1, Math.floor(w / 3)), h, '#8d6244');
  p.rect(x + w - 1, y, 1, h, '#4b3226');
  p.rect(x - 2, y + h - 3, w + 4, 3, '#55392a');
  // The bottom metre is whitewashed with a band of red, as the municipality insists.
  if (painted) {
    p.rect(x, y + h - 12, w, 8, '#e8e2d0');
    p.rect(x, y + h - 9, w, 2, '#b2533c');
    p.rect(x + w - 1, y + h - 12, 1, 8, '#a89f8c');
  }
}

type Tones = readonly [dark: string, mid: string, light: string, tip: string];
type Clump = readonly [x: number, y: number, rx: number, ry: number];

const ROUND: readonly Clump[] = [[16, 32, 13, 9], [42, 31, 13, 10], [29, 35, 14, 7], [29, 17, 19, 14]];
const BROAD: readonly Clump[] = [[14, 27, 13, 11], [44, 28, 13, 11], [29, 34, 17, 8], [22, 14, 14, 11], [38, 15, 14, 11]];
/** Flame trees spread flat, like an umbrella someone is holding over the road. */
const FLAT: readonly Clump[] = [[13, 28, 12, 6], [46, 27, 11, 6], [29, 30, 18, 6], [29, 21, 25, 9], [31, 15, 16, 6]];
const TALL: readonly Clump[] = [[21, 34, 10, 7], [38, 27, 10, 8], [23, 20, 11, 9], [33, 11, 11, 9]];

function shadeTree(tones: Tones, seed: number, crown: readonly Clump[], bark = true): Piece {
  return {
    w: 58, h: 72, outline: true, shade: 46, solid: [[-5, -7, 10, 7]],
    draw: (p) => {
      trunk(p, 26, 36, 6, 35, bark);
      p.line(29, 46, 20, 34, '#6b4a34');
      p.line(30, 44, 40, 32, '#6b4a34');
      for (const [i, [x, y, rx, ry]] of crown.entries()) leaves(p, x, y, rx, ry, tones, seed + i);
    },
  };
}

/** Mast trees: the thin green flames that line every government garden. */
const spire: Piece = {
  w: 22, h: 78, outline: true, shade: 20, solid: [[-4, -6, 8, 6]],
  draw: (p) => {
    trunk(p, 9, 62, 4, 15, false);
    for (let i = 0; i < 9; i++) leaves(p, 11, 9 + i * 6.4, 3 + Math.min(6, i + 1), 6, SPIRE, i);
  },
};

const palm: Piece = {
  w: 44, h: 74, outline: true, shade: 26, solid: [[-4, -6, 8, 6]],
  draw: (p) => {
    for (let y = 18; y < 72; y++) p.rect(20 + Math.round(Math.sin(y / 24) * 2), y, 4, 1, y % 5 ? '#8f7a62' : '#66543f');
    p.rect(18, 69, 9, 3, '#5b4736');
    for (const [dx, drop, color] of [[-19, 12, '#2f6440'], [18, 12, '#2f6440'], [-16, 2, '#4f8a47'], [16, 1, '#3f7844'], [-8, -8, '#6da552'], [9, -8, '#4f8a47'], [0, -12, '#6da552']] as const) {
      for (let t = 0; t <= 1; t += 0.05) {
        const x = 22 + dx * t;
        const y = 17 + drop * t * t - 5 * Math.sin(t * Math.PI);
        p.rect(x, y, 2, 2, color);
        p.dot(x, y + 3, color);
      }
    }
    for (const x of [20, 24]) p.oval(x, 19, 1, 1, '#b5673f');
  },
};

/** Hanging roots around a trunk as wide as a bus shelter. */
const banyan: Piece = {
  w: 128, h: 112, outline: true, shade: 104, solid: [[-37, -26, 74, 26]],
  draw: (p) => {
    p.rect(50, 56, 28, 42, '#66503d');
    for (let i = 0; i < 9; i++) p.rect(50 + i * 3 + i % 2, 56, 2, 42 - i % 3, ['#8d7156', '#543f30', '#7a614a'][i % 3]);
    for (const [x, length] of [[22, 32], [30, 37], [38, 40], [89, 40], [97, 36], [106, 30], [44, 41], [84, 41]] as const) {
      p.rect(x, 54, 2, length, '#7a614a');
      p.rect(x + 1, 54, 1, length, '#543f30');
    }
    leaves(p, 24, 44, 22, 15, NEEM, 1);
    leaves(p, 104, 44, 22, 15, NEEM, 2);
    leaves(p, 64, 50, 34, 12, NEEM, 5);
    leaves(p, 46, 26, 30, 19, NEEM, 3);
    leaves(p, 84, 26, 30, 19, NEEM, 4);
    leaves(p, 64, 19, 26, 16, NEEM, 6);
    platform(p);
  },
};

/** The raised brick seat where the whole neighbourhood is discussed. */
function platform(p: Pix): void {
  p.oval(64, 98, 41, 9, '#8d4f38');
  p.oval(64, 94, 41, 8, '#c8b494');
  p.oval(64, 94, 38, 6, '#dccaa6');
  p.oval(64, 93, 17, 4, '#5b4736');
  p.rect(52, 84, 24, 10, '#66503d');
  for (let i = 0; i < 8; i++) p.rect(52 + i * 3, 84, 2, 11 - i % 3, ['#8d7156', '#543f30', '#7a614a'][i % 3]);
  for (let x = 28; x < 101; x += 6) {
    const drop = Math.round(8 * Math.sqrt(1 - ((x - 64) / 42) ** 2));
    p.rect(x, 95 + drop, 1, 3, '#6d3a29');
  }
}

const hedge: Piece = {
  w: 34, h: 15, outline: true, solid: [[-16, -7, 32, 7]],
  draw: (p) => {
    p.rect(1, 5, 32, 9, '#23483a');
    p.rect(1, 2, 32, 7, '#4a7d43');
    p.specks(1, 2, 32, 7, ['#6da552', '#35663e', '#8fb858'], 90, 4);
    p.rect(1, 2, 32, 1, '#8fb858');
    p.specks(1, 9, 32, 5, ['#35663e', '#1c3a2f'], 50, 9);
  },
};

const shrub: Piece = {
  w: 24, h: 17, outline: true, shade: 20, solid: [[-9, -5, 18, 5]],
  draw: (p) => {
    leaves(p, 12, 10, 10, 6, NEEM, 2);
    for (const [x, y] of [[6, 7], [11, 4], [16, 8], [13, 11], [8, 12], [18, 5]]) {
      p.rect(x, y, 2, 2, '#e8508a');
      p.dot(x, y, '#ffb0cf');
    }
  },
};

const stump: Piece = {
  w: 15, h: 11, outline: true, shade: 14, solid: [[-6, -5, 12, 5]],
  draw: (p) => {
    p.rect(2, 4, 11, 6, '#6b4a34');
    p.oval(7, 3, 5, 2, '#d5a873');
    p.oval(7, 3, 3, 1, '#b5814f');
    p.dot(7, 3, INK);
  },
};

export const trees: PieceSet = {
  neem: shadeTree(NEEM, 1, ROUND),
  peepal: shadeTree(DUSTY, 5, BROAD),
  gulmohar: shadeTree(FLAME, 3, FLAT),
  amaltas: shadeTree(GOLD, 8, ROUND),
  eucalyptus: shadeTree(GREY, 6, TALL, false),
  spire, palm, banyan, hedge, shrub, stump,
};
