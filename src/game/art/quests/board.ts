import type { Pix, Sprite } from '../pix.ts';

const PAPERS = [
  { x: 9, y: 13, w: 8, h: 9, paper: '#fff3d0', pin: '#c0341f' },
  { x: 19, y: 12, w: 8, h: 10, paper: '#dfeaf2', pin: '#2f6f6a' },
  { x: 29, y: 14, w: 8, h: 8, paper: '#f4d9d4', pin: '#c99a2a' },
] as const;

function sheet(p: Pix, { x, y, w, h, paper, pin }: typeof PAPERS[number]): void {
  p.rect(x + 1, y + 1, w, h, '#1f3a2a', 0.55);
  p.rect(x, y, w, h, paper);
  p.rect(x + w - 2, y + h - 1, 2, 1, '#cbbf9c');
  for (let line = y + 3; line < y + h - 1; line += 2) p.rect(x + 1, line, line % 4 ? w - 2 : w - 4, 1, '#8b8577');
  p.rect(x + 3, y, 2, 2, pin);
}

/** A tin roof over green felt, on two posts that were once a bed. */
function frame(p: Pix): void {
  p.rect(4, 44, 40, 3, '#1b1420', 0.28);
  for (const x of [5, 38]) {
    p.box(x, 8, 3, 38, '#7a4a2e', '#a56c45', '#4a2b1b');
    p.rect(x, 8, 1, 38, '#a56c45');
  }
  p.box(3, 9, 40, 22, '#8a5636', '#b27a50', '#55331f');
  p.rect(5, 11, 36, 18, '#2f5a40');
  p.rect(5, 11, 36, 1, '#1f3f2c');
  p.specks(5, 12, 36, 17, ['#3a6b4d', '#274c36'], 60, 5);
  // Pins of everything that has ever hung here
  p.specks(6, 13, 34, 15, ['#b9b2a2', '#c99a2a'], 9, 11);
  p.rect(0, 3, 46, 4, '#8f9da2');
  for (let x = 0; x < 46; x += 4) p.rect(x, 3, 2, 4, '#b4c1c4');
  p.rect(0, 7, 46, 2, '#5d686d');
  p.rect(28, 3, 5, 3, '#a0603f');
}

function weekly(p: Pix): void {
  p.rect(16, 24, 15, 5, '#f0c04a');
  p.rect(18, 26, 11, 1, '#7a4a2e');
  p.rect(16, 24, 2, 1, '#fff3d0');
}

/** Frames: how many of today’s papers still hang there, 0 to 3. */
export const noticeBoard: Sprite = {
  w: 46, h: 47, frames: 4,
  draw(p, left) {
    frame(p);
    weekly(p);
    PAPERS.slice(0, left).forEach(paper => sheet(p, paper));
  },
};

const [GOLD, LIGHT, RIM] = ['#ffb02e', '#ffe9a8', '#fffaf0'] as const;

/** Points down at something, and bobs. */
export const pointer: Sprite = {
  w: 19, h: 18,
  draw(p) {
    p.rect(6, 1, 7, 7, RIM);
    for (let y = 0; y < 9; y++) p.rect(1 + y, y + 7, 17 - 2 * y, 1, RIM);
    p.rect(7, 2, 5, 6, GOLD);
    for (let y = 0; y < 6; y++) p.rect(4 + y, y + 8, 11 - 2 * y, 1, y ? GOLD : LIGHT);
    p.rect(7, 2, 5, 1, LIGHT);
  },
  outline: true,
};

/** Points right, and is turned towards whatever is out of sight. */
export const compass: Sprite = {
  w: 18, h: 19,
  draw(p) {
    p.rect(1, 6, 7, 7, RIM);
    for (let x = 0; x < 9; x++) p.rect(x + 7, 1 + x, 1, 17 - 2 * x, RIM);
    p.rect(2, 7, 6, 5, GOLD);
    for (let x = 0; x < 6; x++) p.rect(x + 8, 4 + x, 1, 11 - 2 * x, x ? GOLD : LIGHT);
    p.rect(2, 7, 5, 1, LIGHT);
  },
  outline: true,
};
