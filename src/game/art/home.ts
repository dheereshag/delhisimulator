import { WALLS, wall } from './gali/indoors.ts';
import { INK } from './gali/masonry.ts';
import type { Pix, SpriteSet } from './pix.ts';

/** Sixteen pixels of wall top, then a doorway in a two-tile wall. */
function doorway(p: Pix, open: boolean, leaf: (p: Pix) => void): void {
  p.rect(0, 0, 32, 16, '#2a2426');
  p.rect(0, 14, 32, 2, '#4a4040');
  wall(p, 0, 16, 32, WALLS.hall, 3);
  p.rect(5, 17, 22, 31, '#4a3226');
  p.rect(5, 17, 22, 1, '#6d4c39');
  if (!open) return leaf(p);
  p.clear(7, 0, 18, 48);
  p.rect(5, 0, 2, 18, '#4a3226');
  p.rect(25, 0, 2, 18, '#4a3226');
  p.rect(7, 19, 3, 29, '#7c5236');
  p.rect(9, 19, 1, 29, '#5b3a26');
}

function curtain(p: Pix, x: number, w: number): void {
  for (let i = 0; i < w; i++) p.rect(x + i, 2, 1, 18 + (i % 3 === 1 ? 1 : 0), ['#c0703f', '#a85a31', '#d08a55'][i % 3]);
  p.rect(x, 17, w, 1, '#e6c07a');
}

/** Left and top of his head on the pillow of the bed below. art/hero.ts puts his own face there. */
export const PILLOW = { x: 6, y: 6 } as const;

export const home: SpriteSet = {
  'door-room': {
    w: 32, h: 48, frames: 2,
    draw: (p, f) =>
      doorway(p, f === 1, () => {
        // Five planks, and a sixth from something else
        for (let i = 0; i < 6; i++) p.rect(7 + i * 3, 19, 3, 29, i === 4 ? '#5f7f88' : ['#77502f', '#7f5836'][i % 2]);
        for (let i = 1; i < 6; i++) p.rect(7 + i * 3, 19, 1, 29, '#4a301d');
        for (const y of [24, 40]) p.box(8, y, 16, 3, '#8f653e', '#b08a5a', '#4a301d');
        p.rect(20, 32, 3, 3, '#b9bfc0');
        p.rect(21, 35, 1, 3, '#d8b35e');
        p.rect(12, 28, 8, 7, '#e4dcc4');
        p.text(14, 29, '11', '#7a2f2a');
      }),
  },
  'main-gate': {
    w: 32, h: 48, frames: 2,
    draw: (p, f) =>
      doorway(p, f === 1, () => {
        p.rect(7, 19, 18, 29, '#2d3f45');
        for (let x = 8; x < 25; x += 3) p.rect(x, 20, 1, 27, '#6f8f96');
        for (const y of [20, 33, 46]) p.rect(7, y, 18, 1, '#8fb0b6');
        p.rect(15, 31, 3, 4, '#d8b35e');
      }),
  },
  'neighbour-door': {
    w: 16, h: 29,
    draw: (p) => {
      p.rect(0, 0, 16, 29, '#4a3226');
      p.rect(2, 2, 12, 27, '#5b7484');
      p.rect(2, 2, 1, 27, '#7a94a4');
      for (const y of [6, 17]) for (const x of [4, 9]) p.box(x, y, 4, 9, '#4b6272', '#374a57', '#7a94a4');
      p.rect(12, 15, 1, 3, '#d8b35e');
      // A marigold garland
      for (let x = 3; x < 13; x++) p.dot(x, 3 + (x % 3 ? 0 : 1), x % 2 ? '#e8a13f' : '#e8c94f');
    },
  },
  // The view through the bars: flats, water tanks and a minar in the haze
  // The view through the bars: a wall, an arm's length away, and the only strip of sky it left over
  'window-view': {
    w: 28, h: 14,
    draw: (p) => {
      for (let y = 0; y < 5; y++) p.rect(0, y, 28, 1, ['#a9bccb', '#b9c4c8', '#cbc9bd', '#d9c9a8', '#d6bd94'][y]);
      p.rect(0, 5, 28, 9, '#8f523c');
      for (let y = 5; y < 14; y += 3) for (let x = y % 2 ? 0 : 3; x < 28; x += 6) p.rect(x, y, 5, 2, (x + y) % 4 ? '#a4614a' : '#b27257');
      p.rect(0, 5, 28, 1, '#d9b08a');
      p.box(17, 6, 8, 7, '#2a2c34', '#574133', '#574133');
      p.rect(18, 7, 3, 5, '#d8a13f');
      p.rect(4, 0, 1, 14, '#5b5750');
      p.line(0, 2, 27, 4, '#2b2529');
    },
  },
  'window-frame': {
    w: 30, h: 18,
    draw: (p) => {
      p.rect(0, 0, 30, 18, '#5a4231');
      p.rect(0, 0, 30, 1, '#7c5e48');
      p.clear(1, 1, 28, 14);
      p.rect(14, 1, 2, 14, '#5a4231');
      for (const x of [5, 9, 20, 24]) p.rect(x, 1, 1, 14, '#3c3a3d');
      p.rect(0, 15, 30, 3, '#8a6a51');
    },
  },
  curtains: {
    w: 36, h: 21, frames: 2,
    draw: (p, f) => {
      p.rect(0, 1, 36, 1, '#6b4a34');
      p.rect(0, 0, 1, 3, '#d8b35e');
      p.rect(35, 0, 1, 3, '#d8b35e');
      if (f === 1) {
        curtain(p, 1, 5);
        curtain(p, 30, 5);
      } else curtain(p, 1, 34);
    },
  },
  // A string bed that was somebody's grandmother's, with a mattress as thick as a towel
  bed: {
    w: 18, h: 32, frames: 2, outline: true,
    draw: (p, f) => {
      p.rect(1, 2, 16, 28, '#8a5f3a');
      p.rect(1, 2, 1, 28, '#b08a5a');
      p.rect(16, 2, 1, 28, '#5a3c26');
      p.rect(3, 4, 12, 24, '#c9b48a');
      for (let y = 4; y < 28; y += 2) for (let x = 3 + (y % 4) / 2; x < 15; x += 2) p.dot(x, y, '#a08a60');
      for (const [x, y] of [[1, 1], [15, 1], [1, 29], [15, 29]]) p.rect(x, y, 2, 2, '#6b4528');
      p.rect(3, 5, 12, 21, '#d9cdb2');
      for (let y = 6; y < 26; y += 3) p.rect(3, y, 12, 1, '#b56a5a', 0.55);
      p.box(5, 5, 8, 5, '#e4dcc4', '#f6f1e4', '#b8ab90');
      p.rect(6, 8, 3, 1, '#c9a08a');
      if (f === 1) {
        p.rect(6, 6, 6, 2, '#211b1a');
        p.rect(6, 8, 6, 4, '#b97f56');
        p.dot(7, 9, '#1d1719');
        p.dot(10, 9, '#1d1719');
      }
      // The quilt is made of every shirt he has outgrown
      for (let y = 13; y < 27; y += 4) for (let x = 2; x < 16; x += 4) {
        p.rect(x, y, Math.min(4, 16 - x), 4, ['#3f6b8c', '#a8584a', '#c79a4a', '#5f7a62', '#7a5a7a'][(x / 2 + y * 3) % 5]);
        p.rect(x, y, Math.min(4, 16 - x), 1, '#ffffff', 0.16);
      }
      p.rect(2, 13, 14, 1, '#f0e6cc');
      p.rect(2, 26, 14, 1, INK, 0.35);
      if (f === 1) p.rect(5, 14, 8, 11, '#ffffff', 0.12);
    },
  },
  // It held apples first
  'side-table': {
    w: 10, h: 11, outline: true,
    draw: (p) => {
      p.box(1, 1, 8, 4, '#b08a5a', '#cfa878', '#7a5a38');
      for (const y of [5, 8]) p.rect(1, y, 8, 2, '#9a7446');
      for (const y of [7, 10]) p.rect(1, y, 8, 1, '#3a2a20');
      for (const x of [1, 8]) p.rect(x, 5, 1, 6, '#c49a66');
      p.rect(3, 5, 4, 2, '#b5382f');
    },
  },
  phone: {
    w: 5, h: 6, frames: 2, outline: true,
    draw: (p, f) => p.rect(1, 1, 3, 4, f === 1 ? '#ffd27a' : '#3f5566'),
  },
  // Closed, then open on his four outfits
  // A rope, four outfits and the tin trunk he arrived with. Closed, then open.
  wardrobe: {
    w: 32, h: 30, frames: 2, outline: true,
    draw: (p, f) => {
      ropeOfClothes(p, f === 1);
      if (f === 1) trunkOpen(p);
      else trunk(p);
    },
  },
  // A stone slab on two piles of bricks, one ring, and everything else he owns that is made of steel
  kitchen: {
    w: 32, h: 21, outline: true,
    draw: (p) => {
      p.rect(3, 11, 26, 9, '#2a2426');
      for (const x of [2, 24]) for (let y = 10; y < 20; y += 3) for (const dx of y % 2 ? [0, 3] : [0, 4]) p.box(x + dx, y, dx ? 6 - dx : 3 + (y % 2 ? 0 : 1), 3, '#a4614a', '#c07a5c', '#6b4034');
      p.box(1, 7, 30, 4, '#6f7276', '#a1a5a8', '#46484c');
      p.box(3, 5, 9, 3, '#3a3c41', '#5c5f66', '#222326');
      p.rect(5, 5, 5, 1, '#8d939a');
      p.dot(7, 7, '#d8a13f');
      p.line(3, 9, 0, 14, '#c86a2a');
      p.box(14, 3, 5, 5, '#b9bfc6', '#e3e7ea', '#80868d');
      p.rect(15, 1, 3, 1, '#b9bfc6');
      p.oval(23, 6, 3, 1, '#d8dcdf');
      p.box(27, 2, 3, 6, '#c9d9c8', '#eef4ea', '#8aa08a');
      p.rect(27, 5, 3, 2, '#d8a13f');
      p.box(11, 13, 7, 7, '#a48a5c', '#c4aa78', '#6f5a38');
      for (const [x, y] of [[12, 12], [14, 11], [16, 12]]) p.oval(x, y, 1, 1, '#b5563f');
      p.oval(21, 17, 2, 2, '#8d939a');
      p.rect(19, 15, 5, 1, '#e3e7ea');
    },
  },
  flame: {
    w: 5, h: 3, frames: 2,
    draw: (p, f) => {
      for (let x = 0; x < 5; x++) p.dot(x, 2, x % 2 ? '#2b62c9' : '#3f8fe8');
      for (let x = f; x < 5; x += 2) p.dot(x, 1, '#9fd4ff');
      p.dot(f ? 1 : 3, 0, '#ffb454');
    },
  },
  pot: {
    w: 8, h: 6, outline: true,
    draw: (p) => {
      p.box(1, 1, 6, 4, '#a9b0b7', '#e3e7ea', '#6d747b');
    },
  },
  cylinder: {
    w: 7, h: 11, outline: true,
    draw: (p) => {
      p.rect(2, 1, 3, 2, '#8f2f2a');
      p.rect(1, 3, 5, 6, '#cf4a3e');
      p.rect(1, 3, 1, 6, '#e97a68');
      p.rect(5, 4, 1, 5, '#9c342c');
      p.rect(2, 9, 3, 1, '#7c2723');
    },
  },
  // Off, then on with a lit ring
  // A box fan with a filter taped to its face. Off, then on.
  purifier: {
    w: 9, h: 12, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 7, 9, '#d8d2c0', '#f0ead8', '#a39a86');
      for (let x = 2; x < 7; x++) p.rect(x, 2, 1, 7, x % 2 ? '#f6f3ea' : '#c4bfb0');
      p.rect(1, 1, 7, 1, '#b08a5a');
      p.rect(1, 8, 7, 1, '#b08a5a');
      p.rect(2, 10, 1, 1, '#5c6264');
      p.rect(6, 10, 1, 1, '#5c6264');
      p.dot(7, 9, f ? '#5fe08a' : '#7a3a34');
      if (f) for (const y of [3, 5]) p.rect(0, y, 1, 1, '#dff4ee');
    },
  },
  fan: {
    w: 19, h: 19,
    draw: (p) => {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        for (let r = 2; r <= 9; r += 0.5)
          for (let t = -1; t <= 1; t += 0.5)
            p.dot(9 + Math.cos(a) * r - Math.sin(a) * t, 9 + Math.sin(a) * r + Math.cos(a) * t, t < 0 ? '#8a6c50' : '#6d533c');
      }
      p.oval(9, 9, 2, 2, '#4a3a2e');
      p.dot(9, 9, '#c9a45c');
    },
  },
  // One bulb, on the wire it came with
  tubelight: {
    w: 5, h: 10, frames: 2,
    draw: (p, f) => {
      p.rect(2, 0, 1, 5, INK);
      p.rect(1, 4, 3, 2, '#8a5f3a');
      p.oval(2, 7, 1, 1, f ? '#fff6d8' : '#a9a490');
      p.rect(1, 6, 3, 3, f ? '#ffe29a' : '#a9a490');
      p.rect(2, 9, 1, 1, f ? '#ffd070' : '#86816f');
      if (f) p.rect(2, 7, 1, 1, '#ffffff');
    },
  },
  switch: {
    w: 3, h: 4, frames: 2,
    draw: (p, f) => {
      p.rect(0, 0, 3, 4, '#f6f1e4');
      p.dot(1, f ? 1 : 2, f ? '#3fae54' : '#6d6656');
    },
  },
  // From the gas agency. It is the only new thing on the wall.
  calendar: {
    w: 6, h: 8,
    draw: (p) => {
      p.rect(0, 0, 6, 8, '#f3ecd9');
      p.rect(0, 0, 6, 3, '#c4473c');
      p.rect(2, 0, 2, 2, '#f0c84a');
      for (const y of [4, 6]) for (const x of [1, 3]) p.dot(x, y, '#86796a');
      p.dot(5, 6, '#c4473c');
    },
  },
  poster: {
    w: 9, h: 13,
    draw: (p) => {
      p.rect(0, 0, 9, 13, '#e2c27a');
      p.rect(1, 1, 7, 11, '#2f5a68');
      p.oval(4, 5, 2, 2, '#e8a13f');
      p.rect(1, 9, 7, 3, '#1f3f49');
      p.rect(2, 10, 5, 1, '#e2c27a');
    },
  },
  // Straw, with one corner that the mice took as rent
  rug: {
    w: 30, h: 18,
    draw: (p) => {
      p.rect(0, 0, 30, 18, '#c2a468');
      for (let y = 0; y < 18; y++) for (let x = (y % 2) * 2; x < 30; x += 4) p.rect(x, y, 2, 1, y % 2 ? '#d8bd80' : '#ad8e54');
      for (const y of [2, 15]) p.rect(0, y, 30, 1, '#a8483c');
      for (const x of [0, 29]) p.rect(x, 0, 1, 18, '#8a4a3c');
      p.clear(25, 13, 5, 5);
      for (const [x, y] of [[25, 13], [26, 12], [24, 15], [27, 12], [23, 17]]) p.dot(x, y, '#d8bd80');
      p.rect(6, 7, 7, 1, '#9a7c46');
    },
  },
  bucket: {
    w: 7, h: 8, outline: true,
    draw: (p) => {
      p.box(1, 1, 5, 6, '#3b78b8', '#a7d3e6', '#28558a');
      p.rect(5, 2, 1, 4, '#2f649c');
    },
  },
  slippers: {
    w: 5, h: 4,
    draw: (p) => {
      for (const x of [0, 3]) {
        p.rect(x, 0, 2, 4, '#5487b8');
        p.rect(x, 1, 2, 1, '#e8e2d0');
      }
    },
  },
  // A plank on two nails: four library books, a glass, and his mother
  shelf: {
    w: 17, h: 9,
    draw: (p) => {
      p.box(0, 7, 17, 2, '#8a5f3a', '#b08a5a', '#553525');
      for (const [x, h, c] of [[1, 6, '#b54a43'], [2, 5, '#e8e2d0'], [3, 6, '#4a7ba8'], [5, 5, '#d8b35e']] as const) p.rect(x, 7 - h, 1, h, c);
      p.rect(8, 4, 2, 3, '#cfe0e4');
      p.box(11, 1, 5, 6, '#d8a83c', '#f2cf74', '#8a5f3a');
      p.rect(12, 2, 3, 4, '#b8c4b0');
      p.rect(13, 3, 1, 1, '#a87048');
      p.rect(12, 4, 3, 2, '#a8483c');
    },
  },
  // Bricks, a plank, more bricks
  'shoe-rack': {
    w: 13, h: 12, outline: true,
    draw: (p) => {
      p.rect(1, 1, 11, 10, '#2a2426');
      for (const x of [1, 10]) for (const y of [2, 8]) p.box(x, y, 2, 3, '#a4614a', '#c07a5c', '#6b4034');
      for (const y of [1, 5]) p.box(1, y, 11, 2, '#9a7446', '#c49a66', '#5a3c26');
      for (const [x, y, c] of [[3, 3, '#33302f'], [6, 3, '#e8e2d0'], [4, 8, '#8a6a4a'], [7, 8, '#4a7ba8']] as const) p.rect(x, y, 2, 2, c);
    },
  },
  drum: {
    w: 10, h: 15, outline: true,
    draw: (p) => {
      p.rect(1, 2, 8, 12, '#2f68a0');
      p.rect(2, 1, 6, 2, '#5b98cc');
      p.rect(2, 3, 1, 10, '#5b98cc');
      p.rect(7, 3, 2, 11, '#224d79');
      for (const y of [6, 10]) p.rect(1, y, 8, 1, '#224d79');
    },
  },
  meter: {
    w: 5, h: 7, frames: 2,
    draw: (p, f) => {
      p.box(0, 0, 5, 6, '#c3c8ca', '#eceff0', '#8a9194');
      p.rect(1, 1, 3, 2, '#1f2f28');
      p.dot(2, 1, '#7ee08d');
      p.dot(1, 4, f ? '#ff3a2a' : '#5b2b28');
      p.rect(3, 4, 1, 1, '#6d747b');
      p.dot(2, 6, '#33302f');
    },
  },
  'stairs-door': {
    w: 16, h: 29,
    draw: (p) => {
      p.rect(0, 0, 16, 29, '#3a3335');
      for (let i = 0; i < 6; i++) p.box(2, 25 - i * 4, 12, 4, i % 2 ? '#6a5f58' : '#786c63', '#8f8177', '#4a4240');
      for (let x = 2; x < 15; x += 3) p.rect(x, 2, 1, 27, '#1f2326');
      p.rect(2, 14, 12, 1, '#1f2326');
      p.rect(7, 13, 2, 3, '#d8b35e');
    },
  },
  bulb: {
    w: 3, h: 7,
    draw: (p) => {
      p.rect(1, 0, 1, 3, '#1d1719');
      p.rect(1, 3, 1, 1, '#53595c');
      p.rect(0, 4, 3, 2, '#ffe29a');
      p.dot(1, 6, '#ffe29a');
    },
  },
  'water-tank': {
    w: 17, h: 19, outline: true,
    draw: (p) => {
      p.rect(1, 5, 15, 13, '#25282d');
      p.rect(3, 3, 11, 2, '#25282d');
      p.rect(6, 1, 5, 2, '#3b4047');
      p.rect(3, 5, 1, 12, '#565d66');
      for (const y of [8, 11, 14]) p.rect(1, y, 15, 1, '#3b4047');
    },
  },
};

const OUTFITS = ['#6f97b5', '#e8e6df', '#d09a3a', '#8a3540'] as const;

function ropeOfClothes(p: Pix, open: boolean): void {
  p.line(1, 3, 13, 5, '#c9bfa8');
  p.line(13, 5, 26, 2, '#c9bfa8');
  for (const x of [1, 26]) p.rect(x, 1, 1, 3, '#5c6264');
  for (const [i, c] of OUTFITS.entries()) {
    const x = 4 + i * 5 + (open && i > 1 ? 1 : 0);
    const tall = i === 2 ? 12 : 9;
    p.rect(x + 1, 4, 1, 2, '#8f9aa0');
    p.rect(x - 1, 6, 5, tall, c);
    p.rect(x - 1, 6, 1, tall, '#ffffff', 0.25);
    p.rect(x + 3, 7, 1, tall - 1, INK, 0.3);
    p.dot(x + 1, 6, INK);
  }
  if (open) return;
  // A sheet over them, because of the dust
  for (let x = 2; x < 13; x++) p.rect(x, 5 + (x % 5 === 0 ? 1 : 0), 1, 7 - (x % 3), x % 4 ? '#d9c8b0' : '#c4b094');
}

function trunk(p: Pix): void {
  p.box(2, 18, 23, 11, '#3f6f62', '#7aa896', '#284a42');
  p.rect(2, 21, 23, 1, '#284a42');
  for (const x of [2, 23]) p.rect(x, 18, 2, 11, '#8f9aa0');
  p.box(11, 20, 4, 3, '#d8b35e', '#f2d890', '#8a6a34');
  for (const [x, y] of [[7, 25], [19, 25]]) {
    p.oval(x, y, 2, 1, '#d86a6a');
    p.dot(x, y, '#f0d24a');
  }
}

function trunkOpen(p: Pix): void {
  p.box(2, 14, 23, 6, '#5f8a7c', '#8fb8a6', '#284a42');
  p.rect(4, 16, 9, 3, '#e4dcc4');
  p.box(2, 20, 23, 9, '#3f6f62', '#7aa896', '#284a42');
  p.rect(3, 20, 21, 3, '#22282d');
  for (const [x, w, c] of [[4, 6, '#3b4252'], [11, 5, '#7a4a2e'], [17, 6, '#b8b3a6']] as const) p.box(x, 19, w, 3, c, '#e8e2d0', INK);
}
