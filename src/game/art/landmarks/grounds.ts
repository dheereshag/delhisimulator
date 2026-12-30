import { PLACES } from '../../places.ts';
import type { Pix, Sprite } from '../pix.ts';
import { INK } from './kit.ts';

/** Flat ground, painted into the map once. `x` and `y` are its top left corner. */
export interface Ground extends Sprite { x: number; y: number }

const EARTH = ['#c9ad7c', '#b99c6c', '#d8c094'];

function patch(p: Pix, x: number, y: number, w: number, h: number, color: string, specks: string[], seed: number): void {
  p.rect(x, y, w, h, color);
  p.specks(x, y, w, h, specks, Math.round(w * h * 0.05), seed, 0.7);
}

/** Worn earth with a ragged edge, so that it fades into the grass. */
function worn(p: Pix, cx: number, cy: number, rx: number, ry: number, color = EARTH[0], seed = 1): void {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const d = (x / rx) ** 2 + (y / ry) ** 2;
    const ragged = ((x * 13 + y * 29 + seed * 7) & 7) / 28;
    if (d + ragged < 1) p.dot(cx + x, cy + y, d > 0.72 ? EARTH[1] : color);
  }
}

/** Paving in running bond. */
function pavers(p: Pix, x: number, y: number, w: number, h: number, tones: readonly [string, string, string], tw = 10, th = 6): void {
  const [base, light, joint] = tones;
  p.rect(x, y, w, h, base);
  for (let row = 0; row * th < h; row++) {
    p.rect(x, y + row * th, w, 1, joint, 0.55);
    for (let i = row % 2 ? tw / 2 : 0; i < w; i += tw) {
      p.rect(x + i, y + row * th, 1, Math.min(th, h - row * th), joint, 0.55);
      if ((i * 3 + row * 11) % 7 < 2) p.rect(x + i + 1, y + row * th + 1, Math.min(tw - 1, w - i - 1), Math.min(th - 1, h - row * th - 1), light, 0.6);
    }
  }
}

function water(p: Pix, cx: number, cy: number, rx: number, ry: number, rim: string): void {
  p.oval(cx, cy + 1, rx + 4, ry + 4, '#6f6248');
  p.oval(cx, cy, rx + 3, ry + 3, rim);
  p.oval(cx, cy, rx, ry, '#2f6f78');
  p.oval(cx, cy + 2, rx - 2, ry - 3, '#3f8c92');
  p.oval(cx - 6, cy + 4, Math.round(rx * 0.6), Math.round(ry * 0.45), '#58a7a8', 0.7);
  for (let i = 0; i < rx / 3; i++) p.rect(cx - rx + 8 + (i * 37) % (rx * 2 - 24), cy - ry + 6 + (i * 11) % (ry * 2 - 10), 5 + i % 4, 1, '#a9dcd8', 0.6);
}

const maidan: Ground = {
  x: 470, y: 1180, w: 330, h: 220,
  draw: (p) => {
    for (let y = 8; y < 220; y++) for (let x = 0; x < 330; x++) {
      const patchy = Math.sin(x * 0.07 + y * 0.03) + Math.sin(y * 0.09 - x * 0.02);
      if (patchy > 0.9 && (x * 7 + y * 5) % 3) p.dot(x, y, '#b3ac6c', 0.45);
      else if (patchy < -1.1 && (x + y) % 2) p.dot(x, y, '#82954f', 0.4);
    }
    worn(p, 166, 122, 112, 40, '#c4ab78', 3);
    worn(p, 60, 80, 30, 18, '#c0a876', 5);
    worn(p, 250, 184, 34, 14, '#c0a876', 8);
    for (let y = 0; y < 220; y += 5) worn(p, 170 + Math.round(Math.sin(y / 24) * 5), y, 10 + y % 3, 6, '#c4ab78', y);
    pitch(p);
    chalkOval(p, 166, 118, 150, 92);
  },
};

/** Rolled flat by forty years of bowlers and one actual roller. */
function pitch(p: Pix): void {
  patch(p, 96, 112, 142, 22, '#dcc698', ['#c9b080', '#efddb4', '#b99c6c'], 6);
  for (const x of [107, 224]) {
    p.rect(x, 111, 1, 24, '#fff8e4');
    p.rect(x + (x < 150 ? -5 : 5), 114, 1, 18, '#fff8e4', 0.7);
  }
  for (const [x, y] of [[132, 121], [138, 124], [196, 120], [190, 125]]) p.oval(x, y, 5, 2, '#b89a68', 0.7);
}

function chalkOval(p: Pix, cx: number, cy: number, rx: number, ry: number): void {
  for (let i = 0; i < 900; i++) {
    const angle = i * Math.PI / 450;
    if (i % 25 < 17) p.dot(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry, '#f7f0dc', 0.75);
  }
}

const khau: Ground = {
  x: 824, y: 1158, w: 226, h: 262,
  draw: (p) => {
    pavers(p, 6, 0, 200, 262, ['#a8776a', '#bf9080', '#7d5349'], 8, 5);
    pavers(p, 200, 84, 26, 64, ['#a8776a', '#bf9080', '#7d5349'], 8, 5);
    pavers(p, 200, 226, 26, 30, ['#a8776a', '#bf9080', '#7d5349'], 8, 5);
    for (const [x, y, r] of [[30, 112, 9], [92, 120, 7], [150, 108, 8], [60, 236, 9], [130, 240, 10], [182, 236, 7]]) p.oval(x, y, r, Math.round(r / 2), '#6d463f', 0.4);
    for (let i = 0; i < 26; i++) p.rect(12 + (i * 53) % 186, 98 + (i * 31) % 150, 2, 1, ['#fff1cf', '#e8d27a', '#dfe8ea'][i % 3], 0.8);
    p.rect(6, 0, 1, 262, '#6d463f');
    p.rect(205, 0, 1, 84, '#6d463f');
  },
};

const GRAVEL: readonly [string, string, string] = ['#d9b98c', '#ecd2a8', '#b08d62'];

function gravelPath(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x - 1, y - 1, w + 2, h + 2, '#8a6a4a');
  patch(p, x, y, w, h, GRAVEL[0], [GRAVEL[1], GRAVEL[2]], x + y);
}

const garden: Ground = {
  x: 1190, y: 1170, w: 420, h: 254,
  draw: (p) => {
    for (let y = 0; y < 254; y++) for (let x = 0; x < 420; x++) p.dot(x, y, Math.floor((x + y * 0.4) / 14) % 2 ? '#86a552' : '#92b15c');
    p.specks(0, 0, 420, 254, ['#a9c470', '#6f9046', '#b9cf82'], 2600, 4);
    gravelPath(p, 118, 0, 24, 254);
    gravelPath(p, 0, 160, 118, 14);
    gravelPath(p, 142, 168, 146, 40);
    p.oval(230, 180, 44, 18, '#8a6a4a');
    p.oval(230, 180, 43, 17, GRAVEL[1]);
    for (const [x, y, w] of [[150, 214, 130], [6, 146, 102], [6, 182, 102]]) flowers(p, x, y, w);
    lotusPond(p, 345, 172);
    p.rect(158, 120, 146, 5, '#5f7a3a', 0.5);
  },
};

function flowers(p: Pix, x: number, y: number, w: number): void {
  p.rect(x, y, w, 5, '#6b5138');
  for (let i = 0; i < w; i += 3) {
    p.dot(x + i, y + 1 + i % 4, ['#f06a8a', '#ffd24a', '#ffffff', '#c85ad0'][(i / 3) % 4]);
    p.dot(x + i + 1, y + 2 + i % 3, '#3f7a40');
  }
}

function lotusPond(p: Pix, cx: number, cy: number): void {
  water(p, cx, cy, 50, 23, '#cdb48c');
  for (const [dx, dy, bloom] of [[-32, 4, 1], [-24, 10, 0], [-37, -5, 0], [22, -9, 1], [31, -3, 0], [15, -14, 0], [28, 9, 1], [-8, 15, 0]]) {
    p.oval(cx + dx, cy + dy, 4, 2, '#3f8a4a');
    p.rect(cx + dx - 2, cy + dy - 1, 3, 1, '#7fc06a');
    if (!bloom) continue;
    p.oval(cx + dx, cy + dy - 3, 2, 2, '#f7a8c4');
    p.dot(cx + dx, cy + dy - 4, '#fff0f6');
  }
}

const akhada: Ground = {
  x: 1622, y: 1180, w: 150, h: 212,
  draw: (p) => {
    worn(p, 75, 104, 82, 118, '#c79a68', 9);
    p.specks(10, 10, 130, 190, ['#a87848', '#dcb482'], 700, 5);
    // The pit: brick rim, turned earth, and turmeric for luck
    p.oval(60, 158, 47, 35, '#7d4a32');
    p.oval(60, 157, 46, 34, '#b5673f');
    p.oval(60, 158, 42, 30, '#8a4f2e');
    p.oval(60, 159, 40, 28, '#a8623a');
    p.specks(30, 138, 62, 42, ['#8a4f2e', '#c98250', '#e0b04a'], 220, 7);
    for (let i = 0; i < 5; i++) p.line(28 + i * 13, 148 + i % 3 * 8, 38 + i * 13, 152 + i % 3 * 8, '#7d4428');
  },
};

const MARBLE: readonly [string, string, string] = ['#e9e4d8', '#f8f5ec', '#b9b3a4'];

const gurudwara: Ground = {
  x: 1164, y: 1750, w: 278, h: 226,
  draw: (p) => {
    pavers(p, 0, 98, 278, 50, MARBLE, 14, 10);
    pavers(p, 126, 148, 60, 78, MARBLE, 14, 10);
    for (let y = 108; y < 226; y += 10) p.rect(142, y, 28, 5, '#c8473a', 0.8);
    sarovar(p, 12, 152, 106, 54);
  },
};

/** Four steps down into still water. */
function sarovar(p: Pix, x: number, y: number, w: number, h: number): void {
  for (const [i, tone] of ['#b9b3a4', '#f8f5ec', '#dcd6c8', '#c9c2b2'].entries()) p.rect(x + i * 2, y + i * 2, w - i * 4, h - i * 4, tone);
  p.rect(x + 8, y + 8, w - 16, h - 16, '#2f7f92');
  p.rect(x + 8, y + 8, w - 16, 5, '#1f5f70');
  // The dome, upside down and slightly in motion
  for (let i = 0; i < 22; i++) {
    const half = i < 6 ? 13 : i < 17 ? 11 - Math.abs(i - 9) : 2;
    p.rect(x + w / 2 - half + (i % 3) - 1, y + 14 + i, half * 2, 1, i < 6 ? '#e9efe9' : '#e8c25a', 0.5);
  }
  for (let i = 0; i < 12; i++) p.rect(x + 12 + (i * 29) % (w - 34), y + 13 + (i * 7) % (h - 26), 8, 1, '#a9e0e4', 0.6);
}

const colony: Ground = {
  x: 760, y: 1750, w: 290, h: 232,
  draw: (p) => {
    pavers(p, 30, 100, 260, 50, ['#a7a49c', '#bcb9b0', '#7f7c75'], 12, 8);
    pavers(p, 110, 150, 50, 82, ['#a7a49c', '#bcb9b0', '#7f7c75'], 12, 8);
    for (const x of [30, 164]) {
      p.rect(x, 154, x === 30 ? 76 : 70, 46, '#86a552');
      p.specks(x, 154, 70, 46, ['#a9c470', '#6f9046'], 160, x);
      p.rect(x, 154, x === 30 ? 76 : 70, 1, '#d8d2c0');
    }
    for (let y = 154; y < 226; y += 12) p.rect(134, y, 2, 6, '#f3eddc', 0.8);
  },
};

const park: Ground = {
  x: 892, y: 700, w: 158, h: 122,
  draw: (p) => {
    p.rect(2, 2, 154, 118, '#a5794e');
    patch(p, 4, 4, 150, 114, '#e3c98f', ['#cfb278', '#f3e0b0'], 3);
    p.oval(40, 60, 34, 8, '#c9a868', 0.8);
    p.oval(128, 56, 12, 6, '#c9a868', 0.8);
    for (const [i, box] of [[86, 104], [94, 104], [102, 100], [102, 108], [110, 104], [118, 100], [118, 108]].entries()) {
      p.rect(box[0], box[1], 8, 8, '#fff8e4', 0.75);
      p.rect(box[0] + 1, box[1] + 1, 6, 6, ['#e8a08a', '#9fc8d8', '#c9b0e0'][i % 3], 0.6);
    }
  },
};

const bazaar: Ground = {
  x: 1160, y: 700, w: 218, h: 130,
  draw: (p) => {
    worn(p, 108, 64, 112, 66, '#ccb183', 6);
    for (const x of [37, 87, 137, 187]) for (const dx of [-20, 20]) p.oval(x + dx, 55, 2, 1, '#8a6f48');
    for (let i = 0; i < 24; i++) p.rect(14 + (i * 61) % 190, 60 + (i * 37) % 60, 2 + i % 2, 1, ['#e84a7a', '#f0c04a', '#3fa8a0', '#fff1cf'][i % 4], 0.7);
    for (let i = 0; i < 5; i++) p.line(10 + i * 44, 104, 46 + i * 44, 100, '#b09566');
  },
};

const lane: Ground = {
  x: 490, y: 990, w: 158, h: 56,
  draw: (p) => {
    pavers(p, 0, 24, 158, 32, ['#9a8578', '#b09a8a', '#6d5a50'], 9, 6);
    p.oval(130, 46, 10, 3, '#4f5a68', 0.7);
    p.rect(126, 45, 6, 1, '#a3b6c4', 0.7);
    for (let i = 0; i < 12; i++) p.dot(6 + i * 12, 34 + (i * 5) % 18, '#f59a1c');
  },
};

const nursery: Ground = {
  x: 1566, y: 920, w: 134, h: 124,
  draw: (p) => {
    worn(p, 62, 66, 70, 60, '#a98a5e', 11);
    for (let r = 0; r < 3; r++) {
      p.rect(12, 68 + r * 9, 92, 5, '#6b4f36');
      for (let i = 0; i < 15; i++) {
        p.rect(14 + i * 6, 66 + r * 9, 2, 4, r % 2 ? '#6da552' : '#4f8245');
        p.dot(13 + i * 6, 65 + r * 9, '#a5cf6a');
        p.dot(16 + i * 6, 66 + r * 9, '#8fc060');
      }
    }
  },
};

const pump: Ground = {
  x: 480, y: 1520, w: 164, h: 116,
  draw: (p) => {
    worn(p, 82, 62, 80, 52, EARTH[0], 13);
    p.oval(142, 72, 20, 8, '#8a6f50');
    p.oval(144, 73, 14, 5, '#5f7d88');
    p.rect(138, 72, 8, 1, '#c9e4ea');
  },
};

const autos: Ground = {
  x: 1572, y: 1530, w: 176, h: 104,
  draw: (p) => {
    worn(p, 84, 54, 88, 50, '#a99a80', 15);
    for (const x of [62, 90, 118]) p.line(x, 66, x + 8, 92, '#f0c04a');
    for (const [x, y, r] of [[40, 60, 6], [104, 40, 7], [76, 80, 5]]) p.oval(x, y, r, 3, '#4a4448', 0.6);
  },
};

const site: Ground = {
  x: 600, y: 1762, w: 170, h: 110,
  draw: (p) => {
    worn(p, 96, 52, 78, 52, '#bba583', 17);
    p.specks(40, 10, 120, 90, ['#8f8374', '#d9c49a', '#a7533c'], 260, 5);
    for (const y of [66, 74]) p.line(20, y, 110, y + 6, '#9a8461');
  },
};

const chaupal: Ground = { x: 1420, y: 1780, w: 160, h: 90, draw: (p) => worn(p, 80, 46, 78, 42, '#c4ab78', 19) };
const waterPoint: Ground = {
  x: 740, y: 770, w: 160, h: 68,
  draw: (p) => {
    worn(p, 78, 40, 76, 28, '#b8a27a', 21);
    p.oval(24, 56, 16, 4, '#6f8088', 0.8);
    p.rect(16, 55, 9, 1, '#cfe4ea', 0.8);
  },
};

const [hallX, hallY] = PLACES.station.rect;
const concourse: Ground = {
  x: hallX, y: hallY + 40, w: 200, h: 60,
  draw: (p) => {
    pavers(p, 0, 0, 200, 60, ['#b9b4a8', '#cfcabd', '#8f8a7f'], 12, 7);
    p.rect(66, 34, 68, 3, '#f0c04a');
    for (let x = 67; x < 133; x += 3) p.dot(x, 35, '#a5812f');
  },
};

/** Painted before the roads, which then cut them to shape. */
export const underRoads: readonly Ground[] = [concourse, gurudwara, colony, pump, site, chaupal, waterPoint];
export const overRoads: readonly Ground[] = [maidan, khau, garden, akhada, park, bazaar, lane, nursery, autos];

/** What the city looks like from above, where nobody can go. A flat roof and the front of the house under it. */
const HOUSES = [
  ['#c98f78', '#e6b8a2', '#8f5f50'], ['#d9c7a0', '#f3e6c6', '#a08d68'], ['#8fb0b4', '#b9d4d4', '#5f8488'], ['#b7a9a0', '#d6ccc2', '#837369'],
  ['#d3a55e', '#efcd8f', '#99723a'], ['#a8a0b8', '#cbc5d8', '#766e88'],
] as const;

export function rooftop(seed: number, w: number, h: number): Sprite {
  const [wall, light, dark] = HOUSES[seed % HOUSES.length];
  const front = 16 + seed % 3 * 5;
  return {
    w, h,
    draw: (p) => {
      p.rect(0, 0, w, h - front, light);
      p.rect(2, 2, w - 4, h - front - 4, ['#9a9086', '#a89c8c', '#8d8a88'][seed % 3]);
      p.specks(2, 2, w - 4, h - front - 4, ['#b3a998', '#7d756c'], Math.round(w * h / 40), seed);
      p.rect(2, 2, w - 4, 3, INK, 0.25);
      p.rect(2, 2, 2, h - front - 4, INK, 0.18);
      p.rect(0, h - front, w, front, wall);
      p.rect(0, h - front, w, 1, dark);
      p.rect(w - 3, h - front, 3, front, dark, 0.5);
      for (let x = 5; x < w - 9; x += 11) {
        p.box(x, h - front + 5, 6, 7, (x + seed) % 5 ? '#4a5a66' : '#e0b768', light, dark);
        if (front > 22) p.box(x, h - 9, 6, 8, '#5a4638', light, dark);
      }
      roofClutter(p, seed, w, h - front);
    },
  };
}

function roofClutter(p: Pix, seed: number, w: number, h: number): void {
  const right = w - 16;
  p.oval(9 + seed % 5, 9, 4, 3, '#1f2328');
  p.oval(9 + seed % 5, 8, 3, 2, '#3b4047');
  if (seed % 2) {
    p.box(right, 5, 12, 9, '#c9bca6', '#f3e6c6', '#7d6f5a');
    p.rect(right + 4, 8, 4, 6, '#5a4638');
  }
  if (seed % 3 === 0) {
    p.line(6, h - 9, w - 8, h - 11, '#e8e2d0');
    for (let x = 9; x < w - 12; x += 6) p.rect(x, h - 10, 4, 5, ['#e84a7a', '#f0c04a', '#4a7bd8', '#efe6cf', '#3fa8a0'][(x + seed) % 5]);
  }
  if (seed % 4 === 1) p.box(w / 2 - 6, h / 2 - 2, 13, 7, '#2f4a7a', '#8fb8dc', '#1f3355');
  if (seed % 5 === 2) for (let i = 0; i < 4; i++) p.oval(7 + i * 5, h - 8, 2, 2, i % 2 ? '#5f9448' : '#3f7a40');
}

/** Treetops from above, for the ridge on the southern edge. */
export function treetop(seed: number): Sprite {
  const r = 11 + seed % 6;
  const tones = [['#2b4a34', '#3a6240', '#4f7d4a'], ['#35523a', '#4a6b40', '#658a4c'], ['#3f5a34', '#5a7a3f', '#7d9a50']][seed % 3];
  return {
    w: r * 2 + 4, h: r * 2 + 2,
    draw: (p) => {
      p.oval(r + 1, r + 2, r, r - 1, '#20352a');
      p.oval(r + 1, r, r, r - 2, tones[0]);
      p.oval(r - 1, r - 2, r - 3, r - 5, tones[1]);
      p.oval(r - 3, r - 4, Math.max(2, r - 8), Math.max(1, r - 9), tones[2]);
      p.specks(4, 3, r * 2 - 4, r * 2 - 6, tones, r * 3, seed);
    },
  };
}
