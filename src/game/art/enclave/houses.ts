import type { Rect } from '../../map.ts';
import type { Pix } from '../pix.ts';
import { label, title } from '../landmarks/kit.ts';
import { block, column, cornice, doors, FOOT, glass, lantern, palm, type Facade, type Wall } from './facade.ts';
import { bed, hedge, topiary } from './greens.ts';

const CREAM: Wall = { base: '#efe4cc', light: '#fff8e8', dark: '#c9b896' };
const WHITE: Wall = { base: '#ece9e1', light: '#ffffff', dark: '#bdb9ae' };
const OCHRE: Wall = { base: '#d9ab62', light: '#efcb8c', dark: '#ab7f42' };
const GREY: Wall = { base: '#8d9198', light: '#b2b6bb', dark: '#666a72' };
const TILE = ['#b5603f', '#d4835a', '#8a432c'] as const;

/** A pitched roof in rows of clay tiles. */
function tiles(p: Pix, x: number, y: number, w: number, h: number, lean = 8): void {
  for (let row = 0; row < h; row++) {
    const inset = Math.round(lean * (1 - row / h));
    p.rect(x + inset, y + row, w - inset * 2, 1, TILE[row % 4 === 3 ? 2 : 0]);
    if (row % 4 === 1) for (let i = inset + (row % 8 ? 3 : 0); i < w - inset; i += 6) p.rect(x + i, y + row, 3, 1, TILE[1]);
  }
  p.rect(x, y + h, w, 2, TILE[2]);
}

/** Two posts and a gate, with a brass number. */
function gate(p: Pix, cx: number, number: string, post: Wall, iron = '#26282c'): void {
  for (const x of [cx - 18, cx + 12]) {
    p.rect(x, FOOT - 28, 6, 28, post.base);
    p.rect(x, FOOT - 28, 2, 28, post.light);
    p.box(x - 1, FOOT - 31, 8, 4, post.light, '#ffffff', post.dark);
  }
  for (let x = cx - 12; x < cx + 12; x += 3) p.rect(x, FOOT - 23, 1, 22, iron);
  p.rect(cx - 12, FOOT - 24, 24, 1, iron);
  p.rect(cx - 12, FOOT - 8, 24, 1, iron);
  p.rect(cx + 13, FOOT - 22, number.length * 4 + 1, 7, '#e9c46a');
  p.text(cx + 14, FOOT - 21, number, '#3a2f1a');
}

const ONE_PANES: Rect[] = [[12, 104, 32, 24], [54, 104, 34, 24], [18, 140, 14, 14]];
const one: Facade = {
  panes: ONE_PANES, lamps: [[31, 160], [61, 160]],
  draw: p => {
    block(p, 4, 96, 90, WHITE);
    p.rect(0, 92, 98, 5, '#5a4a3c');
    p.rect(0, 92, 98, 1, '#8a745e');
    for (const pane of ONE_PANES) glass(p, pane, '#4a4038');
    p.rect(4, 132, 90, 4, '#5a4a3c');
    hedge(p, 0, 172, 28, 14);
    hedge(p, 66, 172, 32, 14);
    gate(p, 46, '1', WHITE);
  },
};

const ORCHID_PANES: Rect[] = [[8, 126, 13, 26], [58, 126, 13, 26], [22, 90, 12, 14], [44, 90, 12, 14]];
const BLOOMS = ['#e26aa8', '#ffffff', '#c9a2ea', '#f0c84a', '#f2a4c4'] as const;

/** A hundred orchids, and one chair. */
function glasshouse(p: Pix, x: number): void {
  p.rect(x, 118, 40, 58, '#2f4a40');
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const [left, top] = [x + 3 + i * 4, 130 + row * 15];
    p.rect(left, top, 1, 8, '#6fa85a');
    p.rect(left - 1, top - 1 + i % 2, 3, 2, BLOOMS[(i + row * 2) % BLOOMS.length]);
    p.dot(left, top + i % 2, '#7a2f52');
  }
  p.rect(x, 118, 40, 58, '#cfeae0', 0.2);
  for (let i = 0; i <= 40; i += 8) p.rect(x + i, 112, 1, 64, '#f2f6ee');
  for (const y of [118, 133, 148, 163, 175]) p.rect(x, y, 41, 1, '#f2f6ee');
  for (let i = 0; i < 12; i++) p.rect(x + i, 118 - i, 41 - i * 2, 1, i % 4 ? '#bfe0d6' : '#f2f6ee');
}

const orchids: Facade = {
  panes: ORCHID_PANES, lamps: [[27, 158], [57, 158]],
  draw: p => {
    tiles(p, 0, 74, 80, 12);
    block(p, 6, 86, 68, OCHRE);
    tiles(p, 0, 108, 80, 9, 3);
    p.rect(6, 119, 68, 40, '#8f6a3a', 0.5);
    for (const pane of ORCHID_PANES) glass(p, pane, '#4f7a5a');
    p.rect(35, 122, 13, 36, '#4f7a5a');
    p.rect(37, 124, 9, 14, '#8fb58a');
    for (const x of [4, 24, 54, 72]) column(p, x, 119, 4, 162);
    glasshouse(p, 82);
    bed(p, 0, 174, 24, 10, ['#e26aa8', '#f0c84a', '#ffffff']);
    hedge(p, 62, 176, 62, 10);
    gate(p, 42, '7', OCHRE);
  },
  lit: p => {
    p.rect(82, 112, 41, 64, '#ffd98c', 0.3);
    p.rect(86, 124, 33, 48, '#fff0c0', 0.18);
  },
};

const NINE_PANES: Rect[] = [[10, 98, 40, 20], [62, 98, 40, 20], [10, 130, 26, 24], [82, 130, 20, 24]];
const nine: Facade = {
  panes: NINE_PANES, lamps: [[40, 160], [72, 160]],
  draw: p => {
    // Bowling machine one, bowling machine two, and a net to keep the balls away from everybody else
    for (let x = 14; x < 100; x += 4) p.line(x, 66, x + 4, 88, '#c9d6c6', 0.4);
    for (let y = 66; y < 88; y += 4) p.rect(12, y, 90, 1, '#c9d6c6', 0.4);
    for (const x of [11, 56, 101]) p.rect(x, 62, 2, 28, '#3f7a5a');
    block(p, 2, 88, 108, GREY, 12);
    p.rect(0, 86, 112, 4, '#5a4a3c');
    p.rect(0, 122, 112, 4, '#5a4a3c');
    for (const pane of NINE_PANES) glass(p, pane, '#2c2e33');
    hedge(p, 0, 172, 38, 14);
    hedge(p, 74, 172, 38, 14);
    gate(p, 56, '9', GREY);
  },
};

/** Somebody else's idea of patience. */
const plot = (number: string, w: number): Facade => ({
  panes: [], lamps: [],
  draw: p => {
    p.rect(0, 150, w, 38, '#7f9a52');
    p.specks(0, 150, w, 38, ['#a3b86a', '#6a8445', '#d9c86a'], 140, w);
    p.box(w / 2 - 25, 118, 50, 27, '#fbf5e6', '#ffffff', '#c9b896');
    label(p, w / 2, 121, `PLOT ${number}`, '#2f5f3e');
    label(p, w / 2, 129, 'FOR SALE', '#a8563f');
    label(p, w / 2, 137, 'QUIETLY', '#8a7f6c');
    for (const x of [w / 2 - 16, w / 2 + 14]) p.rect(x, 145, 2, 18, '#8a745e');
    hedge(p, 0, 172, w / 2 - 18, 14);
    hedge(p, w / 2 + 18, 172, w / 2 - 18, 14);
    gate(p, w / 2, number, CREAM);
  },
});

const PALMYRA_PANES: Rect[] = [
  ...[74, 98].flatMap(y => [12, 32, 52, 144, 164, 184].map((x): Rect => [x, y, 11, 16])), ...[80, 100, 120].map((x): Rect => [x, 78, 9, 30]),
  [12, 130, 50, 42], [144, 130, 50, 42],
];
const palmyra: Facade = {
  panes: PALMYRA_PANES, lamps: [[74, 136], [132, 136], [30, 56], [70, 56], [136, 56], [176, 56]],
  draw: p => {
    block(p, 0, 62, 206, CREAM);
    cornice(p, 0, 58, 206, CREAM);
    p.rect(0, 118, 206, 3, CREAM.dark);
    p.rect(0, 118, 206, 1, CREAM.light);
    for (const pane of PALMYRA_PANES) glass(p, pane, '#8a7448');
    for (const [x, y] of PALMYRA_PANES.slice(0, 12)) p.box(x - 2, y + 17, 15, 3, '#f6efdf', '#ffffff', '#b5a992');
    portico(p);
    for (const x of [30, 70, 136, 176]) umbrella(p, x);
    for (const [x, tall] of [[5, 44], [198, 40], [68, 34], [138, 36]] as const) palm(p, x, FOOT, tall);
    for (const x of [22, 184]) topiary(p, 'spiral', x, FOOT);
  },
  lit: p => title(p, 103, 121, 'PALMYRA', '#ffeab8'),
};

function portico(p: Pix): void {
  p.rect(70, 118, 66, 16, '#f6efdf');
  p.rect(68, 116, 70, 3, '#ffffff');
  p.rect(68, 133, 70, 3, CREAM.dark);
  title(p, 103, 121, 'PALMYRA', '#8a6a2a');
  p.rect(76, 136, 54, 52, '#5a4632', 0.5);
  doors(p, 103, 26, 42, '#8a6a2a');
  for (const x of [74, 84, 116, 126]) column(p, x, 136);
  p.rect(88, 184, 30, 4, '#a8343f');
  p.rect(88, 184, 30, 1, '#d9606a');
}

/** The bar on the roof, from below: four umbrellas and a rumour. */
function umbrella(p: Pix, x: number): void {
  p.rect(x, 48, 1, 12, '#8a745e');
  for (let i = 0; i < 6; i++) p.rect(x - 2 - i * 2, 42 + i, 5 + i * 4, 1, i % 2 ? '#e9795a' : '#f6efdf');
}

const CLUB_PANES: Rect[] = [[14, 134, 16, 34], [40, 134, 16, 34], [66, 134, 16, 34], [150, 134, 16, 34], [176, 134, 16, 34], [202, 134, 16, 34], ...[22, 52, 164, 194].map((x): Rect => [x, 96, 14, 10])];
const club: Facade = {
  panes: CLUB_PANES, lamps: [[96, 132], [136, 132], [6, 134], [226, 134]],
  draw: p => {
    tiles(p, 4, 74, 224, 18, 14);
    block(p, 8, 92, 216, WHITE);
    tiles(p, 0, 112, 232, 12, 4);
    p.rect(6, 126, 220, 52, '#4f5f52', 0.45);
    for (const pane of CLUB_PANES) glass(p, pane, '#33584a');
    for (let x = 4; x < 230; x += 26) if (Math.abs(x - 112) > 16) column(p, x, 125, 5);
    for (let x = 0; x < 232; x += 4) if (Math.abs(x - 116) > 22) p.rect(x, 172, 2, 14, '#fbf9f3');
    for (const [x, w] of [[0, 94], [138, 94]]) p.rect(x, 170, w, 2, '#ffffff');
    clockTower(p);
    p.rect(74, 114, 84, 12, '#33584a');
    title(p, 116, 115, 'VERANDAH', '#f3dfae');
    doors(p, 116, 22, 46, '#33584a');
    for (const x of [96, 136]) lantern(p, x, 132);
  },
  lit: p => title(p, 116, 115, 'VERANDAH', '#ffeab8'),
};

function clockTower(p: Pix): void {
  p.rect(104, 52, 24, 44, WHITE.base);
  p.rect(104, 52, 2, 44, '#ffffff');
  p.rect(125, 52, 3, 44, WHITE.dark);
  for (let i = 0; i < 12; i++) p.rect(103 + i, 51 - i, 26 - i * 2, 1, i % 3 ? '#4f7f68' : '#7fae92');
  p.oval(116, 66, 8, 8, '#33584a');
  p.oval(116, 66, 6, 6, '#fffaf0');
  // It stopped at four, and nobody has seen a reason to disagree
  p.line(116, 66, 119, 68, '#2a2622');
  p.line(116, 66, 116, 61, '#2a2622');
  p.rect(116, 32, 1, 8, '#8a745e');
}

export const houseFronts = { one, orchids, nine, plot1: plot('4', 58), plot2: plot('8', 60), plot3: plot('10', 64), palmyra, club };
