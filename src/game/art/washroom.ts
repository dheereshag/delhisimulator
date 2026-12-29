import type { Pix, Sprite } from './pix.ts';

const grout = '#688a88';
const porcelain = '#eee9d4';
const steel = '#535e61';
const shadow = '#273a46';

function tiles(p: Pix): void {
  p.rect(0, 0, 80, 112, '#322b30');
  p.rect(5, 2, 70, 103, grout);
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 7; x++) {
      const tone = y < 3 ? '#d6d5bb' : (x + y) % 2 ? '#90b6ad' : '#9fbfb2';
      p.box(6 + x * 10, 3 + y * 10, 9, 10, tone, '#cad5c3', grout);
    }
  }
  p.specks(6, 3, 68, 99, ['#40615f', '#86735e'], 86, 56, 0.4);
  p.box(6, 19, 68, 4, '#277c80', '#73c0b5', '#32515a');
  p.rect(6, 31, 68, 2, '#41676b');
  for (let i = 0; i < 8; i++) {
    p.rect(6 + i, 33 + i, 68 - i, 1, shadow, 0.35 - 0.04 * i);
    p.rect(6 + i, 33 + i, 1, 70 - i, shadow, 0.26 - 0.03 * i);
  }
  p.rect(28, 103, 24, 9, '#a89478');
  p.box(28, 103, 24, 4, '#8b8979', '#dccaa3', '#645658');
  p.box(27, 92, 26, 10, '#9c4745', '#db8670', '#6f3b40');
  for (let y = 94; y < 102; y += 4) p.rect(28, y, 24, 1, '#e3be7c');
}

function shower(p: Pix): void {
  p.rect(8, 34, 25, 24, '#518d94', 0.42);
  p.box(8, 57, 26, 3, '#969d8f', porcelain, steel);
  p.rect(32, 34, 2, 23, porcelain);
  p.box(18, 49, 6, 5, steel, porcelain, shadow);
  for (const x of [19, 21, 23]) p.rect(x, 50, 1, 3, '#91978d');
  p.rect(17, 6, 2, 22, steel);
  p.line(18, 6, 23, 6, steel);
  p.line(18, 7, 18, 27, '#e7e5cb');
  p.oval(23, 9, 4, 2, '#c5cbc3');
  p.rect(19, 10, 9, 1, steel);
  for (const x of [20, 23, 26]) p.dot(x, 11, shadow);
  p.box(14, 25, 8, 3, '#849795', porcelain, steel);
  p.dot(15, 26, '#c54238');
  p.dot(20, 26, '#3571a5');
  // A bundled curtain hanging from little rings.
  p.rect(7, 3, 24, 1, steel);
  for (const x of [7, 10, 13]) {
    p.rect(x, 4, 3, 33 - x % 3, '#bc5d44');
    p.rect(x, 5, 1, 30, '#ef9661');
    p.dot(x + 1, 4, porcelain);
    p.rect(x, 30, 2, 2, '#f0d594');
  }
}

function basin(p: Pix): void {
  p.rect(37, 5, 20, 20, '#61504a');
  p.box(38, 6, 18, 18, '#89b6bf', '#f2ead2', '#517887');
  p.line(39, 14, 46, 7, '#d0e1d9');
  p.line(39, 17, 49, 7, '#b2d3d3');
  p.line(51, 22, 54, 19, '#d0e1d9');
  p.rect(37, 33, 35, 9, shadow, 0.45);
  p.box(37, 28, 35, 11, '#8b7465', '#e5dabe', '#4e4d4b');
  p.oval(47, 32, 8, 4, porcelain);
  p.oval(47, 32, 6, 2, '#9baead');
  p.dot(47, 33, steel);
  p.box(46, 25, 3, 6, steel, porcelain, '#37393d');
  p.rect(47, 26, 1, 4, '#c1d4d6');
  p.box(56, 26, 5, 6, '#2a8881', '#82ccb4', '#315760');
  for (const x of [56, 59]) {
    p.rect(x, 20, 1, 7, x === 56 ? '#cd3a46' : '#266da2');
    p.rect(x + 1, 20, 1, 3, porcelain);
  }
  for (const [x, color] of [[62, '#f3aa41'], [67, '#b64e71']] as const) {
    p.box(x, 25, 4, 8, color, porcelain, steel);
    p.rect(x + 1, 23, 2, 2, steel);
    p.rect(x + 1, 28, 2, 2, porcelain);
  }
}

function utilities(p: Pix): void {
  p.oval(65, 73, 9, 6, shadow, 0.44);
  p.box(59, 49, 13, 13, '#c3cebd', porcelain, steel);
  p.rect(67, 51, 3, 1, steel);
  p.oval(65, 67, 7, 8, '#84999a');
  p.oval(65, 65, 7, 7, porcelain);
  p.oval(65, 65, 4, 5, grout);
  p.oval(65, 66, 3, 3, '#81b1b6');
  p.oval(17, 76, 8, 3, shadow, 0.4);
  p.box(11, 66, 12, 10, '#2c729b', '#91bcca', steel);
  p.oval(17, 66, 6, 3, '#5eb0c7');
  p.oval(17, 66, 5, 2, '#255a7c');
  p.rect(12, 68, 2, 6, '#4591ac');
  p.box(19, 64, 5, 5, '#d97343', '#e8c985', '#834b3f');
  p.rect(24, 65, 2, 1, '#d97343');
  p.box(60, 6, 12, 2, '#849795', porcelain, steel);
  p.box(62, 7, 8, 13, '#df9b41', '#f6d286', '#926644');
  p.rect(62, 16, 8, 1, '#f9d7a4');
  p.rect(63, 7, 1, 13, '#ad6a40');
}

export const washroom: Sprite = {
  w: 80,
  h: 112,
  draw(p) {
    tiles(p);
    shower(p);
    basin(p);
    utilities(p);
  },
};
