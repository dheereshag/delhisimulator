import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

const ear = (p: Pix, x: number, y: number, color: string): void => {
  p.line(x, y, x, 14, '#8a9a3e');
  for (let i = 0; i < 4; i++) { p.dot(x - 1, y + i * 2, color); p.dot(x + 1, y + i * 2 + 1, color); p.dot(x, y + i * 2, '#fff0b0'); }
};
const seedling = (flower: string, light: string): Draw => p => {
  p.rect(2, 12, 12, 3, '#6b4d33');
  p.line(8, 12, 8, 5, '#4f8a4e');
  p.rect(4, 8, 4, 2, '#6fae5e');
  p.rect(9, 7, 4, 2, '#6fae5e');
  p.oval(8, 4, 3, 2, flower);
  p.rect(6, 3, 2, 1, light);
};
const door = (paint: string): Draw => p => {
  p.rect(3, 2, 10, 13, '#7a5232');
  p.rect(4, 3, 8, 12, paint);
  p.rect(7, 3, 1, 12, '#1d1719', 0.4);
  p.dot(9, 9, '#ffd24a');
};

export const farmIcons = {
  farm: p => {
    p.oval(12, 4, 3, 3, '#ffd24a');
    p.rect(1, 9, 14, 6, '#7f9a4c');
    for (const y of [10, 12, 14]) p.rect(1, y, 14, 1, '#6b4d33');
    p.rect(2, 5, 6, 5, '#f3e6c8');
    p.rect(1, 4, 8, 2, '#c4502e');
    p.rect(4, 7, 2, 3, '#2f6f9a');
  },
  buckets: p => {
    p.rect(1, 3, 14, 1, '#d9ae78'); p.rect(1, 4, 14, 1, '#8a5a34');
    for (const x of [1, 10]) { p.rect(x + 2, 5, 1, 4, '#e6cf9c'); p.rect(x, 9, 5, 5, '#8f9ca4'); p.rect(x, 9, 1, 5, '#dfe9ee'); p.rect(x, 9, 5, 1, '#7fc4d8'); }
  },
  mustard: seedling('#f0c03a', '#fff0a0'),
  wheat: p => [4, 8, 12].forEach((x, i) => ear(p, x, i === 1 ? 2 : 4, '#d9a441')),
  carrots: p => {
    p.rect(6, 1, 1, 5, '#4f8a4e'); p.rect(8, 0, 1, 6, '#6fae5e'); p.rect(10, 1, 1, 5, '#4f8a4e');
    for (let i = 0; i < 9; i++) p.rect(5 + Math.floor(i / 2.4), 6 + i, Math.max(1, 7 - Math.floor(i / 1.3)), 1, i % 3 ? '#d8452f' : '#f0785a');
  },
  okra: p => {
    p.line(3, 13, 11, 5, '#4f8a4e'); p.line(4, 13, 12, 5, '#6fae5e'); p.line(5, 13, 13, 5, '#4f8a4e');
    p.rect(11, 2, 3, 3, '#8a9a3e'); p.line(6, 11, 11, 6, '#b8dc8a');
  },
  marigold: seedling('#f08a2a', '#ffd08a'),
  rice: p => {
    p.rect(1, 12, 14, 3, '#7fb0b8'); p.rect(3, 13, 4, 1, '#d8eef0');
    for (const [x, lean] of [[5, -3], [8, 0], [11, 3]] as const) { p.line(x, 12, x + lean, 3, '#6d9a48'); for (let i = 0; i < 3; i++) p.oval(x + lean + (i % 2 ? 1 : -1), 3 + i * 2, 1, 1, '#f0d27c'); }
  },
  potatoes: p => {
    p.oval(6, 10, 5, 4, '#b98a4e'); p.oval(5, 9, 3, 2, '#dcb176'); p.oval(11, 12, 3, 2, '#a5763e'); p.dot(8, 11, '#7a5530'); p.dot(4, 11, '#7a5530'); p.dot(7, 8, '#7a5530');
    p.oval(11, 5, 3, 3, '#c99a5c'); p.rect(10, 3, 2, 1, '#ecc48a');
  },
  tomatoes: p => {
    p.oval(6, 10, 5, 4, '#d8382c'); p.rect(3, 7, 3, 2, '#ff9a86'); p.oval(12, 6, 3, 3, '#c42c24'); p.rect(11, 4, 1, 1, '#ff9a86');
    p.rect(4, 5, 5, 1, '#4f8a4e'); p.rect(6, 3, 1, 3, '#4f8a4e'); p.rect(11, 2, 3, 1, '#4f8a4e');
  },
  sugarcane: p => {
    for (const [x, c] of [[4, '#8fae4a'], [8, '#b9c96a'], [11, '#8fae4a']] as const) { p.rect(x, 4, 2, 11, c); for (let y = 6; y < 15; y += 3) p.rect(x, y, 2, 1, '#6d7a34'); p.line(x + 1, 4, x - 3, 1, '#5d9142'); p.line(x + 1, 4, x + 4, 0, '#6fae5e'); }
  },
  cotton: p => {
    p.line(8, 15, 8, 8, '#7d5a34'); p.rect(4, 11, 4, 1, '#5d9142'); p.rect(9, 12, 4, 1, '#5d9142');
    for (const [x, y, r] of [[5, 6, 3], [11, 6, 3], [8, 4, 3]] as const) p.oval(x, y, r, r, '#e4e2da'); p.rect(6, 2, 3, 2, '#ffffff'); p.rect(4, 5, 2, 1, '#ffffff'); p.rect(6, 9, 5, 1, '#8a5a34');
  },
  'farm-canal': p => { p.rect(0, 3, 16, 12, '#8d6846'); p.rect(5, 3, 6, 12, '#5fa0b4'); p.rect(6, 5, 2, 3, '#d8eef0'); p.rect(8, 10, 2, 3, '#d8eef0'); p.line(12, 1, 12, 9, '#d9ae78'); p.rect(11, 9, 3, 4, '#c4ccd2'); },
  'farm-diesel': p => { p.rect(2, 6, 9, 7, '#3f7f58'); p.rect(2, 6, 9, 1, '#74b288'); p.oval(12, 10, 3, 3, '#3a3d48'); p.oval(12, 10, 1, 1, '#c4ccd2'); p.rect(3, 2, 2, 4, '#5b5653'); p.oval(5, 1, 1, 1, '#a9a49a'); p.rect(6, 4, 4, 2, '#d9a441'); p.rect(1, 13, 14, 2, '#b9ae95'); },
  'farm-electric': p => { p.rect(1, 6, 9, 7, '#2f6fa8'); p.rect(1, 6, 9, 1, '#7fb4e0'); for (const x of [3, 5, 7]) p.rect(x, 8, 1, 4, '#1f4a74'); p.rect(11, 2, 3, 11, '#7fa8b8'); p.rect(11, 2, 1, 11, '#c4e0ea'); p.rect(1, 13, 14, 2, '#b9ae95'); p.line(5, 0, 3, 3, '#ffd24a'); p.line(3, 3, 6, 3, '#ffd24a'); p.line(6, 3, 4, 5, '#ffd24a'); },
  'farm-sprinkler': p => { p.rect(7, 7, 2, 8, '#8d959c'); p.rect(5, 5, 6, 2, '#d9a441'); for (const [x, y] of [[3, 4], [1, 6], [0, 9], [12, 4], [14, 6], [15, 9], [5, 2], [10, 2]] as const) p.rect(x, y, 1, 2, '#7fc4d8'); },
  'farm-drip': p => { p.rect(0, 4, 16, 2, '#2c2a33'); p.rect(0, 4, 16, 1, '#5b5866'); for (const x of [3, 8, 13]) { p.rect(x, 6, 1, 2, '#5b5866'); p.oval(x, 10, 1, 1, '#5fa0c4'); p.dot(x, 8, '#7fc4d8'); } p.rect(0, 13, 16, 2, '#6b4d33'); },
  'farm-timer': p => { p.rect(2, 1, 12, 13, '#e8e4d6'); p.rect(2, 1, 12, 1, '#ffffff'); p.oval(8, 7, 4, 4, '#33404a'); p.line(8, 7, 10, 4, '#fff3b0'); p.rect(3, 12, 2, 1, '#6de07a'); },
  'farm-stabiliser': p => { p.rect(1, 4, 14, 10, '#6d7a80'); p.rect(1, 4, 14, 1, '#a9b8be'); p.rect(3, 6, 6, 4, '#f4f6ee'); p.line(6, 9, 7, 7, '#c43c33'); p.rect(11, 7, 2, 2, '#6de07a'); p.rect(3, 14, 2, 1, '#2c2a33'); p.rect(11, 14, 2, 1, '#2c2a33'); },
  'farm-meter': p => { p.rect(3, 1, 10, 13, '#8fa0a8'); p.rect(3, 1, 10, 1, '#c4d2d8'); p.rect(4, 4, 8, 4, '#f4f6ee'); for (const x of [5, 7, 9]) p.rect(x, 5, 1, 2, '#1d1719'); p.rect(5, 10, 2, 2, '#c43c33'); },
  'farm-hook': p => { p.rect(0, 2, 16, 1, '#54474a'); p.line(7, 2, 7, 6, '#2c2a33'); p.line(7, 2, 10, 1, '#2c2a33'); p.line(7, 6, 11, 14, '#2c2a33'); for (const [x, y] of [[5, 0], [4, 4], [9, 4], [7, 0]] as const) p.dot(x, y, '#ffd24a'); },
  'farm-spade': p => { p.line(12, 1, 7, 9, '#8a5a34'); p.line(13, 1, 8, 9, '#d9ae78'); p.oval(5, 12, 3, 3, '#a9b3ba'); p.rect(4, 10, 3, 2, '#dfe9ee'); },
  'farm-jeep': p => { p.rect(1, 6, 14, 6, '#e4e2d6'); p.rect(3, 3, 7, 3, '#33404a'); p.rect(2, 2, 9, 1, '#f8f6ec'); p.rect(1, 8, 14, 1, '#2f6f4a'); p.oval(4, 12, 2, 2, '#26242a'); p.oval(12, 12, 2, 2, '#26242a'); },
  sickle: p => {
    for (const [x, y] of [[4, 4], [5, 3], [6, 2], [7, 2], [8, 2], [9, 3], [10, 4], [11, 5], [11, 6], [11, 7], [10, 8]] as const) p.rect(x, y, 2, 2, '#cfd8dc');
    p.line(9, 9, 5, 14, '#8a5a34'); p.line(10, 9, 6, 14, '#6d4526');
  },
  machine: p => {
    p.rect(2, 5, 9, 6, '#c4502e'); p.rect(3, 2, 5, 4, '#9fc4cf'); p.oval(4, 12, 3, 3, '#26242a'); p.oval(4, 12, 1, 1, '#cfd8dc');
    p.oval(11, 12, 2, 2, '#26242a'); p.rect(12, 8, 3, 3, '#f0c03a');
  },
  birds: p => {
    p.oval(8, 8, 4, 3, '#2c2a33'); p.rect(11, 5, 3, 3, '#2c2a33'); p.dot(13, 6, '#ffffff'); p.rect(14, 7, 2, 1, '#f0a83a');
    p.line(4, 8, 1, 11, '#2c2a33'); p.rect(5, 6, 5, 1, '#5b5866'); p.rect(7, 11, 1, 3, '#f0a83a'); p.rect(9, 11, 1, 3, '#f0a83a');
  },
  scarecrow: p => {
    p.rect(7, 5, 2, 10, '#8a5a34'); p.rect(1, 6, 14, 2, '#8a5a34'); p.rect(4, 6, 8, 5, '#5f8ab0'); p.oval(8, 4, 2, 2, '#e8d2b0');
    p.rect(4, 2, 8, 1, '#c79b4a'); p.rect(6, 0, 4, 2, '#d9b56a');
  },
  sacks: p => {
    p.oval(6, 11, 5, 4, '#b9955c'); p.rect(5, 5, 3, 3, '#a07c48'); p.rect(4, 9, 2, 3, '#dcc08a');
    p.oval(12, 12, 3, 3, '#a07c48'); p.rect(11, 8, 2, 2, '#8a6a3a');
  },
  tractor: p => {
    p.rect(6, 6, 9, 5, '#c4502e'); p.rect(2, 3, 5, 7, '#a8402a'); p.rect(12, 2, 1, 4, '#54474a'); p.oval(5, 11, 4, 4, '#26242a'); p.oval(5, 11, 2, 2, '#f0c03a');
    p.oval(13, 12, 2, 2, '#26242a'); p.rect(7, 6, 7, 1, '#ec8a68');
  },
  buffalo: p => {
    p.oval(8, 9, 5, 5, '#54474a'); p.rect(5, 11, 6, 4, '#8a7674'); p.line(3, 5, 1, 2, '#cbbf9e'); p.line(13, 5, 15, 2, '#cbbf9e');
    p.dot(5, 8, '#ffffff'); p.dot(10, 8, '#ffffff'); p.dot(6, 13, '#2c2427'); p.dot(9, 13, '#2c2427');
  },
  hen: p => {
    p.oval(7, 9, 5, 4, '#e8e2d0'); p.rect(10, 3, 3, 5, '#e8e2d0'); p.rect(10, 1, 3, 2, '#d8432f'); p.rect(13, 5, 2, 1, '#f0a83a'); p.dot(12, 4, '#1d1719');
    p.rect(6, 13, 1, 2, '#f0a83a'); p.rect(9, 13, 1, 2, '#f0a83a'); p.rect(4, 8, 5, 2, '#c9c0a8');
  },
  camera: p => {
    p.rect(1, 4, 14, 10, '#3a3a44'); p.rect(5, 2, 6, 3, '#3a3a44'); p.oval(8, 9, 4, 4, '#cfd8dc'); p.oval(8, 9, 2, 2, '#26549a'); p.rect(12, 5, 2, 2, '#ffd24a');
  },
  petition: p => {
    p.rect(3, 1, 10, 14, '#fff6e2'); for (const y of [3, 5, 7]) p.rect(5, y, 6, 1, '#8b8794'); p.line(5, 12, 8, 10, '#26549a'); p.line(8, 10, 10, 12, '#26549a'); p.rect(4, 13, 8, 1, '#c4502e');
  },
  brick: p => {
    for (const [x, y, w] of [[1, 3, 8], [10, 3, 5], [1, 7, 4], [6, 7, 8], [1, 11, 8], [10, 11, 5]] as const) { p.rect(x, y, w, 3, '#b0512f'); p.rect(x, y, w, 1, '#dc8058'); }
  },
  sapling: p => {
    p.rect(3, 12, 10, 3, '#6b4d33'); p.rect(7, 6, 1, 7, '#8a5a34'); p.oval(5, 5, 3, 2, '#6fae5e'); p.oval(10, 4, 3, 3, '#4f8a4e'); p.rect(9, 2, 2, 1, '#b8dc8a');
  },
  stone: p => { p.rect(5, 3, 6, 11, '#a9a294'); p.rect(5, 3, 2, 11, '#d0cabb'); p.rect(3, 13, 10, 2, '#6b4d33'); p.rect(7, 6, 3, 1, '#5b5548'); p.rect(7, 8, 3, 1, '#5b5548'); },
  bus: p => { p.rect(1, 3, 14, 9, '#3f8f8a'); p.rect(2, 5, 12, 3, '#cfeef0'); p.rect(1, 9, 14, 1, '#fff6e2'); p.oval(4, 13, 2, 2, '#26242a'); p.oval(12, 13, 2, 2, '#26242a'); },
  cot: p => { p.rect(1, 7, 14, 2, '#8a5a34'); p.rect(2, 5, 12, 2, '#5f8ab0'); p.rect(2, 4, 4, 2, '#fff6e2'); for (const x of [2, 12]) p.rect(x, 9, 2, 5, '#6d4526'); },
  bulbs: p => { p.line(0, 2, 8, 6, '#54474a'); p.line(8, 6, 15, 2, '#54474a'); for (const [x, y, c] of [[2, 4, '#ffd24a'], [6, 6, '#f27a5a'], [10, 6, '#8fe0a0'], [14, 4, '#ffd24a']] as const) { p.oval(x, y + 2, 1, 2, c); } p.rect(3, 12, 10, 2, '#a5522f'); },
  tarpaulin: p => { p.rect(1, 5, 14, 8, '#2f7fc4'); p.rect(1, 5, 14, 1, '#8ac4f0'); p.line(5, 6, 4, 12, '#22609a'); p.line(10, 6, 11, 12, '#22609a'); p.rect(0, 13, 2, 2, '#c79b4a'); p.rect(14, 13, 2, 2, '#c79b4a'); },
  doorBlue: door('#2f6f9a'), doorGreen: door('#3f8a5a'), doorRed: door('#b83a2e'), doorWood: door('#a5733f'),
} satisfies Record<string, Draw>;
