import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

const ORANGE = '#f07c1e';
const DARK = '#b14f12';
const CREAM = '#fff1cf';
const INK = '#30283a';
const PAPER = '#fff6e1';
const WOOD = '#9a6236';

/** A steel bowl or a clay pot with something in it. */
const bowl = (filling: string, light: string, side = '#aebccb', shine = '#eef4f8', base = '#6d7b8c'): Draw => p => {
  p.oval(8, 6, 6, 2, side);
  p.oval(8, 6, 5, 1, filling);
  p.rect(5, 5, 3, 1, light);
  p.rect(2, 7, 12, 3, side);
  p.rect(3, 10, 10, 2, side);
  p.rect(5, 12, 6, 1, base);
  p.rect(3, 7, 1, 3, shine);
};

const steam = (p: Pix, x: number): void => {
  p.dot(x, 3, '#ffffff', 0.8);
  p.dot(x + 1, 2, '#ffffff', 0.8);
  p.dot(x, 1, '#ffffff', 0.6);
};

/** A folded sheet with something drawn on it. */
const sheet = (drawing: Draw): Draw => p => {
  p.box(2, 2, 12, 12, PAPER, '#ffffff', '#c9b48c');
  p.rect(11, 2, 3, 3, '#e0cda2');
  drawing(p);
};

const food = {
  'gig-jalebi': p => {
    for (const [x, y] of [[5, 6], [11, 5], [8, 11]]) {
      p.oval(x, y, 4, 3, '#e8791b');
      p.oval(x, y, 2, 1, '#ffb347');
      p.oval(x, y, 1, 0, '#a8480f');
      p.rect(x - 2, y - 2, 2, 1, '#ffdf8f');
    }
  },
  'gig-cake': p => {
    p.box(2, 10, 12, 4, '#f3b6c4', '#fff3f0', '#b8657b');
    p.box(4, 6, 8, 4, '#fff1e4', '#ffffff', '#d9b9a4');
    p.box(6, 3, 4, 3, '#f3b6c4', '#fff3f0', '#b8657b');
    for (const x of [3, 6, 9, 12]) p.rect(x, 11, 1, 1, '#d2453a');
    for (const x of [5, 8, 10]) p.dot(x, 7, '#6db878');
    p.rect(8, 1, 1, 2, '#f0c04a');
  },
  'gig-momos': p => {
    p.oval(8, 12, 7, 2, WOOD);
    p.rect(1, 9, 14, 3, '#c98f55');
    p.rect(1, 9, 14, 1, '#e8bd84');
    for (const [x, y] of [[4, 8], [11, 8], [8, 6]]) {
      p.oval(x, y, 3, 2, '#fbf3e4');
      p.line(x - 1, y - 2, x, y, '#cdbca0');
      p.line(x + 1, y - 2, x, y, '#cdbca0');
    }
    p.rect(12, 11, 2, 2, '#d2453a');
  },
  'gig-soup': p => {
    bowl('#c4481f', '#ef8a4a', '#f3ece0', '#ffffff', '#b9a78f')(p);
    p.dot(9, 6, '#6db878');
    steam(p, 5);
    steam(p, 10);
  },
  'gig-golgappa': p => {
    for (const [x, y] of [[4, 11], [11, 11], [8, 6]]) {
      p.oval(x, y, 3, 3, '#d99a45');
      p.oval(x, y - 2, 2, 1, '#5d8f3c');
      p.rect(x - 2, y, 1, 2, '#f7cf86');
    }
  },
  'gig-chole': p => {
    p.oval(8, 11, 7, 3, '#d8dee6');
    p.oval(10, 8, 5, 4, '#e8b45c');
    p.oval(9, 7, 3, 2, '#f8d78f');
    p.oval(4, 11, 3, 2, '#8a4a22');
    for (const [x, y] of [[3, 11], [5, 10], [5, 12]]) p.dot(x, y, '#d99a45');
  },
  'gig-rolls': p => {
    for (const x of [2, 8]) {
      p.rect(x, 3, 5, 5, '#e8bd74');
      p.rect(x + 1, 2, 3, 2, '#6db878');
      p.rect(x + 2, 3, 1, 1, '#fbf3e4');
      p.box(x, 7, 5, 7, ORANGE, '#ffb873', DARK);
      p.line(x, 12, x + 4, 8, CREAM);
    }
  },
  'gig-biryani': p => {
    p.oval(8, 5, 5, 2, '#f6dc9a');
    for (const [x, y] of [[6, 4], [9, 5], [11, 4]]) p.dot(x, y, '#d9791f');
    p.rect(3, 5, 10, 2, '#a5562c');
    p.oval(8, 10, 6, 4, '#a5562c');
    p.rect(3, 9, 2, 3, '#d08350');
    p.rect(3, 6, 10, 1, '#6f351b');
  },
  'gig-kulfi': p => {
    p.oval(8, 5, 4, 2, '#fbeccb');
    p.dot(7, 4, '#6db878');
    p.dot(10, 5, '#6db878');
    p.rect(4, 5, 8, 2, '#c8743f');
    p.oval(8, 10, 5, 4, '#c8743f');
    p.rect(4, 8, 1, 4, '#ec9f68');
    p.rect(4, 7, 8, 1, PAPER);
    p.rect(11, 1, 1, 4, WOOD);
  },
  'gig-goldfish': p => {
    p.rect(6, 1, 4, 2, '#d8eef4');
    p.rect(7, 0, 2, 1, '#d2453a');
    p.oval(8, 9, 6, 6, '#bfe6f0');
    p.oval(8, 10, 5, 4, '#7cc6de');
    p.oval(8, 10, 2, 1, ORANGE);
    p.line(11, 8, 11, 12, '#ffb347');
    p.dot(6, 9, INK);
    p.dot(5, 6, '#ffffff');
    p.dot(4, 7, '#ffffff');
  },
  'gig-eggs': p => {
    for (const x of [4, 8, 12]) p.oval(x, 6, 2, 3, x === 8 ? '#f3dcc0' : '#fff6e8');
    p.box(1, 8, 14, 6, '#8a93a6', '#b9c1d0', '#5c6479');
    for (const x of [4, 8, 12]) p.rect(x - 1, 9, 3, 1, '#5c6479');
  },
  'gig-sherwani': p => {
    p.line(8, 1, 3, 4, '#7c888f');
    p.line(8, 1, 13, 4, '#7c888f');
    p.box(4, 4, 8, 11, '#f0e0b8', '#fff6e1', '#c0a368');
    p.rect(2, 4, 2, 7, '#e0cc9c');
    p.rect(12, 4, 2, 7, '#e0cc9c');
    p.rect(7, 4, 2, 11, '#a5382f');
    for (const y of [6, 8, 10, 12]) p.dot(8, y, '#f0c04a');
  },
} satisfies Record<string, Draw>;

const gifts = {
  'gig-tape': p => {
    p.box(1, 4, 14, 9, '#3b4663', '#7d8bb0', '#20273c');
    p.rect(3, 6, 10, 3, CREAM);
    for (const x of [4, 10]) p.rect(x, 7, 2, 1, INK);
    p.rect(4, 10, 8, 2, '#d2453a');
  },
  'gig-map': sheet(p => {
    p.line(4, 12, 6, 8, ORANGE);
    p.line(6, 8, 10, 9, ORANGE);
    p.line(10, 9, 11, 5, ORANGE);
    p.rect(10, 4, 3, 2, '#d2453a');
    p.oval(5, 5, 1, 1, '#6db878');
    p.rect(8, 11, 3, 1, '#67b8ee');
  }),
  'gig-watch': p => {
    p.rect(7, 0, 2, 3, '#a9adb5');
    p.oval(8, 9, 6, 6, '#a9adb5');
    p.oval(8, 9, 4, 4, PAPER);
    p.line(8, 9, 8, 6, INK);
    p.line(8, 9, 10, 10, '#d2453a');
  },
  'gig-kit': p => {
    p.rect(5, 2, 6, 2, '#8b939f');
    p.box(1, 4, 14, 10, '#fff6f0', '#ffffff', '#c9b9b0');
    p.rect(7, 6, 2, 6, '#d2453a');
    p.rect(5, 8, 6, 2, '#d2453a');
  },
  'gig-page': sheet(p => {
    for (const y of [5, 7, 9]) p.rect(4, y, 8, 1, '#b9a78f');
    p.text(5, 9, '40', '#d2453a');
  }),
  'gig-sticker': p => {
    p.oval(8, 8, 7, 6, '#f3b6c4');
    p.oval(8, 8, 5, 4, PAPER);
    p.rect(5, 7, 6, 3, '#d9637e');
    p.rect(6, 6, 4, 1, '#d9637e');
    p.rect(7, 4, 1, 2, '#f0c04a');
  },
  'gig-saturn': p => {
    p.rect(1, 1, 14, 14, '#26304f');
    p.oval(8, 8, 3, 3, '#e8c37c');
    p.line(2, 10, 14, 6, '#fff1cf');
    p.rect(7, 7, 2, 1, '#fff1cf');
    for (const [x, y] of [[3, 3], [12, 12], [12, 3], [4, 13]]) p.dot(x, y, '#ffffff');
  },
  'gig-coin': p => {
    p.oval(8, 8, 6, 6, '#c08a1e');
    p.oval(8, 8, 5, 5, '#f0c04a');
    p.line(8, 5, 8, 11, '#8a5f10');
    p.line(5, 8, 11, 8, '#8a5f10');
    p.rect(5, 4, 3, 1, '#fff1b8');
  },
  'gig-laddoo': p => {
    p.oval(8, 9, 6, 5, '#e79a22');
    p.oval(7, 7, 3, 2, '#ffc65a');
    for (const [x, y] of [[5, 10], [9, 6], [11, 9], [8, 12]]) p.dot(x, y, '#a85d10');
    p.rect(2, 13, 12, 1, PAPER);
  },
  'gig-card': p => {
    p.box(1, 4, 14, 9, PAPER, '#ffffff', '#c9b48c');
    p.rect(3, 6, 3, 4, '#2b3145');
    p.rect(7, 6, 6, 1, INK);
    p.rect(7, 8, 5, 1, '#b9a78f');
    p.rect(7, 10, 4, 1, '#b9a78f');
  },
  'gig-share': sheet(p => {
    p.rect(4, 4, 8, 1, INK);
    p.oval(8, 9, 3, 2, '#7a5ac0');
    p.oval(7, 8, 1, 0, '#b69bee');
    p.rect(10, 11, 3, 2, '#d2453a');
  }),
  'gig-feather': p => {
    for (let i = 0; i < 9; i++) p.rect(12 - i, 2 + i, Math.min(4, 2 + i % 3), 2, i < 5 ? '#5cc05a' : '#3a8f49');
    p.line(13, 2, 3, 14, '#e8f3c4');
  },
  'gig-poem': sheet(p => {
    p.rect(4, 4, 8, 2, INK);
    for (const [y, w] of [[8, 6], [10, 7], [12, 4]]) p.rect(4, y, w, 1, '#8a7a66');
  }),
  'gig-truck': p => {
    p.box(1, 3, 9, 8, '#d2453a', '#f0957a', '#8f2a22');
    p.box(10, 5, 5, 6, '#f0c04a', '#ffe697', '#b9861c');
    p.rect(12, 6, 3, 2, '#67b8ee');
    p.rect(3, 5, 5, 3, '#ffe697');
    for (const x of [4, 12]) p.oval(x, 12, 2, 2, INK);
  },
  'gig-chart': sheet(p => {
    p.oval(8, 9, 4, 4, '#67b8ee');
    p.rect(8, 5, 4, 4, '#f0c04a');
    p.line(8, 9, 11, 12, '#6db878');
    p.line(8, 9, 9, 13, '#6db878');
  }),
} satisfies Record<string, Draw>;

const answers = {
  'gig-apron': p => {
    p.line(5, 1, 8, 4, PAPER);
    p.line(11, 1, 8, 4, PAPER);
    p.box(4, 4, 8, 11, '#d2453a', '#f0957a', '#8f2a22');
    p.rect(1, 7, 3, 1, PAPER);
    p.rect(12, 7, 3, 1, PAPER);
    p.rect(6, 9, 4, 3, '#f0957a');
  },
  'gig-support': p => {
    p.oval(8, 7, 6, 6, '#3b4663');
    p.oval(8, 8, 4, 4, '#c28a60');
    p.rect(1, 7, 3, 4, ORANGE);
    p.rect(12, 7, 3, 4, ORANGE);
    p.line(12, 11, 9, 13, INK);
    p.rect(7, 12, 3, 2, INK);
  },
  'gig-search': p => {
    p.oval(6, 6, 5, 5, '#7c888f');
    p.oval(6, 6, 3, 3, '#d8f2f8');
    p.rect(4, 4, 2, 1, '#ffffff');
    for (let i = 0; i < 5; i++) p.rect(10 + i, 10 + i, 2, 2, WOOD);
  },
  'gig-bag': p => {
    p.rect(5, 1, 6, 1, DARK);
    p.rect(4, 2, 1, 3, DARK);
    p.rect(11, 2, 1, 3, DARK);
    p.box(2, 5, 12, 10, ORANGE, '#ffb873', DARK);
    p.text(6, 8, 'Z', CREAM);
    p.text(7, 8, 'Z', CREAM);
  },
  'gig-grin': p => {
    p.oval(8, 8, 7, 7, '#f6c945');
    p.oval(6, 5, 2, 1, '#ffe697');
    p.rect(4, 6, 2, 2, INK);
    p.rect(10, 6, 2, 2, INK);
    p.rect(4, 10, 8, 2, '#ffffff');
    p.rect(5, 12, 6, 1, '#a5382f');
  },
  'gig-heart': p => {
    p.oval(5, 6, 3, 3, '#e0604f');
    p.oval(11, 6, 3, 3, '#e0604f');
    for (let i = 0; i < 6; i++) p.rect(3 + i, 8 + i, 11 - i * 2, 1, '#e0604f');
    p.rect(4, 4, 2, 2, '#ffc2b0');
  },
  'gig-pin': p => {
    p.oval(8, 6, 5, 5, '#e0604f');
    for (let i = 0; i < 5; i++) p.rect(5 + Math.floor(i * 0.7), 10 + i, 7 - Math.floor(i * 1.5), 1, '#c0402f');
    p.oval(8, 6, 2, 2, PAPER);
    p.rect(5, 3, 2, 1, '#ffb0a0');
  },
  'gig-stairs': p => {
    for (let i = 0; i < 4; i++) p.box(1 + i * 3, 11 - i * 3, 14 - i * 3, 3, '#aebccb', '#eef4f8', '#6d7b8c');
    p.line(2, 5, 6, 1, ORANGE);
    p.rect(4, 1, 3, 1, ORANGE);
    p.rect(6, 1, 1, 3, ORANGE);
  },
  'gig-basket': p => {
    p.line(8, 0, 8, 3, WOOD);
    p.line(8, 3, 3, 8, WOOD);
    p.line(8, 3, 13, 8, WOOD);
    p.rect(5, 6, 6, 3, ORANGE);
    p.box(2, 8, 12, 6, '#d8a25c', '#f4cf93', '#8e5f2c');
    for (const x of [4, 7, 10]) p.rect(x, 10, 2, 1, '#8e5f2c');
  },
  'gig-door': p => {
    p.box(3, 1, 10, 14, '#7a4a30', '#b47747', '#4b2c1c');
    p.rect(5, 3, 6, 4, '#96603c');
    p.rect(5, 9, 6, 4, '#96603c');
    p.rect(11, 8, 1, 2, '#f0c04a');
  },
  'gig-toffee': p => {
    for (const [x, y, color, light] of [[5, 5, ORANGE, '#ffce8f'], [10, 11, '#5bb89a', '#bdf0dc']] as const) {
      p.rect(x - 4, y - 1, 2, 3, light);
      p.rect(x + 3, y - 1, 2, 3, light);
      p.oval(x, y, 2, 2, color);
      p.dot(x - 1, y - 1, PAPER);
    }
  },
  'gig-dog': p => {
    p.rect(3, 4, 10, 8, '#c98f55');
    p.rect(1, 3, 3, 6, '#8e5f34');
    p.rect(12, 3, 3, 6, '#8e5f34');
    p.rect(5, 8, 6, 5, '#f4e0c0');
    p.rect(5, 6, 1, 2, INK);
    p.rect(10, 6, 1, 2, INK);
    p.rect(7, 8, 2, 2, INK);
    p.rect(7, 12, 2, 2, '#e985a3');
  },
  'gig-biscuit': p => {
    p.box(2, 4, 12, 8, '#dba75c', '#f8d596', '#a06f2e');
    for (const x of [4, 7, 10]) for (const y of [6, 9]) p.rect(x, y, 1, 1, '#8a5a22');
    p.clear(12, 4, 2, 2);
  },
} satisfies Record<string, Draw>;

const app = {
  /** Zaldi: an orange tile with a Z that is late for something. */
  'gig-app': p => {
    p.rect(1, 1, 14, 14, ORANGE);
    p.rect(1, 1, 14, 2, '#ffae5e');
    p.rect(1, 13, 14, 2, DARK);
    p.rect(5, 4, 7, 2, CREAM);
    for (let i = 0; i < 4; i++) p.rect(9 - i, 6 + i, 2, 1, CREAM);
    p.rect(5, 10, 7, 2, CREAM);
    p.rect(2, 7, 3, 1, '#ffd7a4');
    p.rect(1, 9, 3, 1, '#ffd7a4');
  },
  'gig-ride': p => {
    for (const x of [4, 12]) p.oval(x, 12, 2, 2, INK);
    p.box(2, 7, 8, 4, '#139a99', '#91ede1', '#33605e');
    p.rect(11, 5, 2, 6, '#139a99');
    p.rect(2, 1, 3, 3, '#a87048');
    p.rect(2, 4, 3, 4, '#e985a3');
    p.rect(6, 1, 3, 3, '#c8452e');
    p.rect(6, 4, 3, 4, '#e9c46a');
  },
  'gig-star': p => {
    p.rect(7, 1, 2, 3, '#f0c04a');
    p.rect(1, 5, 14, 3, '#f0c04a');
    p.rect(4, 4, 8, 7, '#f0c04a');
    p.rect(3, 10, 4, 4, '#f0c04a');
    p.rect(9, 10, 4, 4, '#f0c04a');
    p.rect(5, 5, 3, 2, '#fff1b8');
  },
  'gig-jacket': p => {
    p.box(3, 2, 10, 12, ORANGE, '#ffb873', DARK);
    p.rect(1, 3, 2, 8, DARK);
    p.rect(13, 3, 2, 8, DARK);
    p.rect(7, 2, 2, 12, CREAM);
    p.rect(3, 8, 10, 2, '#fff7a8');
    p.rect(6, 1, 4, 2, '#30283a');
  },
} satisfies Record<string, Draw>;

/** Food, keepsakes, ways out of trouble and the Zaldi app itself. */
export const gigIcons = { ...food, ...gifts, ...answers, ...app } satisfies Record<string, Draw>;
