import { INK, label, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

/** Two bricks' worth of concrete that somebody poured round a hole. */
function plinth(p: Pix, x: number, y: number, w: number): void {
  p.box(x, y, w, 5, '#b9ae95', '#ded4bc', '#857a64');
}

/** Frames: still, and two of shaking itself to pieces. */
const diesel: Piece = {
  w: 34, h: 30, frames: 3, outline: true, shade: 30, solid: [[-13, -9, 26, 8]],
  draw: (p, frame) => {
    const shake = frame === 2 ? -1 : 0;
    plinth(p, 3, 25, 28);
    p.box(6, 14 + shake, 17, 11, '#3f7f58', '#74b288', '#28563a');
    for (let x = 8; x < 20; x += 3) p.rect(x, 17 + shake, 1, 6, '#28563a');
    p.oval(24, 19 + shake, 6, 6, '#3a3d48');
    p.oval(24, 19 + shake, 4, 4, '#8d959c');
    p.rect(frame === 1 ? 23 : 21, frame === 1 ? 15 : 18, frame === 1 ? 2 : 7, frame === 1 ? 8 : 2, '#3a3d48');
    p.box(9, 9 + shake, 9, 5, '#d9a441', '#f4cf7c', '#a07424');
    p.rect(4, 5 + shake, 2, 12, '#5b5653');
    p.rect(3, 4 + shake, 4, 2, '#2a2326');
    if (frame) for (const [x, y, r] of [[4, 2, 1], [6 + frame, 1, 1]] as const) p.oval(x, y, r, r, '#6d6a72', 0.8);
    p.rect(29, 21, 4, 3, '#5b8aa8');
  },
};

/** A blue motor on the pipe that goes down. Frames: still, and two of humming. */
const electric: Piece = {
  w: 32, h: 32, frames: 3, outline: true, shade: 28, solid: [[-12, -9, 24, 8]],
  draw: (p, frame) => {
    const hum = frame === 2 ? 1 : 0;
    plinth(p, 2, 27, 27);
    p.box(4 + hum, 14, 15, 11, '#2f6fa8', '#7fb4e0', '#1f4a74');
    for (let x = 6; x < 17; x += 2) p.rect(x + hum, 16, 1, 7, '#1f4a74');
    p.rect(8 + hum, 11, 6, 3, '#26242a');
    p.box(19 + hum, 16, 5, 8, '#8d959c', '#c4ccd2', '#5b6168');
    p.rect(22, 8, 4, 19, '#7fa8b8');
    p.rect(22, 8, 1, 19, '#c4e0ea');
    p.rect(22, 6, 9, 4, '#7fa8b8');
    p.rect(22, 6, 9, 1, '#c4e0ea');
    p.oval(25, 13, 2, 2, frame === 1 ? '#e8705a' : '#c43c33');
  },
};
/** The same one after a night at a hundred and sixty volts. */
const burnt: Piece = {
  w: 32, h: 32, outline: true, shade: 28, solid: [[-12, -9, 24, 8]],
  draw: p => {
    electric.draw(p, 0);
    p.specks(3, 11, 18, 15, ['#26201f', '#3a302c', '#1d1719'], 110, 4);
    p.oval(10, 8, 3, 2, '#5b5653', 0.6);
    p.oval(13, 4, 2, 2, '#6d6a66', 0.5);
  },
};

/** A box on a stick with a dial that knows more about this field than he does. Frames: off, on. */
const timer: Piece = {
  w: 14, h: 30, frames: 2, outline: true, solid: [[-3, -4, 6, 3]],
  draw: (p, frame) => {
    p.rect(6, 14, 2, 15, '#8d959c');
    p.box(1, 2, 12, 13, '#e8e4d6', '#ffffff', '#a9a49a');
    p.oval(7, 8, 3, 3, '#33404a');
    p.line(7, 8, frame ? 9 : 5, 6, '#fff3b0');
    p.rect(2, 12, 2, 2, frame ? '#6de07a' : '#a5382f');
    p.rect(0, 0, 14, 2, '#5b8aa8');
  },
};

/** One head on a pipe. The water it throws is drawn while it throws it. */
const sprinkler: Piece = {
  w: 9, h: 16, outline: true,
  draw: p => { p.rect(4, 4, 1, 12, '#a9adb5'); p.rect(2, 2, 5, 2, '#d9a441'); p.rect(3, 0, 3, 2, '#f4cf7c'); },
};

/** Where his line begins: a pole, a meter under a tin hat, and a wire that belongs to everybody. */
const meterPole: Piece = {
  w: 26, h: 74, outline: true, shade: 14, solid: [[-4, -5, 8, 4]],
  draw: p => {
    p.box(11, 4, 4, 70, '#a9a49a', '#d4cfc4', '#7a766c');
    p.rect(3, 9, 20, 2, '#5b5653');
    for (const x of [4, 12, 20]) { p.rect(x, 5, 2, 4, '#e8e4d6'); p.rect(x, 5, 2, 1, '#ffffff'); }
    p.box(6, 38, 14, 15, '#8fa0a8', '#c4d2d8', '#5f6e76');
    p.rect(8, 41, 10, 6, '#f4f6ee');
    for (let x = 9; x < 17; x += 2) p.rect(x, 43, 1, 2, INK);
    p.rect(8, 49, 3, 2, '#c43c33');
    p.rect(5, 35, 16, 3, '#6d7a80');
  },
};

/** Two poles, one grey box, eleven bulbs' worth of copper, and a village on it. Frames: working, dead. */
const transformer: Piece = {
  w: 54, h: 82, frames: 2, outline: true, shade: 42, solid: [[-21, -5, 6, 4], [15, -5, 6, 4]],
  draw: (p, frame) => {
    for (const x of [6, 43]) p.box(x, 2, 5, 80, '#a9a49a', '#d4cfc4', '#7a766c');
    p.rect(1, 9, 52, 2, '#5b5653');
    for (const x of [3, 14, 26, 38, 49]) p.rect(x, 5, 2, 4, '#f4eedb');
    p.rect(6, 47, 42, 3, '#6d6a66');
    p.box(15, 25, 24, 22, '#7f8f96', '#b9c8ce', '#54636a');
    for (let x = 17; x < 38; x += 3) p.rect(x, 30, 1, 15, '#54636a');
    for (const x of [19, 27, 34]) { p.rect(x, 18, 2, 7, '#c4502e'); p.rect(x, 16, 2, 2, '#f4eedb'); p.line(x, 16, x - 2, 9, '#2a2326'); }
    p.rect(20, 53, 14, 10, '#f0c04a');
    p.rect(20, 53, 14, 1, '#fff0a8');
    p.line(28, 55, 26, 58, '#c43c33'); p.line(26, 58, 29, 58, '#c43c33'); p.line(29, 58, 26, 61, '#c43c33');
    if (!frame) return;
    p.specks(13, 14, 28, 34, ['#1d1719', '#3a302c', '#26201f'], 300, 6);
    p.rect(18, 26, 9, 12, '#26201f', 0.7);
  },
};

/** A bamboo that holds the wire up, and has been promised that it is temporary. */
const stick: Piece = { w: 8, h: 34, draw: p => { p.rect(3, 1, 2, 33, '#b8995c'); p.rect(3, 1, 1, 33, '#dcc086'); for (const y of [9, 18, 27]) p.rect(3, y, 2, 1, '#8a6c38'); p.rect(1, 2, 6, 1, '#8a6c38'); } };

const LADDER_TOP = 4;
const ladder: Piece = {
  w: 14, h: 58, outline: true,
  draw: p => {
    for (const x of [2, 10]) p.box(x, LADDER_TOP, 2, 54, '#c9a060', '#ecd09a', '#8f6c38');
    for (let y = 9; y < 56; y += 7) p.rect(3, y, 8, 2, '#d9ae78');
  },
};

/** A board on two legs. Whoever painted it had measured the word first, but not the board. */
const nameBoard = (name: string, number: string, sold: boolean): Piece => ({
  w: 66, h: 34, outline: true, shade: 40, solid: [[-26, -4, 4, 3], [22, -4, 4, 3]],
  draw: p => {
    for (const x of [8, 54]) p.box(x, 14, 3, 20, '#8d6244', '#c79a6c', '#5f3f2a');
    const [paper, light, dark, ink] = sold ? ['#2f6f4a', '#5fa078', '#1f4a32', '#fff6e2'] : ['#f0d98a', '#fff3c0', '#b59a4a', '#a5281f'];
    p.box(1, 2, 64, 20, paper, light, dark);
    label(p, 33, 6, name, ink);
    label(p, 33, 14, sold ? `NO ${number}` : 'FOR SALE', sold ? '#f0d98a' : '#33404a');
  },
});

const BOARDS = { ribbon: ['THE RIBBON', '88-1'], long: ['THE LONG FIELD', '131'], corner: ['THE CORNER', '7'] } as const;

/** Everything on the farm that moves water, or would like to be paid for doing so. */
export const waterworks: PieceSet = {
  'diesel-pump': diesel, 'electric-pump': electric, 'burnt-pump': burnt, 'timer-box': timer, sprinkler, 'meter-pole': meterPole, transformer, ladder, stick,
  ...Object.fromEntries(Object.entries(BOARDS).flatMap(([id, [name, number]]) => [[`board-${id}`, nameBoard(name, number, true)], [`sale-${id}`, nameBoard(name, number, false)]])),
};
