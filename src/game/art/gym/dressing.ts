import type { Pix, Sprite, SpriteSet } from '../pix.ts';
import { INK } from '../landmarks/kit.ts';

/** A pair of dumb-bells seen from the end, as somebody left them on a shelf. */
function pairOf(p: Pix, x: number, y: number, size: number, color: string, light: string): void {
  for (const dx of [0, 6]) {
    p.rect(x + dx, y - size, 5, size, INK);
    p.rect(x + dx + 1, y - size + 1, 3, size - 1, color);
    p.rect(x + dx + 1, y - size + 1, 1, size - 1, light);
  }
}

interface Shelf { frame: string; edge: string; colors: readonly (readonly [color: string, light: string])[] }

/** Two shelves, lightest pairs on top. */
const dumbbells = ({ frame, edge, colors }: Shelf): Sprite => ({ w: 78, h: 28, outline: true, draw: p => {
  for (const x of [3, 72]) p.rect(x, 4, 3, 23, frame);
  for (const [row, y] of [10, 23].entries()) {
    p.rect(1, y, 76, 3, frame);
    p.rect(1, y, 76, 1, edge);
    for (let i = 0; i < 6; i++) pairOf(p, 5 + i * 11 + i % 2, y, 5 + row * 2 + Number(i > 2), ...colors[(i + row) % colors.length]);
  }
} });

const leaf = (p: Pix, x: number, y: number, dx: number, dy: number, color: string): void => {
  p.line(x, y, x + dx, y + dy, color);
  p.line(x, y + 1, x + dx, y + dy + 1, color);
};

/** What stands about in the three rooms and has no exercise attached to it. */
export const dressing = {
  // Popular Welding Works
  tyres: { w: 26, h: 24, outline: true, draw: p => {
    for (const [i, y] of [17, 12, 7].entries()) {
      const x = 12 + i % 2;
      p.oval(x, y + 1, 11, 5, '#17131a');
      p.oval(x, y, 11, 5, '#35323b');
      p.oval(x - 1, y - 1, 9, 3, '#4a4651');
      p.oval(x, y - 1, 5, 2, '#17131a');
    }
  } },
  cylinders: { w: 27, h: 33, outline: true, draw: p => {
    for (const [x, color, light] of [[2, '#3f5f8a', '#6f93bd'], [14, '#a03a34', '#d0685a']] as const) {
      p.oval(x + 4, 10, 4, 4, color);
      p.rect(x, 10, 9, 21, color);
      p.rect(x + 1, 9, 2, 21, light);
      p.rect(x + 3, 3, 3, 4, '#c4994a');
      p.rect(x, 24, 9, 1, INK, 0.4);
    }
    p.line(7, 4, 13, 8, '#d8a03a');
    p.line(13, 8, 16, 4, '#d8a03a');
  } },
  workbench: { w: 60, h: 34, outline: true, draw: p => {
    for (const x of [4, 52]) p.rect(x, 17, 4, 16, '#5a3f2c');
    p.rect(6, 25, 48, 2, '#46301f');
    p.rect(1, 13, 58, 5, '#8a6a4a');
    p.rect(1, 13, 58, 1, '#b08a62');
    // Half a gate. The other half is what they are standing on.
    for (let x = 6; x < 35; x += 5) p.rect(x, 2, 2, 11, '#75828c');
    p.rect(5, 2, 31, 2, '#a3b0b8');
    p.oval(21, 8, 3, 3, '#c4994a');
    p.rect(42, 7, 10, 6, '#3f5f8a');
    p.rect(44, 9, 6, 2, '#7fd0ea');
    p.rect(12, 21, 9, 4, '#7d5c34');
    p.rect(30, 22, 14, 3, '#4c5560');
  } },
  waterpot: { w: 18, h: 29, outline: true, draw: p => {
    for (const x of [3, 13]) p.rect(x, 18, 2, 10, '#5a3428');
    p.rect(2, 18, 14, 2, '#7a4a34');
    p.oval(9, 12, 7, 6, '#b0603c');
    p.oval(7, 10, 3, 3, '#d08a5c');
    p.rect(6, 4, 6, 3, '#8f4a30');
    p.rect(4, 3, 10, 2, '#c8ccd2');
    p.rect(8, 1, 3, 2, '#e8ecef');
  } },
  oilplant: { w: 20, h: 26, outline: true, draw: p => {
    for (const [dx, dy, color] of [[-7, -9, '#3f6a3c'], [7, -8, '#5f8a4a'], [-4, -13, '#5f8a4a'], [4, -13, '#3f6a3c'], [0, -11, '#7aa85c']] as const) leaf(p, 10, 15, dx, dy, color);
    p.rect(5, 15, 10, 10, '#c4994a');
    p.rect(5, 15, 10, 2, '#e8c878');
    p.rect(6, 19, 8, 3, '#a03a34');
  } },
  painttins: { w: 52, h: 14, outline: true, draw: p => {
    for (const [i, color] of ['#5f8a9a', '#c4994a', '#8f9a5a'].entries()) {
      const [x, tall] = [2 + i * 17, 6 + i];
      p.rect(x + 3, 13 - (tall >> 1), 9, 2, '#a39a90');
      for (const dx of [0, 10]) {
        p.rect(x + dx, 13 - tall, 4 + (i >> 1), tall, color);
        p.rect(x + dx, 13 - tall, 4 + (i >> 1), 1, '#d8d2c6');
      }
    }
  } },
  // FitTown
  'dumbbells-fittown': dumbbells({ frame: '#e8e2dc', edge: '#ffffff', colors: [['#d93a7c', '#ff86b4'], ['#e2701f', '#ffac66'], ['#7a2fa0', '#b06ad0'], ['#2f8f8a', '#6ac8bc']] }),
  ball: { w: 25, h: 24, outline: true, draw: p => {
    p.oval(12, 12, 11, 11, '#d93a7c');
    p.oval(12, 10, 9, 8, '#ea5f98');
    p.oval(8, 7, 3, 2, '#ffc0d8');
    p.rect(3, 13, 19, 1, '#a82560');
    p.rect(5, 17, 15, 1, '#a82560');
  } },
  cooler: { w: 16, h: 38, outline: true, draw: p => {
    p.rect(4, 1, 8, 12, '#8cc6e4');
    p.rect(5, 2, 2, 10, '#d4eefa');
    p.rect(4, 7, 8, 1, '#5f9cc0');
    p.rect(1, 13, 14, 24, '#eef0f2');
    p.rect(12, 13, 3, 24, '#c0c6cc');
    p.rect(3, 17, 8, 6, '#3a4650');
    p.rect(4, 18, 2, 2, '#5a9fd8');
    p.rect(8, 18, 2, 2, '#d0402c');
    p.rect(3, 27, 8, 1, '#c0c6cc');
  } },
  /** Everybody has put his face through it once. */
  standee: { w: 26, h: 40, outline: true, draw: p => {
    p.rect(5, 36, 16, 3, '#b08a62');
    p.rect(9, 24, 8, 13, '#e2701f');
    p.rect(8, 14, 10, 11, '#c98d62');
    p.rect(3, 14, 6, 4, '#c98d62');
    p.rect(17, 14, 6, 4, '#c98d62');
    p.rect(2, 8, 4, 8, '#dba67c');
    p.rect(20, 8, 4, 8, '#c98d62');
    p.rect(12, 15, 1, 8, '#96623e');
    for (const y of [18, 21]) p.rect(10, y, 6, 1, '#96623e');
    p.oval(13, 7, 5, 6, '#2a2024');
    p.oval(13, 8, 3, 3, '#6a5a60');
    p.rect(8, 28, 10, 5, '#ffffff');
    p.text(9, 28, 'ME', '#d93a7c');
  } },
  // TwentyFour
  'dumbbells-twentyfour': dumbbells({ frame: '#526373', edge: '#c4e2ee', colors: [['#343f4a', '#7a8c9a'], ['#2b3640', '#6d818f']] }),
  palm: { w: 32, h: 44, outline: true, draw: p => {
    p.rect(15, 14, 2, 18, '#4a5a48');
    for (const [dx, dy, color] of [[-13, 4, '#2f5a50'], [13, 3, '#4f8a74'], [-11, -5, '#4f8a74'], [11, -6, '#2f5a50'], [-5, -11, '#6aa88c'], [6, -11, '#4f8a74'], [0, -13, '#6aa88c']] as const) leaf(p, 16, 15, dx, dy, color);
    p.rect(10, 31, 12, 12, '#dfe8ec');
    p.rect(10, 31, 3, 12, '#ffffff');
    p.rect(19, 31, 3, 12, '#9ab4c0');
  } },
  sofa: { w: 68, h: 28, outline: true, draw: p => {
    p.rect(2, 2, 64, 14, '#3a4a58');
    p.rect(2, 2, 64, 2, '#5a6e7e');
    p.rect(33, 4, 1, 12, '#26323c');
    p.rect(6, 15, 56, 7, '#4a5c6a');
    p.rect(6, 15, 56, 1, '#6d818f');
    for (const x of [1, 60]) p.rect(x, 9, 7, 14, '#46586a');
    for (const x of [5, 60]) p.rect(x, 23, 3, 4, '#c4e2ee');
    // A bag, and the sleeve of somebody who only sat down for a minute.
    p.rect(42, 8, 14, 9, '#c8a8f0');
    p.rect(42, 8, 14, 2, '#e4d2fb');
    p.rect(46, 5, 6, 3, '#8f74b8');
  } },
  /** Lit from in front, for the shoes. */
  tripod: { w: 18, h: 34, outline: true, draw: p => {
    p.oval(9, 8, 7, 7, '#eaffff');
    p.oval(9, 8, 5, 5, '#22303b');
    p.rect(7, 4, 5, 9, '#0c141c');
    p.rect(8, 5, 3, 7, '#c8a8f0');
    p.rect(8, 15, 2, 9, '#8fa3b0');
    p.line(9, 23, 3, 32, '#8fa3b0');
    p.line(9, 23, 15, 32, '#6d818f');
    p.line(9, 23, 9, 31, '#6d818f');
  } },
} satisfies SpriteSet;
export type DressingId = keyof typeof dressing;
