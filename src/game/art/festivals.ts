import type { FestivalId } from '../calendar.ts';
import { INK, label } from './landmarks/kit.ts';
import { Pix, type Sprite, type SpriteSet } from './pix.ts';

/** Clear, strong, and the same everywhere: powder, balloons, sparks and bunting. */
export const POWDER = ['#e8384f', '#f7a21f', '#f7d72e', '#3fb85a', '#3a8fe0', '#c04fd0', '#ff6fae'] as const;
const WOOD = { base: '#a5703c', light: '#d9a368', dark: '#6a4420' } as const;
const BRASS = { base: '#d99a2b', light: '#ffe08a', dark: '#8f5a14' } as const;
const STEEL = { base: '#aebccb', light: '#eef4f8', dark: '#6d7b8c' } as const;
const CLAY = { base: '#b8602f', light: '#e0905a', dark: '#7c3a1c' } as const;
const PAPER = '#fff8e7';
const FLAG = ['#f58a1f', '#fbfaf4', '#2f8f45'] as const;

// --- The seller's cart, which is a different shop every week ---

type Wares = (p: Pix) => void;
const COUNTER = 27;

function heap(p: Pix, x: number, color: string, light: string): void {
  for (let i = 0; i < 5; i++) p.rect(x + i, COUNTER - 1 - i, 9 - 2 * i, 1, i > 2 ? light : color);
  p.rect(x - 1, COUNTER, 11, 1, STEEL.base);
}

function clayLamp(p: Pix, x: number, y: number, flame = true): void {
  p.rect(x, y, 5, 1, CLAY.light);
  p.rect(x + 1, y + 1, 3, 1, CLAY.dark);
  if (flame) p.rect(x + 2, y - 2, 1, 2, '#ffd75e');
}

const WARES: Record<FestivalId, Wares> = {
  diwali: p => {
    for (const [i, x] of [4, 11, 18, 25, 32, 39].entries()) clayLamp(p, x, COUNTER - 1, i % 2 === 0);
    for (const x of [7, 14]) clayLamp(p, x, COUNTER - 4, false);
    p.box(26, 18, 8, 7, '#c8322f', '#ff7a5a', '#7e1b22');
    p.box(36, 17, 7, 8, '#3f7fc0', '#8fc0f0', '#224a7a');
    for (let i = 0; i < 4; i++) p.rect(5 + i * 11, 12, 1, 4 + i % 2 * 2, '#f7a21f');
  },
  gurpurab: p => {
    for (const x of [4, 13]) p.box(x, 18, 8, 10, '#e9dcc0', '#fffaf0', '#b5a27c');
    for (let i = 0; i < 9; i++) p.oval(26 + i % 5 * 4, COUNTER - 1 - Math.floor(i / 5) * 3, 1, 1, i % 2 ? '#f58a1f' : '#f7cf2e');
  },
  lohri: p => {
    heap(p, 4, '#c08a4c', '#e8c08a');
    heap(p, 16, '#f0e2c0', '#fffaf0');
    heap(p, 28, '#8a5a2a', '#c99a5e');
    for (const x of [40, 42, 44]) p.rect(x, 15, 1, 13, '#8f6a3a');
  },
  holi: p => {
    for (const [i, x] of [3, 14, 25, 36].entries()) heap(p, x, POWDER[[0, 2, 3, 5][i]], PAPER);
    for (const [i, x] of [6, 12, 18, 24, 30, 36, 42].entries()) p.oval(x, 14, 1, 2, POWDER[i % POWDER.length]);
  },
  league: p => {
    for (const [i, x] of [4, 12, 20].entries()) {
      p.rect(x, 22, 7, 4, i % 2 ? '#2f6fb0' : '#c8322f');
      p.rect(x + 5, 25, 4, 1, INK);
    }
    p.rect(30, 14, 13, 9, '#2f6fb0');
    p.rect(33, 16, 7, 1, PAPER);
    p.rect(33, 19, 5, 1, PAPER);
  },
  eid: p => {
    for (const x of [4, 9, 14]) for (let i = 0; i < 5; i++) p.rect(x + i % 2, 20 + i, 4, 1, i % 2 ? '#f0dba8' : '#d8b878');
    for (const [i, y] of [16, 19, 22, 25].entries()) p.rect(23, y, 7, 2, ['#e0608a', '#4fae7a', '#f0c04a', '#5a8fd0'][i]);
    p.box(33, 18, 9, 9, '#f4ead2', '#ffffff', '#c0b08a');
    p.oval(37, 22, 2, 2, '#4fae7a');
  },
  rakhi: p => {
    p.rect(3, 13, 40, 1, WOOD.dark);
    for (const [i, x] of [5, 11, 17, 23, 29, 35, 41].entries()) {
      p.rect(x, 14, 1, 11, '#e8384f');
      p.oval(x, 18 + i % 2 * 2, 2, 2, POWDER[(i * 2 + 1) % POWDER.length]);
      p.dot(x, 18 + i % 2 * 2, PAPER);
    }
  },
  independence: p => {
    for (const x of [6, 14, 22]) {
      p.rect(x, 14, 1, 13, WOOD.dark);
      FLAG.forEach((color, i) => p.rect(x + 1, 14 + i * 2, 6, 2, color));
    }
    for (const [i, x] of [33, 40].entries()) for (let j = 0; j < 4; j++) p.rect(x - j, 14 + j, 1 + 2 * j, 1, POWDER[i * 3 + 1]);
  },
};

const CANOPIES: Record<FestivalId, readonly [string, string, string]> = {
  diwali: ['#8a2f5a', '#f7a21f', 'LAMPS'], gurpurab: ['#e8782a', '#fff3d6', 'FLOUR'], lohri: ['#7a3a22', '#f0c04a', 'PEANUTS'], holi: ['#c04fd0', '#ffe08a', 'COLOURS'],
  league: ['#2f6fb0', '#fbfaf4', 'CAPS'], eid: ['#2f7d5a', '#f4e3b0', 'NOODLES'], rakhi: ['#c8506a', '#ffe6c0', 'THREADS'], independence: ['#f58a1f', '#2f8f45', 'FLAGS'],
};

function cartWheel(p: Pix, x: number): void {
  p.oval(x, 40, 4, 4, WOOD.dark);
  p.oval(x, 40, 2, 2, WOOD.base);
  p.dot(x, 40, INK);
}

function cart(id: FestivalId): Sprite {
  const [cloth, stripe, name] = CANOPIES[id];
  return {
    w: 48, h: 46, outline: true,
    draw: p => {
      for (let i = 0; i < 8; i++) p.rect(1 + i * 6, 1, 5, 8, i % 2 ? stripe : cloth);
      for (let i = 0; i < 8; i++) p.rect(1 + i * 6, 1, 6, 8, i % 2 ? stripe : cloth);
      for (let i = 0; i < 8; i++) p.rect(2 + i * 6, 9, 4, 2, i % 2 ? stripe : cloth);
      p.rect(1, 1, 46, 1, '#ffffff', 0.35);
      for (const x of [2, 44]) p.rect(x, 11, 2, 18, WOOD.dark);
      WARES[id](p);
      p.box(1, 28, 46, 9, WOOD.base, WOOD.light, WOOD.dark);
      label(p, 24, 30, name, PAPER);
      cartWheel(p, 9);
      cartWheel(p, 38);
    },
  };
}

// --- Lamps, lights and the things that burn ---

const lamp: Sprite = {
  w: 9, h: 10, frames: 3,
  draw: (p, frame) => {
    p.rect(1, 6, 7, 1, CLAY.light);
    p.rect(1, 7, 7, 1, CLAY.base);
    p.rect(2, 8, 5, 1, CLAY.dark);
    p.rect(0, 6, 1, 1, CLAY.base);
    if (!frame) return void p.rect(4, 5, 1, 1, PAPER);
    const lean = frame - 1;
    p.rect(3, 3, 3, 3, '#ff9a3d');
    p.rect(4, 2, 1, 4, '#ffe27a');
    p.dot(4 + lean, 1, '#ffd05a');
    p.dot(4, 5, PAPER);
  },
};

/** The flame he carries from one to the next. */
const taper: Sprite = {
  w: 7, h: 13, frames: 4,
  draw: (p, frame) => {
    p.rect(3, 6, 1, 7, '#f4ead2');
    if (frame === 3) return void p.rect(3, 3, 1, 2, '#c8c4c0', 0.7);
    p.rect(2, 3, 3, 3, '#ff9a3d');
    p.rect(3, 2, 1, 4, '#ffe88a');
    p.dot(3 + frame - 1, 1, '#ffd05a');
  },
};

const BULBS = ['#ffd06a', '#ff7a6a', '#8fe0a0', '#8fc8ff', '#ff9ad0'];

/** Three loops, nailed up where the last three tenants had their nails. */
const sagOf = (x: number): number => Math.round(Math.abs(Math.sin(x / 61 * Math.PI * 3)) * 9);

/** His own string of lights, over his own door. The second frame is the other half of the bulbs. */
const string: Sprite = {
  w: 62, h: 20, frames: 3,
  draw: (p, frame) => {
    for (let x = 0; x < 62; x++) p.dot(x, 1 + sagOf(x), '#24382a');
    for (let i = 0; i < 12; i++) {
      const x = 2 + i * 5;
      const y = 2 + sagOf(x);
      const on = frame > 0 && i % 2 === frame % 2;
      const color = frame ? BULBS[i % BULBS.length] : '#8a8a92';
      if (on) p.oval(x + 0.5, y + 2, 3, 3, color, 0.35);
      p.rect(x, y, 2, 1, '#24382a');
      p.rect(x, y + 1, 2, 3, color, on || !frame ? 1 : 0.7);
      if (on) p.dot(x, y + 1, '#fffbe8');
    }
  },
};

const crate: Sprite = {
  w: 24, h: 17, outline: true,
  draw: p => {
    for (const [x, color] of [[4, '#e8384f'], [8, '#3a8fe0'], [12, '#f7d72e'], [16, '#3fb85a']] as const) {
      p.rect(x, 2, 3, 6, color);
      p.rect(x, 1, 3, 1, PAPER);
    }
    p.box(1, 7, 22, 9, WOOD.base, WOOD.light, WOOD.dark);
    label(p, 12, 9, 'GREEN', PAPER);
  },
};

/** What stands on the ground before it is lit. */
const crackers: SpriteSet = {
  fountain: { w: 9, h: 11, outline: true, draw: p => { for (let i = 0; i < 8; i++) p.rect(4 - Math.floor(i / 2), 1 + i, 1 + 2 * Math.floor(i / 2), 1, i % 3 ? '#c04fd0' : '#ffe08a'); } },
  wheel: { w: 11, h: 7, outline: true, draw: p => { p.oval(5, 3, 4, 2, '#3a8fe0'); p.oval(5, 3, 2, 1, '#ffe08a'); p.dot(5, 3, INK); } },
  rocket: { w: 7, h: 22, outline: true, draw: p => { p.rect(3, 9, 1, 12, WOOD.light); p.rect(2, 4, 3, 7, '#e8384f'); p.rect(2, 6, 3, 1, '#ffe08a'); p.rect(3, 1, 1, 3, '#3a8fe0'); p.rect(2, 3, 3, 1, '#3a8fe0'); } },
  burnt: { w: 11, h: 5, draw: p => { p.oval(5, 2, 4, 1, '#2a2226', 0.6); p.rect(4, 1, 3, 2, '#4a3f42'); } },
};

const FLAMES = ['#c8341f', '#f07020', '#ffb03a', '#fff0a0'] as const;

/** Taller than a man, and never the same twice in eight pictures. */
const bonfire: Sprite = {
  w: 60, h: 74, frames: 8,
  draw: (p, frame) => {
    FLAMES.forEach((color, layer) => {
      const high = [62, 48, 33, 17][layer];
      const wide = [21, 15, 10, 5][layer];
      for (let y = 0; y < high; y++) {
        const up = y / high;
        const lick = Math.sin(up * 7 + frame / 8 * Math.PI * 2 + layer) * up * 5;
        const half = wide * (1 - up) ** 0.75 * (0.9 + 0.1 * Math.sin(y * 0.4 - frame / 4 * Math.PI)) - Math.max(0, Math.sin(y * 0.55 + layer * 2 - frame / 4 * Math.PI)) * 1.6;
        p.rect(Math.round(30 + lick - half), 69 - y, Math.max(1, Math.round(half * 2)), 1, color);
      }
    });
  },
};

function logs(p: Pix, count: number): void {
  for (let i = 0; i < count; i++) {
    const lean = [-16, 14, -9, 8, -3, 18, -20, 3][i];
    p.line(28 + lean, 29, 30 - lean * 0.25, 5 + i % 3 * 3, WOOD.dark);
    p.line(29 + lean, 29, 31 - lean * 0.25, 5 + i % 3 * 3, i % 2 ? WOOD.base : '#8a5a34');
    p.line(30 + lean, 29, 32 - lean * 0.25, 5 + i % 3 * 3, WOOD.light);
  }
}

/** Grows by whatever people can spare, day by day. */
const woodpile: Sprite = {
  w: 60, h: 33, frames: 4, outline: true,
  draw: (p, frame) => {
    logs(p, [2, 4, 6, 8][frame]);
    if (frame > 0) p.box(4, 23, 10, 7, '#6f8fb8', '#a8c0dc', '#3f5a80');
    if (frame > 1) for (const y of [20, 24]) p.rect(44, y, 13, 2, WOOD.light);
    if (frame > 2) p.rect(24, 3, 9, 2, WOOD.light);
  },
};

const planks: SpriteSet = {
  'wood-chair': { w: 15, h: 17, outline: true, draw: p => { p.rect(2, 1, 2, 14, WOOD.base); p.rect(2, 8, 10, 2, WOOD.light); p.rect(10, 10, 2, 4, WOOD.base); p.rect(4, 2, 1, 5, WOOD.dark); p.line(12, 15, 13, 13, WOOD.dark); } },
  'wood-door': { w: 14, h: 24, outline: true, draw: p => { p.box(1, 1, 12, 22, '#4f7f8a', '#86b0b8', '#2f525c'); p.rect(3, 4, 8, 7, '#3f6a74'); p.rect(3, 13, 8, 7, '#3f6a74'); p.dot(11, 12, BRASS.light); } },
  'wood-crate': { w: 17, h: 13, outline: true, draw: p => { for (const y of [1, 5, 9]) p.box(1, y, 15, 3, WOOD.base, WOOD.light, WOOD.dark); p.rect(3, 1, 2, 11, WOOD.dark); p.rect(12, 1, 2, 11, WOOD.dark); } },
};

// --- Sweets, presents and colour ---

const RIBBONS = ['#e8384f', '#3a8fe0', '#f7d72e', '#3fb85a'];
const sweetBox: Sprite = {
  w: 14, h: 11, frames: 4, outline: true,
  draw: (p, frame) => {
    p.box(1, 3, 12, 7, '#f4ead2', '#ffffff', '#c0a878');
    p.rect(1, 6, 12, 1, RIBBONS[frame]);
    p.rect(6, 3, 2, 7, RIBBONS[frame]);
    p.rect(4, 1, 2, 2, RIBBONS[frame]);
    p.rect(8, 1, 2, 2, RIBBONS[frame]);
    // This one has been round the neighbourhood already.
    if (frame === 2) p.rect(11, 3, 2, 2, '#c0a878');
  },
};

const tray: Sprite = {
  w: 22, h: 10, outline: true,
  draw: p => {
    p.oval(10, 6, 9, 2, STEEL.base);
    p.oval(10, 5, 8, 1, STEEL.light);
    for (const [x, y] of [[5, 4], [9, 4], [13, 4], [7, 2], [11, 2]]) p.oval(x, y, 1, 1, '#f0a02c');
  },
};

const balloon: Sprite = { w: 8, h: 8, frames: POWDER.length, outline: true, draw: (p, frame) => { p.oval(3, 3, 2, 2, POWDER[frame]); p.dot(2, 2, '#ffffff'); p.dot(3, 6, POWDER[frame]); } };

/** Where something wet has landed. */
const splat: Sprite = {
  w: 28, h: 15, frames: POWDER.length,
  draw: (p, frame) => {
    const color = POWDER[frame];
    p.oval(13, 7, 7, 3, color, 0.8);
    for (let i = 0; i < 11; i++) {
      const turn = i * 2.39 + frame;
      const reach = 0.7 + (i * 7 % 5) / 9;
      p.oval(13 + Math.cos(turn) * 9 * reach, 7 + Math.sin(turn) * 4.6 * reach, i % 3 ? 1 : 2, i % 3 ? 0 : 1, color, 0.7);
    }
  },
};
const target: Sprite = { w: 24, h: 12, draw: p => { for (let i = 0; i < 40; i++) if (i % 5 < 3) p.dot(11.5 + Math.cos(i / 40 * 6.283) * 11, 5.5 + Math.sin(i / 40 * 6.283) * 5, PAPER, 0.9); } };

const bucket: Sprite = {
  w: 15, h: 15, frames: 3, outline: true,
  draw: (p, frame) => {
    const color = POWDER[[4, 0, 3][frame]];
    for (let i = 0; i < 10; i++) p.rect(2 + Math.floor(i / 4), 4 + i, 11 - 2 * Math.floor(i / 4), 1, i % 5 ? STEEL.base : STEEL.dark);
    p.oval(7, 4, 5, 1, color);
    p.rect(3, 6, 1, 6, STEEL.light);
  },
};


const pot: Sprite = {
  w: 34, h: 30, frames: 2, outline: true,
  draw: (p, frame) => {
    for (const x of [6, 13, 20, 27]) p.rect(x, 24 - (x + frame) % 2, 2, 4, frame ? '#ffb03a' : '#f07020');
    p.oval(16, 16, 13, 9, STEEL.base);
    p.oval(16, 10, 13, 4, STEEL.dark);
    p.oval(16, 10, 12, 3, '#f6e6c4');
    for (const [x, y] of [[9, 10], [14, 9], [20, 11], [24, 10]]) p.rect(x + frame, y, 3, 1, '#d8b070');
    p.rect(5, 14, 2, 6, STEEL.light);
    p.rect(1, 12, 3, 2, STEEL.dark);
    p.rect(29, 12, 3, 2, STEEL.dark);
    p.line(24, 9, 30 - frame, 1, WOOD.base);
  },
};

/** One long sheet, and everybody's plates. */
const cloth: Sprite = {
  w: 130, h: 34,
  draw: p => {
    p.rect(1, 2, 128, 30, '#f4ead2');
    for (const y of [4, 28]) p.rect(1, y, 128, 1, '#2f8f5a');
    for (let x = 3; x < 128; x += 6) for (const y of [2, 31]) p.dot(x, y, '#c8506a');
    p.rect(1, 32, 128, 1, '#b8a888');
    for (let i = 0; i < 7; i++) {
      const x = 12 + i * 17;
      for (const y of [10, 23]) {
        p.oval(x, y, 4, 2, '#ffffff');
        p.oval(x, y, 2, 1, ['#d99a3a', '#f0dba8', '#c8503a'][(i + y) % 3]);
      }
      if (i % 3 === 1) p.oval(x + 8, 16, 5, 3, STEEL.base);
      if (i % 3 === 1) p.oval(x + 8, 15, 4, 2, '#e8c078');
    }
  },
};

// --- The cup, the flag, and somebody's suitcase ---

const cup: Sprite = {
  w: 17, h: 21, outline: true,
  draw: p => {
    p.box(4, 2, 9, 9, BRASS.base, BRASS.light, BRASS.dark);
    p.rect(5, 11, 7, 1, BRASS.dark);
    for (const x of [1, 14]) p.rect(x, 3, 2, 5, BRASS.base);
    p.rect(7, 12, 3, 3, BRASS.base);
    p.rect(5, 15, 7, 2, BRASS.dark);
    p.box(3, 17, 11, 3, WOOD.dark, WOOD.base, INK);
    p.rect(5, 3, 1, 6, BRASS.light);
    p.rect(10, 6, 2, 2, BRASS.dark);
  },
};

/** Three bands and a blue wheel, moving in whatever wind there is. */
const flag: Sprite = {
  w: 34, h: 26, frames: 4,
  draw: (p, frame) => {
    for (let x = 0; x < 32; x++) {
      const wave = Math.round(Math.sin(x / 5 - frame / 4 * Math.PI * 2) * (x / 32) * 2.2);
      FLAG.forEach((color, i) => p.rect(x + 1, 3 + i * 6 + wave, 1, 6, color));
      if (Math.cos(x / 5 - frame / 4 * Math.PI * 2) > 0.75) p.rect(x + 1, 3 + wave, 1, 18, '#000000', 0.12);
    }
    for (let i = 0; i < 16; i++) p.dot(16.5 + Math.cos(i / 16 * 6.283) * 2.6, 12 + Math.sin(i / 16 * 6.283) * 2.6, '#1f3f8f');
    p.dot(16, 12, '#1f3f8f');
  },
};
const pole: Sprite = {
  w: 9, h: 96, outline: true,
  draw: p => {
    p.oval(4, 2, 1, 1, BRASS.light);
    p.rect(4, 4, 1, 88, '#ffffff');
    p.rect(3, 4, 1, 88, '#c4ccd2');
    p.box(1, 90, 7, 5, '#c0b8ac', '#e8e2d6', '#8a8278');
  },
};
const furled: Sprite = { w: 7, h: 15, outline: true, draw: p => { FLAG.forEach((color, i) => p.rect(1 + i * 2 - (i > 1 ? 1 : 0), 1, 2, 13, color)); p.rect(1, 7, 5, 1, WOOD.dark); } };

const suitcase: Sprite = { w: 17, h: 15, outline: true, draw: p => { p.box(1, 4, 15, 10, '#e8a12c', '#ffd98a', '#a86a14'); p.rect(6, 1, 5, 1, INK); p.rect(6, 1, 1, 3, INK); p.rect(10, 1, 1, 3, INK); p.text(3, 7, 'ABC', INK); } };

/** Bunting between two poles that nobody will admit to having borrowed. */
const bunting: Sprite = {
  w: 120, h: 20,
  draw: p => {
    for (let x = 0; x < 120; x++) {
      const y = 1 + Math.round(Math.sin(x / 119 * Math.PI) * 8);
      p.dot(x, y, '#4a4340');
      if (x % 10 < 7) p.rect(x, y + 1, 1, Math.max(1, 7 - Math.abs(3 - x % 10) * 2), POWDER[Math.floor(x / 10) % 5]);
    }
  },
};
const marigolds: Sprite = {
  w: 60, h: 16,
  draw: p => {
    for (let x = 0; x < 60; x += 3) {
      const y = 2 + Math.round(Math.abs(Math.sin(x / 59 * Math.PI * 2)) * 8);
      p.rect(x, y, 3, 3, x % 2 ? '#f58a1f' : '#f7cf2e');
      p.dot(x, y, '#ffe9a0');
    }
  },
};

const canopy: Sprite = {
  w: 108, h: 58, outline: true,
  draw: p => {
    for (const x of [3, 103]) p.rect(x, 12, 2, 45, WOOD.base);
    for (let i = 0; i < 13; i++) p.rect(1 + i * 8, 1, 8, 13, i % 2 ? '#fff3d6' : '#2f7d5a');
    for (let i = 0; i < 13; i++) p.rect(3 + i * 8, 14, 4, 2, i % 2 ? '#fff3d6' : '#2f7d5a');
    p.rect(1, 1, 106, 1, '#ffffff', 0.4);
  },
};

// --- What to press, and what they answer ---

const HEADS = { left: [-1, 0], up: [0, -1], down: [0, 1], right: [1, 0] } as const;
export type Arrow = keyof typeof HEADS;
export const ARROWS = Object.keys(HEADS) as Arrow[];

/** A key cap with an arrow: waiting, wanted, hit, missed. */
const arrow = ([dx, dy]: readonly [number, number]): Sprite => ({
  w: 15, h: 15, frames: 4, outline: true,
  draw: (p, frame) => {
    p.box(1, 1, 13, 13, ['#efe6d2', '#ffd35a', '#7fc06a', '#e0705a'][frame], '#ffffff', '#8a7a68');
    for (let i = -3; i <= 3; i++) p.dot(7 + dx * i, 7 + dy * i, INK);
    for (let i = 1; i <= 3; i++) for (const side of [-1, 1]) p.dot(7 + dx * (4 - i) + dy * i * side, 7 + dy * (4 - i) + dx * i * side, INK);
  },
});

const answer = (draw: (p: Pix) => void): Sprite => ({ w: 17, h: 16, outline: true, draw: p => { p.rect(2, 1, 13, 11, PAPER); p.rect(1, 2, 15, 9, PAPER); p.rect(7, 12, 3, 1, PAPER); p.dot(8, 13, PAPER); draw(p); } });
const answers: SpriteSet = {
  'says-yes': answer(p => { p.line(4, 6, 7, 9, '#2f9a4a'); p.line(7, 9, 12, 3, '#2f9a4a'); p.line(4, 7, 7, 10, '#2f9a4a'); p.line(7, 10, 12, 4, '#2f9a4a'); }),
  'says-no': answer(p => { p.rect(5, 4, 7, 6, '#c98a62'); for (const x of [5, 7, 9]) p.rect(x, 2, 1, 3, '#c98a62'); p.rect(11, 3, 1, 2, '#c98a62'); p.rect(5, 9, 7, 1, '#96623e'); }),
  'says-ask': answer(p => { p.rect(6, 3, 5, 1, '#3a6fb0'); p.rect(10, 4, 1, 2, '#3a6fb0'); p.rect(8, 6, 2, 1, '#3a6fb0'); p.rect(8, 7, 1, 1, '#3a6fb0'); p.rect(8, 9, 1, 1, '#3a6fb0'); }),
};

const moustache: Sprite = { w: 8, h: 3, draw: p => { p.rect(1, 1, 6, 1, INK); p.dot(0, 0, INK); p.dot(7, 0, INK); p.rect(3, 0, 2, 1, INK); } };

const peanut: Sprite = { w: 8, h: 6, outline: true, draw: p => { p.oval(2, 2, 1, 1, '#d9a368'); p.oval(5, 3, 1, 1, '#d9a368'); p.dot(2, 1, '#f0cf98'); } };

/** A drum with two sides, hung across the front of whoever plays it. */
const dhol: Sprite = {
  w: 16, h: 10, outline: true,
  draw: p => {
    p.box(3, 1, 10, 7, '#8a2f24', '#d2543c', '#561a14');
    for (const x of [1, 13]) p.rect(x, 1, 2, 7, '#f1e6d0');
    for (let x = 4; x < 12; x += 2) p.line(x, 2, x + 1, 6, '#f0c84a');
  },
};

/** Straight enough for eleven people to agree on. */
const crease: Sprite = { w: 130, h: 5, draw: p => { for (let x = 0; x < 130; x++) p.rect(x, 2 + (x % 23 === 7 ? 1 : 0), 1, 2, '#faf6ea', x % 7 ? 0.95 : 0.6); } };

export const props = {
  ...Object.fromEntries((Object.keys(WARES) as FestivalId[]).map(id => ['cart-' + id, cart(id)])),
  ...Object.fromEntries(ARROWS.map(id => ['arrow-' + id, arrow(HEADS[id])])),
  lamp, taper, string, crate, ...crackers, bonfire, woodpile, ...planks, 'sweet-box': sweetBox, tray, balloon, splat, target, bucket, peanut, crease, pot, cloth, cup, flag, pole, furled,
  suitcase, bunting, marigolds, canopy, ...answers, moustache, dhol,
} satisfies SpriteSet;
