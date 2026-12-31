import { board, INK, label, title, type Piece, type PieceSet } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { PARTITION, ROOM, WINDOWS } from './plan.ts';
import { reformedSign } from './yard.ts';

const CREAM = { base: '#ddd3b0', light: '#efe7ca', dark: '#bdb18a' } as const;
const GREEN = { base: '#5f8f78', light: '#86b49c', dark: '#3f6a58' } as const;
const FLOOR = { base: '#b9b2a0', light: '#c9c3b2', dark: '#a39b88' } as const;
const WOOD = { base: '#8a5a3a', light: '#b07a50', dark: '#5f3a24' } as const;

function walls(p: Pix): void {
  p.rect(0, 0, ROOM.w, ROOM.h, INK);
  p.rect(4, 0, ROOM.w - 8, 62, CREAM.base);
  p.specks(4, 0, ROOM.w - 8, 62, [CREAM.light, CREAM.dark], 420, 4, 0.5);
  p.rect(4, 62, ROOM.w - 8, 46, GREEN.base);
  p.rect(4, 62, ROOM.w - 8, 2, GREEN.dark);
  p.rect(4, 64, ROOM.w - 8, 1, GREEN.light);
  p.rect(4, 104, ROOM.w - 8, 4, GREEN.dark);
  for (const [x, long] of [[38, 26], [140, 40], [286, 22], [404, 34], [506, 18], [654, 44]] as const) {
    p.rect(x, 0, 5, long, CREAM.dark, 0.5);
    p.rect(x + 2, 0, 9, long >> 1, CREAM.dark, 0.35);
  }
}

function floor(p: Pix): void {
  p.rect(4, 108, ROOM.w - 8, 182, FLOOR.base);
  p.specks(4, 108, ROOM.w - 8, 182, [FLOOR.light, FLOOR.dark, '#8f8a7c', '#a8755f'], 3400, 8, 0.7);
  for (let y = 126; y < 290; y += 22) p.rect(4, y, ROOM.w - 8, 1, FLOOR.dark);
  for (let x = 26; x < ROOM.w; x += 22) p.rect(x, 108, 1, 182, FLOOR.dark, 0.7);
  for (let i = 0; i < 8; i++) p.rect(4, 108 + i, ROOM.w - 8, 1, INK, 0.3 - i * 0.036);
  // Where everybody has always walked.
  for (const [x, y, rx, ry] of [[70, 150, 40, 10], [190, 142, 44, 8], [330, 142, 44, 8], [430, 206, 46, 8], [260, 162, 170, 8]] as const) p.oval(x, y, rx, ry, FLOOR.light, 0.35);
  p.rect(0, 290, ROOM.w, 10, '#2f3b38');
  p.rect(0, 290, ROOM.w, 1, GREEN.light);
}

function door(p: Pix): void {
  p.rect(26, 60, 38, 50, WOOD.dark);
  p.rect(29, 63, 32, 47, '#e9e2bd');
  p.rect(29, 63, 32, 18, '#cfe0d8');
  p.rect(29, 84, 32, 26, '#c3b796');
  for (let i = 0; i < 5; i++) p.rect(30 + i * 3, 63, 1, 47, '#6f7a74');
  board(p, 28, 48, 34, 10, '#2f7a4a', 'WAY OUT', '#ffffff');
}

/** What an official sits behind. The front of it is a sprite, so that somebody can be behind it. */
function opening(p: Pix, x: number, letter: string, what: string): void {
  p.rect(x - 34, 54, 68, 46, WOOD.dark);
  p.rect(x - 31, 57, 62, 43, '#7f9a8a');
  p.rect(x - 31, 57, 62, 14, '#6a8576');
  for (const [dx, h, color] of [[-28, 20, '#c9a76a'], [-20, 26, '#b58f52'], [14, 24, '#d8bd88'], [22, 17, '#cf8f7a']] as const) {
    p.rect(x + dx, 98 - h, 7, h, color);
    for (let y = 98 - h; y < 98; y += 3) p.rect(x + dx, y, 7, 1, '#7a5f3a', 0.6);
  }
  p.rect(x - 34, 42, 68, 12, INK);
  p.rect(x - 33, 43, 66, 10, '#23477a');
  p.rect(x - 32, 44, 9, 8, '#f0c04a');
  p.text(x - 29, 46, letter, '#1d1719');
  p.text(x - 20, 46, what, '#f7f0d8');
}

/** The picture that has made people stand in this line since 1974. */
function mountain(p: Pix): void {
  p.rect(0, 0, 30, 36, '#bfe0ec');
  p.oval(24, 6, 3, 3, '#fff1b0');
  for (let i = 0; i < 20; i++) p.rect(13 - i * 0.6, 6 + i, i * 1.2 + 1, 1, i < 7 ? '#ffffff' : '#8fa3b8');
  p.oval(15, 31, 22, 9, '#6f9a68');
  p.text(5, 28, 'HERE', '#ffffff');
}

function paperWork(p: Pix): void {
  // Silence, please, in a room that has never tried it.
  board(p, 78, 26, 38, 13, '#f7f0d8', 'SILENCE', '#a8322b');
  p.rect(84, 44, 26, 30, WOOD.dark);
  p.rect(86, 46, 22, 26, '#e9e2cf');
  p.rect(86, 46, 22, 7, '#c43c33');
  for (let i = 0; i < 12; i++) p.rect(88 + (i % 4) * 5, 56 + Math.floor(i / 4) * 5, 3, 3, i === 6 ? '#c43c33' : '#a39b88');
  p.rect(244, 12, 34, 40, WOOD.dark);
  stamp(p, drawn(30, 36, mountain), 246, 14);
  for (const [x, y, color] of [[392, 22, '#f4efe0'], [404, 20, '#f0c8c0'], [414, 24, '#e8dfae'], [396, 36, '#c9dcec'], [408, 37, '#f4efe0']] as const) {
    p.rect(x, y, 10, 13, color);
    for (let j = 3; j < 12; j += 2) p.rect(x + 1, y + j, 7, 1, '#7a7468', 0.7);
    p.dot(x + 5, y, '#d2453a');
  }
}

/** The only tidy corner. Somebody dusts the rules here. */
function herRoom(p: Pix): void {
  const [x] = PARTITION;
  p.rect(x + 8, 0, ROOM.w - x - 12, 62, '#e6dfc6');
  p.rect(x + 8, 62, ROOM.w - x - 12, 46, '#a87f58');
  p.rect(x + 8, 62, ROOM.w - x - 12, 2, WOOD.dark);
  p.rect(x + 8, 104, ROOM.w - x - 12, 4, WOOD.dark);
  for (let i = x + 20; i < ROOM.w - 8; i += 18) p.rect(i, 66, 1, 38, WOOD.dark, 0.5);
  p.rect(x + 8, 108, ROOM.w - x - 12, 182, '#8f4a3c', 0.18);
  p.rect(516, 34, 52, 26, WOOD.dark);
  p.rect(518, 36, 48, 22, '#f7f0d8');
  label(p, 542, 38, 'V. SAHAY', '#2b2b38');
  label(p, 542, 45, 'NO AGENTS', '#a8322b');
  label(p, 542, 51, 'NO GIFTS', '#a8322b');
  p.rect(584, 14, 56, 40, WOOD.dark);
  p.rect(587, 17, 50, 34, '#bfe0ec');
  p.rect(587, 40, 50, 11, '#7fa868');
  p.rect(611, 17, 2, 34, WOOD.dark);
  for (const [dx, h] of [[4, 12], [10, 17], [16, 9], [34, 14], [42, 18]] as const) p.rect(587 + dx, 45 - h, 4, h, '#5f8a52');
  p.rect(644, 60, 26, 48, WOOD.dark);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) p.rect(646 + i * 4 + (i > 2 ? 1 : 0), 63 + r * 15, 4, 12, ['#23477a', '#7a2f2a', '#3f6a58'][r]);
}

/** Everything of the token hall that nobody walks behind. `reformed` is what it looks like after a letter was answered. */
export function paintHall(reformed: boolean): Pix {
  const p = new Pix(ROOM.w, ROOM.h);
  walls(p);
  floor(p);
  herRoom(p);
  door(p);
  opening(p, WINDOWS.A.x, 'A', 'PHOTOGRAPHS');
  opening(p, WINDOWS.B.x, 'B', reformed ? 'ENQUIRIES' : 'EVERYTHING');
  paperWork(p);
  if (reformed) painted(p);
  const [x, , w, h] = PARTITION;
  p.rect(0, 0, 4, ROOM.h, INK);
  p.rect(ROOM.w - 4, 0, 4, ROOM.h, INK);
  p.rect(x, 0, w, h, '#d6caa4');
  p.rect(x, 0, 1, h, CREAM.light);
  p.rect(x + w - 1, 0, 1, h, WOOD.dark);
  p.rect(x - 1, h - 3, w + 2, 3, WOOD.dark);
  return p;
}

/** Puts a finished picture into another one. Whatever is outside its frame stays outside. */
export function stamp(p: Pix, { w, h, data }: Pix, x: number, y: number): void {
  for (let i = 0; i < w * h; i++) {
    const [r, g, b, a] = data.subarray(i * 4);
    if (a) p.dot(x + i % w, y + Math.floor(i / w), '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'));
  }
}

const drawn = (w: number, h: number, draw: (p: Pix) => void): Pix => {
  const p = new Pix(w, h);
  draw(p);
  return p;
};

/** The board that one letter paid for, over a camera that has nothing to look at any more. */
function painted(p: Pix): void {
  stamp(p, drawn(reformedSign.w, reformedSign.h, sign => reformedSign.draw(sign, 0)), 388, 18);
  p.rect(372, 10, 9, 5, '#e9e6de');
  p.rect(370, 11, 3, 3, INK);
  p.dot(379, 11, '#ff5a4a');
}

const counterFront = (glass: boolean): Piece => ({
  w: 76, h: 70, shade: 0,
  draw: p => {
    p.rect(2, 44, 72, 25, WOOD.base);
    p.rect(2, 44, 72, 1, WOOD.light);
    p.rect(2, 64, 72, 5, WOOD.dark);
    for (const x of [8, 30, 52]) {
      p.rect(x, 50, 16, 11, WOOD.dark);
      p.rect(x + 1, 51, 14, 9, '#7a4e32');
    }
    p.rect(0, 40, 76, 5, '#cfc6ae');
    p.rect(0, 40, 76, 1, '#f4eed8');
    if (glass) {
      p.rect(7, 3, 62, 24, '#dff4f0', 0.16);
      for (let i = 0; i < 20; i++) p.rect(14 + i, 24 - i, 4, 1, '#ffffff', 0.22);
      p.rect(7, 26, 62, 1, '#9fb4ac');
      p.rect(37, 3, 1, 23, '#9fb4ac');
    }
  },
});

const chairs: Piece = {
  w: 54, h: 24, shade: 50,
  draw: p => {
    for (let i = 0; i < 3; i++) {
      const x = 2 + i * 17;
      const [seat, light, dark] = [['#c4622f', '#e58a4c', '#8f3f1c'], ['#3f7a8f', '#66a3b8', '#285566'], ['#c4622f', '#e58a4c', '#8f3f1c']][i];
      p.rect(x, 0, 15, 11, seat);
      p.rect(x, 0, 15, 1, light);
      p.rect(x + 13, 1, 2, 10, dark);
      p.rect(x + 5, 3, 5, 2, dark);
      p.rect(x - 1, 11, 17, 4, light);
      p.rect(x - 1, 14, 17, 2, dark);
    }
    p.rect(3, 16, 48, 2, '#5b636a');
    for (const x of [6, 45]) p.rect(x, 18, 2, 6, '#5b636a');
  },
};

const cooler: Piece = {
  w: 20, h: 38, shade: 18,
  draw: p => {
    p.box(1, 10, 18, 28, '#a9b4b8', '#dfe6e8', '#727d82');
    p.rect(4, 0, 12, 11, '#8fc4dc', 0.9);
    p.rect(4, 0, 12, 1, '#d8f0fa');
    p.rect(5, 18, 3, 3, '#c43c33');
    p.rect(12, 18, 3, 3, '#3f7ab0');
    p.rect(3, 24, 14, 2, '#5b666c');
    p.rect(16, 20, 1, 9, '#8a8272');
    p.rect(14, 28, 4, 4, '#c9c2ae');
  },
};

const files: Piece = {
  w: 30, h: 44, shade: 28,
  draw: p => {
    p.box(1, 18, 28, 26, '#7f8b86', '#aab5b0', '#535d59');
    for (const y of [20, 32]) {
      p.rect(3, y, 24, 10, '#6c7873');
      p.rect(12, y + 4, 6, 2, '#c9d2ce');
    }
    for (let i = 0; i < 8; i++) {
      p.rect(3 + (i * 5) % 5, 16 - i * 2, 20 + i % 3, 2, ['#c9a76a', '#d8bd88', '#b58f52', '#cf8f7a'][i % 4]);
      p.rect(12 + (i % 3), 16 - i * 2, 1, 2, '#a8322b');
    }
  },
};

const plant: Piece = {
  w: 22, h: 34, shade: 14,
  draw: p => {
    p.rect(6, 22, 10, 12, '#b5673f');
    p.rect(5, 21, 12, 3, '#d08255');
    for (const [x, y, dx] of [[11, 4, 0], [5, 8, -1], [16, 9, 1], [2, 14, -1], [19, 15, 1]] as const) {
      p.line(11, 21, x, y, '#4f7a42');
      p.oval(x + dx, y, 2, 3, '#6d9a4c');
    }
    p.rect(9, 16, 1, 1, '#c9a24a');
  },
};

const desk: Piece = {
  w: 78, h: 34, shade: 74,
  draw: p => {
    p.rect(0, 8, 78, 5, '#a06a42');
    p.rect(0, 8, 78, 1, '#d09a68');
    p.rect(2, 13, 74, 20, '#7a4c30');
    p.rect(2, 13, 74, 1, '#5a3520');
    for (const x of [6, 30, 54]) p.rect(x, 17, 18, 12, '#8a5a3a');
    p.box(6, 1, 18, 7, '#f4efe0', '#ffffff', '#c9c2ae');
    p.rect(8, 3, 12, 1, '#7a7468');
    p.rect(8, 5, 9, 1, '#7a7468');
    p.rect(54, 3, 5, 5, '#23303a');
    p.rect(53, 1, 7, 2, '#c43c33');
    p.rect(64, 5, 9, 3, '#c43c33');
  },
};

const bench: Piece = {
  w: 40, h: 14, shade: 38,
  draw: p => {
    p.rect(0, 2, 40, 4, WOOD.base);
    p.rect(0, 2, 40, 1, WOOD.light);
    for (const x of [3, 33]) p.rect(x, 6, 4, 8, WOOD.dark);
  },
};

/** Three blades, and dust that goes round with them once it has been asked to. */
const fan: Piece & { frames: number } = {
  w: 156, h: 14, frames: 3,
  draw: (p, frame) => {
    const reach = [24, 15, 5][frame];
    p.rect(25, 0, 2, 6, '#5b636a');
    p.rect(26 - reach, 7, reach * 2, 2, '#8a7a62');
    p.rect(26 - reach, 7, reach * 2, 1, '#c9b896');
    p.rect(22, 5, 8, 5, '#6f776a');
    p.rect(22, 5, 8, 1, '#aab5a0');
  },
};

export const hallPieces = { front: counterFront(true), chairs, cooler, files, plant, desk, bench, fan } satisfies PieceSet;

/** A black board with red figures. */
export function tokenBoard(letter: string, number: string, mine: boolean): Pix {
  const p = new Pix(56, 18);
  p.rect(0, 0, 56, 18, INK);
  p.rect(1, 1, 54, 16, '#241616');
  title(p, 28, 4, letter + number, mine ? '#ffd24a' : '#ff5a3a', mine ? '#6a4a10' : '#5a1c12');
  return p;
}

export function lunchSign(): Pix {
  const p = new Pix(56, 18);
  p.rect(0, 0, 56, 18, INK);
  p.rect(1, 1, 54, 16, '#f7f0d8');
  title(p, 28, 4, 'LUNCH', '#a8322b');
  return p;
}
