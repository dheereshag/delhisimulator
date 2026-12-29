import { drawScooter } from './people.ts';
import type { Pix, SpriteSet } from './pix.ts';

export const CAR_PAINT = ['#e9e5da', '#c44d44', '#6195aa', '#dfac44'];

function leaves(p: Pix, cx: number, cy: number, r: number): void {
  p.oval(cx, cy, r, r - 3, '#244938');
  p.oval(cx, cy - 2, r - 1, r - 5, '#45783e');
  for (let i = -6; i <= 6; i += 4) {
    p.oval(cx + i, cy - 2 + i % 3, 4, 3, '#35663e');
    p.oval(cx + i, cy - 4 + i % 3, 3, 2, '#77a74b');
    p.rect(cx + i - 1, cy - 6 + i % 3, 2, 1, '#b9c963');
  }
  p.oval(cx - 3, cy - 3, r - 5, r - 7, '#578a4a');
  p.specks(cx - r + 4, cy - r + 6, r * 2 - 8, r * 2 - 14, ['#79a95c', '#2f5532'], r * 4, r);
}

const LITTER: Array<(p: Pix) => void> = [
  (p) => { p.rect(0, 1, 3, 2, '#9fd0d8'); p.dot(3, 1, '#3f7fb0'); },
  (p) => { p.rect(0, 0, 3, 3, '#d2453a'); p.dot(1, 1, '#f0c04a'); },
  (p) => { p.rect(1, 0, 2, 3, '#b5673f'); p.rect(1, 0, 2, 1, '#6f3a20'); },
  (p) => { p.rect(0, 1, 4, 2, '#e8e2d0'); p.dot(2, 2, '#a59d8a'); },
  (p) => { p.rect(0, 1, 4, 2, '#3a3d46'); p.dot(1, 0, '#6b707d'); },
  (p) => { p.rect(0, 1, 2, 1, '#d8a13f'); p.rect(2, 2, 2, 1, '#5f8a45'); },
];

export const street: SpriteSet = {
  scooter: { w: 26, h: 17, outline: true, draw: (p) => drawScooter(p, 1, 1) },
  'tea-stall': {
    w: 34, h: 33, outline: true,
    draw: (p) => {
      // Blue tarpaulin on bamboo over a wheeled wooden cart
      p.rect(2, 7, 1, 25, '#a0784f');
      p.rect(31, 7, 1, 25, '#a0784f');
      p.rect(1, 1, 32, 6, '#2f6fa8');
      p.rect(1, 1, 32, 1, '#6fa8d8');
      for (let x = 1; x < 33; x++) p.dot(x, 7 + (x % 5 ? 0 : 1), '#23557f');
      ['#d2453a', '#f0c04a', '#3f8f5a', '#d2453a'].forEach((c, i) => p.rect(22 + i * 2, 8, 1, 5, c));
      p.box(2, 20, 30, 9, '#8d6244', '#c99a6b', '#553525');
      p.rect(4, 22, 26, 6, '#a03c30');
      p.text(11, 22, 'TEA', '#fff1cf');
      // Stove, kettle, glasses and biscuit jars
      p.rect(4, 18, 7, 2, '#53595c');
      p.dot(6, 17, '#f0962e');
      p.dot(8, 17, '#f0962e');
      p.rect(5, 13, 5, 4, '#b9bfc6');
      p.rect(6, 12, 3, 1, '#8d959c');
      p.dot(10, 14, '#8d959c');
      for (const x of [13, 16, 19]) p.rect(x, 17, 2, 3, '#c98d4a');
      for (const x of [22, 27]) {
        p.rect(x, 15, 4, 5, '#d7e6e4');
        p.rect(x + 1, 16, 2, 4, '#d99a45');
        p.rect(x, 14, 4, 1, '#d2453a');
      }
      for (const x of [8, 26]) p.oval(x, 30, 1, 1, '#231f20');
    },
  },
  'petrol-canopy': {
    w: 170, h: 74,
    draw: (p) => {
      for (const x of [16, 148]) {
        p.rect(x, 20, 6, 54, '#d5dadb');
        p.rect(x + 4, 20, 2, 54, '#9aa3a6');
        p.rect(x, 66, 6, 8, '#d8a13f');
      }
      p.box(0, 2, 170, 20, '#e9ecec', '#ffffff', '#9aa3a6');
      p.rect(0, 9, 170, 6, '#c43c33');
      p.rect(0, 15, 170, 2, '#2c3354');
      p.rect(66, 5, 38, 11, '#c43c33');
      p.text(73, 8, 'PETROL', '#ffffff');
      for (const x of [40, 80, 120]) p.rect(x, 22, 12, 1, '#fff6cf');
    },
  },
  'petrol-pump': {
    w: 14, h: 23, outline: true,
    draw: (p) => {
      p.box(1, 1, 10, 19, '#c43c33', '#e87468', '#8a2620');
      p.rect(2, 3, 8, 4, '#1f2f28');
      p.rect(3, 4, 5, 1, '#7ee08d');
      p.rect(2, 9, 8, 7, '#e9ecec');
      p.rect(11, 6, 1, 9, '#231f20');
      p.rect(11, 5, 2, 2, '#53595c');
      p.rect(1, 20, 11, 2, '#8d8573');
    },
  },
  auto: {
    w: 37, h: 25, frames: 2, outline: true,
    draw: (p, f) => {
      for (const x of [8, 29]) {
        p.oval(x, 21, 3, 3, '#231f20');
        p.oval(x, 21, 1, 1, '#8d9196');
        p.dot(x + (f ? 1 : -1), 21, '#4a4d52');
      }
      p.rect(2, 12, 31, 8, '#3f7a4a');
      p.rect(2, 12, 31, 1, '#68a572');
      p.rect(2, 18, 31, 2, '#2b5634');
      p.rect(3, 1, 26, 4, '#e0b13a');
      p.rect(4, 1, 23, 1, '#f3d47a');
      p.rect(2, 4, 2, 8, '#e0b13a');
      p.rect(12, 5, 2, 7, '#e0b13a');
      p.rect(4, 5, 8, 7, '#2c2a2c');
      p.rect(14, 5, 13, 7, '#4a4444');
      p.line(28, 4, 32, 12, '#2c2a2c');
      p.line(27, 4, 31, 12, '#9fc4cc');
      // The driver
      p.rect(19, 5, 6, 4, '#96623e');
      p.rect(19, 4, 6, 2, '#211b1a');
      p.rect(18, 9, 8, 4, '#a89a6a');
      p.dot(23, 7, '#301c18');
      p.rect(2, 3, 26, 1, '#f9c641');
      p.rect(4, 14, 27, 1, '#9ac64a');
      p.rect(6, 15, 14, 3, '#286049');
      p.rect(23, 15, 6, 2, '#f2bd37');
      p.rect(3, 19, 29, 1, '#193944');
      p.rect(3, 2, 24, 1, '#ffcc41');
      p.rect(2, 6, 1, 5, '#ffe580');
      p.rect(5, 7, 1, 5, '#735139');
      p.rect(6, 8, 5, 1, '#503835');
      p.rect(4, 16, 3, 2, '#f8ca42');
      p.rect(14, 16, 5, 1, '#8ac996');
      p.rect(28, 12, 4, 1, '#a0dba4');
      p.rect(33, 13, 2, 3, '#fff6b9');
      p.rect(1, 14, 1, 3, '#d2453a');
    },
  },
  car: {
    w: 52, h: 22, frames: CAR_PAINT.length, outline: true,
    draw: (p, frame) => {
      const paint = CAR_PAINT[frame];
      p.rect(2, 9, 48, 8, paint);
      p.rect(2, 9, 48, 1, '#ffffff');
      p.rect(2, 15, 48, 2, '#9aa1a7');
      p.rect(7, 2, 29, 7, paint);
      p.rect(8, 1, 26, 1, '#ffffff');
      p.rect(9, 3, 12, 6, '#2f3d48');
      p.rect(23, 3, 11, 6, '#2f3d48');
      p.line(11, 8, 15, 3, '#6f8a98');
      p.line(36, 3, 41, 9, '#9aa1a7');
      p.rect(22, 10, 1, 6, '#9aa1a7');
      p.rect(18, 11, 3, 1, '#6d747b');
      p.rect(48, 11, 2, 3, '#f3dd9a');
      p.rect(2, 11, 2, 3, '#d2453a');
      p.line(24, 8, 28, 3, '#86a8b6');
      p.line(26, 8, 30, 3, '#5b7783');
      p.rect(3, 14, 46, 1, '#263a51', 0.64);
      p.rect(3, 12, 45, 1, '#ffffff', 0.23);
      p.rect(30, 5, 3, 3, '#b47750');
      p.rect(29, 4, 4, 2, '#221f29');
      p.rect(3, 10, 1, 2, '#ffbd6a');
      p.rect(3, 16, 6, 1, '#303343');
      p.rect(43, 16, 7, 1, '#303343');
      p.line(35, 3, 40, 8, '#b9e8ea');
      p.rect(5, 8, 4, 1, '#273344');
      p.rect(7, 3, 1, 5, '#ffe3bf', 0.5);
      p.rect(24, 11, 3, 1, '#64747c');
      p.rect(33, 8, 3, 2, '#293944');
      p.rect(46, 11, 3, 1, '#fff8b2');
      for (const x of [11, 40]) {
        p.oval(x, 17, 3, 3, '#231f20');
        p.oval(x, 17, 2, 2, '#5d697b');
        p.oval(x, 17, 1, 1, '#b3bcca');
        p.dot(x, 17, '#344057');
        p.dot(x - 1, 16, '#ffffff');
      }
    },
  },
  'veg-cart': {
    w: 28, h: 20, outline: true,
    draw: (p) => {
      p.box(1, 9, 26, 4, '#8d6244', '#b98a62', '#553525');
      ['#c0392e', '#e07a2e', '#5f8f45', '#e0c04a', '#6d3f6a'].forEach((c, i) => {
        const x = 2 + i * 5;
        p.rect(x, 7, 4, 2, c);
        p.rect(x + 1, 5, 2, 2, c);
        p.dot(x + 1, 5, '#fff1cf', 0.6);
      });
      for (const x of [6, 21]) {
        p.oval(x, 15, 3, 3, '#231f20');
        p.oval(x, 15, 1, 1, '#a0714f');
      }
    },
  },
  tree: {
    w: 46, h: 62, outline: true,
    draw: (p) => {
      p.rect(20, 34, 6, 26, '#6b4a34');
      p.rect(20, 34, 2, 26, '#8d6244');
      p.rect(18, 57, 10, 3, '#55392a');
      p.rect(20, 50, 6, 5, '#e8e2d0');
      leaves(p, 13, 26, 11);
      leaves(p, 32, 26, 12);
      leaves(p, 23, 16, 15);
    },
  },
  bush: { w: 26, h: 18, outline: true, draw: (p) => leaves(p, 13, 10, 11) },
  bench: {
    w: 22, h: 12, outline: true,
    draw: (p) => {
      p.box(1, 1, 20, 3, '#8d6244', '#b98a62', '#553525');
      p.box(1, 6, 20, 2, '#8d6244', '#b98a62', '#553525');
      for (const x of [3, 18]) p.rect(x, 4, 1, 7, '#3a3d42');
    },
  },
  'street-light': {
    w: 24, h: 74, outline: true,
    draw: (p) => {
      p.rect(4, 6, 2, 67, '#5a6166');
      p.rect(3, 62, 4, 11, '#44494d');
      p.rect(5, 4, 14, 2, '#5a6166');
      p.rect(14, 6, 7, 2, '#ffe9a8');
    },
  },
  'power-pole': {
    w: 26, h: 96, outline: true,
    draw: (p) => {
      p.rect(12, 2, 3, 93, '#8a8377');
      p.rect(14, 2, 1, 93, '#665f55');
      p.rect(2, 8, 22, 2, '#5f4a3a');
      for (const x of [3, 9, 17, 22]) p.rect(x, 5, 1, 3, '#d8d2c0');
      p.box(7, 34, 12, 15, '#7d8488', '#a8afb2', '#53595c');
      p.box(9, 36, 8, 6, '#414551', '#323541', '#b2b2a7');
      p.rect(10, 37, 6, 4, '#edb640');
      p.line(13, 37, 11, 39, '#432436');
      p.line(13, 39, 12, 40, '#432436');
      for (const y of [44, 46]) p.rect(9, y, 7, 1, '#434857');
      for (const y of [58, 73]) {
        p.rect(12, y, 3, 6, '#e8d5ab');
        p.rect(12, y + 1, 3, 2, '#bb443d');
      }
      p.specks(5, 22, 16, 11, ['#231f20', '#3a3335'], 90, 4);
    },
  },
  bull: {
    w: 37, h: 26, frames: 2, outline: true,
    draw: (p, f) => {
      for (const x of [6, 10, 21, 25]) {
        p.rect(x, 15, 3, 9 - (f && (x === 6 || x === 25) ? 2 : 0), '#393033');
        p.rect(x, 23 - (f && (x === 6 || x === 25) ? 2 : 0), 3, 2, '#211d20');
      }
      p.line(5, 9, 2 + f, 19, '#493938');
      p.rect(1 + f, 18, 2, 4, '#241e20');
      p.oval(15, 12, 12, 6, '#47393a');
      p.oval(22, 9, 6, 6, '#574544');
      p.line(19, 4, 23, 3, '#948077');
      p.oval(23, 14, 5, 6, '#352c30');
      p.rect(26, 6 + f, 7, 9, '#534545');
      for (const x of [26, 32]) {
        const tip = x === 26 ? 23 : 35;
        p.line(x, 7 + f, tip, 4 + f, '#d6ba8d');
        p.line(tip, 4 + f, tip, 1 + f, '#f9e4b7');
      }
      p.rect(29, 12 + f, 6, 4, '#a58c7f');
      p.dot(33, 13 + f, '#221d20');
      p.rect(30, 9 + f, 2, 1, '#f5d393');
      p.dot(31, 9 + f, '#231f20');
      p.line(26, 9 + f, 23, 16, '#bb4433');
      p.rect(23, 17, 2, 2, '#edb746');
    },
  },
  cow: {
    w: 31, h: 21, frames: 2, outline: true,
    draw: (p, f) => {
      for (const x of [6, 9, 18, 21]) p.rect(x, 14, 2, f && (x === 6 || x === 21) ? 4 : 6, '#c9b99a');
      p.rect(4, 6, 20, 9, '#ece2cc');
      p.rect(5, 5, 18, 1, '#fbf5e6');
      p.rect(4, 12, 20, 3, '#c9b99a');
      p.rect(9, 6, 6, 5, '#8d6244');
      p.rect(19, 8, 3, 4, '#8d6244');
      p.line(3, 7, f ? 1 : 3, 14, '#c9b99a');
      const y = f ? 2 : 0;
      p.rect(23, 4 + y, 6, 6, '#ece2cc');
      p.rect(26, 7 + y, 4, 3, '#d8a894');
      p.dot(27, 6 + y, '#1d1719');
      p.rect(23, 2 + y, 1, 2, '#8a8377');
      p.rect(27, 2 + y, 1, 2, '#8a8377');
      p.rect(22, 5 + y, 1, 2, '#c9b99a');
    },
  },
  dog: {
    w: 16, h: 9, frames: 2, outline: true,
    draw: (p, f) => {
      p.oval(8, 5, 5, 2, '#b98452');
      p.rect(5, 3 - f, 6, 2, '#cf9d68');
      p.rect(6 - f, 6, 1, 2, '#76432e');
      p.rect(11 + f, 6, 1, 2, '#76432e');
      p.rect(1, 4, 5, 3, '#b98452');
      p.rect(1, 3, 2, 1, '#7a5230');
      p.dot(3, 5, '#1d1719');
      p.rect(13, 5, 2, 2, '#7a5230');
    },
  },
  'trash-heap': {
    w: 44, h: 22, outline: true,
    draw: (p) => {
      p.oval(22, 17, 19, 3, '#5c5142');
      p.oval(20, 13, 13, 6, '#6b5f4c');
      p.specks(6, 9, 32, 11, ['#8a7a5c', '#4a4236', '#a59d8a'], 90, 3);
      p.oval(12, 12, 5, 4, '#2f323a');
      p.rect(10, 9, 2, 2, '#5a5f6b');
      p.oval(29, 13, 5, 4, '#3f6f94');
      p.rect(27, 10, 2, 1, '#7fb0c8');
      p.oval(21, 8, 4, 3, '#e4ded0');
      for (const [x, y, c] of [[16, 15, '#d2453a'], [23, 14, '#f0c04a'], [34, 17, '#9fd0d8'], [7, 17, '#e8a13f'], [25, 18, '#5f8a45'], [18, 18, '#e8e2d0']] as const) p.rect(x, y, 3, 2, c);
    },
  },
  'trash-bin': {
    w: 11, h: 15, outline: true,
    draw: (p) => {
      p.box(2, 5, 7, 9, '#3f7a4a', '#68a572', '#2b5634');
      p.rect(1, 4, 9, 1, '#2b5634');
      p.rect(2, 2, 3, 2, '#e8e2d0');
      p.rect(5, 1, 2, 3, '#2f323a');
      p.rect(7, 3, 2, 1, '#d2453a');
      p.rect(4, 8, 3, 1, '#e8e2d0');
    },
  },
  litter: { w: 4, h: 3, frames: LITTER.length, draw: (p, f) => LITTER[f](p) },
  puddle: {
    w: 28, h: 9,
    draw: (p) => {
      p.oval(14, 4, 12, 3, '#5a5f5c', 0.75);
      p.oval(12, 4, 8, 2, '#8a968f', 0.6);
      p.rect(8, 3, 5, 1, '#cfd6c8', 0.7);
    },
  },
  pothole: {
    w: 22, h: 8,
    draw: (p) => {
      p.oval(11, 4, 9, 3, '#3d3a3b');
      p.oval(11, 5, 7, 2, '#2c292b');
      p.specks(2, 1, 18, 6, ['#6b6766', '#7c7774'], 14, 5);
    },
  },
  manhole: {
    w: 11, h: 7,
    draw: (p) => {
      p.oval(5, 3, 5, 3, '#3a3a3d');
      p.oval(5, 3, 3, 1, '#54555a');
      for (let x = 3; x < 9; x += 2) p.rect(x, 2, 1, 2, '#3a3a3d');
    },
  },
  'bus-stop': {
    w: 54, h: 36, outline: true,
    draw: (p) => {
      p.box(1, 1, 52, 7, '#2f5a78', '#5b8bad', '#1f3f55');
      p.text(11, 2, 'BUS STOP', '#ffffff');
      for (const x of [3, 49]) p.rect(x, 8, 2, 27, '#8d959c');
      p.rect(5, 9, 44, 14, '#9fc4cc', 0.35);
      p.box(8, 10, 13, 12, '#d8a13f', '#f0cf86', '#94683f');
      p.rect(10, 13, 9, 2, '#a03c30');
      p.rect(10, 17, 6, 1, '#fff1cf');
      p.box(26, 10, 19, 12, '#e6ddc5', '#fcf1bb', '#667a87');
      p.text(29, 12, 'DTC', '#a34336');
      p.rect(28, 19, 14, 1, '#405b64');
      for (const x of [29, 33, 37, 41]) p.dot(x, 18, '#b34237');
      p.box(7, 26, 40, 2, '#8d959c', '#d5dadb', '#5a6166');
      for (const x of [10, 43]) p.rect(x, 28, 1, 7, '#5a6166');
    },
  },
  cone: {
    w: 7, h: 10, outline: true,
    draw: (p) => {
      p.rect(1, 7, 5, 2, '#a34a22');
      p.rect(2, 4, 3, 3, '#e8722e');
      p.rect(3, 1, 1, 3, '#e8722e');
      p.rect(2, 4, 3, 1, '#f4efe2');
    },
  },
};
