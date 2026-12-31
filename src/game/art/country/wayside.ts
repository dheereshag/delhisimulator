import { INK, plastered, WASH } from '../gali/masonry.ts';
import { shineAt, type Sheets } from '../gali/openings.ts';
import { bulbs, label, leaves, shine, tin, title, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { cot, lamplit } from './cottages.ts';

const [GREEN, WHITE, STEEL] = ['#1f6b4a', '#f4f7f0', '#8d959c'];

function post(p: Pix, x: number, top: number, bottom: number): void {
  p.rect(x, top, 3, bottom - top, STEEL);
  p.rect(x, top, 1, bottom - top, '#c4ccd2');
  p.rect(x + 2, top, 1, bottom - top, '#5e666d');
}

/** A green board that means what it says, for once. */
function greenBoard(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, INK);
  p.rect(x + 1, y + 1, w - 2, h - 2, WHITE);
  p.rect(x + 2, y + 2, w - 4, h - 4, GREEN);
  p.rect(x + 2, y + 2, w - 4, 1, '#3f9a70');
}

const DISTANCES: ReadonlyArray<readonly [string, string]> = [['YELLOWFIELD', '14'], ['SWEETWELL', '16'], ['PATIENCE', '0']];

/** The last board the city paid for. */
const farewell: Piece = {
  w: 92, h: 78, outline: true, solid: [[-34, -4, 4, 4], [31, -4, 4, 4]],
  draw: p => {
    for (const x of [12, 77]) post(p, x, 34, 78);
    greenBoard(p, 2, 2, 88, 40);
    for (const [i, [name, far]] of DISTANCES.entries()) {
      p.text(8, 8 + i * 11, name, WHITE);
      p.text(84 - far.length * 4, 8 + i * 11, far, i === 2 ? '#ffce5a' : WHITE);
      p.line(8 + name.length * 4 + 2, 12 + i * 11, 80 - far.length * 4, 12 + i * 11, '#3f9a70');
    }
  },
};

/** Where the highway is left. Somebody has corrected the distance by hand. */
const turnOff: Piece = {
  w: 74, h: 64, outline: true, solid: [[-26, -4, 4, 4], [23, -4, 4, 4]],
  draw: p => {
    for (const x of [11, 60]) post(p, x, 28, 64);
    greenBoard(p, 1, 1, 72, 34);
    p.text(6, 7, 'YELLOWFIELD', WHITE);
    p.text(6, 15, 'SWEETWELL', WHITE);
    p.text(6, 24, 'AND BACK', '#a9dcc0');
    p.rect(62, 6, 3, 18, WHITE);
    for (let i = 0; i < 5; i++) p.rect(63 - i, 27 - i, i * 2 + 1, 1, WHITE);
  },
};

/** The other board, at the city end of the trip home. */
const homeward: Piece = {
  w: 60, h: 56, outline: true, solid: [[-20, -4, 4, 4], [17, -4, 4, 4]],
  draw: p => {
    for (const x of [9, 47]) post(p, x, 24, 56);
    greenBoard(p, 1, 1, 58, 28);
    p.text(18, 7, 'DELHI', WHITE);
    p.text(18, 16, 'OF COURSE', '#a9dcc0');
    p.rect(8, 10, 8, 2, WHITE);
    for (let i = 0; i < 4; i++) p.rect(6 + i, 11 - i, 1, i * 2 + 1, WHITE);
  },
};

const milestone: Piece = {
  w: 13, h: 16, outline: true, shade: 12, solid: [[-5, -4, 10, 4]],
  draw: p => {
    p.rect(2, 5, 9, 11, '#f1ecdc');
    p.oval(6, 5, 4, 4, '#f0b93a');
    p.rect(2, 5, 9, 1, '#c88f1f');
    p.rect(9, 6, 2, 10, '#b9ae95');
    p.text(3, 9, '14', INK);
  },
};

// --- The diner ---

function kitchenCounter(p: Pix, x: number, y: number): void {
  p.box(x, y, 62, 18, '#c46a3a', '#f0a06a', '#7d3f22');
  for (let i = 4; i < 62; i += 12) p.rect(x + i, y + 4, 8, 9, '#f4e3c0');
  for (const [i, color] of ['#c9cfd4', '#e8a13f', '#c9cfd4', '#8a3f2a'].entries()) {
    p.oval(x + 8 + i * 15, y - 2, 6, 3, '#6d747b');
    p.oval(x + 8 + i * 15, y - 3, 5, 2, color);
  }
}

const NAME = 'THE LAST LENTIL';

function paintDiner(s: Sheets): void {
  const { day: p } = s;
  p.rect(6, 28, 158, 62, '#5b4636');
  plastered(p, 8, 30, 154, 60, WASH.ochre, 12);
  p.rect(12, 44, 146, 34, '#3a2a24');
  for (const x of [20, 118]) {
    p.box(x, 48, 26, 14, '#7a8a92', '#aebccb', '#4a555c');
    for (let i = 0; i < 4; i++) p.box(x + 2 + i * 6, 50, 4, 9, ['#c43c33', '#e8a13f', '#3f8f7a', '#e8e2d0'][i], '#ffffff', INK);
  }
  shineAt(s, 14, 46, 142, 20, '#ffc06a');
  kitchenCounter(p, 54, 70);
  tin(p, 0, 22, 170, 14, '#8f9aa2', '#c4ccd2', '#5e6970');
  p.rect(4, 36, 162, 4, INK, 0.35);
  for (const x of [4, 84, 163]) p.box(x, 34, 3, 56, '#8d6244', '#c79a6c', '#5f3f2a');
  p.rect(22, 0, 126, 23, INK);
  p.rect(23, 1, 124, 21, '#a5281f');
  p.rect(23, 1, 124, 1, '#e8604a');
  title(p, 85, 6, NAME, '#ffe9b8', '#5f120d');
  const lights = bulbs(4, 39, 166, 39, 4, 9);
  for (const [i, [x, y]] of lights.entries()) p.rect(x, y, 1, 2, ['#ffce5a', '#ff7a4a', '#7fe6c8'][i % 3]);
  shine(s.lit, lights);
  s.lit.rect(23, 1, 124, 21, '#ff5a3a', 0.2);
  title(s.lit, 85, 6, NAME, '#ffd98a');
}

const diner = lamplit(170, 92, paintDiner, {
  outline: true, shade: 170, solid: [[-79, -16, 158, 14]],
  lamps: [{ x: -40, y: -46, scale: 1.1, tint: 0xffc070 }, { x: 44, y: -46, scale: 1.1, tint: 0xffc070 }],
});

/** Two cots, one plank across them, and room for a whole lorry's worth of opinions. */
const dinerTable: Piece = {
  w: 40, h: 34, outline: true, shade: 38, solid: [[-18, -22, 36, 18]],
  draw: p => {
    cot(p, 7, 0);
    cot(p, 7, 18);
    p.box(3, 13, 34, 5, '#a87a4a', '#d9ae78', '#6b4a2c');
    for (const [x, c] of [[8, '#e8a13f'], [17, '#c9cfd4'], [27, '#6d8f3c']] as const) p.oval(x, 14, 3, 1, c);
  },
};

// --- Toll plaza ---

function paintToll(s: Sheets): void {
  const { day: p } = s;
  p.rect(0, 0, 150, 20, INK);
  p.box(1, 1, 148, 18, '#2c5f9a', '#7fa8d8', '#17365c');
  p.rect(1, 15, 148, 3, '#f0b93a');
  title(p, 75, 3, 'TOLL PLAZA', '#ffffff', '#17365c');
  for (let i = 0; i < 12; i++) p.rect(0, 20 + i, 150, 1, i % 3 ? '#cfd8de' : '#aeb9c1');
  p.rect(0, 32, 150, 2, '#5e666d');
  s.lit.rect(1, 1, 148, 14, '#5f9ae8', 0.25);
  title(s.lit, 75, 3, 'TOLL PLAZA', '#e8f4ff');
  for (const x of [20, 75, 130]) shineAt(s, x - 5, 30, 10, 2, '#e8f4ff');
}
/** The roof only. It hangs over the traffic. */
const tollRoof = lamplit(150, 34, paintToll, { outline: true });

const booth: Piece = {
  w: 24, h: 38, outline: true, shade: 24, solid: [[-10, -8, 20, 7]],
  draw: p => {
    p.box(2, 2, 20, 34, '#e8e2d0', '#ffffff', '#a39a84');
    p.rect(2, 26, 20, 10, '#f0b93a');
    for (let i = 0; i < 20; i += 6) for (let j = 0; j < 10; j++) p.rect(Math.min(21, 2 + i + (j >> 1)), 26 + j, 3, 1, '#33303a');
    p.rect(5, 8, 14, 12, '#3a4a58');
    p.rect(5, 8, 14, 1, '#9fc4cc');
    p.rect(9, 12, 5, 5, '#a87048');
    p.rect(9, 11, 5, 2, '#26242a');
    p.rect(7, 17, 9, 3, '#6f8fb8');
  },
  lit: p => p.rect(5, 8, 14, 12, '#ffe0a0', 0.5),
};

/** Across one lane, seen from the side of the road. Frames: down, half way, up. */
const barrier: Piece = {
  w: 40, h: 60, frames: 3, outline: true,
  draw: (p, frame) => {
    const [dx, dy] = [[0, 0.72], [0.55, -0.35], [0.12, -0.98]][frame];
    for (let i = 0; i < 38; i++) p.rect(20 + dx * i, 26 + dy * i, 3, 2, i % 10 < 5 ? '#e8482f' : '#ffffff');
    p.box(18, 24, 7, 12, '#f0b93a', '#ffe08a', '#a8791f');
  },
};

// --- Beside the highway ---

const billboard: Piece = {
  w: 118, h: 88, outline: true, solid: [[-44, -4, 5, 4], [40, -4, 5, 4]],
  draw: p => {
    for (const x of [15, 99]) post(p, x, 56, 88);
    p.rect(1, 1, 116, 60, INK);
    p.rect(3, 3, 112, 56, '#7fc4e8');
    p.rect(3, 38, 112, 21, '#6fae4a');
    p.oval(98, 14, 7, 7, '#ffe27a');
    // The house in the picture is in Switzerland
    for (let i = 0; i < 26; i++) p.rect(52 + i * 0.6, 12 + i, 2 + i * 1.3, 1, i < 8 ? '#f4f7f8' : '#8fa8c0');
    p.box(12, 24, 40, 20, '#f4eedb', '#ffffff', '#b9ae95');
    for (let i = 0; i < 9; i++) p.rect(10 + i * 2, 24 - i, 44 - i * 4, 1, '#c8553a');
    for (const x of [18, 38]) p.rect(x, 29, 7, 6, '#3a6a8a');
    p.rect(28, 31, 6, 13, '#8a4a34');
    title(p, 84, 8, 'READY', '#a5281f', '#ffffff');
    p.text(62, 22, 'FARMHOUSE', INK);
    p.text(62, 30, 'NO PAPERWORK', '#a5281f');
    p.rect(58, 42, 54, 12, '#f0c04a');
    p.text(62, 46, 'ASK BITTU', INK);
  },
};

const shelter: Piece = {
  w: 66, h: 48, outline: true, shade: 60, solid: [[-30, -12, 60, 8]],
  draw: p => {
    p.box(3, 14, 60, 26, '#8ab5aa', '#c8e0d4', '#4f7a70');
    p.rect(3, 14, 60, 4, INK, 0.25);
    for (let x = 8; x < 60; x += 12) p.rect(x, 20, 8, 12, '#6a9a90');
    p.rect(20, 19, 27, 9, '#f0c04a');
    p.text(24, 21, 'BUS', INK);
    p.text(37, 21, '1', INK);
    for (let i = 0; i < 13; i++) p.rect(0, 2 + i, 66, 1, i % 4 === 3 ? '#8f8778' : i < 2 ? '#e4dcc8' : '#bdb39d');
    p.box(8, 34, 50, 4, '#a87a4a', '#d9ae78', '#6b4a2c');
    for (const x of [10, 53]) p.rect(x, 38, 3, 9, '#6b4a34');
    for (const x of [1, 62]) p.rect(x, 14, 3, 33, '#6d747b');
  },
};

const kiln: Piece = {
  w: 120, h: 92, outline: true, shade: 110, solid: [[-56, -20, 112, 18]],
  draw: p => {
    for (let y = 0; y < 62; y++) {
      const half = 7 + Math.floor(y / 11);
      p.rect(60 - half, 2 + y, half * 2, 1, y % 4 === 3 ? '#7d3f2c' : '#b5603f');
      p.rect(60 - half, 2 + y, 3, 1, '#d5855c');
      p.rect(60 + half - 4, 2 + y, 4, 1, '#8a4630');
    }
    for (const y of [8, 11]) p.rect(53, y, 14, 1, '#f4eedb');
    p.oval(60, 72, 56, 17, '#8a5a40');
    p.oval(59, 69, 54, 15, '#b5785a');
    for (let i = 0; i < 9; i++) {
      const x = 10 + i * 11;
      p.rect(x, 70 + (i % 2) * 2, 7, 12, '#2a1a18');
      p.rect(x, 70 + (i % 2) * 2, 7, 1, '#e8a06a');
    }
    p.specks(8, 60, 104, 22, ['#d5a080', '#8a4a34', '#c98f6a'], 240, 3, 0.6);
  },
  lit: p => {
    for (let i = 0; i < 9; i++) p.rect(11 + i * 11, 74 + (i % 2) * 2, 5, 7, '#ff8a3a', 0.8);
  },
};

/** Ten thousand of them, waiting to be late. */
const brickStack: Piece = {
  w: 38, h: 26, outline: true, shade: 36, solid: [[-17, -12, 34, 11]],
  draw: p => {
    for (let y = 0; y < 22; y++) for (let x = 0; x < 34; x++) {
      const seam = y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0;
      p.dot(2 + x, 3 + y, seam ? '#7d3f2c' : y < 7 ? '#d58a66' : '#b5603f');
    }
    p.rect(30, 3, 6, 22, '#8a4630', 0.5);
  },
};

const fuelPump: Piece = {
  w: 76, h: 66, outline: true, shade: 70, solid: [[-32, -5, 5, 5], [27, -5, 5, 5], [-9, -9, 18, 8]],
  draw: p => {
    for (const x of [5, 66]) p.box(x, 18, 5, 47, '#e8e2d0', '#ffffff', '#a39a84');
    p.box(29, 38, 18, 26, '#c43c33', '#f0786a', '#7d1f1a');
    p.rect(32, 42, 12, 7, '#e8f0f0');
    p.text(35, 43, '88', INK);
    p.rect(46, 44, 4, 1, INK);
    p.rect(49, 44, 1, 14, INK);
    p.box(0, 2, 76, 16, '#f0b93a', '#ffe08a', '#a8791f');
    p.rect(0, 13, 76, 3, '#c43c33');
    label(p, 38, 5, 'SLOW PETROL', INK);
  },
  lit: p => {
    p.rect(1, 3, 74, 10, '#ffe08a', 0.4);
    p.rect(8, 18, 58, 3, '#fff2c8', 0.8);
    p.rect(32, 42, 12, 7, '#c8ffe0', 0.7);
  },
  lamps: [{ x: 0, y: -40, scale: 1.2, tint: 0xfff0c0 }],
};

const pylon: Piece = {
  w: 46, h: 110, outline: false, shade: 20, solid: [[-10, -4, 20, 4]],
  draw: p => {
    const [light, dark] = ['#a9b1b8', '#6d757c'];
    p.line(23, 2, 10, 109, light);
    p.line(23, 2, 36, 109, dark);
    for (let y = 20, half = 3; y < 106; y += 12, half += 1.6) {
      p.line(23 - half, y, 23 + half + 1.5, y + 12, dark);
      p.line(23 + half, y, 23 - half - 1.5, y + 12, light);
    }
    for (const [y, half] of [[14, 20], [28, 23], [42, 18]] as const) {
      p.rect(23 - half, y, half * 2, 2, light);
      for (const x of [23 - half, 22 + half]) p.rect(x, y + 2, 1, 5, '#5f3f2a');
    }
  },
};

// --- The railway ---

/** Drawn over whoever is underneath. */
const bridge: Piece = {
  w: 98, h: 62, outline: true,
  draw: p => {
    p.rect(0, 0, 98, 24, '#8a7a68');
    p.specks(0, 0, 98, 24, ['#a0907c', '#6d5f50', '#b5a690'], 420, 4);
    for (let x = 2; x < 98; x += 8) p.rect(x, 3, 4, 18, '#5b4636');
    for (const y of [6, 16]) {
      p.rect(0, y, 98, 2, '#b9bfc4');
      p.rect(0, y + 2, 98, 1, '#4a4446');
    }
    p.box(0, 24, 98, 16, '#9a8f80', '#cfc4b0', '#5e564e');
    p.rect(0, 40, 98, 3, INK, 0.5);
    p.rect(4, 26, 90, 12, '#f0c04a');
    for (let x = 0; x < 90; x += 14) for (let j = 0; j < 12; j++) p.rect(4 + Math.min(86, x + (j >> 1)), 26 + j, Math.min(5, 90 - x - (j >> 1)), 1, '#2c2a2c');
    p.rect(26, 28, 46, 8, '#f4f7f0');
    p.text(29, 30, 'MAX 3 M', INK);
    p.rect(0, 24, 7, 38, '#8f8474');
    p.rect(91, 24, 7, 38, '#7a7062');
    for (let y = 28; y < 60; y += 6) for (const x of [0, 91]) p.rect(x, y, 7, 1, '#6d6356');
  },
};

function coachBody(p: Pix, body: string, stripe: string): void {
  p.box(0, 4, 128, 32, body, '#ffffff', INK);
  p.rect(0, 5, 128, 5, '#c4ccd2');
  p.rect(0, 26, 128, 4, stripe);
  for (let x = 8; x < 118; x += 11) {
    p.rect(x, 13, 8, 8, '#2f3d48');
    p.rect(x, 13, 3, 3, '#86a8b6');
    if (x % 3 === 0) p.rect(x + 3, 16, 3, 5, '#8f5b38');
  }
  for (const x of [1, 122]) p.rect(x, 12, 5, 22, '#33363f');
  for (const x of [14, 30, 92, 108]) p.oval(x, 38, 4, 4, '#26242a');
  p.rect(4, 36, 120, 3, '#33303a');
}
const coach: Piece = { w: 130, h: 44, outline: true, draw: p => coachBody(p, '#3f6fa8', '#f0c04a'), lit: p => { for (let x = 8; x < 118; x += 11) p.rect(x, 13, 8, 8, '#ffd98a', 0.8); } };
const engine: Piece = {
  w: 116, h: 48, outline: true,
  draw: p => {
    p.box(2, 6, 110, 32, '#c8553a', '#f0957a', INK);
    p.rect(2, 24, 110, 5, '#f4eedb');
    p.box(30, 2, 60, 5, '#8a3a28', '#c8705a', INK);
    for (const x of [8, 98]) p.box(x, 11, 10, 9, '#2f3d48', '#86a8b6', INK);
    for (let x = 34; x < 88; x += 6) p.rect(x, 12, 3, 9, '#7d2f20');
    for (const x of [14, 28, 42, 74, 88, 102]) p.oval(x, 42, 4, 4, '#26242a');
    p.rect(4, 38, 106, 3, '#33303a');
    p.rect(110, 28, 3, 4, '#fff3b0');
    p.rect(1, 28, 2, 4, '#fff3b0');
  },
};

const NEEM = ['#35663e', '#4f8245', '#6da552', '#9cc866'] as const;
/** A field tree: no gardener has ever suggested anything to it. */
const fieldTree: Piece = {
  w: 62, h: 70, outline: true, shade: 48, solid: [[-5, -6, 10, 6]],
  draw: p => {
    p.rect(27, 40, 8, 30, '#7d5a3f');
    p.rect(27, 40, 2, 30, '#a87f5c');
    p.line(30, 46, 18, 36, '#7d5a3f');
    p.line(33, 46, 45, 34, '#7d5a3f');
    leaves(p, 31, 22, 28, 18, NEEM, 5);
    leaves(p, 17, 32, 15, 10, NEEM, 9);
    leaves(p, 45, 32, 15, 10, NEEM, 2);
  },
};

export const wayside: PieceSet = {
  farewell, 'turn-off': turnOff, homeward, milestone, diner, 'diner-table': dinerTable, 'toll-roof': tollRoof, booth, barrier,
  billboard, shelter, kiln, 'brick-stack': brickStack, 'fuel-pump': fuelPump, pylon, bridge, coach, engine, 'field-tree': fieldTree,
};
