import type { Figure } from '../life/body.ts';
import { HERO, heroSprite } from './hero.ts';
import { Pix, type Sprite, type SpriteSet } from './pix.ts';
import { street } from './street.ts';

export const TITLE = { w: 480, h: 270 } as const;
/** Skylines repeat after this many pixels, so they can drift forever. */
export const SKYLINE = 720;

const SKY = ['#231d47', '#2f2352', '#43295d', '#5c3063', '#7b3a62', '#9c475b', '#bf5a51', '#dc7549', '#ee9350', '#f6b063', '#f9c67c'];

/** A small repeatable dice, so the city is the same one every evening. */
function dice(seed: number): (n: number) => number {
  let s = seed * 48271;
  return (n) => (s = s * 16807 % 2147483647) % n;
}

function sky(p: Pix): void {
  const band = 19;
  for (let y = 0; y < p.h; y++) {
    const at = Math.min(SKY.length - 1.001, y / band);
    const mix = at - Math.floor(at);
    for (let x = 0; x < p.w; x++) {
      // Ordered dither between two bands, so the glow stays pixel art.
      const threshold = [0.12, 0.62, 0.37, 0.87][(x & 1) + 2 * (y & 1)];
      p.dot(x, y, SKY[Math.floor(at) + Number(mix > threshold)]);
    }
  }
  const roll = dice(9);
  for (let i = 0; i < 46; i++) p.dot(roll(p.w), roll(62), i % 3 ? '#b9a6d6' : '#fff3d0', 0.8);
  p.oval(332, 150, 34, 34, '#f7a45a', 0.35);
  p.oval(332, 150, 27, 27, '#ffcf7a');
  p.oval(332, 150, 22, 22, '#ffe2a0');
  for (const y of [148, 156, 163, 169]) p.rect(300, y, 64, 2, '#ee9350', 0.6);
}

function minar(p: Pix, x: number, ground: number, color: string): void {
  for (const [i, [height, width]] of [[34, 15], [22, 12], [17, 10], [11, 8], [9, 6]].entries()) {
    const top = ground - [34, 56, 73, 84, 93][i];
    p.rect(x - width / 2, top, width, height, color);
    p.rect(x - width / 2 - 2, top, width + 4, 2, color);
  }
  p.rect(x - 1, ground - 98, 2, 6, color);
}

function gate(p: Pix, x: number, ground: number, color: string): void {
  p.rect(x - 25, ground - 60, 50, 60, color);
  p.rect(x - 29, ground - 52, 58, 5, color);
  p.rect(x - 20, ground - 66, 40, 6, color);
  p.clear(x - 9, ground - 38, 18, 38);
  for (const [dx, dy, w] of [[-7, -41, 14], [-5, -43, 10], [-2, -44, 4]]) p.clear(x + dx, ground + dy, w, 4);
}

function dome(p: Pix, x: number, ground: number, r: number, color: string): void {
  p.rect(x - r - 5, ground - r, r * 2 + 10, r, color);
  p.oval(x, ground - r - 2, r, Math.round(r * 0.9), color);
  p.rect(x - 1, ground - r * 2 - 6, 2, 8, color);
  for (const side of [-1, 1]) p.rect(x + side * (r + 9) - 2, ground - r * 2, 4, r * 2, color);
}

function tower(p: Pix, x: number, ground: number, w: number, h: number, color: string, lit: string, roll: (n: number) => number): void {
  p.rect(x, ground - h, w, h, color);
  for (let y = ground - h + 4; y < ground - 4; y += 6) {
    for (let i = x + 3; i < x + w - 3; i += 5) if (roll(10) > 5) p.rect(i, y, 2, 3, lit, roll(10) > 3 ? 0.85 : 0.35);
  }
}

/** Monuments and towers, far away in the smog. */
function farSkyline(p: Pix): void {
  const color = '#8c4661';
  const roll = dice(4);
  for (let x = -6; x < SKYLINE; x += 22 + roll(20)) p.rect(x, p.h - 16 - roll(26), 18 + roll(16), 50, color);
  minar(p, 96, p.h - 14, color);
  gate(p, 300, p.h - 14, color);
  dome(p, 470, p.h - 14, 21, color);
  dome(p, 612, p.h - 14, 14, color);
}

function waterTank(p: Pix, x: number, y: number): void {
  p.rect(x, y - 9, 11, 9, '#1c1a26');
  p.rect(x + 1, y - 11, 9, 2, '#1c1a26');
}

function antenna(p: Pix, x: number, y: number): void {
  p.rect(x, y - 15, 1, 15, '#2a2036');
  p.rect(x - 4, y - 14, 9, 1, '#2a2036');
  p.rect(x - 3, y - 11, 7, 1, '#2a2036');
}

/** The colonies between here and there. */
function nearSkyline(p: Pix): void {
  const roll = dice(12);
  for (let x = -4; x < SKYLINE - 40;) {
    const w = 34 + roll(34);
    const h = 34 + roll(44);
    tower(p, x, p.h, w, h, ['#43294e', '#3a2547', '#4b2e52'][roll(3)], ['#ffc766', '#ffdf9a', '#9fd6e0'][roll(3)], roll);
    p.rect(x, p.h - h, w, 1, '#6d4164');
    if (roll(3)) waterTank(p, x + 5 + roll(w - 22), p.h - h);
    if (roll(2)) antenna(p, x + w - 8, p.h - h);
    x += w + (roll(3) ? 0 : 4 + roll(9));
  }
  p.rect(SKYLINE - 44, p.h - 40, 44, 40, '#3a2547');
}

function viaduct(p: Pix): void {
  p.rect(0, 0, p.w, 5, '#2c2038');
  p.rect(0, 0, p.w, 1, '#77506f');
  p.rect(0, 5, p.w, 2, '#1d1628');
  for (let x = 40; x < p.w; x += 120) {
    p.rect(x - 9, 7, 18, 4, '#2c2038');
    p.rect(x - 4, 11, 8, p.h, '#2c2038');
    p.rect(x - 4, 11, 1, p.h, '#54395a');
  }
}

function train(p: Pix): void {
  for (let car = 0; car < 4; car++) {
    const x = car * 47;
    p.box(x, 1, 46, 14, '#b9bdc8', '#e8e9ee', '#6d6f80');
    p.rect(x, 9, 46, 2, '#c8413c');
    for (let i = 0; i < 5; i++) p.rect(x + 3 + i * 9, 3, i % 2 ? 6 : 5, 5, i % 2 ? '#8f94a5' : '#ffe9ab');
    if (car < 3) p.rect(x + 46, 5, 1, 8, '#30273c');
  }
}

function parapet(p: Pix): void {
  p.rect(0, 30, p.w, p.h - 30, '#7a4a42');
  p.rect(0, 28, p.w, 5, '#a86a55');
  p.rect(0, 28, p.w, 1, '#d99472');
  p.rect(0, 33, p.w, 2, '#4f2f33');
  for (let y = 37, i = 0; y < p.h; y += 7, i++) {
    p.rect(0, y + 6, p.w, 1, '#5e3839');
    for (let x = i % 2 ? 8 : 0; x < p.w; x += 16) p.rect(x, y, 1, 6, '#5e3839');
  }
  p.specks(0, 36, p.w, p.h - 36, ['#8e594c', '#673e3b'], 900, 5);
}

function place(p: Pix, name: string, set: SpriteSet, x: number, y: number, frame = 0): void {
  p.offset(x, y);
  set[name].draw(p, frame);
  p.offset(0);
}

function bulbs(p: Pix): void {
  for (let i = 0; i <= 60; i++) {
    const x = i * 8;
    const y = Math.round(4 + 13 * Math.sin(Math.PI * (i % 20) / 20));
    p.line(x - 8, Math.round(4 + 13 * Math.sin(Math.PI * (((i || 1) - 1) % 20) / 20)), x, i % 20 ? y : 4, '#2a1c26');
    if (i % 4 === 2) p.oval(x, y + 3, 1, 2, ['#ffd66b', '#ff8a5c', '#8be0d4'][Math.floor(i / 4) % 3]);
  }
}

/** Whoever lives here now, with his back to us and his evening chai beside him. */
export const onTerrace = (figure: Figure): Sprite => ({ w: HERO.w, h: HERO.h, outline: true, draw: p => heroSprite({ ...figure, outfit: 'hoodie' }).draw(p, 3) });
/** Where he stands, from the top left corner of the terrace. */
export const TERRACE_SPOT = { x: 298, y: 0 } as const;

/** The edge of the terrace. */
function terrace(p: Pix): void {
  parapet(p);
  place(p, 'dog', street, 326, 21);
  p.box(420, 17, 14, 11, '#a8563c', '#c97552', '#6d3424');
  for (const [x, y] of [[422, 8], [427, 3], [431, 9], [425, 11], [429, 12]]) p.oval(x, y, 4, 4, y < 6 ? '#5f8f4e' : '#46743f');
  p.rect(288, 23, 5, 5, '#e9ddc8');
  p.rect(293, 24, 1, 3, '#e9ddc8');
}

const LETTER = 9;

function letters(p: Pix, x: number, y: number, message: string, scale: number, tuck: number, colors: { face: string; light: string; side: string }): void {
  const plain = new Pix(message.length * 5, 5);
  for (const [i, char] of [...message].entries()) plain.text(i * 5 - Math.round(i * tuck), 0, char, '#ffffff');
  const each = (paint: (px: number, py: number, row: number) => void): void => {
    for (let j = 0; j < 5; j++) for (let i = 0; i < plain.w; i++) if (plain.data[(j * plain.w + i) * 4 + 3]) paint(x + i * scale, y + j * scale, j);
  };
  each((px, py) => p.rect(px + 1, py + 3, scale + 2, scale + 2, '#1b1222'));
  each((px, py) => p.rect(px - 2, py - 2, scale + 4, scale + 4, '#1b1222'));
  each((px, py) => p.rect(px, py + 2, scale, scale, colors.side));
  each((px, py) => p.rect(px, py, scale, scale, colors.face));
  each((px, py, row) => { if (row === 0) p.rect(px, py, scale, Math.max(1, Math.floor(scale / 4)), colors.light); });
}

function logo(p: Pix): void {
  letters(p, 6, 6, 'DELHI', LETTER, 1, { face: '#ffc53d', light: '#ffeaa0', side: '#d2502f' });
  letters(p, 8, 62, 'SIMULATOR', 4, 0, { face: '#f4ecd8', light: '#ffffff', side: '#4c9a94' });
  // The painted tail of a truck, because nothing else says Delhi as loudly.
  p.box(6, 91, 178, 13, '#b8352f', '#e0604f', '#7c1f24');
  p.rect(8, 93, 174, 1, '#ffc53d');
  p.rect(8, 101, 174, 1, '#ffc53d');
  p.text(67, 95, 'HORN OK PLEASE', '#ffe9ab');
  for (const x of [15, 48, 142, 175]) p.oval(x, 97, 3, 3, '#ffc53d');
  for (const x of [15, 48, 142, 175]) p.oval(x, 97, 1, 1, '#b8352f');
}

function kite(p: Pix, frame: number): void {
  const [face, dark] = [['#ff5d5d', '#b93440'], ['#5fd0c5', '#2f8f8b'], ['#ffd15c', '#d18f2c']][frame];
  for (let y = 0; y < 13; y++) {
    const half = 6 - Math.abs(6 - y);
    for (let x = -half; x <= half; x++) p.dot(6 + x, y, x < 0 ? face : dark);
  }
  p.rect(6, 0, 1, 13, '#2a1c26');
  p.rect(5, 13, 3, 3, dark);
}

export const titleArt: SpriteSet = {
  sky: { w: TITLE.w, h: TITLE.h, draw: sky },
  far: { w: SKYLINE, h: 120, draw: farSkyline },
  near: { w: SKYLINE, h: 90, draw: nearSkyline },
  viaduct: { w: TITLE.w, h: 60, draw: viaduct },
  train: { w: 187, h: 16, draw: train },
  terrace: { w: TITLE.w, h: 70, draw: terrace },
  bulbs: { w: TITLE.w, h: 24, draw: bulbs },
  logo: { w: 190, h: 112, draw: logo },
  kite: { w: 13, h: 16, frames: 3, draw: kite },
};
