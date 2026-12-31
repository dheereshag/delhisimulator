import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

/** A steel jug or pan seen from the side. */
const steel = (p: Pix, x: number, y: number, w: number, h: number): void => {
  p.rect(x, y, w, h, '#a9b3ba');
  p.rect(x + 1, y, 2, h, '#e4eaee');
  p.rect(x + w - 2, y, 2, h, '#69757f');
};

/** Little pictures for the stall: supplies, gear, helpers and places. */
export const stallIcons = {
  'stall-cart': (p) => {
    p.rect(1, 1, 14, 4, '#c43c33');
    for (const x of [4, 10]) p.rect(x, 1, 3, 4, '#f6e8cc');
    p.rect(2, 5, 1, 4, '#9a6a44');
    p.rect(13, 5, 1, 4, '#9a6a44');
    p.rect(1, 8, 14, 5, '#2f7d88');
    p.rect(1, 8, 14, 1, '#ecc48e');
    for (const x of [4, 11]) p.oval(x, 13, 1, 1, '#5a5058');
  },
  'stall-milk': (p) => {
    steel(p, 4, 5, 8, 9);
    p.rect(6, 2, 4, 3, '#a9b3ba');
    p.rect(5, 1, 6, 1, '#69757f');
    p.rect(5, 5, 6, 2, '#ffffff');
  },
  'stall-tea': (p) => {
    p.box(3, 3, 10, 11, '#4f7a4a', '#96be80', '#2c4a2e');
    p.rect(4, 1, 8, 2, '#2c4a2e');
    p.oval(8, 9, 2, 3, '#f0c04a');
    p.line(8, 7, 8, 12, '#4f7a4a');
  },
  'stall-ginger': (p) => {
    p.oval(6, 9, 4, 3, '#d8a860');
    p.oval(10, 5, 2, 2, '#e0b878');
    p.oval(12, 10, 2, 1, '#d8a860');
    p.rect(3, 8, 4, 1, '#f4dcaa');
    p.line(6, 12, 9, 8, '#a87a3a');
  },
  'stall-stove': (p) => {
    p.rect(1, 11, 14, 4, '#3f3a45');
    for (const x of [4, 7, 10]) p.rect(x, 8, 2, 3, '#5f9fe8');
    steel(p, 2, 3, 11, 5);
    p.rect(3, 3, 9, 1, '#c4833f');
    p.rect(13, 4, 3, 1, '#3a2a26');
  },
  'stall-bench': (p) => {
    p.rect(1, 6, 14, 3, '#b57a4a');
    p.rect(1, 6, 14, 1, '#dca878');
    for (const x of [2, 12]) p.rect(x, 9, 2, 5, '#8a5a36');
  },
  'stall-board': (p) => {
    p.rect(3, 1, 10, 12, '#8d6244');
    p.rect(4, 2, 8, 9, '#2c3a36');
    for (const [y, w] of [[4, 6], [6, 4], [8, 6]]) p.rect(5, y, w, 1, '#e8f0e4');
    for (const x of [3, 11]) p.rect(x, 13, 2, 2, '#6d4830');
  },
  'stall-sign': (p) => {
    p.rect(1, 4, 14, 8, '#f0c04a');
    p.rect(2, 5, 12, 6, '#c43c33');
    p.text(3, 6, 'TEA', '#fff3d1');
  },
  'stall-awning': (p) => {
    for (let i = 0; i < 7; i++) p.rect(1 + i * 2, 3, 2, 7 + i % 2, i % 2 ? '#f6e8cc' : '#c43c33');
    p.rect(1, 3, 14, 1, '#ffffff', 0.4);
    for (const x of [2, 13]) p.rect(x, 11, 1, 4, '#9a6a44');
  },
  'stall-lights': (p) => {
    p.line(0, 3, 8, 7, '#6a5f68');
    p.line(8, 7, 15, 3, '#6a5f68');
    for (const [x, y, color] of [[2, 5, '#f0c04a'], [6, 8, '#e87468'], [10, 8, '#7fc8b0'], [13, 5, '#f0c04a']] as const) p.oval(x, y, 1, 1, color);
  },
  'stall-icebox': (p) => {
    p.box(2, 6, 12, 8, '#e8f0f2', '#ffffff', '#b4c4ca');
    p.rect(2, 6, 12, 2, '#4f8bc9');
    for (const x of [5, 9]) p.oval(x + 1, 4, 1, 1, '#f0d84a');
  },
  'stall-samosa': (p) => {
    p.box(1, 2, 14, 12, '#ffe9b8', '#fff6dc', '#d9b070');
    p.rect(1, 2, 14, 1, '#8d5a34');
    for (const y of [8, 13]) {
      p.rect(1, y, 14, 1, '#8d5a34');
      for (const x of [3, 9]) {
        p.rect(x, y - 2, 4, 2, '#d99a45');
        p.rect(x + 1, y - 4, 2, 2, '#f3c87a');
      }
    }
  },
  'stall-speaker': (p) => {
    p.box(3, 1, 10, 14, '#33303a', '#5a5560', '#17131a');
    p.oval(7, 10, 3, 3, '#8d959c');
    p.oval(7, 10, 1, 1, '#33303a');
    p.oval(7, 4, 1, 1, '#8d959c');
  },
  'stall-move': (p) => {
    p.oval(5, 11, 3, 3, '#5a5058');
    p.oval(5, 11, 1, 1, '#f0c04a');
    p.rect(1, 5, 9, 4, '#2f7d88');
    for (let i = 0; i < 4; i++) p.rect(11 + i, 4 + i, 1, 7 - i * 2, '#49b484');
  },
  'stall-price': (p) => {
    p.rect(2, 4, 11, 8, '#f6e8cc');
    for (let i = 0; i < 4; i++) p.rect(12 + i / 2, 5 + i, 2, 1, '#f6e8cc');
    p.oval(4, 8, 1, 1, '#8d6244');
    p.text(7, 6, '1', '#c43c33');
    p.text(9, 6, '5', '#c43c33');
  },
} satisfies Record<string, Draw>;
