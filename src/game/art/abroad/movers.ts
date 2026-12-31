import { INK, type Piece } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

type Paint = (p: Pix, frame: number) => void;
type Tones = readonly [body: string, light: string, dark: string];
const WARM = '#ffe6b0';

/** A row of windows, by day in glass and by night in light. */
const windows = (p: Pix, xs: readonly number[], y: number, w: number, h: number, color: string): void => { for (const x of xs) p.rect(x, y, w, h, color); };
const steps = (from: number, to: number, by: number): number[] => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);

/** Carriages seen from the side, all of them on one picture. */
function train(cars: number, long: number, high: number, [body, light, dark]: Tones, stripe: string): Piece {
  const glass = (p: Pix, color: string): void => {
    for (let c = 0; c < cars; c++) windows(p, steps(c * long + 4, (c + 1) * long - 9, 7), Math.round(high * 0.25), 5, Math.round(high * 0.35), color);
  };
  return {
    w: cars * long, h: high, outline: true,
    draw: (p) => {
      for (let c = 0; c < cars; c++) {
        p.box(c * long + 1, 1, long - 2, high - 3, body, light, dark);
        p.rect(c * long + 1, Math.round(high * 0.68), long - 2, 2, stripe);
        p.rect(c * long + 6, high - 2, long - 12, 1, INK);
      }
      glass(p, '#3a4c5c');
    },
    lit: p => glass(p, WARM),
  };
}

/** Coming towards us, or going away. */
function car([body, light, dark]: Tones, front: boolean, sign?: string): Piece {
  const lights = (p: Pix): void => { for (const x of [4, 19]) p.rect(x, 14, 3, 2, front ? '#fff6d8' : '#ff4a3a'); };
  return {
    w: 26, h: 23, outline: true,
    draw: (p) => {
      p.box(5, 3, 16, 9, body, light, dark);
      p.rect(7, 5, 12, 6, '#33424f');
      p.line(8, 9, 11, 5, '#7f97a6');
      p.box(2, 11, 22, 8, body, light, dark);
      p.rect(9, 15, 8, 2, '#e8e4d8');
      for (const x of [3, 19]) p.rect(x, 19, 4, 3, INK);
      if (sign) p.rect(10, 1, 6, 2, sign);
      lights(p);
    },
    lit: (p) => { lights(p); if (sign) p.rect(10, 1, 6, 2, sign); },
  };
}

function wheel(p: Pix, x: number, y: number, r: number): void {
  p.oval(x, y, r, r, '#1e1e24');
  p.oval(x, y, r * 0.45, r * 0.45, '#8d959c');
}

const doubleDecker: Piece = {
  w: 112, h: 56, outline: true, shade: 104,
  draw: (p) => {
    p.box(2, 2, 108, 47, '#c8342c', '#ee6a58', '#8a1e1a');
    p.rect(2, 25, 108, 2, '#f4e6c0');
    windows(p, steps(6, 96, 13), 8, 11, 12, '#3a4c5c');
    windows(p, steps(6, 70, 13), 30, 11, 11, '#3a4c5c');
    p.box(86, 29, 10, 20, '#33424f', '#7f97a6', INK);
    p.rect(100, 30, 9, 11, '#3a4c5c');
    p.rect(98, 21, 12, 4, '#1e1e24');
    p.rect(30, 21, 52, 3, '#26409a');
    for (const x of [22, 88]) wheel(p, x, 49, 6);
  },
  lit: (p) => {
    windows(p, steps(6, 96, 13), 8, 11, 12, WARM);
    windows(p, steps(6, 70, 13), 30, 11, 11, WARM);
    p.rect(98, 21, 12, 4, '#ffb84a');
    p.rect(108, 43, 3, 3, '#fff6d8');
  },
};

const blackCab: Piece = {
  w: 56, h: 27, outline: true, shade: 52,
  draw: (p) => {
    p.box(13, 2, 27, 11, '#2b2f3a', '#5a6070', '#17191f');
    windows(p, [16, 28], 4, 10, 8, '#7f97a6');
    p.box(2, 11, 52, 10, '#2b2f3a', '#5a6070', '#17191f');
    p.rect(23, 0, 8, 3, '#ffb84a');
    for (const x of [12, 43]) wheel(p, x, 21, 5);
  },
  lit: (p) => { p.rect(23, 0, 8, 3, '#ffb84a'); p.rect(52, 13, 2, 3, '#fff6d8'); p.rect(2, 13, 2, 3, '#ff4a3a'); },
};

const cabin: Piece = {
  w: 24, h: 30, outline: true,
  draw: (p) => {
    p.rect(11, 0, 2, 9, '#4a505c');
    p.rect(6, 1, 12, 2, '#8d959c');
    p.box(2, 9, 20, 18, '#d8342c', '#f4786a', '#8a1e1a');
    p.rect(4, 12, 16, 7, '#9fc4d8');
    p.rect(11, 12, 1, 7, '#8a1e1a');
    p.rect(6, 15, 3, 4, '#3a4a5a');
    p.rect(14, 14, 3, 5, '#7a4a3a');
  },
  lit: p => p.rect(4, 12, 16, 7, WARM),
};

const steamer: Piece = {
  w: 96, h: 42, frames: 2, outline: true,
  draw: (p, frame) => {
    p.rect(44, 3, 7, 14, '#e8c04a');
    p.rect(44, 3, 7, 3, '#23262e');
    for (let i = 0; i < 3; i++) p.oval(40 - i * 8 - frame * 2, 3 + i % 2, 4 + i, 2, '#c8ccd0', 0.6);
    p.box(20, 15, 56, 8, '#f4f1ea', '#ffffff', '#b8b4aa');
    windows(p, steps(24, 70, 7), 17, 4, 4, '#3a4c5c');
    for (let i = 0; i < 12; i++) p.rect(4 + Math.max(0, i - 5) * 0.6, 24 + i, 88 - i * 1.6, 1, i < 2 ? '#c8342c' : i < 9 ? '#f4f1ea' : '#26386a');
    p.oval(48, 32, 9, 7, '#c89a3a');
    for (let k = 0; k < 6; k++) p.line(48, 32, 48 + Math.cos(k + frame / 2) * 8, 32 + Math.sin(k + frame / 2) * 6, '#7a4a20');
    p.rect(88, 14, 1, 11, '#5a4a3a');
    p.rect(82, 14, 6, 5, '#d8342c');
  },
  lit: p => windows(p, steps(24, 70, 7), 17, 4, 4, WARM),
};

/** A bench with a roof and an engine, full of people going to work. */
const ferry = (roof: string, hull: string, trim: string): Piece => ({
  w: 58, h: 27, frames: 2, outline: true,
  draw: (p, frame) => {
    p.rect(8, 2, 42, 3, roof);
    p.rect(8, 5, 42, 1, INK, 0.35);
    for (const x of [10, 29, 47]) p.rect(x, 5, 1, 12, '#8a6a44');
    for (const [i, color] of ['#c8543a', '#f4f1ea', '#3f6fa8', '#e8c04a', '#4a8a6a'].entries()) {
      p.rect(13 + i * 7, 11, 5, 6, color);
      p.rect(14 + i * 7, 7, 3, 4, ['#8f5b38', '#c89468', '#6d4430', '#b07a52', '#dcae86'][i]);
    }
    for (let i = 0; i < 8; i++) p.rect(1 + i * 0.8, 16 + i, 56 - i * 1.8, 1, i < 2 ? trim : hull);
    p.rect(2, 24 + frame, 14, 1, '#ffffff', 0.5);
    p.rect(30, 25 - frame, 18, 1, '#ffffff', 0.4);
  },
  lit: p => { p.rect(27, 5, 4, 2, '#fff2c0'); },
});

const swan: Piece = {
  w: 20, h: 17, frames: 2, outline: true,
  draw: (p, frame) => {
    p.oval(8, 11, 7, 4, '#f8f8f4');
    p.oval(7, 9 - frame, 5, 3, '#ffffff');
    p.line(14, 10, 15, 4, '#f8f8f4');
    p.line(15, 10, 16, 4, '#ffffff');
    p.rect(15, 2, 3, 3, '#ffffff');
    p.rect(18, 3, 2, 1, '#e8823a');
    p.dot(17, 3, INK);
  },
};

const otters: Piece = {
  w: 116, h: 12, frames: 2, outline: true,
  draw: (p, frame) => {
    for (let i = 0; i < 8; i++) {
      const x = i < 7 ? 34 + i * 11 : 4;
      const y = 5 + (i + frame) % 2;
      p.oval(x, y + 2, 5, 2, '#5a3f2c');
      p.rect(x + 3, y - 2, 4, 4, '#7a5638');
      p.rect(x + 5, y, 2, 2, '#e0c8a4');
      p.dot(x + 5, y - 1, INK);
      p.rect(x - 8, y + 4, 9, 1, '#ffffff', 0.5);
      // Number Twelve has a fish
      if (i === 7) p.rect(x + 7, y, 5, 2, '#b8c8d0');
    }
  },
};

const gull: Piece = {
  w: 16, h: 9, frames: 2, outline: true,
  draw: (p, frame) => {
    p.rect(6, 4, 6, 2, '#f8f8f4');
    p.dot(12, 4, '#e8a83a');
    p.line(8, 4, 3, frame ? 7 : 1, '#c8ccd0');
    p.line(9, 4, 13, frame ? 7 : 1, '#e8ecee');
  },
};

const speck = (w: number, h: number, draw: Paint, frames = 1): Piece => ({ w, h, frames, draw });
const LEAVES = ['#c8442c', '#e8a83a', '#a83424'];

/** Everything that moves on its own, in all countries, by the name of its picture. */
export const MOVERS: Readonly<Record<string, Piece>> = {
  loopTrain: train(6, 40, 13, ['#d8dcd8', '#ffffff', '#9aa0a4'], '#4aa04a'),
  brickTrain: train(4, 60, 22, ['#e8ecee', '#ffffff', '#9aa0a4'], '#e8782a'),
  taxiFront: car(['#e8b83a', '#ffe08a', '#a87a1a'], true, '#ffffff'), taxiBack: car(['#2f6a4a', '#5a9a74', '#1a4430'], false, '#fff0b0'),
  vanFront: car(['#e8ecee', '#ffffff', '#a8b0b4'], true), vanBack: car(['#8ab4dc', '#bcd8f0', '#5a84ac'], false),
  doubleDecker, blackCab, cabin, steamer, swan, otters, gull,
  bumboat: ferry('#c8543a', '#3a5a4a', '#e8c04a'), abra: ferry('#e8dcc0', '#8a5a34', '#c89a5a'),
  flake: speck(2, 2, p => p.rect(0, 0, 2, 2, '#ffffff')), flakeSmall: speck(1, 1, p => p.dot(0, 0, '#e8f2fc')),
  petal: speck(4, 3, (p, f) => p.rect(f, 1, 3, f ? 1 : 2, f ? '#ffd8e4' : '#f8b4c8'), 2),
  leaf: speck(4, 4, (p, f) => { p.rect(f % 2, 1, 3, 2, LEAVES[f >> 1]); p.dot(1, f % 2 ? 0 : 3, LEAVES[f >> 1]); }, 6),
  firefly: speck(3, 3, (p) => { p.rect(0, 0, 3, 3, '#c8f07a', 0.35); p.dot(1, 1, '#f4ffc8'); }),
};

const HERE = {
  tokyo: 'loopTrain taxiFront taxiBack vanFront vanBack', kyoto: '', alps: 'steamer cabin swan', singapore: 'bumboat otters', dubai: 'abra gull', london: 'brickTrain doubleDecker blackCab gull',
} as const;
const EVERYWHERE = 'flake flakeSmall petal leaf firefly';
export const moversOf = (land: keyof typeof HERE): Record<string, Piece> =>
  Object.fromEntries(`${HERE[land]} ${EVERYWHERE}`.trim().split(' ').map(name => [name, MOVERS[name]]));
