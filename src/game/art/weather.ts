import type { Pix, Sprite, SpriteSet } from './pix.ts';

/** Slants a raindrop can be drawn at: from hard west to hard east. */
export const SLANTS = 9;
export const RAIN_SIZES = [4, 8, 13] as const;

const WATER = '#dcebfa';

/** One frame per slant, tail fading upwards, the bottom pixel at the middle of the frame. */
function streak(length: number): Sprite {
  return {
    w: 17, h: length, frames: SLANTS,
    draw: (p, frame) => {
      const lean = (frame - (SLANTS - 1) / 2) / 4;
      for (let y = 0; y < length; y++) {
        const up = length - 1 - y;
        p.dot(8 - lean * up * 0.62, y, WATER, 0.25 + 0.6 * (y / length));
      }
    },
  };
}

const splash: Sprite = {
  w: 9, h: 5, frames: 3,
  draw: (p, frame) => {
    if (frame === 0) return p.rect(4, 3, 1, 2, WATER);
    p.dot(3 - frame, 4 - frame, WATER);
    p.dot(5 + frame, 4 - frame, WATER);
    if (frame === 1) p.rect(3, 4, 3, 1, WATER, 0.7);
    else p.dot(4, 1, WATER, 0.6);
  },
};

const ripple: Sprite = {
  w: 19, h: 9, frames: 4,
  draw: (p, frame) => {
    const rx = 1 + frame * 2.5;
    const ry = Math.max(0.6, rx * 0.42);
    for (let a = 0; a < 64; a++) {
      const angle = a * Math.PI / 32;
      p.dot(9 + Math.cos(angle) * rx, 4 + Math.sin(angle) * ry, Math.sin(angle) < 0 ? '#ffffff' : '#a9c8e6', 0.9 - frame * 0.18);
    }
  },
};

/** Standing water in light greys, tinted to whatever the sky is doing. Four frames from a stain to full. */
function puddle(w: number, h: number, seed: number): Sprite {
  return {
    w: w + 4, h: h + 4, frames: 4,
    draw: (p, frame) => {
      const size = [0.42, 0.64, 0.84, 1][frame];
      const [cx, cy] = [w / 2 + 2, h / 2 + 2];
      const edge = (y: number): number => {
        const across = Math.sqrt(Math.max(0, 1 - ((y - cy) / (h / 2 * size)) ** 2));
        return across * w / 2 * size * (0.86 + 0.14 * Math.sin(y * 1.7 + seed));
      };
      for (let y = 0; y < h + 4; y++) {
        const half = Math.round(edge(y));
        if (half < 1) continue;
        const shift = Math.round(Math.sin(y * 0.8 + seed * 3) * w * 0.04);
        p.rect(cx - half - 1 + shift, y, half * 2 + 2, 1, '#23222e', 0.5);
        p.rect(cx - half + shift, y, half * 2, 1, y < cy ? '#9fa9b8' : '#c3ccd6');
        p.rect(cx - half + shift, y, Math.max(1, Math.round(half * 0.3)), 1, '#7d8798', 0.8);
        if ((y + seed) % 3 === 0) p.rect(cx + half * 0.15 + shift, y, Math.max(1, half * 0.55), 1, '#ffffff', 0.85);
      }
    },
  };
}

/** Fast water along the kerb, brown at the edges. */
const stream: Sprite = {
  w: 48, h: 5, frames: 4,
  draw: (p, frame) => {
    p.rect(0, 0, 48, 5, '#4a4c5c', 0.62);
    p.rect(0, 1, 48, 3, '#7e8797', 0.62);
    for (let i = 0; i < 9; i++) {
      const x = (i * 17 + frame * 12 + (i % 3) * 5) % 48;
      const y = 1 + i % 3;
      for (let k = 0; k < 5 + i % 4; k++) p.dot((x + k) % 48, y, i % 2 ? '#e3edf5' : '#a9b7c6', 0.85);
    }
  },
};

const spray: Sprite = { w: 2, h: 2, draw: (p) => { p.rect(0, 0, 2, 2, '#b9d3ea'); p.dot(0, 0, '#ffffff'); } };

// Things the wind carries, each turning over in four frames.
const LEAF_COLORS = [['#7d8f3a', '#5c6b2a'], ['#c98a35', '#96602a'], ['#a5532f', '#743a26']] as const;
const LEAF_SHAPES = [
  [[0, 2], [1, 1], [2, 1], [3, 2], [1, 2], [2, 2], [4, 3]], [[2, 0], [1, 1], [2, 1], [1, 2], [2, 2], [2, 3], [3, 4]],
  [[1, 2], [2, 2], [3, 2], [2, 1]], [[1, 0], [2, 1], [3, 1], [2, 2], [3, 2], [4, 3], [0, 0]],
] as const;

const leaf: Sprite = {
  w: 6, h: 6, frames: 12,
  draw: (p, frame) => {
    const [light, dark] = LEAF_COLORS[Math.floor(frame / 4)];
    LEAF_SHAPES[frame % 4].forEach(([x, y], i) => p.dot(x, y, i % 3 ? light : dark));
  },
};

const paper: Sprite = {
  w: 9, h: 8, frames: 4,
  draw: (p, frame) => {
    const [w, h] = [[7, 5], [5, 6], [7, 2], [4, 6]][frame];
    p.rect(1, 1, w, h, '#efe6d0');
    p.rect(1, h, w, 1, '#b9ab90');
    for (let y = 2; y < h; y += 2) p.rect(2, y, w - 2, 1, '#8d857a', 0.8);
  },
};

const polythene: Sprite = {
  w: 9, h: 9, frames: 4,
  draw: (p, frame) => {
    const swell = [3, 2, 3, 2][frame];
    p.oval(4, 5, swell, 5 - swell + 1, '#9fd0e8', 0.75);
    p.oval(3, 4, 1, 1, '#ffffff', 0.8);
    p.dot(2 + frame % 2, 1, '#cfeaf6');
    p.dot(6 - frame % 2, 1, '#cfeaf6');
  },
};

const petal: Sprite = {
  w: 4, h: 4, frames: 6,
  draw: (p, frame) => {
    const [light, dark] = frame < 3 ? ['#f26f9c', '#c13f74'] : ['#f2553d', '#ab2e2c'];
    [[[0, 1], [1, 0], [1, 1]], [[0, 0], [1, 1], [2, 1]], [[1, 0], [1, 1], [2, 2]]][frame % 3]
      .forEach(([x, y], i) => p.dot(x, y, i ? light : dark));
  },
};

const fluff: Sprite = {
  w: 5, h: 5, frames: 2,
  draw: (p, frame) => {
    p.dot(2, 2, '#ffffff');
    for (const [x, y] of frame ? [[1, 1], [3, 1], [1, 3], [3, 3]] : [[2, 1], [1, 2], [3, 2], [2, 3]]) p.dot(x, y, '#ffffff', 0.55);
  },
};

const grit: Sprite = { w: 13, h: 1, draw: (p) => { for (let x = 0; x < 13; x++) p.dot(x, 0, '#f0c98a', 0.15 + 0.6 * (1 - Math.abs(x - 6) / 7)); } };
const mote: Sprite = { w: 2, h: 2, draw: (p) => p.rect(0, 0, 2, 2, '#ead2a4') };

const firefly: Sprite = {
  w: 9, h: 9, frames: 3,
  draw: (p, frame) => {
    if (frame === 2) return p.dot(4, 4, '#5d7a34');
    p.oval(4, 4, 3 - frame, 3 - frame, '#a8e04a', 0.16);
    p.oval(4, 4, 1, 1, '#c8f25c', frame ? 0.4 : 0.7);
    p.dot(4, 4, '#fbffd0');
  },
};

const candle: Sprite = {
  w: 3, h: 7, frames: 3,
  draw: (p, frame) => {
    p.rect(1, 4, 1, 3, '#f3ead2');
    p.dot(1, 3, '#ff9f3d');
    p.dot(1, 2, '#ffe98a');
    p.dot([1, 0, 2][frame], frame ? 2 : 1, '#ffd36a', 0.85);
  },
};

/** Candlelight on whatever stands around it: small for a window, wider for a shop counter. */
const halo: Sprite = {
  w: 61, h: 47, frames: 2,
  draw: (p, frame) => {
    const reach = frame ? 1 : 0.62;
    for (const [r, alpha] of [[30, 0.07], [23, 0.08], [16, 0.11], [10, 0.14], [5, 0.2]]) {
      p.oval(30, 23, Math.round(r * reach), Math.round(r * reach * 0.76), '#ff9a3c', alpha);
    }
  },
};

const KITE_COLORS = [['#d2453a', '#f3d25a'], ['#2f7fb0', '#ffffff'], ['#5a9a4a', '#f0962e'], ['#8a4fa0', '#f3d25a']] as const;
const kite: Sprite = {
  w: 9, h: 14, frames: 8,
  draw: (p, frame) => {
    const [body, cross] = KITE_COLORS[Math.floor(frame / 2)];
    for (let y = -3; y <= 3; y++) p.rect(4 - (3 - Math.abs(y)), 3 + y, 7 - 2 * Math.abs(y), 1, y < 0 ? body : cross);
    p.line(4, 0, 4, 6, '#3a2f2a', 0.45);
    for (let i = 0; i < 6; i++) p.dot(4 + Math.round(Math.sin(i * 0.9 + frame % 2 * 1.6)), 7 + i, i % 2 ? body : cross);
  },
};

const bird: Sprite = {
  w: 11, h: 7, frames: 4,
  draw: (p, frame) => {
    const tip = [0, 3, 5, 3][frame];
    p.line(5, 3, 1, tip, '#2a2733');
    p.line(5, 3, 9, tip, '#2a2733');
    p.rect(4, 3, 3, 1, '#2a2733');
    p.dot(5, 4, '#2a2733');
  },
};

const star: Sprite = {
  w: 5, h: 5, frames: 3,
  draw: (p, frame) => {
    p.dot(2, 2, frame === 2 ? '#ffe9c4' : '#ffffff');
    if (frame === 0) return;
    for (const [x, y] of [[2, 1], [2, 3], [1, 2], [3, 2]]) p.dot(x, y, frame === 2 ? '#ffd9a0' : '#cfe0ff', 0.45);
  },
};

/** The disc, and the light around it. */
const moon: Sprite = {
  w: 41, h: 41, frames: 2,
  draw: (p, frame) => {
    if (frame) {
      for (const [r, alpha] of [[20, 0.05], [16, 0.06], [12, 0.08], [8, 0.22]]) p.oval(20, 20, r, r, '#dfe6ff', alpha);
      return;
    }
    p.oval(20, 20, 8, 8, '#f4efd8');
    p.oval(18, 19, 7, 7, '#fffbe8');
    for (const [x, y, r] of [[17, 17, 2], [22, 22, 2], [16, 23, 1], [23, 16, 1]]) p.oval(x, y, r, r, '#d8d0b4', 0.7);
  },
};

/** Everything that is drawn in numbers. The systems put these on the screen by name and frame. */
export const weatherAtlas: SpriteSet = {
  ...Object.fromEntries(RAIN_SIZES.map((length, i) => [`drop${i}`, streak(length)])),
  splash, ripple, stream, spray, leaf, paper, polythene, petal, fluff, grit, mote, firefly, candle, halo, kite, bird, star, moon,
  puddle0: puddle(20, 7, 1), puddle1: puddle(38, 12, 2), puddle2: puddle(66, 17, 4),
};

// --- Things people hold up, put on or stand beside ---

const UMBRELLAS = [['#23222b', '#4a4857'], ['#c8452e', '#f0957a'], ['#2f7fb0', '#8cc6e4'], ['#d8a13f', '#ffe39a'], ['#7a3f86', '#c58ace']] as const;

const umbrella: Sprite = {
  w: 27, h: 21, frames: UMBRELLAS.length + 1, outline: true,
  draw: (p, frame) => {
    if (frame === UMBRELLAS.length) return insideOut(p);
    const [cloth, light] = UMBRELLAS[frame];
    for (let y = 0; y < 8; y++) {
      const half = [2, 6, 8, 9, 10, 11, 12, 12][y];
      p.rect(13 - half, 2 + y, half * 2 + 1, 1, cloth);
      p.rect(13 - half + 1, 2 + y, Math.max(1, half - 4), 1, light, 0.75);
    }
    for (const x of [1, 9, 17]) p.rect(x + 2, 9, 4, 1, '#000000', 0.45);
    p.rect(13, 1, 1, 1, '#d8d2c0');
    p.rect(13, 10, 1, 9, '#8d959c');
  },
};

/** What the wind does to a ₹180 umbrella. */
function insideOut(p: Pix): void {
  for (const [x, y] of [[2, 1], [7, 3], [20, 3], [25, 1]]) p.line(13, 10, x, y, '#8d959c');
  p.line(3, 2, 8, 5, '#23222b');
  p.line(8, 5, 13, 9, '#23222b');
  p.line(24, 2, 19, 5, '#4a4857');
  p.line(19, 5, 13, 9, '#4a4857');
  p.rect(13, 10, 1, 9, '#8d959c');
}

const GOODS = ['masks', 'blankets', 'caps', 'lemons', 'umbrellas'] as const;
export type Goods = typeof GOODS[number];
export const goodsFrame = (goods: Goods): number => GOODS.indexOf(goods);

const STALL_SIGNS: Record<Goods, readonly [name: string, cloth: string, light: string]> = {
  masks: ['MASKS', '#3f7f86', '#8cc9c4'], blankets: ['QUILTS', '#8a3550', '#c8708a'], caps: ['CAPS', '#5f8a4a', '#a7c884'],
  lemons: ['LEMONADE', '#d8a13f', '#ffe08a'], umbrellas: ['UMBRELLAS', '#35588a', '#86aedd'],
};

/** Bablu's barrow. What hangs on it follows the weather. */
const barrow: Sprite = {
  w: 42, h: 42, frames: GOODS.length, outline: true,
  draw: (p, frame) => {
    const goods = GOODS[frame];
    const [name, cloth, light] = STALL_SIGNS[goods];
    for (const x of [3, 37]) p.rect(x, 9, 2, 28, '#a0784f');
    p.box(1, 1, 40, 9, cloth, light, '#2b2630');
    p.text(21 - name.length * 2, 3, name, '#fff6df');
    for (let x = 1; x < 41; x += 5) p.rect(x + 1, 10, 3, 2, x % 2 ? cloth : '#fff0c8');
    p.box(2, 26, 38, 9, '#8d6244', '#c99a6b', '#553525');
    for (const x of [9, 32]) {
      p.oval(x, 36, 4, 4, '#231f20');
      p.oval(x, 36, 2, 2, '#8d9196');
    }
    STOCK[goods](p);
  },
};

const STOCK: Record<Goods, (p: Pix) => void> = {
  masks: (p) => {
    for (let i = 0; i < 6; i++) {
      p.rect(7 + i * 5, 13 + i % 2 * 5, 4, 3, i % 3 ? '#eef3f4' : '#8fc4d8');
      p.rect(8 + i * 5, 11 + i % 2 * 5, 2, 2, '#bccad0', 0.6);
    }
    p.box(6, 21, 12, 6, '#eef3f4', '#ffffff', '#8fa3ac');
    p.text(7, 22, 'N95', '#2f5a78');
    p.box(21, 22, 14, 5, '#8fc4d8', '#cfeaf6', '#3f7f86');
  },
  blankets: (p) => {
    ['#c0564a', '#4a7ba8', '#d8a13f', '#5f8a5a'].forEach((color, i) => {
      p.box(6, 23 - i * 3, 29 - i * 2, 3, color, '#ffe9c4', '#3a2a30');
      for (let x = 9; x < 30 - i * 2; x += 5) p.dot(x, 24 - i * 3, '#fff0c8');
    });
  },
  caps: (p) => {
    ['#d2453a', '#eef3f4', '#2f7fb0', '#f3d25a'].forEach((color, i) => {
      p.oval(9 + i * 8, 23, 3, 2, color);
      p.rect(5 + i * 8, 25, 8, 1, '#2b2630');
      p.rect(7 + i * 8, 14, 5, 2, '#23222b');
      p.rect(9 + i * 8, 14, 1, 1, '#a9c8e6');
    });
  },
  lemons: (p) => {
    p.box(7, 14, 11, 13, '#cfe7ee', '#ffffff', '#86aebc');
    p.rect(8, 19, 9, 7, '#f0e27a');
    for (const [x, y] of [[23, 25], [27, 25], [31, 25], [25, 22], [29, 22], [27, 19]]) {
      p.oval(x, y, 2, 1, '#f2d53c');
      p.dot(x - 1, y - 1, '#fff6b0');
    }
    p.rect(35, 21, 3, 5, '#dcebfa');
  },
  umbrellas: (p) => {
    UMBRELLAS.forEach(([color, light], i) => {
      p.line(9 + i * 6, 25, 8 + i * 6, 13, color);
      p.line(10 + i * 6, 25, 9 + i * 6, 14, light);
      p.rect(9 + i * 6, 12, 1, 2, '#d8d2c0');
    });
    p.box(5, 23, 31, 4, '#5a4231', '#8d6244', '#2b2224');
  },
};

/** Folded from last month's electricity bill. It rolls from side to side. */
const paperBoat: Sprite = {
  w: 17, h: 13, frames: 3, outline: true,
  draw: (p, frame) => {
    const tilt = frame - 1;
    for (let y = 0; y < 6; y++) p.rect(8 - Math.ceil(y / 2) + (y < 3 ? tilt : 0), 1 + y, 1 + y, 1, y % 3 === 2 ? '#9fc0e4' : '#f6f1e4');
    for (let y = 0; y < 5; y++) p.rect(2 + y, 7 + y, 13 - y * 2, 1, y > 2 ? '#cfc6b0' : '#ffffff');
    p.rect(tilt < 0 ? 1 : 2, 6, 2, 1, '#ffffff');
    p.rect(tilt > 0 ? 14 : 13, 6, 2, 1, '#ffffff');
    p.rect(8, 3, 1, 4, '#d8cfb8');
  },
};

/** The night guard's fire in a cut-open oil tin. */
const brazier: Sprite = {
  w: 20, h: 24, frames: 4, outline: true,
  draw: (p, frame) => {
    p.box(4, 13, 12, 9, '#6b4a3a', '#a5715a', '#33241f');
    for (const [x, y] of [[6, 16], [10, 18], [13, 16], [8, 20]]) p.dot(x, y, '#ffb347');
    const tall = [7, 9, 6, 8][frame];
    const lean = [0, 1, 0, -1][frame];
    for (let i = 0; i < tall; i++) {
      const half = Math.round((1 - i / tall) * 4);
      p.rect(10 - half + (i > 3 ? lean : 0), 13 - i, half * 2 + 1, 1, i < 2 ? '#ffe98a' : i < 5 ? '#ff9f3d' : '#e2552b');
    }
    p.line(3, 14, 7, 9, '#4a3228');
    p.line(17, 14, 13, 8, '#5c4032');
  },
};

/** Free water on a hot day, in clay pots under a wet cloth. */
const waterPots: Sprite = {
  w: 34, h: 32, outline: true,
  draw: (p) => {
    p.box(2, 20, 30, 3, '#8d6244', '#c99a6b', '#553525');
    for (const x of [4, 28]) p.rect(x, 23, 2, 8, '#6b4a34');
    for (const x of [10, 23]) {
      p.oval(x, 14, 6, 5, '#b5643a');
      p.oval(x - 2, 12, 2, 2, '#df9464');
      p.rect(x - 3, 7, 7, 2, '#8a4526');
      p.rect(x - 4, 11, 9, 3, '#c8d8d2', 0.8);
      p.rect(x - 2, 5, 5, 2, '#d5dadb');
    }
    p.rect(16, 17, 2, 3, '#eef3f4');
    p.box(5, 25, 24, 7, '#2d699d', '#8ac4d9', '#1d3d64');
    p.text(7, 26, 'WATER', '#ffffff');
  },
};

export const weatherProps: SpriteSet = { umbrella, barrow, brazier, 'water-pots': waterPots, 'paper-boat': paperBoat };
