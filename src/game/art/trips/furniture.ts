import { INK, label, type Piece } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { fade } from './kit.ts';

/** The way back down to the trains, the same in every part of town. */
export const metroStair = (name: string): Piece => ({
  w: 74, h: 72, outline: true, shade: 64, solid: [[-35, -16, 12, 16], [23, -16, 12, 16], [-23, -16, 46, 8]], lamps: [{ x: 0, y: -40, scale: 0.7, tint: 0xdfeaff }],
  draw: (p) => {
    p.box(3, 18, 68, 9, '#e8e6dc', '#ffffff', '#8f9490');
    p.rect(3, 21, 68, 2, '#2f5f9a');
    p.rect(37 - name.length * 2 - 2, 19, name.length * 4 + 3, 7, '#e8e6dc');
    label(p, 37, 20, name, '#26303c');
    p.rect(7, 27, 60, 44, '#26282f');
    for (let i = 0; i < 9; i++) p.box(14, 34 + i * 4, 46, 4, i % 2 ? '#8f9496' : '#7d8286', '#c9ced0', '#4b5054');
    fade(p, 14, 27, 46, 26, INK, 0.85, 0);
    for (const x of [5, 60]) {
      p.rect(x, 27, 9, 44, '#c9cdc8');
      p.rect(x, 27, 2, 44, '#f1f4ee');
      p.rect(x + 7, 27, 2, 44, '#8f9490');
      p.rect(x, 56, 9, 2, '#e0a21f');
    }
    p.rect(35, 0, 3, 18, '#7d868c');
    metroSign(p);
  },
  lit: (p) => {
    p.rect(3, 18, 68, 9, '#eef4ff', 0.6);
    label(p, 37, 20, name, '#26303c');
    metroSign(p);
    p.rect(14, 36, 46, 34, '#dfeaff', 0.2);
  },
});

function metroSign(p: Pix): void {
  p.box(26, 0, 21, 13, '#2f5f9a', '#7fb0e0', '#1a3a64');
  p.text(35, 4, 'M', '#ffffff');
}

/** A cast-iron lamp from when the city was expecting visitors. */
export const oldLamp: Piece = {
  w: 23, h: 66, outline: true, shade: 10, solid: [[-2, -3, 4, 3]], lamps: [{ x: 0, y: -57, scale: 0.75, tint: 0xffdca0 }],
  draw: (p) => {
    p.rect(10, 14, 3, 48, '#3f4a46');
    p.rect(10, 14, 1, 48, '#7d8f88');
    p.rect(8, 60, 7, 5, '#3f4a46');
    p.rect(9, 44, 5, 2, '#5b6a64');
    p.rect(4, 15, 15, 1, '#3f4a46');
    for (const x of [2, 16]) {
      p.box(x, 6, 5, 8, '#f4e6bc', '#fffbe8', '#b9a878');
      p.rect(x - 1, 5, 7, 1, '#3f4a46');
      p.rect(x + 2, 3, 1, 2, '#3f4a46');
    }
    p.box(9, 1, 5, 10, '#f4e6bc', '#fffbe8', '#b9a878');
    p.rect(8, 11, 7, 2, '#3f4a46');
  },
  lit: (p) => {
    for (const [x, y, h] of [[2, 6, 8], [16, 6, 8], [9, 1, 10]] as const) {
      p.rect(x - 1, y - 1, 7, h + 2, '#ffd98a', 0.4);
      p.rect(x, y, 5, h, '#fff3c8');
    }
  },
};

export const parkBench: Piece = {
  w: 36, h: 19, outline: true, shade: 34, solid: [[-16, -6, 32, 5]],
  draw: (p) => {
    for (const y of [2, 5, 8]) p.box(2, y, 32, 2, '#8d6244', '#c99a6b', '#5f402c');
    p.box(1, 11, 34, 3, '#a0714f', '#d8ac78', '#5f402c');
    for (const x of [3, 30]) {
      p.rect(x, 1, 2, 17, '#3f4a46');
      p.rect(x, 1, 1, 17, '#7d8f88');
    }
  },
};

export const bin: Piece = {
  w: 13, h: 18, outline: true, shade: 12, solid: [[-5, -4, 10, 4]],
  draw: (p) => {
    p.box(2, 4, 9, 13, '#3f8f5a', '#7fc08a', '#24593a');
    p.box(1, 2, 11, 3, '#2f6f44', '#7fc08a', '#24593a');
    p.text(5, 8, 'U', '#ffffff');
  },
};

interface Cart { color: string; sign: string; ink: string; umbrella: readonly [string, string]; load: (p: Pix) => void }

/** A box on three wheels, an umbrella, and one man who has heard every joke about the weather. */
export function pushCart({ color, sign, ink, umbrella: [one, two], load }: Cart): Piece {
  return {
    w: 48, h: 60, outline: true, shade: 44, solid: [[-20, -12, 40, 12]], lamps: [{ x: 0, y: -30, scale: 0.4, tint: 0xffe0b0 }],
    draw: (p) => {
      for (const x of [11, 37]) {
        p.oval(x, 53, 5, 5, '#231f20');
        p.oval(x, 53, 3, 3, '#a9b0b4');
        p.dot(x, 53, '#231f20');
      }
      p.rect(23, 11, 2, 28, '#c9ced0');
      for (let y = 0; y < 11; y++) {
        const half = Math.round(Math.sqrt(1 - ((10 - y) / 11) ** 2) * 22);
        for (let x = -half; x <= half; x++) p.dot(24 + x, 1 + y, Math.floor((x / Math.max(1, half) + 1) * 3.49) % 2 ? two : one);
      }
      for (let x = 3; x < 45; x += 6) p.rect(x, 12, 4, 2, (x - 3) / 6 % 2 ? one : two);
      p.box(3, 36, 42, 16, color, '#ffffff', INK);
      p.rect(3, 37, 42, 1, '#ffffff', 0.4);
      p.rect(23 - sign.length * 2, 41, sign.length * 4 + 3, 8, '#fff6e0');
      label(p, 24, 43, sign, ink);
      load(p);
    },
    lit: (p) => {
      p.rect(23 - sign.length * 2, 41, sign.length * 4 + 3, 8, '#fff6e0', 0.8);
      label(p, 24, 43, sign, ink);
      p.rect(4, 26, 40, 10, '#ffe0a0', 0.18);
    },
  };
}

export const bush: Piece = {
  w: 30, h: 20, outline: true, shade: 28, solid: [[-12, -6, 24, 6]],
  draw: (p) => {
    for (const [x, y, rx, ry, c] of [[9, 12, 8, 6, '#2f5a3a'], [21, 12, 8, 6, '#2f5a3a'], [15, 9, 9, 7, '#2f5a3a'], [8, 10, 6, 4, '#4f7f44'], [20, 10, 6, 4, '#4f7f44'], [14, 6, 7, 4, '#6fa04e'], [12, 5, 3, 2, '#a5c866']] as const) p.oval(x, y, rx, ry, c);
    p.specks(4, 4, 22, 14, ['#a5c866', '#24462e'], 26, 5, 0.8);
  },
};

/** Views of the place you are standing in, and somewhere to send them. */
export const cardRack: Piece = {
  w: 34, h: 38, outline: true, shade: 28, solid: [[-14, -5, 28, 5]],
  draw: (p) => {
    p.box(2, 3, 17, 26, '#7d868c', '#b8c0c4', '#4b5054');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      p.rect(4 + i * 7, 5 + j * 6, 6, 5, ['#8fc8e8', '#f0c890', '#e0a0a8', '#a8d0a0'][(i + j) % 4]);
      p.rect(4 + i * 7, 8 + j * 6, 6, 2, ['#5a8a4a', '#b0603a', '#7a5a8a', '#3f7d96'][(i * 2 + j) % 4]);
    }
    p.rect(5, 29, 2, 8, '#4b5054');
    p.rect(14, 29, 2, 8, '#4b5054');
    p.box(21, 9, 11, 26, '#c8342c', '#f0786a', '#8a1a1a');
    p.rect(20, 7, 13, 3, '#8a1a1a');
    p.rect(23, 14, 7, 2, INK);
    p.rect(23, 19, 7, 5, '#f4ecd8');
    p.rect(22, 35, 9, 2, '#3a2a28');
  },
};
