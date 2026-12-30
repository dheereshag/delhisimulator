import type { HouseId } from '../../life/gym.ts';
import { mix } from '../figure/solid.ts';
import { write } from '../handwriting.ts';
import { bricks, bulbs, shine, title, wire } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { BURSTS, ROOM } from './plan.ts';
import { burst } from './sets.ts';

/** The three rooms as they are seen from the street's height, painted once each by day and once by night. */
export function paintRoom(house: HouseId, day: number, read: readonly string[] = [], best: readonly string[] = []): Pix {
  const p = new Pix(ROOM.w, ROOM.h);
  PAINT[house](p, day, read);
  const { x, y, ink } = WALL_BOARD[house];
  best.forEach((words, i) => write(p, x, y + i * 10, words, ink));
  return p;
}

/** Where the best of the house is written. */
const WALL_BOARD: Record<HouseId, { x: number; y: number; ink: string }> = {
  popular: { x: 138, y: 71, ink: '#efe9da' }, fittown: { x: 171, y: 39, ink: '#3a2b3a' }, twentyfour: { x: 189, y: 47, ink: '#bfe0ec' },
};

const { w: W, h: H, wall: WALL } = ROOM;
const INK = '#1d1719';

function frame(p: Pix, x: number, y: number, w: number, h: number, rim: string, color: string): void {
  p.rect(x - 2, y - 2, w + 4, h + 4, INK);
  p.rect(x - 1, y - 1, w + 2, h + 2, rim);
  p.rect(x, y, w, h, color);
}

function tiles(p: Pix, size: number, color: string, alpha: number): void {
  for (let x = 0; x < W; x += size) p.rect(x, WALL, 1, H - WALL, color, alpha);
  for (let y = WALL; y < H; y += size) p.rect(0, y, W, 1, color, alpha);
}

function edgeShade(p: Pix): void {
  for (let i = 0; i < 9; i++) p.rect(0, WALL + i, W, 1, INK, 0.34 - i * 0.036);
  p.rect(0, H - 14, W, 14, INK, 0.5);
  p.rect(0, H - 14, W, 1, INK);
}

// --- Popular Welding Works ---

function popular(p: Pix, day: number): void {
  skyline(p, day);
  bricks(p, 0, 62, W, WALL - 62, '#8f5440', '#6d4236', '#a9674c');
  p.rect(0, 58, W, 5, '#a39a8e');
  p.rect(0, 58, W, 1, '#cfc6b6');
  p.rect(0, 63, W, 2, INK, 0.4);
  p.rect(0, WALL, W, H - WALL, '#766d65');
  tiles(p, 40, '#5a524d', 0.5);
  p.specks(0, WALL, W, H - WALL, ['#8d8379', '#5a524d', '#877c70'], 1500, 3, 0.6);
  for (const [x, y, r] of [[300, 210, 16], [430, 262, 20], [640, 170, 13]]) p.oval(x, y, r, Math.round(r / 2), '#5f5650', 0.5);
  for (const [x, y, w, h] of BAYS) chalkBay(p, x, y, w, h);
  leftovers(p);
  edgeShade(p);
  stairHead(p);
  plate(p, 134, 66, 68, 38);
  scrapRack(p, 540, 72);
  gate(p, 612, 52);
  stove(p, 676, 84);
  title(p, 392, 67, 'POPULAR WELDING WORKS', '#f0e2c4', '#4d2c26');
  write(p, 322, 82, 'gates grills balconies muscles', '#f0e2c4', 0.85);
  for (const x of [6, 246, 516, 748]) column(p, x);
  const lamps = bulbs(10, 20, 748, 20, 12, 40);
  wire(p, 10, 20, 748, 20, 12);
  shine(p, lamps, ['#ffce7a']);
}

/** Where the heavy things live: under the rack, the bench, the pulley and the bar on the floor. */
const BAYS = [[226, 138, 80, 42], [330, 150, 74, 54], [436, 118, 68, 54], [226, 220, 80, 38]] as const;

/** Chalk lines that Hari draws again every Monday. */
function chalkBay(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, '#5f5751', 0.6);
  for (let i = 0; i < w; i += 3) for (const dy of [0, h]) p.rect(x + i, y + dy, 2, 1, '#e8e0d0', 0.45);
  for (let i = 0; i < h; i += 3) for (const dx of [0, w]) p.rect(x + dx, y + i, 1, 2, '#e8e0d0', 0.45);
}

/** What is left over when gates and muscles are made in the same place. */
function leftovers(p: Pix): void {
  for (const [x, y, w] of [[540, 128, 58], [544, 132, 60], [538, 136, 52]]) {
    p.rect(x, y, w, 2, '#4f5a63');
    p.rect(x, y, w, 1, '#8b98a2');
  }
  for (const [x, y] of [[84, 224], [96, 232], [90, 240]]) {
    p.oval(x, y, 9, 4, INK);
    p.oval(x, y - 1, 8, 3, y % 3 ? '#4c5560' : '#7d5c34');
    p.oval(x, y - 1, 2, 1, INK);
  }
  for (const [x, y] of [[640, 206], [688, 222], [150, 254], [560, 200], [420, 226]]) for (let i = 0; i < 9; i++) p.dot(x + (i * 7) % 19 - 9, y + (i * 5) % 9 - 4, i % 3 ? '#a26a48' : '#d8a870', 0.8);
  p.oval(706, 206, 8, 3, INK);
  p.rect(699, 194, 15, 12, '#8d6244');
  p.oval(706, 194, 7, 3, '#f1ead9');
}

function runningTrack(p: Pix): void {
  p.rect(0, 212, W, 5, '#c25a3a', 0.5);
  p.rect(0, 214, W, 1, '#ffffff', 0.35);
}

function skyline(p: Pix, day: number): void {
  const [high, low] = [mix('#1a1d3a', '#7fb0cf', day), mix('#58405c', '#ecd3a8', day)];
  for (let y = 0; y < 60; y++) p.rect(0, y, W, 1, mix(high, low, y / 60));
  for (let i = 0; i < 19; i++) {
    const [x, tall, wide] = [i * 41 - (i % 3) * 7, 12 + (i * 17) % 25, 30 + (i * 11) % 18];
    p.rect(x, 58 - tall, wide, tall, mix(['#2c2742', '#352c47', '#28243c'][i % 3], ['#b3958a', '#c2a58e', '#a68e88'][i % 3], day));
    if (i % 4 === 1) p.rect(x + 5, 50 - tall, 11, 8, mix('#17152a', '#3d4650', day));
    for (let k = 0; k < 4; k++) if ((k * 5 + i) % 3 === 0) p.rect(x + 5 + k * 7, 63 - tall, 3, 3, day < 0.5 ? '#ffcf74' : '#77696b');
  }
}

/** Where the iron stairs arrive, with a railing somebody practised on. */
function stairHead(p: Pix): void {
  p.rect(22, 70, 44, 54, INK);
  for (let i = 0; i < 9; i++) p.rect(24, 74 + i * 5, 40, 3, mix('#7a4a34', '#1d1719', 1 - i / 9));
  for (const x of [20, 66]) {
    p.rect(x, 62, 3, 62, '#a26a48');
    p.rect(x + 2, 62, 1, 62, '#5a3428');
  }
  for (let i = 0; i < 5; i++) p.line(24 + i * 9, 64, 32 + i * 9, 72, '#a26a48');
  p.rect(20, 62, 49, 2, '#c08a5c');
}

function plate(p: Pix, x: number, y: number, w: number, h: number): void {
  frame(p, x, y, w, h, '#7a4a34', '#2b2c30');
  p.specks(x, y, w, h, ['#3b3c40', '#4c4b4a'], 60, 4, 0.7);
  p.rect(x + 2, y + h, 8, 1, '#f1ead9');
}

function scrapRack(p: Pix, x: number, y: number): void {
  for (const dy of [0, 16]) {
    p.rect(x, y + dy + 10, 58, 3, '#7a4a34');
    for (let i = 0; i < 5; i++) {
      const color = ['#4c5560', '#7d5c34', '#5a3f45', '#6b4a3a', '#3f7f78'][(i + dy) % 5];
      p.rect(x + 2 + i * 11, y + dy + 4, 3, 7, color);
      p.rect(x + 8 + i * 11, y + dy + 4, 3, 7, color);
      p.rect(x + 5 + i * 11, y + dy + 6, 3, 2, '#c8c0b4');
    }
  }
  for (const dx of [0, 55]) p.rect(x + dx, y - 2, 3, 34, '#5a3428');
}

/** Ordered in spring by somebody who has moved away. */
function gate(p: Pix, x: number, y: number): void {
  p.rect(x, y, 44, 50, INK, 0.25);
  for (let i = 0; i < 6; i++) p.rect(x + i * 8, y, 2, 50, '#4f5a63');
  for (const dy of [0, 24, 48]) p.rect(x, y + dy, 42, 2, '#75828c');
  for (let i = 0; i < 5; i++) p.oval(x + 5 + i * 8, y + 13, 2, 2, '#c4994a');
  p.rect(x + 3, y + 30, 23, 8, '#f0e2c4');
  p.text(x + 5, y + 31, 'PAID', '#a03a34');
}

function stove(p: Pix, x: number, y: number): void {
  p.rect(x - 2, y, 46, 28, INK);
  p.rect(x - 1, y + 1, 44, 26, '#6d5f5a');
  p.rect(x - 1, y + 1, 44, 4, '#a39a8e');
  p.rect(x + 4, y - 9, 18, 11, INK);
  p.rect(x + 5, y - 8, 16, 9, '#a9b0b8');
  p.rect(x + 5, y - 8, 16, 2, '#dfe6ea');
  for (let i = 0; i < 3; i++) p.oval(x + 28 + i * 5, y - 2, 2, 2, '#f6efdf');
  p.rect(x + 6, y + 3, 14, 2, '#ff9a4a');
  write(p, x + 3, y + 12, 'eggs 20', '#f0e2c4');
}

function column(p: Pix, x: number): void {
  p.rect(x - 1, 0, 7, WALL + 6, INK);
  p.rect(x, 0, 5, WALL + 5, '#7a4a34');
  p.rect(x, 0, 2, WALL + 5, '#a26a48');
  p.rect(x - 2, WALL + 3, 9, 3, '#5a3428');
}

// --- FitTown ---

function fittown(p: Pix, _day: number, read: readonly string[]): void {
  p.rect(0, 0, W, WALL, '#f3e7dc');
  p.rect(0, 0, W, 10, '#d8c8bc');
  for (let x = 30; x < W; x += 104) {
    p.rect(x, 8, 62, 3, '#ffffff');
    for (const r of [4, 9]) p.rect(x - r / 2, 11, 62 + r, r, '#ffffff', 0.35);
  }
  mirrors(p, 226, 20, 330, WALL - 34);
  p.rect(0, WALL - 9, W, 9, '#e2701f');
  p.rect(0, WALL - 9, W, 1, '#ffac66');
  p.rect(0, WALL, W, H - WALL, '#4c4c57');
  for (let y = WALL; y < H; y += 3) for (let x = (y % 2) * 3; x < W; x += 7) p.dot(x, y, (x * 7 + y * 3) % 5 ? '#5f5f6c' : '#e2701f', 0.5);
  p.rect(500, WALL, 200, H - WALL, '#3c4c5c', 0.5);
  for (const [x, y, w, h] of BAYS) {
    p.rect(x, y, w, h, '#3b3b45', 0.55);
    p.rect(x, y, w, 1, '#e2701f', 0.5);
  }
  runningTrack(p);
  edgeShade(p);
  stairsDown(p, '#e2701f');
  laminate(p, 168, 24, 44, 72, '#d93a7c', 'MEMBERS');
  laminate(p, 576, 22, 44, 46, '#e2701f', 'RULES');
  title(p, 122, 18, 'FITTOWN', '#d93a7c');
  p.rect(92, 30, 58, 1, '#e2701f');
  write(p, 90, 34, 'Your best self', '#7a5a68');
  ['1. Wipe it', '2. Rack it', '3. Share it'].forEach((words, i) => write(p, 579, 34 + i * 10, words, '#3a2b3a'));
  towelHooks(p, 686, 60, ['#e2701f', '#f2ece4', '#d93a7c']);
  tubs(p, 74, 78);
  const shown = [['ONLY', 'TODAY'], ['30 DAY', 'BODY'], ['100', 'PLUS']];
  BURSTS.forEach(({ x, y }, i) => peeled(p, x, y, shown[i], read.includes(['today', 'guarantee', 'machines'][i]), i));
}

function mirrors(p: Pix, x: number, y: number, w: number, h: number): void {
  frame(p, x, y, w, h, '#aab4c0', '#b7c3ce');
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, mix('#c9d4dd', '#95a3b2', j / h));
  for (let i = 0; i < 9; i++) for (let j = 0; j < h; j++) p.rect(x + 16 + i * 38 - Math.floor(j * 0.5) + 12, y + j, i % 2 ? 3 : 7, 1, '#ffffff', 0.2);
  for (const dx of [36, 90, 150, 214, 280]) {
    p.rect(x + dx, y + h - 26, 2, 26, '#7d8a99', 0.8);
    p.rect(x + dx + 14, y + h - 26, 2, 26, '#7d8a99', 0.8);
    p.rect(x + dx - 4, y + h - 18, 24, 2, '#6b7887', 0.8);
  }
  for (let dx = 66; dx < w; dx += 66) p.rect(x + dx, y, 1, h, '#76838f');
}

function stairsDown(p: Pix, accent: string): void {
  frame(p, 24, 40, 40, 84, accent, '#2b2530');
  for (let i = 0; i < 10; i++) p.rect(25, 118 - i * 7, 38, 5, mix('#8a7f86', '#2b2530', i / 10));
  p.rect(28, 44, 32, 8, '#3f8f5a');
  p.text(33, 46, 'STAIRS', '#ffffff');
}

function laminate(p: Pix, x: number, y: number, w: number, h: number, color: string, head: string): void {
  frame(p, x, y, w, h, '#ffffff', '#fff6ec');
  p.rect(x, y, w, 8, color);
  p.text(Math.round(x + w / 2 - head.length * 2), y + 2, head, '#ffffff');
  for (let j = 8; j < h; j++) p.rect(x + w - 8 - Math.floor(j * 0.3), y + j, 4, 1, '#ffffff', 0.7);
}

/** A pyramid of powder. The one at the bottom is holding up the business. */
function tubs(p: Pix, x: number, y: number): void {
  for (const [dx, dy] of [[0, 8], [10, 8], [5, -3]]) {
    p.rect(x + dx, y + dy, 9, 10, INK);
    p.rect(x + dx + 1, y + dy + 1, 7, 8, '#23212a');
    p.rect(x + dx + 1, y + dy + 1, 7, 2, '#d8a03a');
    p.rect(x + dx + 2, y + dy + 5, 5, 2, '#d93a7c');
  }
}

function towelHooks(p: Pix, x: number, y: number, colors: readonly string[]): void {
  p.rect(x - 3, y, colors.length * 14 + 4, 2, '#8f98a4');
  colors.forEach((color, i) => {
    p.rect(x + i * 14 - 1, y + 2, 11, 25, INK);
    p.rect(x + i * 14, y + 2, 9, 24, color);
    p.rect(x + i * 14 + 6, y + 2, 2, 24, INK, 0.12);
    p.rect(x + i * 14, y + 20, 9, 1, '#ffffff', 0.5);
  });
}

function peeled(p: Pix, x: number, y: number, words: readonly string[], off: boolean, i: number): void {
  if (!off) return burst(p, x, y, 16, ['#d93a7c', '#e2701f', '#ffcf3a'][i], words, i === 2 ? '#2b2233' : '#ffffff');
  p.rect(x - 14, y - 9, 28, 18, '#e6dccf');
  for (const dy of [-5, -1, 3]) p.rect(x - 11, y + dy, dy === 3 ? 15 : 22, 1, '#7a6f74');
  p.specks(x - 15, y - 12, 30, 24, ['#d8cbbb', '#c4b6a6'], 40, i + 2);
}

// --- TwentyFour ---

function twentyfour(p: Pix, day: number): void {
  p.rect(0, 0, W, WALL, '#101a24');
  for (let x = 74; x < W; x += 74) frosted(p, x, 16, 68, WALL - 26, day);
  p.rect(0, 9, W, 2, '#eaffff');
  for (const r of [3, 8, 16]) p.rect(0, 11, W, r, '#bff3ff', 0.12);
  p.rect(0, WALL - 9, W, 9, '#0c141c');
  p.rect(0, WALL - 10, W, 1, '#bff3ff', 0.8);
  for (let y = WALL; y < H; y++) p.rect(0, y, W, 1, mix('#3d4f5d', '#25323d', (y - WALL) / (H - WALL)));
  tiles(p, 48, '#18222b', 0.5);
  for (let x = 82; x < W; x += 74) for (let y = 0; y < 60; y++) p.rect(x + 6 + (y >> 2), WALL + y, 48, 1, '#bff3ff', 0.09 * (1 - y / 60));
  for (const [x, y, w, h] of BAYS) {
    p.rect(x, y, w, h, '#1b2731', 0.55);
    p.rect(x, y + h - 1, w, 1, '#bff3ff', 0.3);
  }
  edgeShade(p);
  glassDoor(p);
  digits(p, 122, 28, 4);
  darkBoard(p, 184, 40, 62, 44);
  towelShelf(p, 604, 56);
  juiceBar(p, 654, 40);
}

function frosted(p: Pix, x: number, y: number, w: number, h: number, day: number): void {
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, mix('#6f98ac', mix('#1d3442', '#4e7284', day), j / h));
  p.specks(x, y, w, h, ['#a9cfdd', '#5f8799'], Math.round(w * h / 9), x, 0.3);
  p.rect(x, y, 1, h, '#d8f6ff', 0.7);
}

function glassDoor(p: Pix): void {
  frame(p, 24, 30, 40, 94, '#bff3ff', '#28404f');
  for (let j = 0; j < 94; j++) p.rect(24, 30 + j, 40, 1, mix('#7fa9bc', '#2c4656', j / 94));
  for (let j = 0; j < 94; j++) p.rect(52 - Math.floor(j * 0.25), 30 + j, 4, 1, '#ffffff', 0.25);
  p.rect(43, 30, 2, 94, '#0c141c');
  p.rect(40, 74, 2, 16, '#eaffff');
  p.rect(66, 78, 5, 9, INK);
  p.rect(67, 79, 3, 3, '#6fe0a0');
}

function digits(p: Pix, x: number, y: number, size: number): void {
  const small = new Pix(8, 5);
  small.text(0, 0, '24', '#eaffff');
  for (let i = 0; i < 40; i++) if (small.data[i * 4 + 3]) {
    p.rect(x + (i % 8) * size - 1, y + (i >> 3) * size - 1, size + 2, size + 2, '#bff3ff', 0.22);
    p.rect(x + (i % 8) * size, y + (i >> 3) * size, size, size, '#eaffff');
  }
}

function darkBoard(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, '#0c141c', 0.82);
  p.rect(x, y, 1, h, '#bff3ff');
}

function towelShelf(p: Pix, x: number, y: number): void {
  frame(p, x, y, 40, 40, '#6f98ac', '#0f1a24');
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 4; i++) p.oval(x + 6 + i * 9, y + 7 + j * 13, 3, 4, i % 2 ? '#eaf4f7' : '#cfe2ea');
    p.rect(x, y + 12 + j * 13, 40, 1, '#6f98ac');
  }
}

function juiceBar(p: Pix, x: number, y: number): void {
  frame(p, x, y, 78, 40, '#bff3ff', '#0f1a24');
  const jars = ['#ff9a4a', '#7fc06a', '#e0608a', '#ffd24a', '#a9614a'];
  jars.forEach((color, i) => {
    p.rect(x + 5 + i * 15, y + 6, 9, 15, '#eaffff', 0.5);
    p.rect(x + 6 + i * 15, y + 10, 7, 11, color);
    p.rect(x + 6 + i * 15, y + 10, 2, 11, '#ffffff', 0.4);
  });
  p.rect(x, y + 23, 78, 1, '#6f98ac');
  for (let i = 0; i < 9; i++) p.rect(x + 4 + i * 8, y + 29, 5, 9, '#d8eef6', 0.7);
}

const PAINT: Record<HouseId, (p: Pix, day: number, read: readonly string[]) => void> = { popular, fittown, twentyfour };
