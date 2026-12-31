import { Pix, type Sprite, type SpriteSet } from '../../art/pix.ts';
import type { LotId } from '../../life/enclave/lots.ts';

/** Every lot, painted with the care that its catalogue entry deserves. */
const PICTURES: Record<LotId, (p: Pix) => void> = {
  spoon: p => { p.oval(24, 12, 6, 8, '#c3ccd6'); p.oval(22, 9, 2, 3, '#ffffff'); p.rect(23, 19, 3, 20, '#aebccb'); },
  duck: p => { p.oval(22, 28, 14, 9, '#c9a45a'); p.oval(18, 24, 8, 3, '#f0d48a'); p.oval(34, 14, 6, 6, '#e0b04a'); p.rect(39, 14, 6, 3, '#d98a3a'); p.rect(35, 11, 2, 2, '#1d1719'); },
  chair: p => { p.box(14, 4, 20, 18, '#7a3350', '#a8607a', '#4f1f34'); p.box(12, 21, 24, 6, '#a8607a', '#d998ac', '#4f1f34'); for (const x of [13, 21]) p.rect(x, 27, 3, 12, '#6d4526'); p.rect(33, 27, 3, 5, '#6d4526'); },
  leg: p => { p.rect(22, 6, 5, 32, '#6d4526'); p.rect(22, 6, 1, 32, '#a8703f'); p.box(19, 3, 11, 5, '#c9a45a', '#f3dfae', '#8a6a2a'); },
  storm: p => { frame(p); p.rect(6, 6, 36, 20, '#3f4a68'); p.oval(18, 11, 9, 4, '#6a7694'); p.oval(32, 14, 8, 4, '#56627f'); p.line(26, 14, 22, 25, '#ffe08a'); for (let x = 7; x < 40; x += 8) p.rect(x, 28, 5, 3, '#c43c33'); },
  clock: p => { p.box(12, 8, 24, 30, '#c9a45a', '#f3dfae', '#8a6a2a'); p.oval(24, 21, 8, 8, '#fffaf0'); p.line(24, 21, 24, 15, '#1d1719'); p.line(24, 21, 28, 23, '#1d1719'); p.rect(19, 4, 10, 3, '#8a6a2a'); },
  vase: p => { p.oval(24, 25, 11, 13, '#4a7fa8'); p.rect(20, 5, 8, 9, '#4a7fa8'); p.oval(20, 21, 3, 6, '#8fc0dc'); p.line(15, 18, 32, 30, '#f0c84a'); p.line(24, 8, 18, 24, '#f0c84a'); },
  uncle: p => { frame(p); p.rect(6, 6, 36, 27, '#5f4a3a'); p.oval(24, 16, 6, 7, '#cb9a72'); p.rect(18, 8, 12, 4, '#d9d2bf'); p.rect(19, 19, 10, 2, '#d9d2bf'); p.oval(24, 31, 12, 5, '#2c2a34'); },
  letter: p => { p.box(9, 7, 30, 30, '#fbf3dc', '#ffffff', '#cdbd94'); for (let y = 13; y < 28; y += 4) p.rect(13, y, 21 - y % 3 * 3, 1, '#5a5068'); p.oval(32, 32, 4, 4, '#a82c3a'); },
  umbrella: p => { p.line(12, 38, 33, 8, '#6d4526'); for (let i = 0; i < 9; i++) p.line(20 + i, 27 - i * 2, 34, 7, i % 2 ? '#26443a' : '#33584a'); p.oval(11, 38, 3, 2, '#a8703f'); },
};

function frame(p: Pix): void {
  p.box(2, 2, 44, 36, '#b98f45', '#f0cf86', '#7a5a26');
}

const lot = (draw: (p: Pix) => void): Sprite => ({ w: 48, h: 42, outline: true, draw });

const seat = (color: string, light: string): Sprite => ({
  w: 46, h: 40, outline: true,
  draw: p => {
    p.box(5, 2, 36, 28, color, light, '#1f3a30');
    p.rect(9, 6, 28, 1, light);
    p.box(3, 28, 40, 6, '#a8703f', '#cc9459', '#6d4526');
    for (const x of [6, 37]) p.rect(x, 34, 3, 5, '#6d4526');
  },
});

const paddle: Sprite = {
  w: 22, h: 34, outline: true,
  draw: p => {
    p.oval(11, 10, 9, 9, '#fff6e2');
    p.oval(11, 10, 7, 7, '#f0c84a');
    p.rect(10, 6, 3, 9, '#8f2547');
    p.rect(10, 19, 3, 14, '#a8703f');
  },
};

export const auctionSprites: SpriteSet = {
  ...Object.fromEntries(Object.entries(PICTURES).map(([id, draw]) => ['lot-' + id, lot(draw)])),
  seat: seat('#33584a', '#5f9480'), mine: seat('#6d2741', '#a8506a'), paddle,
  lectern: {
    w: 54, h: 54, outline: true,
    draw: p => {
      p.box(8, 14, 38, 39, '#7a5236', '#a8703f', '#4a2f1e');
      p.box(2, 8, 50, 9, '#a8703f', '#d9a468', '#6d4526');
      p.box(16, 23, 22, 20, '#5f3e28', '#4a2f1e', '#8a5a34');
      p.rect(24, 28, 6, 10, '#c9a45a');
    },
  },
  gavel: { w: 20, h: 12, outline: true, draw: p => { p.box(1, 1, 9, 7, '#8a5a34', '#c98f5a', '#5a3820'); p.rect(10, 4, 9, 2, '#a8703f'); } },
  plinth: { w: 60, h: 34, outline: true, draw: p => { p.box(6, 5, 48, 28, '#f4f0e8', '#ffffff', '#b5ada0'); p.box(2, 1, 56, 5, '#ffffff', '#ffffff', '#c9c1b2'); } },
  /** Where her eyes are. Longer than anybody would like. */
  look: { w: 64, h: 20, draw: p => { p.oval(32, 10, 31, 9, '#fff0b4', 0.35); p.oval(32, 10, 21, 6, '#fff6d0', 0.4); } },
};

/** The sale room from the fourth row. */
export function paintSale(w: number, h: number, floor: number): Pix {
  const p = new Pix(w, h);
  p.rect(0, 0, w, floor, '#d8d2c4');
  p.specks(0, 0, w, floor, ['#e6e1d5', '#c9c2b2'], Math.round(w * floor / 60), 7);
  p.rect(0, floor - 30, w, 1, '#b5ada0');
  p.rect(0, floor - 7, w, 7, '#2c2a29');
  for (const [i, x] of [12, w - 66].entries()) {
    p.box(x, 34, 54, 40, '#b98f45', '#f0cf86', '#7a5a26');
    p.rect(x + 4, 38, 46, 32, i ? '#c96f4a' : '#4a6a7f');
    p.oval(x + 27, 54, 12, 9, i ? '#f0c84a' : '#a8cfd0');
  }
  p.rect(0, floor, w, h - floor, '#a88a62');
  for (let y = floor; y < h; y += 9) {
    p.rect(0, y, w, 1, '#8a6f4c');
    for (let x = (y * 5) % 70; x < w; x += 82) p.rect(x, y, 1, 9, '#8a6f4c');
  }
  p.rect(0, floor, w, 5, '#1d1719', 0.18);
  return p;
}
