import type { Rect } from '../../map.ts';
import type { Pix } from '../pix.ts';
import { awning, label, title } from '../landmarks/kit.ts';
import { topiary } from './greens.ts';
import { block, column, cornice, doors, FOOT, glass, lantern, type Facade, type Wall } from './facade.ts';

const MARBLE: Wall = { base: '#e8e4dc', light: '#fbf9f3', dark: '#bdb6aa' };
const CHARCOAL: Wall = { base: '#2d2a31', light: '#4a4550', dark: '#1c1a20' };
const SAGE: Wall = { base: '#7f9a80', light: '#a2b99e', dark: '#5b7460' };
const SAND: Wall = { base: '#dcc39a', light: '#f0dcb8', dark: '#b3976c' };
const BRICK: Wall = { base: '#a8563f', light: '#c87558', dark: '#7a3a2c' };
const BRASS = '#e9c46a';

/** Grey threads through the stone, which is how he knows it is real, or expensive. */
function veins(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let i = 0; i < w / 14; i++) {
    const at = x + (i * 37) % w;
    p.line(at, y + (i * 11) % 8, Math.min(x + w - 1, at + 9), y + Math.min(h - 1, 12 + (i * 17) % h), '#cfc9be');
  }
}

/** The long side of something that has never been parked on a street. */
function carInWindow(p: Pix, x: number, y: number, paint: string, light: string): void {
  p.oval(x + 22, y + 3, 24, 3, '#101c22', 0.5);
  p.rect(x, y - 7, 44, 7, paint);
  p.rect(x + 11, y - 12, 21, 5, paint);
  p.rect(x + 13, y - 11, 8, 4, '#9cc6cf');
  p.rect(x + 23, y - 11, 7, 4, '#9cc6cf');
  p.rect(x, y - 7, 44, 1, light);
  p.rect(x + 11, y - 12, 21, 1, light);
  for (const wheel of [x + 9, x + 35]) {
    p.oval(wheel, y, 4, 4, '#15131a');
    p.oval(wheel, y, 2, 2, '#c9ced4');
  }
  p.rect(x + 42, y - 6, 2, 2, '#fff2c0');
}

const MARBLE_PANES: Rect[] = [[14, 134, 44, 48], [88, 134, 44, 48], [14, 98, 28, 18], [50, 98, 44, 18], [102, 98, 30, 18]];
const marble: Facade = {
  panes: MARBLE_PANES, lamps: [[7, 140], [138, 140]],
  draw: p => {
    block(p, 0, 84, 144, MARBLE);
    veins(p, 3, 86, 138, 96);
    cornice(p, 0, 80, 144, MARBLE);
    for (const pane of MARBLE_PANES) glass(p, pane, '#6d675e');
    carInWindow(p, 16, 176, '#b9a78a', '#eadcc2');
    carInWindow(p, 89, 176, '#8f1f2a', '#e0606a');
    for (const x of [2, 60, 78, 136]) column(p, x, 118);
    p.rect(0, 116, 144, 13, '#f4f0e8');
    p.rect(0, 128, 144, 1, '#a59d90');
    title(p, 72, 118, 'REGENT', '#3a3530');
    doors(p, 73, 12, 40, '#8f7a4a');
  },
  lit: p => title(p, 72, 118, 'REGENT', '#ffe9b8'),
};

/** Tailored, and looking away, as if somebody better had come in behind him. */
function mannequin(p: Pix, x: number, foot: number, cloth: string, light: string, gown = false): void {
  p.rect(x + 1, foot - 33, 4, 5, '#e6dfd2');
  p.rect(x + 2, foot - 28, 2, 2, '#cfc6b6');
  p.rect(x - 1, foot - 26, 8, 12, cloth);
  p.rect(x - 1, foot - 26, 2, 12, light);
  if (gown) for (let i = 0; i < 14; i++) p.rect(x - 1 - i * 0.3, foot - 14 + i, 8 + i * 0.6, 1, cloth);
  else for (const dx of [0, 4]) p.rect(x + dx, foot - 14, 2, 14, cloth);
  if (!gown) p.rect(x + 2, foot - 26, 2, 6, '#f6f1e6');
}

const VALERIAN_PANES: Rect[] = [[7, 136, 27, 46], [59, 136, 27, 46], [10, 88, 16, 20], [38, 88, 16, 20], [66, 88, 16, 20]];
const valerian: Facade = {
  panes: VALERIAN_PANES, lamps: [[37, 138], [55, 138]],
  draw: p => {
    block(p, 0, 76, 92, CHARCOAL);
    cornice(p, 0, 72, 92, CHARCOAL);
    for (const pane of VALERIAN_PANES) glass(p, pane, BRASS, ['#3b3340', '#564a58', '#b9a4b4']);
    mannequin(p, 14, 181, '#26304a', '#46557c');
    mannequin(p, 25, 181, '#efe6d2', '#ffffff');
    mannequin(p, 70, 181, '#8f2547', '#cf5a7c', true);
    p.rect(3, 114, 86, 14, '#1b191e');
    p.rect(3, 114, 86, 1, BRASS);
    p.rect(3, 127, 86, 1, BRASS);
    title(p, 46, 116, 'VALERIAN', '#f3dfae');
    for (const [x, w] of [[5, 31], [57, 31]] as const) awning(p, x, 130, w, 5, '#6d2741', '#7f3350');
    doors(p, 46, 14, 42, BRASS);
    for (const x of [37, 55]) lantern(p, x, 138);
  },
  lit: p => title(p, 46, 116, 'VALERIAN', '#ffeab8'),
};

function loaves(p: Pix, x: number, y: number, w: number): void {
  for (let i = 0; i + 7 < w; i += 9) {
    p.oval(x + i + 4, y - 2, 4, 2, '#a8642f');
    p.rect(x + i + 1, y - 4, 5, 1, '#e8b06a');
    p.dot(x + i + 4, y - 3, '#fbe3b4');
  }
  p.rect(x, y, w, 1, '#5a4030');
}

const BAKERY_PANES: Rect[] = [[44, 134, 42, 44], [8, 92, 20, 22], [38, 92, 20, 22], [68, 92, 16, 22]];
const bakery: Facade = {
  panes: BAKERY_PANES, lamps: [[14, 136]],
  draw: p => {
    block(p, 0, 82, 92, SAGE);
    cornice(p, 0, 78, 92, SAGE);
    for (const pane of BAKERY_PANES) glass(p, pane, '#f1ead8', ['#5a4632', '#7a5f42', '#d8c39a']);
    for (const [i, y] of [146, 159, 173].entries()) loaves(p, 45 + i, y, 40 - i * 2);
    p.rect(2, 118, 88, 11, '#f1ead8');
    label(p, 46, 121, 'CRUMB AND DAUGHTER', '#3f5a48');
    awning(p, 40, 129, 50, 7, '#f1ead8', '#c96f4a');
    doors(p, 32, 14, 40, '#f1ead8', '#7a5f42');
    lantern(p, 14, 136);
  },
};

const ARCADE_PANES: Rect[] = [[10, 128, 24, 50], [40, 128, 20, 50], [96, 128, 20, 50], [122, 128, 24, 50], [16, 84, 124, 18]];
const arcade: Facade = {
  panes: ARCADE_PANES, lamps: [[36, 124], [118, 124]],
  draw: p => {
    block(p, 0, 70, 156, SAND, 9);
    cornice(p, 0, 66, 156, SAND);
    for (const pane of ARCADE_PANES) glass(p, pane, '#5a4a3a');
    for (let x = 28; x < 140; x += 14) p.rect(x, 84, 1, 18, '#5a4a3a');
    for (const [x, color] of [[14, '#d9637f'], [44, '#e9c46a'], [100, '#7fb0c0'], [127, '#a78fd0']] as const) {
      p.box(x, 158, 15, 18, '#f4eee0', '#ffffff', '#b5a992');
      p.rect(x + 4, 150, 7, 8, color);
      p.rect(x + 4, 150, 2, 8, '#ffffff', 0.5);
    }
    p.rect(60, 106, 36, 82, '#e8d3ac');
    for (const [i, half] of [4, 8, 11, 13, 14, 15].entries()) p.rect(78 - half, 112 + i, half * 2, 1, '#26414c');
    glass(p, [63, 118, 30, 28], '#5a4a3a');
    doors(p, 78, 26, 40, '#5a4a3a');
    p.rect(8, 106, 140, 13, '#3a2f2a');
    title(p, 78, 108, 'MERIDIAN ARCADE', '#f3dfae');
  },
  lit: p => title(p, 78, 108, 'MERIDIAN ARCADE', '#ffeab8'),
};

const GALLERY_PANES: Rect[] = [[66, 118, 24, 60], [8, 88, 34, 14]];
const gallery: Facade = {
  panes: GALLERY_PANES, lamps: [[36, 130]],
  draw: p => {
    block(p, 0, 80, 98, BRICK, 4);
    p.rect(0, 80, 98, 4, '#e8e2d6');
    p.rect(0, 84, 98, 1, '#7a3a2c');
    for (const pane of GALLERY_PANES) glass(p, pane, '#22201f');
    // Worth more than the building. It is called Untitled, and it took a crane.
    p.box(70, 154, 16, 24, '#efeae0', '#ffffff', '#b5a992');
    for (const [x, y, r] of [[78, 146, 6], [75, 136, 4], [81, 129, 3]] as const) {
      p.oval(x, y, r, r, '#d8402f');
      p.oval(x - 1, y - 2, Math.max(1, r - 3), 1, '#ff9a80');
    }
    p.rect(3, 105, 92, 11, '#22201f');
    label(p, 49, 108, 'GAVEL AND DAUGHTERS', '#efeae0');
    doors(p, 49, 14, 44, '#22201f', '#c9ced4');
    p.box(10, 132, 18, 26, '#efeae0', '#ffffff', '#b5a992');
    label(p, 19, 137, 'SALE', '#a8563f');
    label(p, 19, 145, 'THU', '#22201f');
    label(p, 19, 151, 'SAT', '#22201f');
    topiary(p, 'cone', 60, FOOT);
  },
};

export const shopFronts = { marble, valerian, bakery, arcade, gallery };
