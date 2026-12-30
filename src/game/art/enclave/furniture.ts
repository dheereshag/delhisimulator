import type { Pix, Sprite, SpriteSet } from '../pix.ts';
import { label } from '../landmarks/kit.ts';

type Wood = readonly [base: string, light: string, dark: string];
const OAK: Wood = ['#a8703f', '#cc9459', '#6d4526'];
const EBONY: Wood = ['#3a2f34', '#5f4f56', '#201a1d'];
const MARBLE: Wood = ['#e8e4dc', '#ffffff', '#b5ada0'];
const SAGE: Wood = ['#7f9a80', '#a8bf9e', '#5b7460'];

const counter = (w: number, body: Wood, top: Wood, dress: (p: Pix) => void): Sprite => ({
  w, h: 36, outline: true,
  draw: p => {
    p.box(2, 17, w - 4, 18, ...body);
    for (let x = 6; x < w - 14; x += 20) p.box(x, 21, 15, 10, body[0], body[2], body[1]);
    p.box(1, 12, w - 2, 6, ...top);
    dress(p);
  },
});

const loaf = (p: Pix, x: number, y: number, color: string): void => {
  p.oval(x, y, 5, 3, color);
  p.rect(x - 3, y - 2, 5, 1, '#f0c890');
  for (const dx of [-2, 1]) p.line(x + dx, y - 1, x + dx + 1, y + 1, '#fbe3b4');
};

const shoe = (p: Pix, x: number, y: number, color: string): void => {
  p.rect(x, y - 3, 4, 3, color);
  p.rect(x + 3, y - 2, 5, 2, color);
  p.rect(x, y, 8, 1, '#26242a');
};

const mirror: Sprite = {
  w: 32, h: 54, outline: true,
  draw: p => {
    p.box(2, 2, 28, 48, '#c9a45a', '#f3dfae', '#8a6a2a');
    for (let y = 0; y < 42; y++) p.rect(5, 5 + y, 22, 1, y < 20 ? '#a9c4c8' : '#8ba9b0');
    p.line(21, 7, 9, 30, '#ffffff', 0.7);
    p.line(24, 9, 12, 33, '#ffffff', 0.4);
    for (const x of [4, 25]) p.rect(x, 50, 3, 3, '#8a6a2a');
  },
};

/** Where one stands to be measured, corrected and turned round. */
const podium: Sprite = {
  w: 44, h: 18, outline: true,
  draw: p => {
    p.oval(22, 11, 20, 5, '#6d5236');
    p.oval(22, 8, 20, 5, '#a8703f');
    p.oval(22, 7, 18, 4, '#cc9459');
  },
};

const dummy = (cloth: string, light: string, tie: string): Sprite => ({
  w: 20, h: 42, outline: true,
  draw: p => {
    p.oval(10, 4, 3, 3, '#e6dfd2');
    p.rect(4, 9, 12, 17, cloth);
    p.rect(4, 9, 3, 17, light);
    p.rect(2, 10, 2, 13, cloth);
    p.rect(16, 10, 2, 13, cloth);
    p.rect(9, 9, 2, 5, '#f6f1e6');
    p.rect(9, 11, 1, 5, tie);
    p.rect(9, 26, 2, 12, '#8a6a42');
    p.rect(4, 38, 12, 3, '#6d4526');
  },
});

const sofa = (color: string, light: string, dark: string): Sprite => ({
  w: 48, h: 26, outline: true,
  draw: p => {
    p.box(4, 2, 40, 13, color, light, dark);
    p.box(5, 13, 38, 6, light, '#ffffff', color);
    for (const x of [1, 40]) p.box(x, 8, 7, 14, color, light, dark);
    p.rect(4, 21, 40, 3, dark);
    p.rect(23, 13, 1, 6, color);
  },
});

const armchair: Sprite = {
  w: 28, h: 30, outline: true,
  draw: p => {
    p.box(4, 2, 20, 18, '#8f3f34', '#c06a54', '#5f2620');
    for (const [x, y] of [[9, 6], [14, 6], [19, 6], [11, 11], [17, 11]]) p.dot(x, y, '#5f2620');
    p.box(5, 16, 18, 6, '#a84f40', '#d07a62', '#6f2f28');
    for (const x of [1, 21]) p.box(x, 11, 6, 14, '#8f3f34', '#c06a54', '#5f2620');
    for (const x of [4, 22]) p.rect(x, 26, 2, 3, '#3a2a20');
  },
};

/** A white cloth, two chairs, and more cutlery than a family of nine. */
const dining: Sprite = {
  w: 52, h: 38, outline: true,
  draw: p => {
    for (const x of [2, 41]) {
      p.box(x, 8, 9, 14, '#6d2741', '#a8506a', '#451a2a');
      p.rect(x + 1, 22, 2, 11, '#6d4526');
      p.rect(x + 6, 22, 2, 11, '#6d4526');
    }
    p.oval(26, 18, 16, 6, '#fffaf0');
    for (let i = 0; i < 12; i++) p.rect(11 + (i > 8 ? 1 : 0), 18 + i, 30 - (i > 8 ? 2 : 0), 1, i % 3 ? '#efe6d2' : '#dccfb4');
    p.oval(26, 17, 5, 2, '#ffffff');
    for (const x of [15, 17, 19, 33, 35, 37]) p.rect(x, 15, 1, 4, '#aebccb');
    p.rect(25, 7, 2, 6, '#e9c46a');
    p.rect(25, 5, 2, 2, '#ffe6ae');
  },
};

const lectern: Sprite = {
  w: 26, h: 38, outline: true,
  draw: p => {
    p.box(5, 12, 16, 25, ...OAK);
    p.box(1, 7, 24, 7, ...OAK);
    p.rect(8, 18, 10, 10, OAK[2]);
    label(p, 13, 21, 'G', '#e9c46a');
    p.rect(15, 4, 7, 3, '#6d4526');
    p.rect(12, 5, 4, 1, '#cc9459');
  },
};

const seats: Sprite = {
  w: 78, h: 24, outline: true,
  draw: p => {
    for (let i = 0; i < 4; i++) {
      p.box(2 + i * 19, 2, 15, 12, '#33584a', '#5f9480', '#1f3a30');
      p.box(1 + i * 19, 13, 17, 4, ...OAK);
      for (const x of [2, 15]) p.rect(x + i * 19, 17, 2, 6, OAK[2]);
    }
  },
};

const plinth = (item: (p: Pix) => void): Sprite => ({
  w: 24, h: 46, outline: true,
  draw: p => {
    p.box(3, 22, 18, 23, '#f4f0e8', '#ffffff', '#b5ada0');
    p.box(1, 20, 22, 3, '#ffffff', '#ffffff', '#c9c1b2');
    item(p);
  },
});

const bar: Sprite = {
  w: 128, h: 42, outline: true,
  draw: p => {
    p.box(2, 20, 124, 21, '#2f5f6a', '#5f9aa4', '#1c3d46');
    for (let x = 8; x < 120; x += 12) p.rect(x, 24, 1, 13, '#4a8590');
    p.box(0, 15, 128, 6, ...MARBLE);
    for (const [i, color] of ['#e9795a', '#f0c84a', '#7fb84a', '#d9637f', '#a78fd0', '#f2f6ee', '#e9795a'].entries()) {
      p.rect(10 + i * 16, 5, 6, 10, color);
      p.rect(10 + i * 16, 5, 1, 10, '#ffffff', 0.6);
      p.rect(11 + i * 16, 2, 4, 3, '#d9d2bf');
    }
  },
};

const stool: Sprite = {
  w: 14, h: 20, outline: true,
  draw: p => {
    p.oval(7, 4, 5, 2, '#e9795a');
    p.rect(6, 6, 2, 10, '#aebccb');
    p.oval(7, 17, 4, 1, '#7d8a99');
  },
};

const lounger: Sprite = {
  w: 58, h: 26, outline: true,
  draw: p => {
    p.box(2, 13, 54, 6, '#f1f6f2', '#ffffff', '#b9cfc4');
    p.box(3, 6, 14, 9, '#dfeee6', '#ffffff', '#b9cfc4');
    for (const x of [5, 50]) p.rect(x, 19, 3, 6, OAK[0]);
    p.rect(30, 12, 18, 3, '#7fb0a8');
  },
};

const BLOOMS = ['#e26aa8', '#ffffff', '#c9a2ea', '#f0c84a', '#f2a4c4', '#e9795a'] as const;

/** Ten to a bench, a hand apart, like a class photograph. */
const benchOf = (seed: number): Sprite => ({
  w: 104, h: 40, outline: true,
  draw: p => {
    p.box(2, 26, 100, 4, ...OAK);
    for (const x of [5, 50, 96]) p.rect(x, 30, 3, 9, OAK[2]);
    for (let i = 0; i < 10; i++) {
      const x = 7 + i * 10;
      const petal = BLOOMS[(i * 5 + seed) % BLOOMS.length];
      p.rect(x - 3, 21, 7, 5, i % 3 ? '#d98a5a' : '#8fb0a0');
      p.rect(x - 3, 20, 7, 1, '#3f7a48');
      p.line(x, 20, x + (i % 2 ? 2 : -1), 9, '#5f9657');
      for (const [dx, dy] of [[0, 7], [-2, 10], [2, 12]]) {
        p.rect(x + dx - 1, dy - 1 + i % 3, 3, 3, petal);
        p.dot(x + dx, dy + i % 3, '#7a2f52');
      }
    }
  },
});

const screen: Sprite = {
  w: 46, h: 44, outline: true,
  draw: p => {
    for (let i = 0; i < 3; i++) {
      p.box(2 + i * 14, 2 + i % 2 * 2, 14, 39, '#f4eee0', '#ffffff', '#c9b896');
      p.rect(4 + i * 14, 6 + i % 2 * 2, 10, 31, '#dfeee6');
      p.line(9 + i * 14, 34, 7 + i * 14, 14, '#7fa58a');
      p.oval(8 + i * 14, 14, 2, 2, '#f2a4c4');
    }
  },
};

export const furniture: SpriteSet = {
  mirror, podium, armchair, dining, lectern, seats, bar, stool, lounger, screen,
  'counter-cloth': counter(72, EBONY, MARBLE, p => {
    p.box(10, 7, 18, 6, '#26304a', '#46557c', '#1a2236');
    p.box(32, 8, 14, 5, '#efe6d2', '#ffffff', '#c9b896');
    p.rect(54, 9, 10, 3, '#f0c84a');
  }),
  'counter-bread': counter(104, SAGE, OAK, p => { for (let i = 0; i < 7; i++) loaf(p, 12 + i * 13, 10, i % 2 ? '#b5713a' : '#8f5426'); }),
  'counter-shoes': counter(66, MARBLE, MARBLE, p => { for (const [i, color] of ['#6d2f1f', '#26242a', '#a8642f', '#6d2741'].entries()) shoe(p, 6 + i * 15, 11, color); }),
  'counter-watch': counter(66, EBONY, MARBLE, p => {
    for (let i = 0; i < 5; i++) {
      p.oval(10 + i * 12, 9, 3, 3, i % 2 ? '#e9c46a' : '#c9d2da');
      p.rect(9 + i * 12, 8, 2, 2, '#fffaf0');
    }
  }),
  'counter-scent': counter(66, MARBLE, MARBLE, p => {
    for (const [i, color] of ['#d9637f', '#a78fd0', '#e9c46a', '#7fb0c0', '#f2a4c4'].entries()) {
      p.rect(7 + i * 12, 6, 6, 7, color);
      p.rect(9 + i * 12, 3, 2, 3, '#c9a45a');
    }
  }),
  'counter-desk': counter(72, OAK, OAK, p => {
    p.box(8, 7, 22, 6, '#6d2741', '#a8506a', '#451a2a');
    p.rect(40, 9, 14, 3, '#fff6e2');
    p.rect(58, 5, 5, 7, '#e9c46a');
  }),
  'counter-reception': counter(88, MARBLE, OAK, p => {
    p.oval(20, 7, 5, 4, '#7fb84a');
    p.oval(18, 5, 3, 3, '#f2a4c4');
    p.rect(50, 9, 16, 3, '#fff6e2');
    p.oval(76, 9, 3, 2, '#e9c46a');
  }),
  'dummy-suit': dummy('#2f3c60', '#4c5c88', '#b03a4a'), 'dummy-evening': dummy('#5b1f38', '#8a3a58', '#e9c46a'),
  'dummy-linen': dummy('#dccba4', '#f6ead0', '#c98a5a'), 'dummy-tracksuit': dummy('#2f7f74', '#58a89c', '#f4f1e8'),
  'sofa-plum': sofa('#7a3350', '#a8607a', '#4f1f34'), 'sofa-cream': sofa('#d9cdb2', '#f0e6d0', '#a89b80'),
  'plinth-duck': plinth(p => {
    p.oval(12, 15, 6, 4, '#c9a45a');
    p.oval(16, 9, 3, 3, '#e9c46a');
    p.rect(19, 9, 3, 2, '#d98a3a');
  }),
  'plinth-vase': plinth(p => {
    p.oval(12, 14, 5, 5, '#4a7fa8');
    p.rect(10, 5, 4, 5, '#4a7fa8');
    p.line(8, 12, 15, 17, '#f0c84a');
  }),
  'benches-a': benchOf(0), 'benches-b': benchOf(2), 'benches-c': benchOf(4),
};
