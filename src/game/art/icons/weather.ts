import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

function sun(p: Pix, x: number, y: number, r: number): void {
  p.oval(x, y, r, r, '#f0b73a');
  p.oval(x - 1, y - 1, r - 1, r - 1, '#ffe08a');
}

function rays(p: Pix, color: string): void {
  for (const [x, y] of [[8, 1], [8, 14], [1, 8], [14, 8], [3, 3], [13, 3], [3, 13], [13, 13]]) p.dot(x, y, color);
}

function cloud(p: Pix, y: number, light: string, dark: string): void {
  p.oval(5, y + 3, 3, 3, dark);
  p.oval(9, y + 2, 4, 3, dark);
  p.oval(12, y + 4, 2, 2, dark);
  p.rect(3, y + 4, 11, 3, dark);
  p.oval(5, y + 2, 2, 2, light);
  p.oval(9, y + 1, 3, 2, light);
  p.rect(4, y + 3, 9, 2, light);
}

function bands(p: Pix, rows: readonly (readonly [x: number, y: number, w: number])[], color: string, alpha = 1): void {
  for (const [x, y, w] of rows) p.rect(x, y, w, 2, color, alpha);
}

const moon: Draw = (p) => {
  p.oval(8, 8, 5, 5, '#f4efd0');
  for (let y = 2; y < 14; y++) for (let x = 2; x < 15; x++) if (Math.hypot(x - 10.5, y - 6.5) < 4.6) p.clear(x, y, 1, 1);
  p.dot(12, 4, '#ffffff');
  p.dot(13, 10, '#cfe0ff');
};

const umbrella: Draw = (p) => {
  for (let y = 0; y < 6; y++) {
    const half = [2, 4, 5, 6, 7, 7][y];
    p.rect(8 - half, 2 + y, half * 2, 1, '#c8452e');
    p.rect(8 - half, 2 + y, Math.max(1, half - 2), 1, '#f0957a');
  }
  p.rect(7, 8, 2, 5, '#8d959c');
  p.rect(5, 12, 3, 2, '#8d6244');
};

/** One for every kind of weather, then what helps against it. */
export const weatherIcons = {
  clear: (p) => { rays(p, '#f0a13c'); sun(p, 8, 8, 4); },
  'clear-night': moon,
  smog: (p) => {
    sun(p, 8, 6, 4);
    p.oval(8, 6, 5, 5, '#b8925c', 0.45);
    bands(p, [[1, 9, 12], [4, 12, 11]], '#8d7350');
    bands(p, [[3, 6, 5]], '#a98a60', 0.8);
  },
  haze: (p) => { sun(p, 8, 6, 4); bands(p, [[2, 9, 12], [4, 12, 9]], '#d8c49a'); },
  cloudy: (p) => { sun(p, 11, 5, 3); cloud(p, 6, '#e3e8ec', '#aab6c0'); },
  fog: (p) => {
    bands(p, [[3, 2, 9], [1, 5, 12], [4, 8, 11], [2, 11, 10]], '#c3ccd4');
    for (const [x, y] of [[3, 2], [1, 5], [4, 8], [2, 11]]) p.rect(x, y, 5, 1, '#f3f6f8');
  },
  rain: (p) => {
    cloud(p, 1, '#c5d0d8', '#8796a3');
    for (const [x, y] of [[4, 10], [8, 11], [12, 10], [6, 13], [10, 13]]) p.rect(x, y, 1, 2, '#5aa6dc');
  },
  storm: (p) => {
    cloud(p, 0, '#8d97a6', '#565f72');
    p.line(9, 7, 6, 11, '#ffd84a');
    p.line(6, 11, 10, 11, '#ffd84a');
    p.line(10, 11, 7, 15, '#ffe98a');
    for (const x of [3, 13]) p.rect(x, 9, 1, 3, '#5aa6dc');
  },
  heat: (p) => {
    p.rect(6, 1, 4, 10, '#f3f6f8');
    p.oval(8, 12, 3, 3, '#e0503a');
    p.rect(7, 3, 2, 9, '#e0503a');
    p.dot(7, 11, '#ffb0a0');
    for (const y of [3, 5, 7]) p.rect(11, y, 2, 1, '#8d959c');
  },
  dust: (p) => {
    bands(p, [[2, 2, 12], [3, 5, 9], [5, 8, 6], [7, 11, 3]], '#c98f4e');
    for (const [x, y, w] of [[2, 2, 7], [4, 5, 5], [6, 8, 3]]) p.rect(x, y, w, 1, '#f0cb8e');
    p.dot(13, 7, '#8d6236');
    p.dot(2, 10, '#8d6236');
  },
  cold: (p) => {
    for (const [x1, y1, x2, y2] of [[8, 1, 8, 14], [2, 4, 14, 11], [2, 11, 14, 4]]) p.line(x1, y1, x2, y2, '#8cc6e4');
    for (const [x, y] of [[8, 3], [8, 12], [4, 5], [12, 10], [4, 10], [12, 5]]) p.dot(x, y, '#ffffff');
  },
  sunrise: (p) => {
    sun(p, 8, 9, 4);
    p.clear(0, 10, 16, 6);
    rays(p, '#f0a13c');
    p.clear(0, 12, 16, 4);
    p.rect(1, 10, 14, 1, '#8d6244');
    p.line(8, 12, 6, 14, '#3f8f5a');
    p.line(8, 12, 10, 14, '#3f8f5a');
  },
  sunset: (p) => {
    p.oval(8, 8, 4, 4, '#e8604a');
    p.oval(8, 7, 3, 2, '#ffb06a');
    p.clear(0, 10, 16, 6);
    p.rect(1, 10, 14, 1, '#5a3a5a');
    p.line(6, 12, 8, 14, '#c8452e');
    p.line(10, 12, 8, 14, '#c8452e');
  },
  umbrella,
  boat: (p) => {
    for (let y = 0; y < 6; y++) p.rect(8 - Math.ceil(y / 2), 2 + y, 1 + y, 1, y % 3 === 2 ? '#a9c8e6' : '#f6f1e4');
    for (let y = 0; y < 5; y++) p.rect(1 + y, 8 + y, 14 - y * 2, 1, y > 2 ? '#c9c0aa' : '#ffffff');
    p.rect(1, 14, 14, 1, '#5aa6dc');
    p.rect(8, 3, 1, 5, '#d8cfb8');
  },
  mausam: (p) => { sun(p, 11, 5, 4); cloud(p, 6, '#ffffff', '#c9d6de'); },
  mask: (p) => {
    p.box(3, 5, 10, 7, '#eef3f4', '#ffffff', '#8fa3ac');
    p.rect(4, 7, 8, 1, '#bccad0');
    p.rect(4, 9, 8, 1, '#bccad0');
    p.line(1, 4, 3, 6, '#8fa3ac');
    p.line(14, 4, 12, 6, '#8fa3ac');
    p.line(1, 12, 3, 10, '#8fa3ac');
    p.line(14, 12, 12, 10, '#8fa3ac');
  },
  raincoat: (p) => {
    p.rect(4, 4, 8, 10, '#e8b62c');
    p.rect(2, 5, 2, 6, '#a87a1c');
    p.rect(12, 5, 2, 6, '#a87a1c');
    p.oval(8, 3, 3, 2, '#e8b62c');
    p.oval(8, 4, 1, 1, '#5a4231');
    p.rect(8, 7, 1, 7, '#a87a1c');
    p.rect(4, 4, 1, 9, '#ffe07a');
  },
  blanket: (p) => {
    p.box(2, 8, 12, 5, '#8a3550', '#c8708a', '#5a2034');
    p.box(3, 4, 11, 4, '#d8a13f', '#ffe39a', '#94683f');
    for (let x = 4; x < 13; x += 3) { p.dot(x, 10, '#ffd9a0'); p.dot(x + 1, 6, '#8a3550'); }
  },
  cap: (p) => {
    p.oval(7, 8, 5, 4, '#c8452e');
    p.clear(0, 10, 16, 6);
    p.rect(2, 10, 13, 2, '#8a2c1e');
    p.oval(5, 6, 2, 1, '#f0957a');
    p.dot(7, 3, '#fff1cf');
  },
  lemonade: (p) => {
    p.box(4, 3, 8, 11, '#cfe7ee', '#ffffff', '#86aebc');
    p.rect(5, 6, 6, 7, '#f0e27a');
    p.rect(6, 7, 2, 2, '#ffffff');
    p.line(9, 1, 8, 9, '#d2453a');
    p.oval(12, 4, 1, 1, '#a9c84a');
  },
  kadha: (p) => {
    p.box(3, 7, 9, 7, '#d5dadb', '#ffffff', '#8d959c');
    p.rect(4, 8, 7, 2, '#6b4326');
    p.rect(12, 8, 2, 4, '#8d959c');
    for (const [x, y] of [[5, 4], [6, 2], [9, 5], [8, 3]]) p.dot(x, y, '#e6ddc5');
    p.dot(7, 8, '#5f8a45');
  },
  'festival-lamp': (p) => {
    p.oval(8, 10, 6, 2, '#b5643a');
    p.rect(3, 11, 11, 2, '#b5643a');
    p.rect(5, 13, 7, 1, '#8a4526');
    p.rect(3, 9, 11, 1, '#df9464');
    p.oval(8, 5, 1, 3, '#ff9f3d');
    p.oval(8, 6, 0, 1, '#fff1a8');
  },
  sneeze: (p) => {
    p.oval(6, 7, 4, 5, '#b97f56');
    p.rect(2, 2, 9, 3, '#211b1a');
    p.rect(4, 7, 2, 1, '#1d1719');
    p.rect(8, 6, 2, 1, '#1d1719');
    p.dot(9, 9, '#d2453a');
    p.dot(10, 9, '#d2453a');
    for (const [x, y] of [[12, 9], [14, 8], [13, 11], [15, 11], [12, 12]]) p.dot(x, y, '#8cc6e4');
  },
} satisfies Record<string, Draw>;
