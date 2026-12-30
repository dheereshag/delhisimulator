import { INK } from '../gali/masonry.ts';
import type { Pix, SpriteSet } from '../pix.ts';

function tyre(p: Pix, cx: number, cy: number): void {
  p.oval(cx, cy, 6, 6, '#26262a');
  p.oval(cx, cy, 3, 3, '#6d747b');
  p.oval(cx, cy, 1, 1, '#c9ced2');
  for (let a = 0; a < 12; a++) p.dot(cx + Math.cos(a * Math.PI / 6) * 5.6, cy + Math.sin(a * Math.PI / 6) * 5.6, '#4a4a52');
}

/** Scooter parts as they lie on the counter at Motor Works. */
export const scooterParts: SpriteSet = {
  horn: { w: 18, h: 12, outline: true, draw: (p) => {
    p.oval(4, 6, 3, 3, '#33302f');
    p.rect(6, 5, 6, 3, '#f2bd37');
    p.rect(6, 5, 6, 1, '#fff0a8');
    for (let i = 0; i < 4; i++) p.rect(12 + i, 4 - i, 1, 5 + i * 2, i > 2 ? '#b98a1c' : '#f2bd37');
  } },
  leds: { w: 14, h: 14, outline: true, draw: (p) => {
    p.oval(6, 6, 5, 5, '#5c6264');
    p.oval(6, 6, 4, 4, '#ffffff');
    for (const [x, y] of [[4, 4], [8, 4], [6, 6], [4, 8], [8, 8]]) p.dot(x, y, '#9fd4ff');
    p.line(4, 3, 7, 3, '#e6f4ff');
  } },
  box: { w: 18, h: 17, outline: true, draw: (p) => {
    p.box(1, 2, 16, 14, '#d8562e', '#f0957a', '#8f3218');
    p.rect(1, 5, 16, 1, '#8f3218');
    p.rect(5, 8, 8, 5, '#fff1cf');
    p.oval(9, 10, 2, 1, '#d8562e');
    p.rect(8, 4, 2, 3, INK);
  } },
  selfstart: { w: 15, h: 13, outline: true, draw: (p) => {
    p.box(1, 4, 10, 7, '#8d939a', '#d5dade', '#4a4e56');
    p.rect(3, 5, 1, 5, '#6d747b');
    p.rect(6, 5, 1, 5, '#6d747b');
    p.box(3, 1, 6, 3, '#b0702c', '#e8a860', '#6b401c');
    p.rect(11, 6, 3, 3, '#e8c84a');
    p.dot(12, 5, '#e8c84a');
    p.dot(12, 9, '#e8c84a');
  } },
  helmet: { w: 16, h: 15, outline: true, draw: (p) => {
    p.oval(7, 7, 6, 6, '#2b3145');
    p.rect(1, 7, 13, 5, '#2b3145');
    p.rect(8, 6, 7, 4, '#7f97a8');
    p.rect(9, 6, 5, 1, '#d5e6ee');
    p.rect(4, 2, 6, 1, '#f2bd37');
    p.rect(3, 12, 10, 1, '#191c28');
  } },
  tyres: { w: 22, h: 15, outline: true, draw: (p) => { tyre(p, 14, 7); tyre(p, 7, 7); } },
  carburettor: { w: 15, h: 14, outline: true, draw: (p) => {
    p.box(3, 3, 8, 6, '#c3cad0', '#f2f5f6', '#80868d');
    p.oval(11, 6, 2, 3, '#4a4e56');
    p.box(4, 9, 6, 4, '#8d939a', '#c3cad0', '#4a4e56');
    p.rect(6, 1, 2, 2, '#d8a13f');
    p.rect(1, 5, 2, 2, '#d8a13f');
  } },
  engine: { w: 19, h: 16, outline: true, draw: (p) => {
    p.box(2, 1, 9, 9, '#aeb5bc', '#e8ecee', '#5c6264');
    for (let y = 2; y < 9; y += 2) p.rect(1, y, 11, 1, '#5c6264');
    p.box(1, 9, 16, 6, '#7a828a', '#c3cad0', '#3a3c41');
    p.oval(13, 11, 2, 2, '#c4322c');
    p.dot(13, 11, '#ffd23c');
    p.line(11, 3, 17, 5, '#b0702c');
  } },
};
