import type { Pix, SpriteSet } from './pix.ts';

/** Two-tile-high painted wall for the door frames. It matches the wall tiles in public/maps/tiles.png. */
export function plaster(p: Pix, x: number, y: number, w: number, tone: 'room' | 'hall' | 'front'): void {
  const [base, light, dado, line] = {
    room: ['#9fb39a', '#acbfa6', '#6f8a78', '#5b7365'],
    hall: ['#b3a88f', '#c0b59c', '#8a7a62', '#72644f'],
    front: ['#b9825a', '#c79168', '#8f5f41', '#774d35'],
  }[tone];
  p.rect(x, y, w, 32, base);
  p.rect(x, y, w, 2, light);
  p.rect(x, y + 20, w, 12, dado);
  p.rect(x, y + 20, w, 1, line);
  p.rect(x, y + 30, w, 2, line);
}

/** Sixteen pixels of wall top, then a doorway in a two-tile wall. */
function doorway(p: Pix, tone: 'hall' | 'front', open: boolean, leaf: (p: Pix) => void): void {
  p.rect(0, 0, 32, 16, '#2a2426');
  p.rect(0, 14, 32, 2, '#4a4040');
  plaster(p, 0, 16, 32, tone);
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

export const home: SpriteSet = {
  'door-room': {
    w: 32, h: 48, frames: 2,
    draw: (p, f) =>
      doorway(p, 'hall', f === 1, () => {
        p.rect(7, 19, 18, 29, '#7c5236');
        p.rect(7, 19, 1, 29, '#96684a');
        for (const y of [22, 35]) for (const x of [9, 17]) p.box(x, y, 6, 10, '#6a4430', '#4f3122', '#96684a');
        p.rect(21, 32, 2, 3, '#d8b35e');
        p.rect(13, 20, 6, 2, '#e2d7b8');
      }),
  },
  'main-gate': {
    w: 32, h: 48, frames: 2,
    draw: (p, f) =>
      doorway(p, 'front', f === 1, () => {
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
  'window-view': {
    w: 28, h: 14,
    draw: (p) => {
      for (let y = 0; y < 14; y++) p.rect(0, y, 28, 1, ['#a9bccb', '#b9c4c8', '#cbc9bd', '#d9c9a8', '#d6bd94'][Math.min(4, Math.floor(y / 3))]);
      p.oval(21, 4, 1, 1, '#f7e0a0');
      p.rect(5, 3, 2, 11, '#a99678');
      p.rect(4, 6, 4, 1, '#98866a');
      for (const [x, y, w, c] of [[0, 8, 4, '#a08f7c'], [8, 7, 5, '#978775'], [17, 7, 5, '#9d8d7b'], [23, 6, 5, '#93846f']] as const) p.rect(x, y, w, 14 - y, c);
      for (const [x, y, w, c] of [[2, 10, 7, '#75685c'], [11, 9, 7, '#7c6a5a'], [20, 10, 8, '#6d6157']] as const) {
        p.rect(x, y, w, 14 - y, c);
        for (let i = x + 1; i < x + w - 1; i += 2) p.dot(i, y + 2, '#e6c98a');
      }
      p.rect(12, 7, 3, 2, '#25282d');
      p.rect(22, 8, 3, 2, '#25282d');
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
  bed: {
    w: 18, h: 32, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 16, 5, '#6e4630', '#8e6247', '#4f3122');
      p.rect(1, 6, 16, 22, '#e5dcc6');
      p.rect(1, 28, 16, 3, '#6e4630');
      p.box(4, 7, 10, 5, '#f6f1e4', '#ffffff', '#cbbfa6');
      if (f === 1) {
        p.rect(6, 8, 6, 2, '#211b1a');
        p.rect(6, 10, 6, 4, '#b97f56');
        p.rect(7, 11, 1, 1, '#1d1719');
        p.rect(10, 11, 1, 1, '#1d1719');
      }
      p.rect(1, 14, 16, 15, '#3f6b8c');
      p.rect(1, 14, 16, 2, '#cfe0ea');
      for (let y = 19; y < 28; y += 4) p.rect(1, y, 16, 1, '#5b8bad');
      for (let x = 4; x < 16; x += 4) p.rect(x, 16, 1, 13, '#345a77');
      p.rect(1, 16, 2, 12, '#d9ffff', 0.24);
      p.rect(15, 16, 2, 12, '#17192f', 0.5);
      p.rect(2, 26, 13, 2, '#163145', 0.5);
      for (const x of [4, 8, 12]) p.dot(x, 27, '#eeb65c');
      if (f === 1) p.rect(5, 16, 8, 12, '#5b8bad', 0.45);
    },
  },
  'side-table': {
    w: 10, h: 11, outline: true,
    draw: (p) => {
      p.box(1, 1, 8, 4, '#8d6244', '#a97d5c', '#6e4630');
      p.rect(1, 5, 8, 5, '#6e4630');
      p.rect(2, 6, 6, 3, '#7c5236');
      p.rect(4, 7, 2, 1, '#d8b35e');
    },
  },
  phone: {
    w: 5, h: 6, frames: 2, outline: true,
    draw: (p, f) => p.rect(1, 1, 3, 4, f === 1 ? '#ffd27a' : '#3f5566'),
  },
  // Closed, then open on his four outfits
  wardrobe: {
    w: 32, h: 30, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(6, 1, 20, 27, '#4f7480', '#7ba0aa', '#38545e');
      p.rect(7, 28, 2, 1, '#2b2528');
      p.rect(23, 28, 2, 1, '#2b2528');
      if (f === 0) {
        p.rect(7, 3, 8, 23, '#587f8b');
        p.rect(17, 3, 8, 23, '#587f8b');
        p.rect(15, 2, 2, 25, '#38545e');
        p.rect(14, 13, 1, 4, '#d5dadd');
        p.rect(17, 13, 1, 4, '#d5dadd');
        p.rect(8, 5, 2, 10, '#8fb3bc', 0.5);
        for (const x of [8, 18]) for (const y of [21, 23]) p.rect(x, y, 6, 1, '#38545e');
        return;
      }
      wardrobeContents(p);
      // Doors swung wide
      for (const x of [1, 26]) p.box(x, 1, 5, 27, '#6c96a2', '#8fb3bc', '#38545e');
      p.rect(28, 4, 2, 11, '#c8dde2');
    },
  },
  kitchen: {
    w: 32, h: 21, outline: true,
    draw: (p) => {
      // Granite slab on a tiled base, a two-burner stove and steel tins
      p.box(1, 6, 30, 4, '#53565c', '#7b8087', '#3a3c41');
      p.rect(1, 10, 30, 10, '#c9c1ae');
      for (let x = 1; x < 31; x += 5) p.rect(x, 10, 1, 10, '#a79e8a');
      p.rect(1, 14, 30, 1, '#a79e8a');
      p.rect(1, 19, 30, 1, '#8d8573');
      p.box(3, 5, 16, 4, '#c5cad0', '#eef1f3', '#878d95');
      p.rect(5, 5, 4, 1, '#2b2a2c');
      p.rect(12, 5, 4, 1, '#2b2a2c');
      p.dot(7, 7, '#33302f');
      p.dot(14, 7, '#33302f');
      p.box(22, 2, 4, 5, '#b9bfc6', '#e3e7ea', '#80868d');
      p.box(27, 3, 3, 4, '#c98d4a', '#e3ac68', '#8f6030');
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
  purifier: {
    w: 9, h: 12, frames: 2, outline: true,
    draw: (p, f) => {
      p.box(1, 1, 7, 10, '#e9ecec', '#ffffff', '#b3babd');
      p.rect(7, 2, 1, 8, '#cdd3d5');
      p.rect(3, 3, 2, 2, f ? '#5fe0c0' : '#7a8488');
      for (const y of [6, 8]) for (const x of [2, 4]) p.dot(x, y, '#8b9599');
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
  tubelight: {
    w: 18, h: 3, frames: 2,
    draw: (p, f) => {
      p.rect(0, 0, 18, 1, '#7f8588');
      p.rect(1, 1, 16, 1, f ? '#f7feff' : '#b7c1c4');
      if (f) p.rect(1, 2, 16, 1, '#cfeef6', 0.6);
      p.rect(0, 1, 1, 1, '#4d5356');
      p.rect(17, 1, 1, 1, '#4d5356');
    },
  },
  switch: {
    w: 3, h: 4, frames: 2,
    draw: (p, f) => {
      p.rect(0, 0, 3, 4, '#f6f1e4');
      p.dot(1, f ? 1 : 2, f ? '#3fae54' : '#6d6656');
    },
  },
  calendar: {
    w: 6, h: 8,
    draw: (p) => {
      p.rect(0, 0, 6, 8, '#f3ecd9');
      p.rect(0, 0, 6, 3, '#c4473c');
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
  rug: {
    w: 30, h: 18,
    draw: (p) => {
      p.rect(0, 0, 30, 18, '#8f3f3d');
      p.rect(1, 1, 28, 16, '#b7624c');
      p.rect(3, 3, 24, 12, '#8f3f3d');
      for (let x = 2; x < 29; x += 3) {
        p.dot(x, 1, '#ffdb89');
        p.dot(x, 16, '#ffdb89');
      }
      for (let y = 2; y < 17; y += 2) {
        p.dot(0, y, '#ffe3ac');
        p.dot(29, y, '#ffe3ac');
      }
      for (let x = 5; x < 25; x += 6) {
        p.rect(x, 7, 3, 4, '#e0b86a');
        p.dot(x + 1, 6, '#e0b86a');
        p.dot(x + 1, 11, '#e0b86a');
        p.rect(x + 1, 8, 1, 2, '#4d6f70');
      }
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
  shelf: {
    w: 17, h: 9,
    draw: (p) => {
      p.box(0, 7, 17, 2, '#7c5236', '#a0714f', '#553525');
      for (const [x, h, c] of [[1, 6, '#b54a43'], [3, 5, '#4a7ba8'], [5, 7, '#d8b35e'], [7, 5, '#5f8a5a']] as const) p.rect(x, 7 - h, 1, h, c);
      p.box(11, 3, 4, 4, '#c9cfd4', '#ffffff', '#858c92');
    },
  },
  'shoe-rack': {
    w: 13, h: 12, outline: true,
    draw: (p) => {
      p.box(1, 1, 11, 10, '#6e4630', '#97694b', '#4f3122');
      p.rect(2, 6, 9, 1, '#4f3122');
      for (const [x, y, c] of [[2, 4, '#33302f'], [5, 4, '#a84c3a'], [8, 4, '#5a6f8a'], [2, 8, '#c9b58c'], [5, 8, '#33302f'], [8, 8, '#8a6a4a']] as const) p.rect(x, y, 2, 2, c);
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

function wardrobeContents(p: Pix): void {
  p.rect(7, 2, 18, 24, '#22282d');
  p.rect(7, 4, 18, 1, '#aab2b8');
  ['#6f97b5', '#e8e6df', '#d09a3a', '#8a3540'].forEach((c, i) => {
    const x = 8 + i * 4;
    p.rect(x, 6, 4, 8 + (i === 2 ? 3 : 0), c);
    p.dot(x + 1, 5, '#aab2b8');
    p.rect(x, 7, 1, 7, '#1d1719', 0.3);
  });
  p.rect(7, 18, 18, 1, '#6d8a94');
  p.box(8, 20, 6, 3, '#3b4252', '#55607a', '#2b303d');
  p.box(8, 23, 6, 3, '#2c2f3a', '#454a5c', '#1f212a');
  p.box(16, 22, 3, 4, '#7a4a2e', '#9a6644', '#552f1b');
  p.box(21, 23, 3, 3, '#b8b3a6', '#dcd7ca', '#8b8678');
}
