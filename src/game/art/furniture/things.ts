import { chance, INK } from '../gali/masonry.ts';
import type { Pix, SpriteSet } from '../pix.ts';

function hangers(p: Pix): void {
  p.rect(2, 4, 16, 22, '#22282d');
  p.rect(2, 7, 16, 1, '#8f9aa0');
  for (const [i, [c, tall]] of ([['#6f97b5', 11], ['#e8e6df', 11], ['#d09a3a', 14], ['#8a3540', 11]] as const).entries()) {
    p.rect(3 + i * 4, 8, 3, tall, c);
    p.rect(3 + i * 4, 8, 1, tall, '#ffffff', 0.25);
  }
  p.box(3, 22, 7, 3, '#7a4a2e', '#a8704a', INK);
}

/** Things that stand on the floor of a room. All of them keep clear of the walls they lean on. */
export const floorThings: SpriteSet = {
  broom: {
    w: 7, h: 21, outline: true,
    draw: (p) => {
      p.line(3, 1, 3, 11, '#c9a05c');
      p.rect(2, 9, 3, 3, '#b5382f');
      for (let i = 0; i < 5; i++) p.line(3, 11, 1 + i, 19, i % 2 ? '#d8b868' : '#a8883e');
    },
  },
  // Somebody's aunt, eleven evenings, and a border that comes out even
  rug: {
    w: 46, h: 26,
    draw: (p) => {
      p.rect(2, 0, 42, 26, '#8f2f35');
      p.rect(2, 0, 42, 1, '#c4574c');
      p.rect(4, 2, 38, 22, '#e2c48a');
      p.rect(5, 3, 36, 20, '#a83a3a');
      for (let x = 6; x < 40; x += 4) for (const y of [4, 21]) p.rect(x, y, 2, 1, '#f0d8a4');
      for (const [cx, r, c] of [[23, 7, '#264a68'], [23, 5, '#e2c48a'], [23, 3, '#a83a3a'], [12, 4, '#264a68'], [12, 2, '#e2c48a'], [34, 4, '#264a68'], [34, 2, '#e2c48a']] as const) {
        for (let y = -r; y <= r; y++) p.rect(cx - (r - Math.abs(y)), 13 + y, (r - Math.abs(y)) * 2 + 1, 1, c);
      }
      for (let y = 0; y < 26; y += 2) for (const x of [0, 44]) p.rect(x, y, 2, 1, '#efe2c4');
    },
  },
  // Empty, then with him in it
  beanbag: {
    w: 21, h: 16, frames: 2, outline: true,
    draw: (p, f) => {
      p.oval(10, 9, 8, 5, '#2f7f86');
      if (!f) p.oval(9, 6, 5, 4, '#3f9aa0');
      p.oval(7, 6, 3, 2, '#6cc0c0');
      p.oval(11, 10, 5, 2, '#24646c');
      p.line(3, 12, 17, 12, '#1d525a');
      p.dot(9, 2, '#f2d49a');
    },
  },
  // Shut, then open. The mirror is for the other half of the family.
  wardrobe: {
    w: 20, h: 32, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 18, 28, '#7f9a94', '#b4cbc4', '#4d625e');
      if (f) hangers(p);
      else {
        p.rect(2, 3, 8, 24, '#8fa9a2');
        p.rect(10, 3, 8, 24, '#86a099');
        p.rect(9, 3, 1, 25, '#4d625e');
        p.rect(11, 5, 6, 13, '#a9c8cc');
        p.line(12, 14, 15, 7, '#e6f4f2');
        for (let y = 7; y < 12; y += 2) p.rect(4, y, 4, 1, '#5f7a74');
        p.rect(7, 15, 1, 4, '#e0c06a');
        p.rect(10, 19, 1, 2, '#e0c06a');
      }
      for (const x of [2, 16]) p.rect(x, 29, 2, 2, '#33302f');
    },
  },
  // The light inside is a rumour until somebody opens it
  fridge: {
    w: 15, h: 23, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 13, 20, '#c43f36', '#ee8a72', '#7a2622');
      p.rect(2, 2, 2, 18, '#d95a4c');
      p.rect(1, 7, 13, 1, '#7a2622');
      p.rect(11, 3, 1, 3, '#f1ece0');
      p.rect(11, 9, 1, 5, '#f1ece0');
      p.rect(4, 10, 4, 3, '#f3ecd9');
      p.dot(5, 11, '#4a7ba8');
      for (const x of [2, 11]) p.rect(x, 21, 2, 1, INK);
      if (!f) return;
      p.rect(2, 8, 11, 12, '#fff6d0');
      for (const y of [12, 16]) p.rect(2, y, 11, 1, '#b8c4c0');
      for (const [x, y, w, h, c] of [[3, 10, 3, 2, '#8d939a'], [8, 9, 2, 3, '#7fc0e0'], [3, 14, 4, 2, '#e0a83c'], [9, 14, 3, 2, '#5f9a4a'], [4, 18, 7, 2, '#d8734a']] as const) p.rect(x, y, w, h, c);
    },
  },
  // Still, then blowing: straw on three sides and a pond underneath
  cooler: {
    w: 20, h: 21, frames: 3, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 18, 18, '#c9d2d6', '#eef3f4', '#7f8c92');
      p.rect(3, 3, 11, 11, '#2b3338');
      for (let y = 4; y < 14; y += 2) p.rect(3, y, 11, 1, '#5c6a72');
      const blades = f === 2 ? [[5, 5], [11, 5], [8, 11]] : [[8, 4], [5, 10], [11, 10]];
      for (const [x, y] of blades) p.rect(x, y, 2, 2, f ? '#9fb4bc' : '#7f9098');
      p.rect(8, 8, 1, 1, '#eef3f4');
      p.rect(16, 4, 2, 2, '#33302f');
      p.rect(16, 7, 2, 2, '#33302f');
      p.rect(1, 15, 18, 4, '#3f86b8');
      p.rect(1, 15, 18, 1, '#8fc8e6');
      for (const x of [2, 16]) p.rect(x, 19, 2, 1, INK);
      if (f) p.dot(17, 11, '#6ff08a');
    },
  },
  // Resting, then working for a living
  inverter: {
    w: 17, h: 14, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(1, 5, 15, 8, '#3a4048', '#6a727c', INK);
      p.rect(2, 10, 13, 2, '#c9382e');
      for (const x of [4, 7, 10, 13]) p.rect(x, 4, 1, 1, '#d8b35e');
      p.box(3, 1, 11, 5, '#e2e4dc', '#ffffff', '#9aa098');
      p.rect(5, 3, 3, 1, '#4a5058');
      p.dot(11, 3, f ? '#ffb23c' : '#5fe08a');
    },
  },
  // Low, so that the window stays a window
  bookshelf: {
    w: 27, h: 13, outline: true,
    draw: (p) => {
      p.box(1, 1, 25, 11, '#7a4a2e', '#b87f52', '#4a2a1c');
      p.rect(2, 3, 23, 8, '#2c1c18');
      const spines = ['#b54a43', '#e0c06a', '#4a7ba8', '#5f8f5a', '#e8e2d0', '#8a5a8a', '#d8823f', '#2f6a6a', '#c9a08a', '#b54a43', '#4a5a8a', '#e0c06a'];
      let x = 3;
      for (const [i, c] of spines.entries()) {
        const wide = i % 3 === 0 ? 2 : 1;
        p.rect(x, 4 + (i * 5) % 3, wide, 7 - (i * 5) % 3, c);
        x += wide;
      }
      p.line(x, 10, x + 2, 5, '#5f8f5a');
      p.box(21, 7, 3, 4, '#b5563f', '#e08a6a', '#7a3428');
      p.rect(6, 0, 7, 1, '#4a7ba8');
      p.rect(18, 0, 3, 1, '#e8e2d0');
    },
  },
  guitar: {
    w: 12, h: 25, outline: true,
    draw: (p) => {
      p.line(3, 23, 5, 14, '#33302f');
      p.line(9, 23, 7, 14, '#33302f');
      p.rect(5, 1, 3, 3, '#5a3420');
      for (const y of [1, 3]) for (const x of [4, 8]) p.dot(x, y, '#e6e0d0');
      p.rect(6, 3, 1, 10, '#3a2418');
      p.oval(6, 13, 2, 2, '#c87f3a');
      p.oval(6, 18, 4, 3, '#d8934a');
      p.oval(4, 17, 1, 2, '#f0b46a');
      p.oval(6, 16, 1, 1, '#2c1c18');
      p.rect(4, 19, 5, 1, '#5a3420');
      p.rect(6, 5, 1, 14, '#f3ecd9', 0.55);
    },
  },
  // Off, news, cricket, soap, shop, nature, kitchen, fish
  tv: {
    w: 24, h: 16, frames: 8, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 22, 14, '#1f2026', '#4a4c58', INK);
      const [far, near] = [['#2a3038', '#363e48'], ['#23508a', '#f0f4ff'], ['#3f9a4a', '#f2f0e0'], ['#a83a5a', '#f6d08a'], ['#e0a020', '#c4322c'], ['#3f7a4a', '#c9e08a'], ['#d8d0c0', '#c4573a'], ['#1f6f9a', '#ff9a3c']][f];
      p.rect(2, 2, 20, 11, far);
      if (f) screen(p, f, near);
      else p.line(4, 11, 9, 3, near);
      p.dot(20, 14, f ? '#5fe08a' : '#c4322c');
    },
  },
  geyser: {
    w: 13, h: 17, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 11, 11, '#eceae0', '#ffffff', '#a9a698');
      p.rect(2, 2, 1, 9, '#ffffff');
      p.rect(10, 2, 2, 10, '#cfccbe');
      p.rect(4, 8, 5, 2, '#3a78a8');
      p.dot(9, 5, f ? '#ff5a3a' : '#7a3a34');
      p.rect(3, 12, 1, 4, '#c4473c');
      p.rect(9, 12, 1, 4, '#3a78a8');
    },
  },
  // One plate, two, and the evening he had friends over in his head
  dishes: {
    w: 13, h: 9, frames: 3, outline: true,
    draw: (p, f) => {
      p.oval(6, 6, 5, 1, '#7f878e');
      for (let i = 0; i <= f; i++) {
        p.rect(3 + i % 2, 5 - i * 2, 6, 1, '#dfe3e6');
        p.rect(3 + i % 2, 6 - i * 2, 6, 1, '#9aa2a8');
        p.dot(6 - i, 5 - i * 2, '#d8a13f');
      }
      p.line(8, 4, 11, 2, '#c9ced2');
    },
  },
  // He is looking for somebody called Neeta
  gnome: {
    w: 11, h: 17, outline: true,
    draw: (p) => {
      for (let i = 0; i < 6; i++) p.rect(5 - Math.floor(i / 2), 1 + i, 1 + Math.floor(i / 2) * 2, 1, '#c4322c');
      p.rect(3, 7, 5, 3, '#e8b890');
      p.dot(4, 8, INK);
      p.dot(6, 8, INK);
      p.rect(3, 9, 5, 4, '#f6f1e4');
      p.rect(2, 11, 7, 4, '#3a78a8');
      p.rect(4, 11, 3, 2, '#f6f1e4');
      p.rect(2, 13, 7, 1, '#d8b35e');
      p.rect(2, 15, 3, 1, '#4a2a1c');
      p.rect(6, 15, 3, 1, '#4a2a1c');
    },
  },
  // What the city leaves under the door in a day
  dust: {
    w: 15, h: 7, frames: 3,
    draw: (p, f) => {
      for (let i = 0; i < 26; i++) {
        const [a, r] = [chance(i, f) * Math.PI * 2, chance(i, f, 2)];
        p.dot(7 + Math.cos(a) * r * 7, 3 + Math.sin(a) * r * 3, i % 3 ? '#c9b48a' : '#6f6558', 0.55);
      }
      p.rect(5 + f, 3, 3, 1, '#d8c69c', 0.6);
    },
  },
};

const LINES: Record<number, readonly (readonly [x: number, y: number, w: number, h: number])[]> = {
  1: [[4, 9, 16, 2], [5, 4, 3, 4], [11, 4, 8, 1], [11, 6, 6, 1]],
  2: [[10, 3, 2, 8], [6, 6, 2, 3], [15, 5, 2, 4]],
  3: [[6, 4, 4, 8], [14, 5, 4, 7]],
  4: [[4, 3, 8, 6], [14, 9, 6, 2]],
  5: [[5, 8, 5, 1], [9, 6, 3, 2], [15, 10, 4, 1]],
  6: [[6, 7, 9, 3], [17, 4, 2, 6]],
  7: [[5, 5, 3, 1], [12, 8, 4, 1], [16, 4, 2, 1]],
};

/** Enough of a programme to tell it by its colours. */
function screen(p: Pix, channel: number, ink: string): void {
  for (const [x, y, w, h] of LINES[channel]) p.rect(x, y, w, h, ink);
  p.rect(2, 2, 20, 1, '#ffffff', 0.25);
}

/** Parcels by size, sealed with more tape than sense. */
export const parcels: SpriteSet = Object.fromEntries(([['small', 10, 8], ['medium', 15, 12], ['large', 20, 18]] as const).map(([size, w, h]) => ['parcel-' + size, {
  w: w + 2, h: h + 2, outline: true,
  draw: (p: Pix) => {
    p.box(1, 1, w, h, '#b98a52', '#dcb27c', '#7f5a32');
    p.rect(1, 1, w, 3, '#cfa06a');
    p.rect(1, 4, w, 1, '#8f6a3e');
    p.rect(Math.floor(w / 2), 1, 2, h, '#e6d6a8', 0.85);
    p.rect(2, h - 3, 3, 2, '#f3ecd9');
    p.dot(w - 1, h - 1, '#c4322c');
  },
}]));
