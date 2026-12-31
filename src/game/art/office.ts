import type { Pix, Sprite, SpriteSet } from './pix.ts';

const WOOD = ['#b98a5c', '#d6ab7c', '#86603c'] as const;

function skyline(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, ['#9dbbd0', '#b2c8d2', '#c9d2cd', '#dccfae'][Math.min(3, Math.floor((j / h) * 4))]);
  for (let i = 0; i < w; i += 7) {
    const top = 5 + ((i * 13) % 9);
    p.rect(x + i, y + top, Math.min(6, w - i), h - top, i % 2 ? '#8497a4' : '#73879a');
    p.rect(x + i, y + top, 1, h - top, '#526e84');
    if (i % 3 === 0) p.rect(x + i + 1, y + top - 3, 1, 3, '#677e8d');
    for (let j = top + 2; j < h - 1; j += 3) p.rect(x + i + 1, y + j, Math.min(4, w - i - 1), 1, '#c9d8dc');
  }
}

function monitor(p: Pix, x: number, y: number, f: number): void {
  p.rect(x, y, 9, 6, '#22262c');
  p.rect(x + 1, y + 1, 7, 4, '#23465c');
  for (let i = 0; i < 2; i++) p.rect(x + 2, y + 1 + i * 2, 2 + ((i * 2 + f * 2) % 4), 1, ['#7fe0c0', '#f0b04a'][i]);
  p.rect(x + 4, y + 6, 1, 1, '#4a5058');
}

const PLATE_LETTERS = 6;

/** The sign over his desk. The company pays for six letters, and its font has no others than these. */
export function namePlate(name: string): Sprite {
  const [first] = name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  const letters = (first || 'NEW').slice(0, PLATE_LETTERS);
  const w = letters.length * 4 + 1;
  return {
    w, h: 7,
    draw: (p) => {
      p.rect(0, 0, w, 7, '#d8b35e');
      p.text(1, 1, letters, '#2a2426');
    },
  };
}

export const office: SpriteSet = {
  // Closed, then slid open. The lower 32 px match the glass front tiles.
  'glass-door': {
    w: 48, h: 48, frames: 2,
    draw: (p, f) => {
      p.rect(0, 0, 48, 16, '#2a2426');
      p.rect(0, 14, 48, 2, '#4a4040');
      p.rect(0, 16, 48, 32, '#3f6f80');
      p.box(0, 16, 48, 3, '#d5dadb', '#ffffff', '#8d959c');
      const pane = (x: number, w: number): void => {
        p.rect(x, 19, w, 29, '#8fc0cc');
        p.line(x + 1, 34, x + Math.min(w - 2, 8), 24, '#dff4f6');
        p.rect(x, 19, 1, 29, '#d5dadb');
        p.rect(x + w - 1, 19, 1, 29, '#8d959c');
      };
      if (f === 0) {
        pane(8, 16);
        pane(24, 16);
        p.rect(21, 32, 1, 6, '#ffffff');
        p.rect(26, 32, 1, 6, '#ffffff');
        return;
      }
      p.clear(10, 0, 28, 48);
      p.rect(8, 0, 2, 18, '#8d959c');
      p.rect(38, 0, 2, 18, '#8d959c');
      pane(2, 8);
      pane(38, 8);
    },
  },
  'skyline-sign': {
    w: 84, h: 14,
    draw: (p) => {
      p.box(0, 0, 84, 14, '#1f2f3a', '#4a6675', '#101a21');
      p.oval(9, 6, 4, 4, '#e0b13a');
      p.rect(7, 5, 2, 5, '#1f2f3a');
      p.rect(10, 3, 2, 7, '#1f2f3a');
      p.text(18, 5, 'SKYLINE TOWER', '#f3e6c8');
    },
  },
  'office-window': {
    w: 40, h: 24,
    draw: (p) => {
      p.rect(0, 0, 40, 24, '#e9ecec');
      skyline(p, 1, 1, 38, 21);
      for (const x of [13, 26]) p.rect(x, 1, 1, 21, '#e9ecec');
      p.line(3, 20, 11, 4, '#ffffff', 0.35);
      p.line(17, 20, 24, 4, '#ffffff', 0.35);
      p.rect(0, 22, 40, 2, '#9aa3a6');
    },
  },
  cubicle: {
    w: 28, h: 25, frames: 2, outline: true,
    draw: (p, f) => {
      // Fabric partition, then the desk against it
      p.box(1, 1, 26, 12, '#5b8791', '#a9c8cc', '#3f626b');
      for (const x of [1, 25]) p.rect(x, 1, 2, 23, '#5b8791');
      p.rect(1, 1, 1, 23, '#a9c8cc');
      p.rect(3, 9, 22, 3, '#2f465b', 0.48);
      p.rect(3, 2, 22, 1, '#82b5b7');
      p.rect(4, 3, 2, 2, '#f0d060');
      p.rect(22, 3, 2, 2, '#f08a8a');
      p.box(3, 12, 22, 5, WOOD[0], WOOD[1], WOOD[2]);
      p.rect(3, 17, 22, 7, '#d9d5c8');
      p.rect(18, 18, 6, 6, '#b8b3a6');
      p.rect(20, 20, 2, 1, '#6d747b');
      monitor(p, 9, 6, f);
      p.rect(10, 14, 7, 1, '#3a3f46');
      p.rect(18, 14, 1, 1, '#3a3f46');
      p.rect(4, 12, 3, 3, '#f3f6df');
      p.rect(4, 12, 3, 1, '#7e3a22');
      p.dot(7, 13, '#fff3dd');
      p.rect(4, 17, 13, 1, '#6f6766');
      p.rect(4, 18, 2, 5, '#b8b3a6');
      p.rect(20, 13, 4, 2, '#f6f1e4');
    },
  },
  chair: {
    w: 10, h: 12, outline: true,
    draw: (p) => {
      p.box(1, 1, 8, 6, '#30343c', '#565c68', '#1f2228');
      p.rect(4, 7, 2, 3, '#6d747b');
      p.rect(2, 10, 6, 1, '#6d747b');
    },
  },
  'name-plate': namePlate('Aman'),
  'reception-desk': {
    w: 36, h: 19, outline: true,
    draw: (p) => {
      p.box(1, 4, 34, 4, '#f1efe8', '#ffffff', '#b8b3a6');
      p.rect(2, 8, 32, 10, WOOD[0]);
      for (let x = 2; x < 34; x += 3) p.rect(x, 8, 1, 10, WOOD[2]);
      p.rect(2, 16, 32, 1, '#f3d98a');
      p.rect(24, 1, 8, 5, '#30343c');
      p.rect(5, 2, 2, 3, '#5b9a5a');
      p.dot(5, 1, '#e07a9a');
    },
  },
  'boss-desk': {
    w: 28, h: 18, outline: true,
    draw: (p) => {
      p.box(1, 4, 26, 4, '#6a4028', '#99653f', '#452716');
      p.rect(2, 8, 24, 9, '#5a3420');
      p.rect(4, 10, 8, 5, '#6a4028');
      p.rect(16, 10, 8, 5, '#6a4028');
      p.box(18, 1, 7, 4, '#c9cfd4', '#ffffff', '#858c92');
      p.rect(4, 4, 5, 2, '#f6f1e4');
      p.rect(11, 5, 5, 1, '#d8b35e');
    },
  },
  sofa: {
    w: 29, h: 15, outline: true,
    draw: (p) => {
      p.box(2, 1, 25, 8, '#3f7a80', '#6fa9ac', '#2c575c');
      p.box(4, 7, 11, 5, '#4f8e93', '#7fb8ba', '#356a6f');
      p.box(15, 7, 10, 5, '#4f8e93', '#7fb8ba', '#356a6f');
      p.box(1, 5, 3, 9, '#3f7a80', '#6fa9ac', '#2c575c');
      p.box(25, 5, 3, 9, '#3f7a80', '#6fa9ac', '#2c575c');
      p.rect(4, 12, 21, 1, '#2c575c');
      p.box(5, 4, 4, 4, '#e0b13a', '#f3d47a', '#a87f22');
    },
  },
  'coffee-table': {
    w: 17, h: 11, outline: true,
    draw: (p) => {
      p.oval(8, 4, 7, 2, '#cfe2e4');
      p.oval(7, 3, 4, 1, '#eef8f8');
      for (const x of [3, 12]) p.rect(x, 6, 1, 4, '#8d959c');
      p.rect(6, 2, 4, 2, '#c0564a');
    },
  },
  plant: {
    w: 16, h: 22, outline: true,
    draw: (p) => {
      p.box(4, 15, 7, 6, '#f1efe8', '#ffffff', '#b8b3a6');
      for (const [dx, dy] of [[-5, -6], [-3, -11], [0, -12], [3, -11], [5, -5]]) {
        p.line(7, 15, 7 + dx, 15 + dy, '#3f7a4a');
        p.oval(7 + dx, 15 + dy, 1, 1, dx > 0 ? '#3f7a4a' : '#5b9a5a');
        p.line(7, 14, 7 + dx * 0.7, 14 + dy * 0.7, '#5b9a5a');
      }
    },
  },
  'water-cooler': {
    w: 7, h: 19, outline: true,
    draw: (p) => {
      p.rect(2, 1, 3, 6, '#8fc8dc');
      p.rect(2, 2, 1, 4, '#d3eef5');
      p.box(1, 7, 5, 11, '#e9ecec', '#ffffff', '#9aa3a6');
      p.dot(2, 10, '#c43c33');
      p.dot(4, 10, '#3f7fb0');
    },
  },
  pantry: {
    w: 36, h: 23, outline: true,
    draw: (p) => {
      p.box(1, 9, 34, 3, '#f1efe8', '#ffffff', '#b8b3a6');
      p.rect(1, 12, 34, 10, '#3f626b');
      for (const x of [2, 13, 24]) p.box(x, 13, 10, 8, '#4c747e', '#6f9aa3', '#324f57');
      p.box(4, 2, 7, 8, '#2c2f36', '#565c68', '#17191d');
      p.rect(5, 4, 3, 1, '#7fe0c0');
      p.rect(6, 7, 3, 2, '#e8e6df');
      for (const x of [15, 18, 21]) p.rect(x, 7, 2, 3, '#e0b13a');
      p.box(27, 4, 6, 6, '#c9cfd4', '#ffffff', '#858c92');
    },
  },
  'meeting-table': {
    w: 44, h: 27, outline: true,
    draw: (p) => {
      for (const x of [6, 18, 30]) p.box(x, 1, 8, 6, '#30343c', '#565c68', '#1f2228');
      p.box(1, 6, 42, 11, WOOD[0], WOOD[1], WOOD[2]);
      p.rect(1, 16, 42, 2, WOOD[2]);
      for (const x of [3, 39]) p.rect(x, 18, 2, 4, '#565c68');
      for (const [x, y] of [[8, 8], [28, 11]]) p.box(x, y, 6, 4, '#c9cfd4', '#ffffff', '#858c92');
      p.box(18, 8, 8, 5, '#244465', '#1e2636', '#657491');
      p.rect(19, 9, 4, 1, '#76dfcb');
      p.rect(17, 13, 10, 1, '#cbd7db');
      for (const x of [4, 36]) {
        p.rect(x, 8, 2, 5, '#86c3cf');
        p.rect(x, 8, 2, 1, '#406a8a');
        p.dot(x, 10, '#ffffff');
      }
      for (const x of [12, 25]) p.box(x, 19, 8, 7, '#30343c', '#565c68', '#1f2228');
    },
  },
  whiteboard: {
    w: 23, h: 14,
    draw: (p) => {
      p.rect(0, 0, 23, 14, '#aab2b8');
      p.rect(1, 1, 21, 12, '#f7f8f8');
      p.line(3, 9, 8, 6, '#3f7fb0');
      p.line(8, 6, 11, 8, '#3f7fb0');
      p.line(11, 8, 17, 3, '#3f7fb0');
      p.rect(3, 11, 15, 1, '#30343c');
      p.rect(3, 2, 6, 1, '#c43c33');
      p.rect(18, 3, 3, 2, '#f0d060');
    },
  },
  painting: {
    w: 16, h: 12,
    draw: (p) => {
      p.box(0, 0, 16, 12, '#d8b35e', '#f0d794', '#94773a');
      p.rect(1, 1, 14, 10, '#e7d3b4');
      p.oval(5, 5, 2, 2, '#c0564a');
      p.rect(8, 3, 5, 6, '#2f5a68');
      p.rect(3, 8, 8, 2, '#e8a13f');
    },
  },
  // Glass walls of the boss's cabin: one run along the front, one down the side
  'glass-front': {
    w: 40, h: 30,
    draw: (p) => {
      p.rect(0, 0, 40, 30, '#9fd0d8', 0.28);
      p.rect(0, 0, 40, 1, '#d5dadb');
      p.rect(0, 28, 40, 2, '#8d959c');
      for (const x of [0, 20, 39]) p.rect(x, 0, 1, 30, '#d5dadb');
      p.rect(0, 13, 40, 2, '#f1f6f6', 0.45);
      for (const x of [4, 24]) p.line(x, 24, x + 8, 5, '#ffffff', 0.4);
    },
  },
  'glass-side': {
    w: 3, h: 60,
    draw: (p) => {
      p.rect(0, 0, 3, 60, '#9fd0d8', 0.6);
      p.rect(0, 0, 1, 60, '#eef8f8');
      p.rect(2, 0, 1, 60, '#8d959c');
    },
  },
  'boss-rug': {
    w: 44, h: 22,
    draw: (p) => {
      p.rect(0, 0, 44, 22, '#2f4356');
      p.rect(1, 1, 42, 20, '#3d566d');
      p.rect(3, 3, 38, 16, '#2f4356');
      p.rect(4, 4, 36, 14, '#3d566d');
    },
  },
  planter: {
    w: 22, h: 14, outline: true,
    draw: (p) => {
      p.box(1, 7, 20, 6, '#d5dadb', '#ffffff', '#8d959c');
      for (let x = 4; x < 20; x += 5) {
        p.oval(x, 5, 2, 3, '#3f7a4a');
        p.oval(x - 1, 4, 1, 1, '#68a572');
      }
    },
  },
};
