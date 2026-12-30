import type { Pose } from '../../minigames/date/rules/statues.ts';
import { POSES } from '../../minigames/date/rules/statues.ts';
import type { Book } from '../../minigames/date/rules/shelf.ts';
import type { Water } from '../../minigames/date/rules/puri.ts';
import { mix } from '../figure/solid.ts';
import { Pix, type Sprite, type SpriteSet } from '../pix.ts';

export const WATER: Readonly<Record<Water, string>> = { mint: '#5fae4a', tamarind: '#8a4a24', garlic: '#d8402f', lemon: '#f0cf3f' };
const SPINE: Readonly<Record<Book['color'], string>> = { red: '#c04a3a', blue: '#3f6fa0', green: '#4f8a52', yellow: '#dfae3a' };

/** A paper cup from the side, with the tea leaning in it. */
export function cup(tea: number, slosh: number): Pix {
  const p = new Pix(30, 36);
  for (let y = 0; y < 32; y++) {
    const inset = Math.round(y / 8);
    p.rect(3 + inset, 3 + y, 24 - inset * 2, 1, y % 32 > 12 && y % 32 < 20 ? '#c8502f' : '#f3ead8');
    p.rect(3 + inset, 3 + y, 3, 1, '#ffffff');
    p.rect(24 - inset, 3 + y, 3, 1, '#c9b89c');
  }
  p.rect(6, 6, 18, 24, '#3a2620');
  for (let x = 0; x < 18; x++) {
    const top = Math.round(7 + (1 - tea) * 21 + (x - 9) * slosh * 0.7);
    p.rect(6 + x, Math.max(6, top), 1, Math.max(0, 30 - Math.max(6, top)), '#b8743a');
    if (tea > 0.02) p.rect(6 + x, Math.max(6, top), 1, 2, '#e0a868');
  }
  p.outline();
  return p;
}

function sign(p: Pix, x: number, y: number, kind: Book['sign'], ink: string): void {
  if (kind === 'moon') { p.oval(x + 3, y + 3, 3, 3, ink); p.clear(x + 4, y + 1, 3, 3); }
  if (kind === 'tree') { p.oval(x + 3, y + 2, 3, 2, ink); p.rect(x + 3, y + 4, 1, 3, ink); }
  if (kind === 'boat') { p.rect(x, y + 5, 7, 1, ink); p.rect(x + 1, y + 6, 5, 1, ink); p.rect(x + 3, y, 1, 5, ink); p.rect(x + 4, y + 1, 2, 3, ink); }
  if (kind === 'bird') { p.oval(x + 3, y + 3, 2, 2, ink); p.rect(x + 5, y + 1, 2, 2, ink); p.rect(x, y + 4, 2, 1, ink); p.rect(x + 3, y + 6, 1, 1, ink); }
}

/** A spine with its sign on a pale label. */
export function spine({ color, thick, sign: kind }: Book): Sprite {
  const [w, tint] = [thick ? 19 : 11, SPINE[color]];
  return { w: 21, h: 32, outline: true, draw: p => {
    const x = Math.floor((21 - w) / 2);
    p.box(x, thick ? 2 : 4, w, thick ? 29 : 27, tint, mix(tint, '#ffffff', 0.35), mix(tint, '#1f1a3a', 0.35));
    p.rect(x + 1, 6, w - 2, 1, '#f3d47a');
    p.rect(x + 1, 27, w - 2, 1, '#f3d47a');
    const label = new Pix(9, 10);
    label.rect(0, 0, 9, 10, '#f7eed8');
    sign(label, 1, 1, kind, '#3a2620');
    for (let ly = 0; ly < 10; ly++) for (let lx = 0; lx < 9; lx++) p.dot(x + (w - 9) / 2 + lx, 12 + ly, label.data[(ly * 9 + lx) * 4 + 3] && label.data[(ly * 9 + lx) * 4] < 100 ? '#3a2620' : '#f7eed8');
  } };
}
export const spineKey = ({ color, thick, sign: kind }: Book): string => `date-book-${color}-${kind}-${thick ? 'fat' : 'thin'}`;

const puri = (water: string): Sprite => ({ w: 20, h: 17, outline: true, draw: p => {
  p.oval(9.5, 9, 8, 7, '#c98a3e');
  p.oval(8.5, 8, 6, 5, '#e6b066');
  p.oval(9.5, 5, 5, 2, '#5a3018');
  p.oval(9.5, 5, 4, 1, water);
  p.dot(8, 5, mix(water, '#ffffff', 0.6));
} });

/** 0 raw, 1 ready, 2 too late, 3 on fire. */
const pan: Sprite = { w: 56, h: 26, frames: 4, outline: true, draw: (p, frame) => {
  const food = ['#f0d890', '#d99a3a', '#7a3f1c', '#1f1a1c'][frame];
  p.oval(21, 15, 19, 8, '#3f454d');
  p.oval(21, 13, 19, 7, '#5f6870');
  p.oval(21, 13, 16, 5, food);
  for (let i = 0; i < 12; i++) p.rect(9 + (i * 7) % 24, 10 + (i * 3) % 6, 3, 2, mix(food, i % 3 ? '#c8402f' : '#4f8a3a', 0.4));
  p.rect(39, 12, 15, 3, '#2a2420');
  p.rect(39, 12, 15, 1, '#5a4a40');
  if (frame === 3) for (let i = 0; i < 6; i++) p.rect(9 + i * 4, 3 + i % 2 * 3, 3, 9 - i % 2 * 2, i % 2 ? '#f0c04a' : '#e8602f');
} };

const kite: Sprite = { w: 33, h: 50, outline: true, draw: p => {
  for (let y = 0; y < 16; y++) { p.rect(16 - y, y + 1, y, 1, '#e8503f'); p.rect(16, y + 1, y + 1, 1, '#f0b43a'); p.rect(16 - y, 32 - y, y, 1, '#f0b43a'); p.rect(16, 32 - y, y + 1, 1, '#e8503f'); }
  p.line(16, 1, 16, 32, '#6a4a34');
  p.line(2, 16, 30, 16, '#6a4a34');
  for (let i = 0; i < 4; i++) p.rect(14 + i % 2 * 2, 34 + i * 4, 3, 3, i % 2 ? '#e8503f' : '#4f9aa8');
} };

const umbrella: Sprite = { w: 150, h: 84, outline: true, draw: p => {
  for (let x = 0; x < 150; x++) {
    const top = Math.round(26 - 23 * Math.sqrt(Math.max(0, 1 - ((x - 74.5) / 75) ** 2)));
    const low = 28 - Math.round(Math.abs(Math.sin(x / 25 * Math.PI)) * 6);
    const panel = Math.floor(x / 25);
    p.rect(x, top, 1, Math.max(0, low - top), panel % 2 ? '#c83f4a' : '#e8604f');
    p.rect(x, top, 1, 2, '#ff9a80');
  }
  p.rect(73, 0, 3, 5, '#5a3a28');
  p.rect(74, 25, 2, 58, '#5a3a28');
} };

const tray: Sprite = { w: 100, h: 9, outline: true, draw: p => {
  p.rect(0, 2, 100, 4, '#c4ccd0');
  p.rect(0, 2, 100, 1, '#f4f8fa');
  p.rect(4, 6, 92, 2, '#87929a');
} };

const teacup: Sprite = { w: 13, h: 13, frames: 2, outline: true, draw: (p, empty) => {
  p.rect(1, 2, 9, 7, '#fbf6ec');
  p.rect(2, 9, 7, 2, '#d8cdbb');
  p.rect(10, 4, 2, 3, '#fbf6ec');
  p.rect(1, 6, 9, 1, '#4f86a0');
  p.rect(2, 2, 7, 1, empty ? '#a89a88' : '#a35f2a');
} };

const horse: Sprite = { w: 62, h: 52, frames: 4, outline: true, draw: (p, frame) => {
  const [coat, shade] = ['#f2ece0', '#c8bca8'];
  const step = [0, 3, 0, -3][frame];
  for (const [x, dx] of [[14, step], [19, -step], [37, -step], [42, step]]) { p.line(x + 1, 33, x + 1 + dx, 48, shade); p.line(x + 2, 33, x + 2 + dx, 48, shade); p.rect(x + dx, 47, 4, 3, '#4a3a34'); }
  p.oval(29, 28, 18, 9, coat);
  p.oval(29, 32, 15, 5, shade);
  p.oval(29, 26, 15, 6, coat);
  for (let i = 0; i < 13; i++) p.rect(41 + Math.round(i * 0.55), 24 - i, 8 - Math.floor(i / 5), 2, coat);
  p.oval(51, 12, 6, 4, coat);
  p.rect(53, 12, 7, 5, shade);
  p.rect(46, 5, 2, 5, coat);
  p.dot(51, 11, '#1d1719');
  for (let i = 0; i < 12; i++) p.rect(40 + Math.round(i * 0.5), 20 - i, 3, 3, i % 2 ? '#8a5a34' : '#6a4028');
  p.line(10, 24, 6, 38, '#6a4028'); p.line(11, 24, 7, 38, '#8a5a34');
  p.rect(18, 19, 21, 11, '#b02a48');
  p.rect(18, 29, 21, 2, '#f0c04a');
  for (let x = 19; x < 39; x += 4) p.rect(x, 31, 1, 3, '#f0c04a');
  p.line(52, 14, 40, 21, '#f0c04a');
  p.rect(49, 5, 3, 3, '#e8503f');
} };

const guard: Sprite = { w: 24, h: 36, frames: 3, outline: true, draw: (p, frame) => {
  p.rect(7, 26, 4, 8, '#2c3656'); p.rect(13, 26, 4, 8, '#2c3656'); p.rect(6, 34, 5, 1, '#1d1719'); p.rect(13, 34, 5, 1, '#1d1719');
  p.box(5, 14, 14, 13, '#4a5d86', '#6f86b4', '#34456e');
  p.rect(5, 24, 14, 2, '#3a2a20');
  p.rect(7, 5, 10, 9, '#a8724e');
  p.rect(6, 2, 12, 4, '#34456e'); p.rect(frame ? 6 : 8, 6, 12, 1, '#1d2740');
  if (frame === 0) p.rect(7, 6, 10, 4, '#2a211d');
  else { p.rect(9, 8, 2, 2, '#ffffff'); p.rect(14, 8, 2, 2, '#ffffff'); p.dot(frame === 2 ? 9 : 10, 9, '#1d1719'); p.dot(frame === 2 ? 14 : 15, 9, '#1d1719'); p.rect(9, 11, 6, 1, '#2a211d'); }
  p.rect(2, 15, 3, 9, '#4a5d86'); p.rect(19, 15, 3, 9, '#4a5d86');
} };

/** Which way two arms go for a pose, from the shoulders. */
const ARMS: Readonly<Record<Pose, readonly (readonly [number, number, number, number])[]>> = {
  left: [[9, 16, 1, 15], [16, 16, 18, 22]], right: [[9, 16, 7, 22], [16, 16, 24, 15]], up: [[9, 16, 4, 5], [16, 16, 21, 5]], down: [[9, 16, 5, 25], [16, 16, 20, 25]],
};
/** Wide enough for both arms, whichever way they go. */
const POSED = 30;
/** A little person in each of the four poses. The body is somebody's picture from the front, or stone. */
export const posing = (body: (p: Pix) => void, sleeve: string, hand: string, dx = 0, dy = 0): Sprite => ({ w: POSED, h: 34, frames: POSES.length, outline: true, draw: (p, frame) => {
  p.offset(frame * POSED + 7 + dx, 8 + dy);
  body(p);
  p.offset(frame * POSED + 2);
  for (const [x1, y1, x2, y2] of ARMS[POSES[frame]]) {
    p.line(x1, y1, x2, y2, sleeve); p.line(x1, y1 + 1, x2, y2 + 1, sleeve); p.line(x1 + 1, y1, x2 + 1, y2, sleeve);
    p.rect(x2, y2 - 1, 3, 3, hand);
  }
} });
export const marble = posing(p => {
  p.rect(5, 1, 6, 6, '#d8d2c4'); p.rect(4, 7, 8, 8, '#c4bdae'); p.rect(5, 15, 6, 8, '#b0a998'); p.rect(5, 1, 2, 22, '#ece7da'); p.dot(7, 4, '#8a8474'); p.dot(9, 4, '#8a8474');
}, '#c4bdae', '#d8d2c4');

const stone: Sprite = { w: 7, h: 5, outline: true, draw: p => { p.oval(3, 2, 2, 1, '#6a625a'); p.rect(2, 1, 2, 1, '#a89e90'); } };
const bed: Sprite = { w: 72, h: 26, outline: true, draw: p => {
  for (const x of [3, 64]) p.rect(x, 10, 4, 15, '#6a4028');
  p.box(1, 10, 70, 6, '#8a5a34', '#b07a4a', '#5a3620');
  for (let x = 4; x < 68; x += 4) p.rect(x, 12, 2, 2, '#e9d8b0');
} };
const drum: Sprite = { w: 30, h: 20, outline: true, draw: p => {
  p.oval(14, 10, 12, 8, '#a8432f'); p.rect(2, 4, 4, 12, '#f3e6c8'); p.rect(23, 4, 4, 12, '#f3e6c8');
  for (let x = 7; x < 22; x += 4) p.line(x, 3, x + 2, 16, '#f0c04a');
} };

const puff: Sprite = { w: 9, h: 9, draw: p => { p.oval(4, 4, 4, 4, '#ffffff', 0.5); p.oval(4, 4, 2, 2, '#ffffff', 0.6); } };
const drop: Sprite = { w: 2, h: 3, draw: p => { p.rect(0, 0, 1, 1, '#dff4ff'); p.rect(0, 1, 2, 2, '#a9dcf4'); } };

export const props: SpriteSet = {
  'date-puff': puff, 'date-drop': drop,
  ...Object.fromEntries(Object.entries(WATER).map(([water, color]) => ['date-puri-' + water, puri(color)])),
  'date-pan': pan, 'date-kite': kite, 'date-umbrella': umbrella, 'date-tray': tray, 'date-teacup': teacup, 'date-horse': horse, 'date-guard': guard,
  'date-marble': marble, 'date-stone': stone, 'date-bed': bed, 'date-drum': drum,
};
