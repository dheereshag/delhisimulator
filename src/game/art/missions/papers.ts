import { INK, label, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;
const PAPER = ['#fbf5e6', '#ffffff', '#cbbf9f'] as const;

/** A life, in the order in which the aunts have brought it. */
const THINGS: readonly Draw[] = [
  p => { p.box(4, 3, 10, 12, '#34507a', '#6f90c0', '#1f3050'); p.rect(1, 4, 3, 9, '#2a4166'); p.rect(14, 4, 3, 9, '#2a4166'); p.rect(8, 4, 2, 11, '#1f3050'); },
  p => { p.box(5, 5, 8, 10, '#c8742a', '#f0b060', '#8a4a14'); p.rect(6, 2, 6, 3, '#d8b13a'); p.rect(6, 8, 6, 3, PAPER[0]); },
  p => { p.box(3, 10, 13, 5, '#8a3540', '#c86a70', '#5a1f28'); p.box(4, 6, 12, 4, '#3f6fa0', '#7fb0e0', '#274a70'); p.box(3, 2, 11, 4, '#3f8a5a', '#7fc090', '#28603a'); },
  p => { p.box(3, 6, 12, 9, '#aeb9c0', '#eef4f6', '#6d7880'); p.rect(5, 3, 8, 3, '#8d959c'); p.rect(8, 1, 2, 2, INK); p.rect(15, 8, 3, 2, INK); },
  p => { p.box(2, 2, 14, 13, '#a8843f', '#e8c870', '#6a5020'); p.rect(4, 4, 10, 9, '#cfe4f0'); p.rect(6, 7, 3, 6, '#8a3540'); p.rect(10, 6, 3, 7, '#34507a'); p.dot(7, 6, '#a87048'); p.dot(11, 5, '#a87048'); },
  p => { p.line(4, 2, 4, 8, '#33363f'); p.line(13, 2, 13, 8, '#33363f'); p.line(4, 8, 8, 12, '#33363f'); p.line(13, 8, 9, 12, '#33363f'); p.oval(12, 13, 3, 2, '#aeb9c0'); },
  p => { p.box(2, 5, 15, 10, '#c8506a', '#f0a0b8', '#8a2f44'); p.rect(2, 9, 15, 2, '#f0c04a'); p.rect(5, 5, 2, 10, '#f0c04a'); },
  p => { p.box(2, 9, 7, 6, '#4a4440', '#7a746c', '#26221f'); p.box(10, 9, 7, 6, '#4a4440', '#7a746c', '#26221f'); p.rect(3, 6, 4, 3, '#4a4440'); p.rect(11, 6, 4, 3, '#4a4440'); },
  p => { p.box(5, 9, 8, 4, '#d8a83a', '#fff0a8', '#8a6414'); p.rect(7, 13, 4, 2, '#8a6414'); p.rect(8, 5, 2, 4, '#ff9a3a'); p.dot(8, 4, '#ffe08a'); },
  p => { for (const y of [2, 6, 10]) p.box(4, y, 10, 4, '#aeb9c0', '#eef4f6', '#6d7880'); p.rect(2, 3, 1, 11, '#6d7880'); p.rect(15, 3, 1, 11, '#6d7880'); },
];

function road(p: Pix, clock: string): void {
  p.box(1, 1, 76, 52, '#cfd6d8', '#ffffff', '#6d7880');
  p.rect(4, 4, 70, 46, '#5a5f66');
  p.rect(4, 4, 70, 14, '#9fc0cc');
  p.rect(4, 16, 70, 4, '#8a8272');
  for (let x = 8; x < 70; x += 14) p.rect(x, 44, 7, 2, '#efe9d8');
  p.rect(48, 5, 25, 9, INK);
  label(p, 61, 7, clock, '#ff7a4a');
}

function rider(p: Pix, x: number, plate: string, heads: readonly string[]): void {
  for (const wheel of [x, x + 21]) { p.oval(wheel, 41, 4, 4, INK); p.oval(wheel, 41, 1, 1, '#aeb9c0'); }
  p.box(x - 1, 32, 23, 7, '#aeb9c0', '#ffffff', INK);
  heads.forEach((color, i) => { p.rect(x + 4 + i * 6, 25, 5, 8, '#7a746c'); p.oval(x + 6 + i * 6, 22, 3, 3, color); });
  p.box(5, 21, 21, 9, '#f0c04a', '#ffe08a', INK);
  label(p, 16, 23, plate, INK);
}

/** What the camera saw. Each of them has the answer in it somewhere. */
const TICKETS: readonly Draw[] = [
  p => { road(p, '9:40'); rider(p, 34, '4207', ['#c8342c']); },
  p => { road(p, '6:15'); rider(p, 34, '4201', ['#33363f', '#a87048', '#a87048']); },
  p => { road(p, '7:05'); p.rect(30, 30, 4, 20, '#ffffff'); rider(p, 36, '4207', ['#c8342c']); p.rect(66, 18, 5, 12, INK); p.rect(67, 20, 3, 3, '#ff4a3a'); },
];

export const papers: PieceSet = {
  thing: { w: 20, h: 18, frames: THINGS.length, outline: true, draw: (p, frame) => THINGS[frame](p) },
  ticket: { w: 78, h: 54, frames: TICKETS.length, outline: true, draw: (p, frame) => TICKETS[frame](p) },
  /** What Bittu's hands say. */
  sign: {
    w: 20, h: 18, frames: 3, outline: true,
    draw: (p, frame) => {
      p.box(1, 1, 18, 14, ...PAPER);
      if (frame === 0) { p.rect(8, 3, 4, 8, '#3f8f5a'); p.rect(6, 5, 8, 2, '#3f8f5a'); p.rect(5, 6, 3, 2, '#3f8f5a'); p.rect(12, 6, 3, 2, '#3f8f5a'); }
      if (frame === 1) { p.rect(5, 7, 10, 2, '#c8342c'); p.rect(5, 4, 3, 3, '#c8342c'); p.rect(12, 9, 3, 3, '#c8342c'); }
      if (frame === 2) { p.rect(7, 4, 2, 8, '#d8a83a'); p.rect(11, 4, 2, 8, '#d8a83a'); }
    },
  },
};
