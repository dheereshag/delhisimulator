import { DROPS } from '../../city/motion.ts';
import { INK, label, type Piece, type PieceSet } from './kit.ts';

/** The iron frame. The seats are sprites of their own, because they move. */
const swings: Piece = {
  w: 62, h: 46, solid: [[-30, -4, 6, 4], [24, -4, 6, 4]], shade: 0,
  draw: (p) => {
    p.rect(5, 2, 52, 3, '#e0452f');
    p.rect(5, 2, 52, 1, '#ff9a7a');
    for (const [top, left, right] of [[6, 1, 11], [55, 50, 60]]) {
      for (const [foot, color] of [[left, '#f0c04a'], [right, '#b98a2a']] as const) {
        p.line(top, 3, foot, 44, color);
        p.line(top + 1, 3, foot + 1, 44, color);
      }
    }
    for (const x of [16, 27, 34, 45]) p.rect(x, 5, 1, 2, '#53595c');
  },
};

/** A swing seat at five points of its arc, seen from the front: it only gets shorter and longer. */
const seat: Piece = {
  w: 14, h: 32, frames: 5,
  draw: (p, frame) => {
    const drop = DROPS[frame];
    for (const x of [1, 12]) p.rect(x, 0, 1, drop, '#8d959c');
    p.rect(0, drop, 14, 3, '#2f6fb0');
    p.rect(0, drop, 14, 1, '#7fb0e0');
  },
};

/** An elephant that has been smiling since 1994. */
const slide: Piece = {
  w: 62, h: 48, outline: true, solid: [[-29, -9, 40, 9]], shade: 56,
  draw: (p) => {
    p.rect(8, 16, 26, 30, '#7fa3b8');
    p.oval(21, 15, 13, 10, '#8fb8cc');
    p.oval(20, 13, 9, 6, '#a9d0e0');
    p.oval(11, 17, 6, 7, '#6a8ea3');
    p.oval(11, 17, 4, 5, '#e8a0a8');
    p.rect(23, 13, 3, 3, '#ffffff');
    p.rect(24, 14, 2, 2, INK);
    p.rect(10, 38, 7, 8, '#5f8297');
    p.rect(24, 38, 7, 8, '#5f8297');
    // Its trunk is the slide
    for (let i = 0; i < 28; i++) {
      const y = 17 + Math.round(26 * (1 - (1 - i / 27) ** 1.7));
      p.rect(31 + i, y - 2, 1, 2, '#c2e4ee');
      p.rect(31 + i, y, 1, 4, i % 7 < 1 ? '#8fb8cc' : '#a9d0e0');
      p.rect(31 + i, y + 4, 1, 1, '#5f8297');
    }
    p.rect(27, 22, 6, 2, '#fff6dd');
    for (let y = 20; y < 45; y += 5) p.rect(1, y, 8, 1, '#f0c04a');
    p.rect(1, 16, 1, 30, '#b98a2a');
    p.rect(7, 16, 1, 30, '#b98a2a');
  },
};

const seesaw: Piece = {
  w: 52, h: 22, frames: 3, solid: [[-5, -5, 10, 5]], shade: 40,
  draw: (p, frame) => {
    const tilt = [-5, 0, 5][frame];
    p.rect(24, 12, 5, 9, '#7a3550');
    p.rect(22, 19, 9, 2, '#53595c');
    for (let x = 0; x < 48; x++) {
      const y = 11 + Math.round(tilt * (x - 24) / 24);
      p.rect(2 + x, y, 1, 3, Math.floor(x / 8) % 2 ? '#f0c04a' : '#3f8f5a');
      p.rect(2 + x, y, 1, 1, '#fff1cf', 0.5);
      p.rect(2 + x, y + 3, 1, 1, INK);
    }
    for (const x of [7, 43]) p.rect(x, 7 + Math.round(tilt * (x - 26) / 24), 1, 5, '#53595c');
  },
};

/** The jhoola goes round as fast as the biggest child decides. */
const roundabout: Piece = {
  w: 44, h: 30, frames: 4, outline: true, solid: [[-17, -10, 34, 10]], shade: 42,
  draw: (p, frame) => {
    p.oval(22, 23, 20, 6, '#7a2f22');
    p.oval(22, 21, 20, 6, '#d9713f');
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + frame * Math.PI / 12;
      p.line(22, 21, 22 + Math.cos(angle) * 19, 21 + Math.sin(angle) * 5, '#ffe0a0');
    }
    p.rect(20, 4, 4, 17, '#2f6fb0');
    p.rect(20, 4, 1, 17, '#7fb0e0');
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + frame * Math.PI / 12;
      const [x, y] = [Math.round(22 + Math.cos(angle) * 17), Math.round(20 + Math.sin(angle) * 4)];
      p.rect(x, y - 9, 1, 9, '#f0c04a');
      p.line(22, 6, x, y - 9, '#f0c04a');
    }
    p.oval(22, 3, 3, 2, '#e0452f');
  },
};

/** Half-buried tyres, painted by the class of whenever. */
const tyreRow: Piece = {
  w: 60, h: 11, outline: true, solid: [[-28, -4, 56, 4]],
  draw: (p) => {
    for (let i = 0; i < 5; i++) {
      const x = 6 + i * 12;
      const color = ['#e0452f', '#f0c04a', '#3f8f5a', '#2f6fb0', '#e84a7a'][i];
      for (let dx = -5; dx <= 5; dx++) {
        const y = 10 - Math.round(Math.sqrt(27 - dx * dx) * 1.7);
        p.rect(x + dx, Math.max(1, y), 1, 10 - Math.max(1, y), color);
      }
      p.rect(x - 2, 6, 5, 4, '#3a3335');
      p.rect(x - 3, 2, 3, 1, '#ffffff', 0.5);
    }
  },
};

const sign: Piece = {
  w: 62, h: 34, outline: true, solid: [[-26, -4, 52, 4]], shade: 50,
  draw: (p) => {
    for (const x of [8, 51]) p.rect(x, 20, 3, 13, '#8d6244');
    p.box(1, 1, 60, 20, '#3f8fc8', '#bfe4ff', '#255f8a');
    label(p, 31, 4, 'KIDS PARK', '#ffffff');
    label(p, 31, 12, 'AGE 3 TO 12', '#ffe27a');
  },
};

export const play: PieceSet = { swings, seat, slide, seesaw, roundabout, 'tyre-row': tyreRow, 'park-sign': sign };
