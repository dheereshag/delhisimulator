import type { Pix } from '../pix.ts';
import { bricks, INK, label, type Piece, type PieceSet } from './kit.ts';

/** The Khannas live at deep midwicket. Their window has been replaced eleven times. */
const khanna: Piece = {
  w: 112, h: 96, solid: [[-56, -26, 112, 26]], shade: 110,
  lamps: [{ x: 38, y: -24, scale: 0.4 }],
  draw: (p) => {
    p.rect(2, 8, 108, 88, '#d7b48a');
    p.specks(2, 8, 108, 88, ['#e8cda6', '#b98f66'], 420, 7, 0.5);
    p.box(0, 4, 112, 8, '#e9d3ae', '#fff0d0', '#9a7750');
    for (let x = 4; x < 108; x += 7) p.rect(x, 7, 4, 2, '#b98f66');
    p.box(0, 48, 112, 5, '#c79a6c', '#e9d3ae', '#8b6343');
    p.rect(2, 53, 108, 4, INK, 0.18);
    bricks(p, 2, 82, 30, 12, '#9d5942', '#7b4233', '#b87257');
    greatWindow(p);
    upstairs(p);
    ballMarks(p);
    p.rect(2, 94, 108, 2, '#8b6343');
    p.rect(1, 8, 1, 88, '#f3dcb6');
    p.rect(108, 8, 2, 88, '#9a7750');
  },
  lit: (p) => {
    p.rect(18, 60, 34, 21, '#ffd98a', 0.6);
    p.rect(12, 20, 16, 16, '#ffd98a', 0.45);
  },
};

function greatWindow(p: Pix): void {
  p.box(14, 56, 42, 29, '#7c5236', '#a87048', '#4b2f22');
  p.rect(17, 59, 36, 23, '#4b6674');
  p.rect(18, 60, 11, 21, '#c0564a');
  p.rect(41, 60, 11, 21, '#c0564a');
  for (const x of [21, 25, 44, 48]) p.rect(x, 60, 1, 21, '#8e3a33');
  p.rect(34, 59, 2, 23, '#7c5236');
  p.rect(17, 69, 36, 2, '#7c5236');
  // One pane is a cricket ball's autobiography.
  for (const [dx, dy] of [[-5, -3], [4, -4], [6, 2], [-4, 4], [1, 5]]) p.line(46, 65, 46 + dx, 65 + dy, '#dfeff4');
  p.rect(43, 63, 7, 1, '#e8e2d0');
  p.rect(46, 61, 1, 8, '#e8e2d0');
  p.box(12, 85, 46, 4, '#e9d3ae', '#fff0d0', '#9a7750');
  for (const x of [18, 28, 44]) {
    p.rect(x, 81, 6, 4, '#b5673f');
    p.oval(x + 3, 79, 3, 2, '#4f8245');
  }
}

function upstairs(p: Pix): void {
  for (const x of [10, 46, 82]) {
    p.box(x, 18, 20, 21, '#8a6a4a', '#b98f66', '#543a28');
    p.rect(x + 2, 20, 16, 17, x === 46 ? '#3d4f59' : '#5a7c88');
    for (let i = 3; i < 17; i += 3) p.rect(x + i, 20, 1, 17, '#3a3335');
    p.rect(x - 1, 39, 22, 2, '#e9d3ae');
  }
  p.rect(70, 56, 30, 38, '#5a3d2c');
  p.box(72, 58, 26, 36, '#3f6b5c', '#6f9c88', '#27463b');
  for (const x of [74, 86]) {
    p.rect(x, 61, 10, 14, '#2f5247');
    p.rect(x, 78, 10, 14, '#2f5247');
  }
  p.rect(85, 74, 1, 4, '#e8c34a');
  p.box(68, 44, 34, 9, '#f3ead2', '#ffffff', '#8f8374');
  label(p, 85, 46, 'KHANNA', '#7a1f1b');
  p.box(64, 66, 5, 8, '#c43c33', '#ee7a6c', '#7a1f1b');
}

function ballMarks(p: Pix): void {
  for (const [x, y] of [[62, 32], [6, 66], [105, 36], [60, 74], [36, 12], [104, 66], [33, 44]]) {
    p.oval(x, y, 2, 2, '#9b4a37', 0.35);
    p.oval(x, y, 1, 1, '#8b3226', 0.6);
  }
  p.rect(90, 6, 3, 3, '#c43c33');
  p.dot(91, 6, '#f0957a');
}

const wall = (paint: (p: Pix) => void): Piece => ({
  w: 64, h: 26, solid: [[-32, -6, 64, 6]],
  draw: (p) => {
    p.rect(0, 0, 64, 4, '#d9cbae');
    p.rect(0, 0, 64, 1, '#f3e6c6');
    p.rect(0, 4, 64, 21, '#c4ad87');
    bricks(p, 38, 8, 15, 12, '#a7634a', '#82483a', '#c07a5c');
    p.specks(0, 4, 64, 21, ['#d9c6a0', '#a18a66'], 120, 3, 0.7);
    paint(p);
    p.rect(0, 23, 64, 2, '#8b7553');
    p.rect(0, 25, 64, 1, INK, 0.5);
    p.rect(0, 1, 1, 24, '#a18a66');
  },
});

/** Three chalked stumps, redrawn after every monsoon and disputed all year. */
const wallStumps = wall((p) => {
  for (const x of [22, 26, 30]) p.rect(x, 8, 1, 14, '#fff6dd');
  p.rect(22, 7, 9, 1, '#fff6dd');
  p.text(4, 9, 'OUT', '#c43c33');
});
const wallNotice = wall((p) => {
  p.rect(5, 7, 55, 15, '#f0e2bd');
  p.text(9, 9, 'NO CRICKET', '#b03a30');
  p.text(9, 16, 'BY ORDER', '#3a3335');
  p.oval(52, 15, 3, 3, '#9b4a37', 0.5);
});
const wallPlain = wall((p) => {
  p.oval(17, 14, 2, 2, '#9b4a37', 0.4);
  p.line(6, 9, 12, 17, '#8b7553');
});

const scoreboard: Piece = {
  w: 78, h: 44, outline: true, solid: [[-36, -6, 72, 6]], shade: 70,
  draw: (p) => {
    for (const x of [8, 66]) p.rect(x, 30, 4, 13, '#6b4a34');
    p.box(1, 1, 76, 31, '#26332e', '#8d6244', '#553525');
    p.rect(1, 1, 2, 31, '#8d6244');
    p.rect(75, 1, 2, 31, '#8d6244');
    p.text(6, 5, 'LANE 9', '#f4efe2');
    p.text(46, 5, 'SECTOR', '#f4efe2');
    p.rect(4, 11, 70, 1, '#6f8078');
    for (const [x, text] of [[6, '142'], [24, 'FOR 7'], [50, '151']] as const) p.text(x, 14, text, '#ffe27a');
    p.text(6, 22, 'LAST MAN', '#a9b8b0');
    p.text(46, 22, 'BATS 2', '#a9b8b0');
  },
};

const brickWicket: Piece = {
  w: 13, h: 17, outline: true, shade: 12,
  draw: (p) => {
    for (let i = 0; i < 5; i++) p.box(1 + i % 2, 1 + i * 3, 10, 3, '#a7533c', '#c97a5c', '#74352a');
  },
};

const stumps: Piece = {
  w: 13, h: 19, shade: 10,
  draw: (p) => {
    for (const x of [1, 5, 9]) {
      p.rect(x, 2, 2, 16, '#e6c48a');
      p.rect(x + 1, 2, 1, 16, '#a0703f');
    }
    p.rect(1, 1, 10, 1, '#fff1cf');
    p.rect(1, 18, 10, 1, INK, 0.5);
  },
};

/** Donated by a councillor whose name has been painted over by three others. */
const roller: Piece = {
  w: 32, h: 20, outline: true, solid: [[-11, -8, 22, 8]], shade: 26,
  draw: (p) => {
    p.oval(11, 12, 9, 6, '#8d8a80');
    p.oval(11, 12, 7, 4, '#a9a69a');
    p.oval(11, 12, 2, 2, '#4a4742');
    p.rect(3, 9, 16, 1, '#c9c6b8');
    p.line(11, 12, 29, 3, '#7d4529');
    p.line(11, 11, 29, 2, '#a35d38');
    p.rect(28, 1, 2, 7, '#7d4529');
  },
};

const charpai: Piece = {
  w: 34, h: 20, outline: true, solid: [[-15, -9, 30, 9]], shade: 30,
  draw: (p) => {
    p.rect(1, 5, 32, 3, '#a87048');
    p.rect(1, 12, 32, 2, '#7c5236');
    for (let x = 2; x < 32; x += 2) for (let y = 7; y < 12; y++) p.rect(x + y % 2, y, 1, 1, '#f0dfb5');
    p.rect(2, 7, 30, 5, '#e3cb96', 0.55);
    for (const x of [1, 30]) {
      p.rect(x, 3, 3, 15, '#7c5236');
      p.rect(x, 3, 3, 2, '#c99a6b');
    }
    p.rect(4, 6, 8, 5, '#c0564a');
    p.rect(4, 6, 8, 1, '#e8897a');
  },
};

/** Somebody's bat, somebody's bag and everybody's water. */
const kit: Piece = {
  w: 26, h: 17, outline: true, solid: [[-10, -5, 20, 5]], shade: 20,
  draw: (p) => {
    p.rect(1, 9, 15, 7, '#2f5a78');
    p.rect(1, 9, 15, 1, '#5b8bad');
    p.rect(4, 7, 8, 2, '#1f3f55');
    p.line(14, 14, 21, 3, '#e6c48a');
    p.line(15, 14, 22, 3, '#c99a5e');
    p.line(21, 4, 23, 1, '#3a3335');
    p.rect(19, 10, 4, 6, '#9fd0d8');
    p.rect(19, 9, 4, 1, '#3f7fb0');
  },
};

/** Two teams, no names, one cup made of steel tumblers. */
const flagLine: Piece = {
  w: 96, h: 20,
  draw: (p) => {
    for (let x = 0; x < 96; x++) p.dot(x, 1 + Math.sin(x / 96 * Math.PI) * 6, '#5b4736');
    for (let x = 3; x < 92; x += 8) {
      const y = 2 + Math.round(Math.sin((x + 2) / 96 * Math.PI) * 6);
      const color = ['#e0452f', '#f0c04a', '#3f8f5a', '#3f6fb0', '#e58c2f'][(x >> 3) % 5];
      for (let i = 0; i < 5; i++) p.rect(x + Math.floor(i / 2), y + i, 5 - i, 1, color);
    }
  },
};

export const maidan: PieceSet = { khanna, 'wall-stumps': wallStumps, 'wall-notice': wallNotice, 'wall-plain': wallPlain, scoreboard, brickWicket, stumps, roller, charpai, kit, flagLine };
