import type { SeasonId } from '../../calendar.ts';
import type { SetId } from '../../life/dating/script.ts';
import { mix } from '../figure/solid.ts';
import { Pix } from '../pix.ts';

/** What it is like outside. `dark` and `rain` run from 0 to 1. */
export interface Air { dark: number; rain: number; season: SeasonId }
interface Glow { x: number; y: number; r: number; color?: string }
/** Where the street stands, and where the table, wall or railing begins that hides everybody from the elbows down. */
export const EDGE = 88;
const GROUND = 100;

interface Set { back: (p: Pix, air: Air) => void; front: (p: Pix) => void; lamps?: (w: number) => Glow[]; inside?: boolean }

// --- Pieces ---

const SKIES: Readonly<Record<SeasonId, readonly [string, string]>> = {
  smog: ['#c9b48c', '#e6cfa0'], winter: ['#a9bccb', '#e4e2d8'], spring: ['#7fb8dc', '#d9ecec'], summer: ['#8fc0dc', '#f3e3b8'], monsoon: ['#6f8ea6', '#b9cbd0'],
};
const DUSK = ['#3d3f78', '#f08a5a'] as const;

function sky(p: Pix, { dark, season, rain }: Air, bottom = GROUND): void {
  const [top, low] = rain > 0.15 ? ['#5f7488', '#9db0b8'] : SKIES[season];
  const evening = Math.max(0, 1 - Math.abs(dark - 0.45) * 2.6) * (1 - rain);
  for (let y = 0; y < bottom; y += 4) {
    const down = y / bottom;
    p.rect(0, y, p.w, 4, mix(mix(top, low, down), mix(DUSK[0], DUSK[1], down), evening * 0.85));
  }
}

/** Water tanks, aerials and a bit of a tower block. */
function roofs(p: Pix, base: number, color: string, seed: number, height = 26): void {
  for (let x = -6, i = seed; x < p.w; i++) {
    const [w, h] = [18 + (i * 7) % 17, height * (0.45 + ((i * 13) % 10) / 16)];
    p.rect(x, base - h, w, h, color);
    p.rect(x, base - h, w, 1, mix(color, '#ffffff', 0.18));
    if (i % 3 === 0) p.rect(x + 4, base - h - 5, 7, 5, mix(color, '#1f1a3a', 0.2));
    if (i % 4 === 1) p.line(x + w - 4, base - h - 8, x + w - 4, base - h, mix(color, '#1f1a3a', 0.4));
    for (let wy = base - h + 4; wy < base - 4; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) p.rect(wx, wy, 2, 3, mix(color, (i + wx + wy) % 3 ? '#1f1a3a' : '#ffe08a', 0.32));
    x += w + 1;
  }
}

function tree(p: Pix, x: number, base: number, r: number, color = '#4f8a4a'): void {
  p.rect(x - 2, base - r - 6, 4, r + 6, '#5f4632');
  for (const [dx, dy, s] of [[0, -r, 1], [-r * 0.7, -r * 0.5, 0.7], [r * 0.7, -r * 0.55, 0.72], [r * 0.2, -r * 1.5, 0.7]]) p.oval(x + dx, base - 8 + dy, Math.round(r * s), Math.round(r * s * 0.8), mix(color, '#1f1a3a', 0.12));
  for (const [dx, dy] of [[-3, -r - 3], [r * 0.6, -r * 0.8], [-r * 0.7, -r * 0.8]]) p.oval(x + dx, base - 9 + dy, Math.round(r * 0.45), Math.round(r * 0.3), mix(color, '#fff0a0', 0.2));
}

function bulbs(p: Pix, y: number, sag = 6, step = 12): void {
  for (let x = 0; x < p.w; x++) p.dot(x, y + Math.round(Math.sin((x % 60) / 60 * Math.PI) * sag), '#3a3036');
  const colors = ['#ffd86a', '#ff8a5a', '#8fe0cf'];
  for (let x = step / 2, i = 0; x < p.w; x += step, i++) p.rect(x, y + 1 + Math.round(Math.sin((x % 60) / 60 * Math.PI) * sag), 2, 3, colors[i % 3]);
}
const bulbGlow = (y: number, step = 24) => (w: number): Glow[] => Array.from({ length: Math.ceil(w / step) }, (_, i) => ({ x: 6 + i * step, y: y + 5, r: 22 }));

function planks(p: Pix, y: number, color: string, h = p.h - y): void {
  p.rect(0, y, p.w, h, color);
  p.rect(0, y, p.w, 2, mix(color, '#fff0d0', 0.35));
  p.rect(0, y + 2, p.w, 1, mix(color, '#1f1a3a', 0.35));
  for (let row = y + 10; row < y + h; row += 9) p.rect(0, row, p.w, 1, mix(color, '#1f1a3a', 0.28));
  for (let x = 17; x < p.w; x += 41) p.rect(x, y + 3, 1, h, mix(color, '#1f1a3a', 0.18));
}

function bricks(p: Pix, y: number, color: string, h = p.h - y): void {
  p.rect(0, y, p.w, h, color);
  for (let row = 0; row * 5 < h; row++) {
    p.rect(0, y + row * 5, p.w, 1, mix(color, '#f5e6cc', 0.28));
    for (let x = row % 2 * 6; x < p.w; x += 12) p.rect(x, y + row * 5, 1, 5, mix(color, '#f5e6cc', 0.28));
  }
  p.rect(0, y - 3, p.w, 4, mix(color, '#fff0d0', 0.3));
  p.rect(0, y + 1, p.w, 1, mix(color, '#1f1a3a', 0.4));
}

function ground(p: Pix, color: string, y = GROUND - 14): void {
  p.rect(0, y, p.w, p.h - y, color);
  p.specks(0, y, p.w, p.h - y, [mix(color, '#1f1a3a', 0.12), mix(color, '#fff0d0', 0.14)], p.w, 3);
}

function shelves(p: Pix, x: number, y: number, w: number, rows: number, seed: number): void {
  p.rect(x, y, w, rows * 17 + 2, '#5a3d2a');
  const colors = ['#b5483a', '#3f6f8a', '#d9a441', '#5a7f52', '#7a5a8f', '#e0d4b8', '#2f3f5a'];
  for (let row = 0; row < rows; row++) {
    p.rect(x + 2, y + 2 + row * 17, w - 4, 15, '#3a2620');
    for (let bx = x + 3, i = seed + row * 5; bx < x + w - 5; i++) {
      const [bw, bh] = [2 + (i * 7) % 3, 9 + (i * 5) % 5];
      p.rect(bx, y + 17 + row * 17 - bh, bw, bh, colors[(i * 3) % colors.length]);
      p.rect(bx, y + 19 + row * 17 - bh, bw, 1, mix(colors[(i * 3) % colors.length], '#ffffff', 0.4));
      bx += bw + Number(i % 6 === 0) * 3;
    }
  }
}

function sign(p: Pix, x: number, y: number, words: string, color: string, ink = '#fff6e2'): void {
  p.box(x, y, words.length * 4 + 7, 11, color, mix(color, '#ffffff', 0.4), mix(color, '#1f1a3a', 0.4));
  p.text(x + 4, y + 3, words, ink);
}

function awning(p: Pix, x: number, y: number, w: number, a: string, b: string): void {
  for (let i = 0; i < w; i++) p.rect(x + i, y, 1, 9 + Math.round(Math.sin(i % 8 / 8 * Math.PI) * 3), Math.floor(i / 8) % 2 ? a : b);
  p.rect(x, y, w, 2, mix(a, '#1f1a3a', 0.4));
}

const drapes = (p: Pix, a: string, b: string): void => {
  for (let x = 0; x < p.w; x++) {
    const fold = (x % 14) / 14;
    p.rect(x, 0, 1, GROUND, mix(Math.floor(x / 42) % 2 ? a : b, '#1f1a3a', 0.1 + 0.22 * Math.abs(fold - 0.5) * 2));
  }
};

const curtainTop = (p: Pix, color: string): void => {
  for (let x = 0; x < p.w; x++) p.rect(x, 0, 1, 8 + Math.round(Math.abs(Math.sin(x / 40 * Math.PI)) * 9), mix(color, '#1f1a3a', (x % 7) / 30));
  for (let x = 0; x < p.w; x += 2) p.rect(x, 9 + Math.round(Math.abs(Math.sin(x / 40 * Math.PI)) * 9), 1, 2, '#f0c04a');
};

// --- Places ---

const stall: Set = {
  back: (p, air) => {
    sky(p, air);
    roofs(p, 84, '#9a8a78', 3);
    ground(p, '#a89478');
    awning(p, 14, 20, p.w - 28, '#c8502f', '#f3e6c8');
    for (const x of [16, p.w - 20]) p.rect(x, 26, 3, 74, '#6a4a34');
    sign(p, p.w / 2 - 18, 8, 'TEA STALL', '#2f6f6a');
    for (let i = 0; i < 6; i++) p.box(p.w - 66 + i * 7, 52, 5, 7, '#d8b080', '#fff0d0', '#8a6240');
    p.rect(p.w - 70, 59, 48, 2, '#6a4a34');
  },
  front: p => {
    planks(p, EDGE, '#a5713f');
    for (const x of [p.w / 2 - 14, p.w / 2 + 6]) {
      p.box(x, EDGE - 9, 9, 10, '#e9ded0', '#ffffff', '#a89a88');
      p.rect(x + 1, EDGE - 8, 7, 2, '#a35f2a');
    }
  },
  lamps: w => [{ x: w / 2, y: 34, r: 78 }, { x: 24, y: 40, r: 34 }, { x: w - 24, y: 40, r: 34 }],
};

const street: Set = {
  back: (p, air) => {
    sky(p, air);
    roofs(p, 88, '#a58c78', 5, 40);
    ground(p, '#97877a');
    for (const [x, c] of [[8, '#4f86a0'], [p.w - 58, '#b8604a']] as const) {
      p.box(x, 38, 50, 52, c, mix(c, '#ffffff', 0.3), mix(c, '#1f1a3a', 0.4));
      p.rect(x + 6, 58, 16, 32, mix(c, '#1f1a3a', 0.5));
      p.rect(x + 28, 56, 16, 12, '#e8d8a8');
      awning(p, x - 2, 48, 54, '#e6b450', '#f6ecd6');
    }
    bulbs(p, 22);
  },
  front: p => bricks(p, EDGE, '#a85a44'),
  lamps: bulbGlow(22),
};

const puri: Set = {
  back: (p, air) => {
    sky(p, air);
    roofs(p, 82, '#8a7a88', 9);
    ground(p, '#8f8074');
    awning(p, 0, 12, p.w, '#d2453a', '#f6e4b8');
    sign(p, 16, 28, 'PUFF CART', '#2a6f78');
    p.rect(p.w / 2 - 34, 34, 68, 3, '#7a5236');
    for (let i = 0; i < 24; i++) p.oval(p.w / 2 - 30 + (i % 12) * 5.4, 31 - Math.floor(i / 12) * 5, 2, 2, i % 3 ? '#d99a4a' : '#e8b464');
    bulbs(p, 24, 4);
  },
  front: p => {
    p.rect(0, EDGE, p.w, p.h - EDGE, '#a9b4bc');
    p.rect(0, EDGE, p.w, 2, '#eef4f6');
    p.rect(0, EDGE + 2, p.w, 1, '#6f7a84');
    for (let x = 0; x < p.w; x += 24) p.rect(x, EDGE + 8, 14, p.h, mix('#a9b4bc', '#d2453a', 0.75));
  },
  lamps: bulbGlow(24, 20),
};

const books: Set = {
  back: (p, air) => {
    sky(p, air, 30);
    p.rect(0, 26, p.w, 80, '#c9a877');
    shelves(p, 6, 28, 84, 4, 2);
    shelves(p, p.w - 90, 28, 84, 4, 8);
    awning(p, 0, 14, p.w, '#4f7f6a', '#ecdcb4');
    sign(p, p.w / 2 - 20, 34, 'OLD BOOKS', '#7a3a2f');
    for (let i = 0; i < 5; i++) p.rect(p.w / 2 - 16 + (i % 2), 82 - i * 4, 32, 4, ['#b5483a', '#3f6f8a', '#d9a441', '#5a7f52', '#e0d4b8'][i]);
  },
  front: p => {
    planks(p, EDGE, '#8a6040');
    for (let i = 0; i < 18; i++) p.box(6 + i * 14, EDGE + 5, 12, 8, ['#b5483a', '#e0d4b8', '#3f6f8a', '#d9a441'][i % 4], '#f5e6cc', '#4a2f22');
  },
  lamps: w => [{ x: w / 2, y: 26, r: 80 }],
};

const kitchen: Set = {
  inside: true,
  back: (p, { dark }) => {
    p.rect(0, 0, p.w, p.h, '#d8c49c');
    for (let y = 40; y < 92; y += 8) for (let x = y % 16 / 2; x < p.w; x += 16) p.rect(x, y, 15, 7, (x + y) % 5 ? '#e8dfc8' : '#9cc4b8');
    p.box(p.w / 2 - 26, 12, 52, 36, '#6a4a34', '#a5784e', '#3f2a20');
    p.rect(p.w / 2 - 23, 15, 46, 30, mix('#9fd0e4', '#1c2348', dark));
    if (dark > 0.5) for (const [x, y] of [[-12, 20], [4, 25], [14, 18], [-4, 36]]) p.rect(p.w / 2 + x, y, 2, 2, '#ffe08a');
    p.rect(p.w / 2 - 1, 15, 2, 30, '#6a4a34');
    p.rect(8, 28, 60, 3, '#7a5236');
    for (let i = 0; i < 6; i++) p.box(11 + i * 9, 18, 7, 10, ['#c8502f', '#e0a83a', '#6f8a4f', '#e9ded0', '#8a4a24', '#d8b080'][i], '#fff0d0', '#5a3a28');
    for (let i = 0; i < 4; i++) { p.line(p.w - 62 + i * 14, 22, p.w - 62 + i * 14, 28, '#5a4a44'); p.oval(p.w - 62 + i * 14, 33, 5, 5, ['#8f979c', '#b87a4a', '#6f777c', '#a9b1b6'][i]); }
    p.rect(p.w - 68, 21, 58, 2, '#5a4a44');
  },
  front: p => {
    p.rect(0, EDGE, p.w, p.h - EDGE, '#6f8f8a');
    p.rect(0, EDGE, p.w, 4, '#cfd8d0');
    p.rect(0, EDGE + 4, p.w, 1, '#3f5a58');
    for (let x = 6; x < p.w; x += 46) { p.box(x, EDGE + 10, 40, p.h, '#86a69c', '#a9c4b8', '#5a7a74'); p.rect(x + 17, EDGE + 14, 7, 2, '#f0d890'); }
  },
  lamps: w => [{ x: w / 2, y: 8, r: 140 }],
};

const roof: Set = {
  back: (p, air) => {
    sky(p, air);
    roofs(p, 100, '#b89a80', 2, 34);
    p.box(p.w - 50, 44, 34, 30, '#3f4a55', '#6a7884', '#2a323a');
    for (const x of [p.w - 48, p.w - 20]) p.rect(x, 74, 3, 18, '#5a4a44');
    p.line(0, 40, p.w - 50, 52, '#5a4a44');
    for (const [x, c] of [[30, '#e8604f'], [48, '#f3ead8'], [70, '#4f86a0'], [92, '#e6b450']] as const) p.rect(x, 43 + Math.round(x / 14), 12, 15, c);
  },
  front: p => bricks(p, EDGE, '#c08a5e'),
  lamps: w => [{ x: w - 34, y: 76, r: 34 }],
};

const rain: Set = {
  back: (p, air) => {
    sky(p, { ...air, rain: 1 });
    roofs(p, 86, '#7f8890', 6, 42);
    ground(p, '#5f6a74');
    for (let y = 90; y < p.h; y += 5) for (let x = (y * 7) % 23; x < p.w; x += 31) p.rect(x, y, 14, 1, '#9fb4c0', 0.6);
    for (const x of [30, p.w - 34]) { p.rect(x, 30, 2, 60, '#3a4048'); p.rect(x - 5, 28, 12, 3, '#3a4048'); p.rect(x - 3, 31, 8, 2, '#ffe6a0'); }
  },
  front: p => { p.rect(0, EDGE, p.w, p.h - EDGE, '#4a5560'); p.rect(0, EDGE, p.w, 2, '#9fb0ba'); for (let x = 0; x < p.w; x += 10) p.rect(x, EDGE + 4, 5, p.h, '#e0c04a', 0.5); },
  lamps: w => [{ x: 31, y: 34, r: 60 }, { x: w - 33, y: 34, r: 60 }],
};

function water(p: Pix, y: number, h: number, dark: number): void {
  const color = mix('#5f9fb0', '#3a3f6a', dark * 0.6);
  p.rect(0, y, p.w, h, color);
  for (let i = 0; i < h; i += 3) for (let x = (i * 19) % 37; x < p.w; x += 41) p.rect(x, y + i, 9 + i % 7, 1, mix(color, '#fff0d0', 0.4));
}

const garden: Set = {
  back: (p, air) => {
    sky(p, air);
    p.oval(p.w * 0.72, 42, 8, 8, air.dark > 0.75 ? '#f4efda' : '#ffd890');
    for (let x = 6, i = 0; x < p.w; x += 26, i++) tree(p, x, 76, 13 + i % 3 * 3, i % 2 ? '#4f7f4f' : '#5f8f4a');
    p.rect(p.w * 0.3 - 16, 40, 32, 36, '#c2977a');
    p.oval(p.w * 0.3, 40, 15, 12, '#cfa688');
    for (const x of [-10, 0, 10]) p.rect(p.w * 0.3 + x - 3, 54, 6, 22, '#6a4a48');
    p.rect(0, 74, p.w, 6, '#7a9a58');
    water(p, 79, 40, air.dark);
  },
  front: p => { p.rect(0, EDGE, p.w, p.h - EDGE, '#8a7a66'); p.rect(0, EDGE, p.w, 3, '#c9b89a'); p.rect(0, EDGE + 3, p.w, 1, '#5a4c3e'); for (let x = 12; x < p.w; x += 22) p.rect(x, EDGE + 6, 10, p.h, '#6a5c4c'); },
  lamps: w => [{ x: w * 0.72, y: 42, r: 26, color: '#cfd4ff' }, { x: w * 0.3, y: 62, r: 34 }],
};

const museum: Set = {
  inside: true,
  back: p => {
    p.rect(0, 0, p.w, p.h, '#b7a88e');
    p.rect(0, 0, p.w, 10, '#8f8069');
    for (let x = 12; x < p.w; x += 58) { p.box(x, 10, 12, 82, '#d3c6ab', '#f0e6cf', '#8f8069'); p.rect(x - 2, 10, 16, 4, '#e2d6bc'); }
    for (const [x, c] of [[34, '#9a5a3a'], [p.w - 62, '#4a6a7a']] as const) { p.box(x, 24, 26, 32, '#c99a3a', '#ffe08a', '#8a6420'); p.rect(x + 3, 27, 20, 26, c); p.oval(x + 13, 38, 5, 6, '#e0c8a0'); }
    p.rect(0, 92, p.w, 20, '#8a6a4c');
    p.box(p.w / 2 - 14, 72, 28, 22, '#cfc2a8', '#f0e6cf', '#8f8069');
    p.oval(p.w / 2, 44, 6, 7, '#8f8a80');
    p.rect(p.w / 2 - 8, 51, 16, 21, '#8f8a80');
    p.rect(p.w / 2 - 7, 52, 3, 20, '#b0aa9e');
  },
  front: p => { p.rect(0, EDGE + 2, p.w, 3, '#a82a35'); p.rect(0, EDGE + 3, p.w, 1, '#d85a5a'); for (let x = 20; x < p.w; x += 50) { p.rect(x, EDGE - 4, 4, p.h, '#d0a040'); p.oval(x + 1.5, EDGE - 5, 3, 2, '#f3d47a'); } p.rect(0, EDGE + 14, p.w, p.h, '#6a4c38'); },
};

const tent: Set = {
  back: (p, air) => {
    sky(p, air);
    drapes(p, '#c8385a', '#f0a03a');
    curtainTop(p, '#8f1f3a');
    bulbs(p, 26, 8, 8);
    for (let x = 20; x < p.w; x += 44) for (let y = 34; y < 84; y += 5) { p.rect(x + (y % 2), y, 3, 3, y % 2 ? '#ffb02f' : '#ffe28a'); }
    p.rect(0, 92, p.w, 30, '#9a2f3f');
  },
  front: p => { p.rect(0, EDGE, p.w, p.h - EDGE, '#f3ead8'); p.rect(0, EDGE, p.w, 2, '#ffffff'); for (let x = 0; x < p.w; x++) p.rect(x, EDGE + 2, 1, 5 + Math.round(Math.abs(Math.sin(x / 22 * Math.PI)) * 7), '#e2a13a'); for (let x = 8; x < p.w; x += 22) p.oval(x, EDGE + 3, 2, 2, '#c8385a'); },
  lamps: w => [...bulbGlow(28, 16)(w), { x: w / 2, y: 60, r: 120 }],
};

/** Lights in the trees, and sixty chairs that somebody has measured. */
const lawn: Set = {
  back: (p, air) => {
    sky(p, air, 80);
    for (let x = 2, i = 0; x < p.w; x += 24, i++) tree(p, x, 78, 15 + i % 3 * 4, i % 2 ? '#3f6f45' : '#4f8248');
    p.rect(0, 74, p.w, 60, '#5f8f4a');
    for (let x = 3; x < p.w; x += 7) p.rect(x, 78 + x * 5 % 9, 3, 1, '#7fae5a');
    for (let row = 0; row < 2; row++) for (let x = 6 + row * 5; x < p.w; x += 13) { p.rect(x, 72 + row * 8, 7, 7, '#e8ddc4'); p.rect(x, 79 + row * 8, 1, 4, '#a8946e'); p.rect(x + 6, 79 + row * 8, 1, 4, '#a8946e'); }
    bulbs(p, 14, 9, 10);
    bulbs(p, 30, 7, 10);
  },
  front: p => { p.rect(0, EDGE, p.w, p.h - EDGE, '#f3ead8'); p.rect(0, EDGE, p.w, 2, '#ffffff'); for (let x = 4; x < p.w; x += 9) { p.oval(x, EDGE + 5 + x % 2, 3, 3, '#4f8248'); p.oval(x + 2, EDGE + 4, 2, 2, x % 2 ? '#ffb02f' : '#f2708a'); } },
  lamps: w => [...bulbGlow(18, 20)(w), ...bulbGlow(33, 20)(w), { x: w / 2, y: 64, r: 90 }],
};

const field: Set = {
  back: (p, air) => {
    sky(p, air, 72);
    if (air.dark > 0.6) for (let i = 0; i < 90; i++) p.dot((i * 73) % p.w, (i * 37) % 62, i % 4 ? '#cfd4f0' : '#fff3c0', i % 3 ? 0.6 : 1);
    for (let x = 0; x < p.w; x += 30) tree(p, x + 8, 70, 7 + x % 4, '#4a6f4a');
    p.rect(0, 68, p.w, 60, '#d8b840');
    for (let y = 70, step = 3; y < 120; y += step, step += 1) for (let x = (y * 5) % 11; x < p.w; x += 9 + y % 4) p.rect(x, y, 2, 2, (x + y) % 3 ? '#f3d85a' : '#8fa03a');
    p.box(p.w - 54, 52, 26, 18, '#e0c49a', '#fff0d0', '#a88a60');
    p.rect(p.w - 57, 48, 32, 5, '#a8543a');
    p.rect(p.w - 46, 59, 5, 11, '#3f6f9a');
  },
  front: p => { p.rect(0, EDGE, p.w, 4, '#8a5a34'); for (let i = 0; i < p.w; i += 6) { p.line(i, EDGE + 4, i + 20, p.h, '#e9d8b0'); p.line(i + 20, EDGE + 4, i, p.h, '#cdb88a'); } },
  lamps: w => [{ x: w - 40, y: 62, r: 30 }],
};

const bridge: Set = {
  back: (p, air) => {
    sky(p, air);
    for (let i = 0, x = 4; x < p.w; i++, x += 15) { const h = 30 + (i * 17) % 34; const c = ['#7f98ac', '#8fa9ba', '#6f889c'][i % 3]; p.rect(x, 80 - h, 13, h, c); for (let y = 84 - h; y < 78; y += 4) p.rect(x + 2, y, 9, 1, (i + y) % 3 ? '#a9c4d4' : '#ffe6a0'); }
    for (const x of [-9, 3, 15]) { p.rect(p.w * 0.62 + x, 30, 6, 50, '#c4ccd0'); }
    p.rect(p.w * 0.62 - 14, 26, 42, 4, '#e4eaec');
    water(p, 80, 40, air.dark);
  },
  front: p => { p.rect(0, EDGE, p.w, 3, '#e8edf0'); p.rect(0, EDGE + 3, p.w, 1, '#7f8a94'); for (let x = 5; x < p.w; x += 11) p.rect(x, EDGE + 4, 2, 30, '#c4ccd2'); p.rect(0, EDGE + 22, p.w, p.h, '#9aa4ac'); },
  lamps: w => [{ x: w * 0.66, y: 34, r: 60, color: '#d8e4ff' }, { x: 30, y: 80, r: 40 }, { x: w - 30, y: 80, r: 40 }],
};

const sofa: Set = {
  inside: true,
  back: (p, { dark }) => {
    p.rect(0, 0, p.w, p.h, '#cfb7a0');
    for (let x = 0; x < p.w; x += 12) p.rect(x, 0, 1, 92, '#c2a78e');
    p.box(18, 14, 40, 40, '#6a4a34', '#a5784e', '#3f2a20');
    p.rect(21, 17, 34, 34, mix('#a9d4e0', '#1c2348', dark));
    for (const [x, c] of [[p.w - 84, '#6a7a5a'], [p.w - 58, '#a85a44'], [p.w - 32, '#4a5a7a']] as const) { p.box(x, 18, 20, 24, '#c99a3a', '#ffe08a', '#8a6420'); p.rect(x + 3, 21, 14, 18, '#efe2c8'); p.oval(x + 10, 28, 3, 4, '#8a5a3a'); p.rect(x + 5, 33, 10, 6, c); }
    p.oval(p.w / 2, 26, 10, 10, '#efe2c8');
    p.line(p.w / 2, 26, p.w / 2, 19, '#3f2a20');
    p.line(p.w / 2, 26, p.w / 2 + 5, 29, '#3f2a20');
    for (const x of [10, p.w / 2 + 10]) { p.box(x, 66, p.w / 2 - 20, 30, '#8f3f4a', '#c06a70', '#5a242f'); p.rect(x + 4, 78, p.w / 2 - 28, 3, '#a8505a'); }
  },
  front: p => { planks(p, EDGE, '#7a4f34'); p.box(p.w / 2 - 14, EDGE - 5, 28, 6, '#d8dde0', '#ffffff', '#8f979c'); for (let i = 0; i < 9; i++) p.oval(p.w / 2 - 10 + i * 2.6, EDGE - 6 - i % 2 * 2, 1, 1, i % 2 ? '#b87a3a' : '#e0b060'); },
  lamps: w => [{ x: w / 2, y: 10, r: 150 }],
};

const court: Set = {
  inside: true,
  back: p => {
    p.rect(0, 0, p.w, p.h, '#c4cbb8');
    p.rect(0, 58, p.w, 60, '#8fa08a');
    p.rect(0, 57, p.w, 2, '#6f806c');
    sign(p, p.w / 2 - 28, 10, 'MARRIAGE OFFICE', '#2f4a6a');
    for (const x of [16, p.w - 60]) { p.box(x, 24, 44, 50, '#7a6248', '#a58a68', '#4a3a2a'); for (let y = 28; y < 70; y += 11) for (let i = 0; i < 9; i++) p.rect(x + 4 + i * 4, y, 3, 8, ['#d8c8a0', '#c8b488', '#e4d8b8', '#b5483a'][(i + y) % 4]); }
    p.oval(p.w / 2, 38, 8, 8, '#f3efe2');
    p.line(p.w / 2, 38, p.w / 2 + 4, 34, '#2a2a30');
    p.line(p.w / 2, 38, p.w / 2, 32, '#2a2a30');
  },
  front: p => { planks(p, EDGE, '#8a6a48'); p.box(p.w / 2 - 20, EDGE - 3, 30, 5, '#f7f2e4', '#ffffff', '#b8ae98'); p.rect(p.w / 2 + 16, EDGE - 8, 4, 6, '#5a3a28'); p.rect(p.w / 2 + 14, EDGE - 3, 8, 3, '#a82a35'); },
};

const station: Set = {
  back: (p, air) => {
    sky(p, air, 40);
    p.rect(0, 0, p.w, 14, '#8f9aa4');
    p.rect(0, 14, p.w, 2, '#5f6a74');
    p.rect(0, 40, p.w, 40, '#dfe6ea');
    p.rect(0, 40, p.w, 4, '#2f5fa8');
    p.rect(0, 74, p.w, 5, '#2f5fa8');
    for (let x = 8; x < p.w; x += 46) { p.box(x, 48, 24, 16, '#26364a', '#7f98ac', '#16222f'); p.rect(x + 3, 51, 7, 10, '#ffe6a0'); p.rect(x + 14, 51, 7, 10, '#ffe6a0'); }
    p.rect(0, 80, p.w, 40, '#a9a294');
    p.rect(0, 84, p.w, 2, '#f0c04a');
    for (const x of [24, p.w - 32]) p.box(x, 0, 9, 90, '#c4ccd2', '#eef2f4', '#8f9aa4');
    sign(p, p.w / 2 - 22, 22, 'MIND THE GAP', '#1f4a8a');
  },
  front: p => { p.rect(0, EDGE, p.w, p.h - EDGE, '#b8bfc4'); p.rect(0, EDGE, p.w, 3, '#eef2f4'); for (let x = 0; x < p.w; x += 34) p.box(x + 3, EDGE + 7, 28, p.h, '#d8dde0', '#ffffff', '#8f9aa4'); },
  lamps: w => [{ x: w * 0.25, y: 14, r: 70, color: '#e4f0ff' }, { x: w * 0.75, y: 14, r: 70, color: '#e4f0ff' }],
};

const clinic: Set = {
  back: (p, air) => {
    sky(p, air);
    for (let x = 0, i = 0; x < p.w; x += 34, i++) tree(p, x + 10, 84, 14 + i % 3 * 4, i % 2 ? '#5f8f4a' : '#4a7f52');
    p.rect(0, 80, p.w, 40, '#86a45c');
    p.specks(0, 80, p.w, 30, ['#a4c070', '#6f8f4a'], 220, 4);
    p.box(p.w - 78, 40, 64, 44, '#eef0ea', '#ffffff', '#a9b0a4');
    sign(p, p.w - 74, 45, 'ANIMAL HELP', '#c8452e');
    p.rect(p.w - 60, 62, 26, 22, '#6f7f7a');
  },
  front: p => { p.rect(0, EDGE, p.w, p.h - EDGE, '#6f8f4a'); for (let x = 0; x < p.w; x += 3) p.rect(x, EDGE - 2 - x % 5 % 3, 1, 5, '#86a45c'); p.oval(p.w / 2, EDGE + 2, 22, 8, '#b88a5a'); p.oval(p.w / 2 + 20, EDGE - 4, 8, 6, '#c89a68'); p.oval(p.w / 2 + 27, EDGE - 3, 3, 2, '#2a1f1c'); p.rect(p.w / 2 + 20, EDGE - 6, 2, 2, '#2a1f1c'); p.oval(p.w / 2 + 14, EDGE - 6, 3, 5, '#8a6240'); },
  lamps: w => [{ x: w - 46, y: 54, r: 50 }],
};

const road: Set = {
  back: (p, air) => {
    sky(p, air);
    roofs(p, 80, '#a89a88', 4, 34);
    p.rect(0, 80, p.w, 40, '#5a5a62');
    for (let x = 4; x < p.w; x += 34) p.rect(x, 92, 18, 2, '#e8e2d0');
    for (const x of [22, p.w - 30]) { p.rect(x - 5, 84, 12, 3, '#d8602a'); for (let i = 0; i < 12; i++) p.rect(x - Math.floor(i / 3), 72 + i, 2 + Math.floor(i / 3) * 2, 1, i > 4 && i < 8 ? '#fff6e2' : '#e8702f'); }
    tree(p, p.w * 0.82, 80, 16);
  },
  front: p => { p.rect(0, EDGE, p.w, 5, '#e9b53a'); for (let x = 0; x < p.w; x += 16) for (let i = 0; i < 8; i++) p.rect(x + i, EDGE + Math.min(4, i % 5), 1, 1, '#2a2a30'); for (let x = 0; x < p.w; x += 14) p.rect(x, EDGE, 7, 5, '#2a2a30'); p.rect(0, EDGE + 5, p.w, p.h, '#4a4a52'); },
  lamps: w => [{ x: w * 0.4, y: 30, r: 70 }],
};

const screen: Set = {
  back: (p, air) => {
    sky(p, { ...air, dark: Math.max(air.dark, 0.6) });
    for (const x of [18, p.w - 18]) tree(p, x, 92, 20, '#3f6f4a');
    p.rect(0, 84, p.w, 40, '#5f7f4a');
    p.box(p.w / 2 - 52, 14, 104, 58, '#f4efe2', '#ffffff', '#cfc6b0');
    p.rect(p.w / 2 - 50, 16, 100, 54, '#8fa4c0');
    p.rect(p.w / 2 - 50, 52, 100, 18, '#5a6a80');
    p.oval(p.w / 2 + 24, 30, 9, 9, '#e8e4c8');
    p.box(p.w / 2 - 34, 38, 44, 20, '#3a4a62', '#6a7a94', '#26324a');
    for (let i = 0; i < 4; i++) p.rect(p.w / 2 - 30 + i * 10, 42, 7, 6, '#dfe4d0');
    for (const x of [-26, 0]) p.oval(p.w / 2 + x, 58, 4, 4, '#26324a');
    for (let x = 6, i = 0; x < p.w; x += 13, i++) p.oval(x, 88 + i % 3, 4, 4, '#2f3a34');
  },
  front: p => { p.rect(0, EDGE, p.w, p.h - EDGE, '#a83f4a'); for (let x = 0; x < p.w; x += 14) { p.rect(x, EDGE, 7, p.h, '#c86a5a'); } p.rect(0, EDGE, p.w, 2, '#f0c8a0'); },
  lamps: w => [{ x: w / 2, y: 42, r: 100, color: '#dfe8ff' }],
};

export const SETS: Readonly<Record<SetId, Set>> = { stall, street, puri, books, kitchen, roof, rain, garden, lawn, museum, tent, field, bridge, sofa, court, station, clinic, road, screen };

/** Night is blue, and pulls back wherever there is a lamp. */
function shade(p: Pix, dark: number, lamps: readonly Glow[], drop = 0): void {
  if (dark < 0.05) return;
  const night = [0.34, 0.36, 0.62];
  const lights = lamps.map(({ x, y, r, color = '#ffe0a8' }) => ({ x, y, r, c: [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255) }));
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = (y * p.w + x) * 4;
    if (!p.data[i + 3]) continue;
    let near = 0;
    const lamp = [0, 0, 0];
    for (const one of lights) {
      const share = Math.max(0, 1 - Math.hypot(x - one.x, y + drop - one.y) / one.r);
      near += share;
      for (let k = 0; k < 3; k++) lamp[k] += share * one.c[k];
    }
    // In steps, as everything else here is drawn.
    const lit = Math.round(Math.min(1, near) * 5) / 5 * 0.85;
    for (let k = 0; k < 3; k++) p.data[i + k] *= 1 - dark + dark * (night[k] * (1 - lit) + (near ? lamp[k] / near : 0) * lit);
  }
}

/** The place without anybody in it, and the thing that everybody sits behind, which is as wide and starts at the same corner. */
export function paintSet(id: SetId, w: number, h: number, air: Air): { back: Pix; front: Pix } {
  const { back, front, lamps = () => [], inside } = SETS[id];
  const [far, near] = [new Pix(w, h), new Pix(w, h)];
  back(far, air);
  front(near);
  const dark = inside ? air.dark * 0.25 : id === 'screen' ? Math.max(0.6, air.dark) : air.dark * 0.92;
  shade(far, dark, lamps(w));
  shade(near, dark, lamps(w));
  return { back: far, front: near };
}
/** How much of the night falls on people here. */
export const gloom = (id: SetId, dark: number): number => SETS[id].inside ? 0.05 : id === 'screen' ? 0.45 : dark * 0.45;
