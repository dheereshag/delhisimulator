import { INK } from '../gali/masonry.ts';
import type { Pix, SpriteSet } from '../pix.ts';

const PAPER = '#f3ecd9';

/** Cloth on a rod, in the size of the pair that came with the room. Frames: shut, open, and both again with some wind in them. */
interface Cloth { folds: readonly [string, string, string]; hem: string; motif: (p: Pix, x: number, w: number) => void }

const CLOTHS = {
  // What the last tenant left, and the one before him
  old: { folds: ['#c0703f', '#a85a31', '#d08a55'], hem: '#e6c07a', motif: () => {} },
  // Printed with a carved block, which shifted twice
  indigo: { folds: ['#33508a', '#273f70', '#4766a4'], hem: '#e9e2d0', motif: (p, x, w) => {
    for (let y = 5; y < 17; y += 4) for (let i = (y % 8 ? 1 : 3); i < w; i += 4) p.dot(x + i, y, '#e9e2d0');
  } },
  mustard: { folds: ['#dca62c', '#b9821c', '#f0c655'], hem: '#8a3a2c', motif: (p, x, w) => {
    for (const y of [4, 14]) p.rect(x, y, w, 1, '#f9e2a0', 0.7);
  } },
} as const satisfies Record<string, Cloth>;
export type ClothId = keyof typeof CLOTHS;

/** One side of the pair. The wind gets under the bottom of it. */
function hanging(p: Pix, { folds, hem, motif }: Cloth, x: number, w: number, wind: number): void {
  for (let y = 0; y < 18; y++) {
    const blown = Math.round(wind * (y / 17) ** 2);
    for (let i = 0; i < w; i++) p.rect(x + i + blown, 2 + y, 1, 1, folds[i % 3]);
  }
  motif(p, x + Math.round(wind / 2), w);
  p.rect(x + wind, 18, w, 1, hem);
}

export function curtainsOf(id: ClothId): { w: number; h: number; frames: number; draw: (p: Pix, frame: number) => void } {
  const cloth = CLOTHS[id];
  return {
    w: 36, h: 21, frames: 4,
    draw: (p, frame) => {
      const wind = frame > 1 ? 1 : 0;
      p.rect(0, 1, 36, 1, '#6b4a34');
      for (const x of [0, 35]) p.rect(x, 0, 1, 3, '#d8b35e');
      if (frame % 2) {
        hanging(p, cloth, 1, 6, wind * 2);
        hanging(p, cloth, 29, 6, -wind);
      } else hanging(p, cloth, 1, 33, wind);
    },
  };
}

/** Where a postcard hangs on the string, from the left. */
export const PEGS = [2, 7, 12, 17] as const;
export const POSTCARD_COLORS = ['#d8734a', '#4a8fb0', '#7aa05a', '#c9a13f', '#a8587a'] as const;

/** How long the vine is at each stage, as a path from the pot round the window. */
const VINE: readonly (readonly [number, number])[] = [
  [31, 26], [32, 22], [33, 18], [32, 14], [33, 10], [31, 7], [27, 5], [23, 6], [19, 4], [15, 5], [11, 4], [7, 6], [4, 9], [3, 13], [4, 17], [2, 21],
];
const VINE_SHOWN = [1, 3, 5, 8, 11, 13, 16] as const;

function vine(p: Pix, stage: number, dry: boolean): void {
  const [leaf, light, stem] = dry ? ['#8a8a48', '#a8a460', '#6b6238'] : ['#4f8f42', '#83bb5e', '#386a34'];
  const shown = VINE.slice(0, VINE_SHOWN[stage]);
  shown.forEach(([x, y], i) => {
    if (i) p.line(shown[i - 1][0], shown[i - 1][1], x, y, stem);
  });
  shown.forEach(([x, y], i) => {
    const side = i % 2 ? 1 : -1;
    const droop = dry ? 1 : 0;
    p.rect(x + side, y + droop, 2, 2, leaf);
    p.dot(x + side, y + droop, light);
    if (i % 3 === 0) p.dot(x - side, y + 1 + droop, light);
  });
  // The first leaves stand up in the jar, however short it is
  for (const [dx, dy] of [[-3, -1], [3, -2], [0, -4]]) {
    p.line(31, 26, 31 + dx, 25 + dy + Number(dry), stem);
    p.rect(30 + dx, 24 + dy + Number(dry) * 2, 2, 2, leaf);
    p.dot(30 + dx, 24 + dy + Number(dry) * 2, light);
  }
}

export const wallThings: SpriteSet = {
  // He is looking at her, she is looking at a mountain, the mountain is looking at the box office
  poster: {
    w: 10, h: 14,
    draw: (p) => {
      p.rect(0, 0, 10, 14, PAPER);
      p.rect(1, 1, 8, 8, '#d9573f');
      p.rect(1, 1, 8, 3, '#f0a24a');
      p.oval(5, 3, 1, 1, '#fff0b8');
      for (let i = 0; i < 4; i++) p.rect(1 + i, 6 - i, 1, 3 + i, '#8a2f4a');
      p.rect(3, 5, 2, 4, '#2a2030');
      p.rect(6, 4, 2, 5, '#2a2030');
      p.dot(3, 5, '#c98a62');
      p.dot(6, 4, '#c98a62');
      p.rect(1, 10, 8, 2, '#f2c23a');
      p.rect(2, 10, 6, 1, '#8a2f4a');
      p.rect(2, 12, 5, 1, '#6d6a75');
    },
  },
  // The bat has finished. The ball has not.
  cricketer: {
    w: 11, h: 15,
    draw: (p) => {
      p.rect(0, 0, 11, 15, PAPER);
      p.rect(1, 1, 9, 13, '#1f4f8f');
      p.rect(1, 10, 9, 4, '#3f8f4a');
      for (const x of [2, 5, 8]) p.dot(x, 2, '#fff6c8');
      p.rect(4, 5, 2, 2, '#a8704a');
      p.rect(4, 4, 3, 1, '#12305a');
      p.rect(4, 7, 3, 3, '#3f9be0');
      p.rect(4, 10, 1, 3, PAPER);
      p.rect(6, 10, 1, 3, PAPER);
      p.line(6, 7, 9, 4, '#e8c07a');
      p.dot(2, 4, '#ffffff');
      p.dot(8, 13, '#f2c23a');
    },
  },
  // The cow of the month
  almanac: {
    w: 9, h: 13,
    draw: (p) => {
      p.dot(4, 0, INK);
      p.rect(0, 1, 9, 12, PAPER);
      p.rect(0, 1, 9, 1, '#b5382f');
      p.rect(1, 3, 7, 4, '#8fc4a8');
      p.rect(2, 4, 4, 2, '#f6f1e4');
      p.rect(6, 3, 1, 2, '#e0b48a');
      p.dot(3, 4, '#7a5a48');
      for (let y = 8; y < 12; y += 2) for (let x = 1; x < 8; x += 2) p.dot(x, y, x === 1 ? '#c4473c' : '#7a7268');
      p.dot(5, 10, '#c4473c');
    },
  },
  mirror: {
    w: 9, h: 12,
    draw: (p) => {
      p.rect(1, 1, 8, 11, INK, 0.25);
      p.box(0, 0, 8, 11, '#b5563f', '#e08a6a', '#7a3428');
      p.rect(1, 1, 6, 9, '#a9c8cc');
      p.line(2, 7, 6, 3, '#e6f4f2');
      p.line(2, 8, 6, 4, '#cfe4e4');
      p.dot(6, 9, '#7f9ea4');
    },
  },
  // Pegs only, until he has been somewhere
  photos: {
    w: 23, h: 9,
    draw: (p) => {
      for (let x = 0; x < 23; x++) p.dot(x, Math.round(1.6 * Math.sin((x / 22) * Math.PI)), '#e8dcc0');
      for (const x of [0, 22]) p.dot(x, 0, INK);
      for (const x of PEGS) p.rect(x + 1, 1, 1, 2, '#d8a860');
    },
  },
  // Off, then two moods
  fairylights: {
    w: 92, h: 11, frames: 3,
    draw: (p, f) => {
      const colors = ['#ff8a5c', '#ffd75e', '#7fd8ff', '#b7f07a', '#ff9ad0'];
      for (let x = 0; x < 92; x++) {
        const y = Math.round(1 + 5 * Math.abs(Math.sin((x / 92) * Math.PI * 3)));
        p.dot(x, y, '#2f4a3a');
        if (x % 6 !== 3) continue;
        const lit = f > 0 && (f === 1 ? x % 12 === 3 : x % 12 !== 3);
        p.rect(x, y + 1, 1, 2, f === 0 ? '#9a9486' : colors[(x / 6 | 0) % 5]);
        if (lit) for (const [dx, dy] of [[-1, 1], [1, 1], [0, 3]]) p.dot(x + dx, y + dy, colors[(x / 6 | 0) % 5], 0.5);
        if (lit) p.dot(x, y + 1, '#ffffff');
      }
    },
  },
  // Off, on. The bulb is the same one.
  shade: {
    w: 11, h: 11, frames: 2,
    draw: (p, f) => {
      p.rect(5, 0, 1, 3, INK);
      const [paper, rib] = f ? ['#ffe9b0', '#f2c476'] : ['#dcd2ba', '#b8ab8e'];
      for (const [i, w] of [5, 9, 11, 11, 11, 9, 5].entries()) p.rect((11 - w) / 2, 3 + i, w, 1, i % 2 ? rib : paper);
      if (f) p.rect(4, 5, 3, 3, '#fffbe6');
      p.rect(4, 10, 3, 1, '#8a5f3a');
    },
  },
  // Water, seven sizes of hope, and the same seven when he forgets
  plant: {
    w: 38, h: 34, frames: 14,
    draw: (p, f) => {
      vine(p, f % 7, f > 6);
      p.box(28, 26, 6, 7, '#9fc4c0', '#dff2ee', '#5f8a86');
      p.rect(29, 28, 4, 4, '#6fa8b0');
      p.rect(28, 26, 6, 1, '#c4473c');
      p.rect(29, 30, 4, 2, PAPER);
      p.rect(26, 33, 10, 1, '#5a4231');
    },
  },
  // Dry, then wet
  shirt: {
    w: 11, h: 13, frames: 2,
    draw: (p, f) => {
      const [cloth, light, dark] = f ? ['#54789c', '#7698b8', '#34506e'] : ['#86b0d4', '#b8d6ec', '#5f88ae'];
      p.line(5, 0, 1, 3, '#8f9aa0');
      p.line(5, 0, 9, 3, '#8f9aa0');
      p.rect(1, 3, 9, 2, cloth);
      p.rect(0, 4, 2, 4, cloth);
      p.rect(9, 4, 2, 4, cloth);
      p.rect(2, 4, 7, 9, cloth);
      p.rect(2, 4, 1, 9, light);
      p.rect(8, 5, 1, 8, dark);
      p.rect(5, 4, 1, 8, dark, 0.6);
      p.rect(4, 3, 3, 1, light);
      if (f) for (const x of [3, 6]) p.dot(x, 12, '#a7d8f0');
    },
  },
  lizard: {
    w: 8, h: 5, frames: 2,
    draw: (p, f) => {
      p.rect(3, 2, 3, 1, '#b08a62');
      p.rect(6, 1, 2, 2, '#c49a70');
      p.dot(7, 1, INK);
      p.line(0, f ? 3 : 1, 3, 2, '#8f6c4a');
      for (const [x, y] of f ? [[3, 1], [5, 3], [3, 4], [6, 0]] : [[4, 1], [4, 3], [6, 3], [2, 0]]) p.dot(x, y, '#8f6c4a');
    },
  },
};
