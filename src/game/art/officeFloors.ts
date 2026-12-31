import type { TenantId } from '../companies.ts';
import { FLOORS, fixture } from './officeLife.ts';
import { Pix } from './pix.ts';

/** A whole floor of somebody else's building, 680 by 300. Everything that people walk behind is a sprite; the rest is here. */
export const FLOOR = { w: 680, h: 300, wall: 72 } as const;

const ink = '#272335';
const cream = '#fff2ce';

function shell(p: Pix, id: TenantId): void {
  const { wall, low, floor, seam, brand, trim, sign } = FLOORS[id];
  p.rect(0, 0, FLOOR.w, FLOOR.h, '#191c2d');
  p.rect(8, 6, 664, 66, wall);
  p.rect(8, 6, 664, 2, cream, 0.6);
  p.rect(8, 54, 664, 18, low);
  p.rect(8, 54, 664, 1, trim, 0.7);
  p.rect(8, 72, 664, 218, floor);
  p.specks(8, 72, 664, 218, [cream, ink], 5200, id.length * 7 + 3, 0.09);
  for (let i = 0; i < 9; i++) p.rect(8, 72 + i, 664, 1, ink, 0.34 - i * 0.036);
  for (const x of [0, 672]) p.box(x, 0, 8, 300, brand, trim, ink);
  p.box(0, 290, 680, 10, brand, trim, ink);
  const width = sign.length * 8 + 16;
  p.box(330 - width / 2, 14, width, 22, brand, trim, ink);
  bigText(p, 338 - width / 2, 20, sign, trim);
  p.rect(8, 72, 664, 1, seam);
}

/** The small font, twice the size. */
function bigText(p: Pix, x: number, y: number, message: string, color: string): void {
  const small = new Pix(message.length * 4, 5);
  small.text(0, 0, message, color);
  for (let sy = 0; sy < small.h; sy++) {
    for (let sx = 0; sx < small.w; sx++) if (small.data[(sy * small.w + sx) * 4 + 3]) p.rect(x + sx * 2, y + sy * 2, 2, 2, color);
  }
}

function windows(p: Pix, xs: readonly number[]): void {
  for (const x of xs) {
    p.rect(x - 2, 16, 44, 30, ink, 0.35);
    fixture(p, 'office-window', x, 18);
    p.box(x - 2, 42, 44, 3, '#b2a79a', cream, ink);
    for (let i = 0; i < 40; i++) p.rect(x - i / 2, 74 + i, 40, 1, cream, 0.16 - i / 260);
  }
}

function boards(p: Pix, color: string, gap: number): void {
  for (let y = 80; y < 290; y += gap) {
    p.rect(8, y, 664, 1, color, 0.6);
    for (let x = 20 + y * 7 % 61; x < 670; x += 61) p.rect(x, y - gap + 1, 1, gap - 1, color, 0.45);
  }
}

function tiles(p: Pix, color: string, size: number): void {
  for (let y = 80; y < 290; y += size) p.rect(8, y, 664, 1, color);
  for (let x = 8 + size; x < 672; x += size) p.rect(x, 73, 1, 217, color);
}

function rug(p: Pix, x: number, y: number, w: number, h: number, color: string, edge: string): void {
  p.rect(x, y, w, h, edge);
  p.rect(x + 3, y + 3, w - 6, h - 6, color);
  p.rect(x + 6, y + 6, w - 12, h - 12, edge, 0.4);
  p.rect(x + 7, y + 7, w - 14, h - 14, color);
}

function portrait(p: Pix, x: number, y: number, coat: string, hair: string): void {
  p.box(x, y, 20, 26, '#b08a3c', '#ecd08a', '#6f5420');
  p.rect(x + 2, y + 2, 16, 22, '#4a3a2c');
  p.oval(x + 10, y + 10, 4, 5, '#cb9a72');
  p.rect(x + 6, y + 4, 9, 3, hair);
  p.rect(x + 7, y + 13, 7, 1, hair);
  p.rect(x + 4, y + 17, 12, 7, coat);
}

function kettle(p: Pix): void {
  for (let y = 78; y < 290; y += 14) for (let x = 14 + (y % 28 ? 0 : 7); x < 668; x += 14) {
    p.oval(x, y, 2, 2, '#93604f', 0.7);
    p.dot(x, y, '#c9a15f', 0.8);
  }
  for (let x = 14; x < 650; x += 26) p.box(x, 57, 22, 13, '#7a5636', '#9b7048', '#553820');
  windows(p, [180, 440, 490]);
  for (const [i, x] of [118, 142].entries()) portrait(p, x, 18, i ? '#2b3145' : '#3f5a45', i ? '#c9c4bd' : '#8b8784');
  // The clock that has been right twice a day since 1963.
  p.box(556, 12, 18, 58, '#5a3820', '#8f6338', '#331f10');
  p.oval(565, 22, 6, 6, cream);
  p.line(565, 22, 565, 18, ink);
  p.line(565, 22, 568, 24, ink);
  p.line(565, 38, 565, 54, '#e0c98c');
  p.oval(565, 56, 3, 3, '#e0c98c');
  umbrellas(p, 236, 52);
  rug(p, 210, 150, 262, 112, '#5b3a4a', '#c9a15f');
}

function umbrellas(p: Pix, x: number, y: number): void {
  p.box(x, y + 6, 20, 18, '#8a7a4a', '#c9b77a', '#544a2a');
  for (const [i, color] of ['#e0c04a', '#c0564a', '#3f6b8f', '#3f7a4a'].entries()) {
    p.line(x + 3 + i * 5, y + 8, x + 2 + i * 5, y - 8, color);
    p.rect(x + 2 + i * 5, y - 6, 2, 13, color);
    p.rect(x + 1 + i * 5, y - 10, 3, 1, '#5a3820');
  }
}

function northgate(p: Pix): void {
  tiles(p, '#a8a498', 34);
  p.specks(8, 72, 664, 218, ['#ffffff', '#8b8779'], 900, 5, 0.35);
  windows(p, [150, 196]);
  for (const x of [120, 252, 424, 520]) {
    p.box(x, 8, 14, 66, '#e4e0d4', '#ffffff', '#8f8a7c');
    p.box(x - 2, 6, 18, 6, '#c9a552', '#f0d794', '#7d6428');
    p.box(x - 2, 68, 18, 6, '#d6d1c2', '#ffffff', '#8f8a7c');
    for (let i = 3; i < 12; i += 3) p.rect(x + i, 13, 1, 54, '#b9b4a5');
  }
  // The vault, mostly for show.
  p.box(456, 14, 54, 56, '#8d949e', '#d5dadb', '#4a505a');
  p.oval(483, 42, 22, 22, '#5a616d');
  p.oval(483, 42, 19, 19, '#b0b7c0');
  p.oval(483, 42, 6, 6, '#c9a552');
  for (let i = 0; i < 8; i++) p.line(483, 42, 483 + Math.cos(i * Math.PI / 4) * 14, 42 + Math.sin(i * Math.PI / 4) * 14, '#5a616d');
  rug(p, 40, 86, 620, 26, '#7a2f38', '#c9a552');
}

function limitless(p: Pix): void {
  for (const [i, color] of ['#ffd23f', '#7dffd0', '#ff7ab0'].entries()) {
    p.oval(150 + i * 170, 190 + i % 2 * 40, 60, 34, color, 0.35);
  }
  windows(p, [470]);
  for (const [i, words] of ['DREAM', 'FASTER', 'NO PLAN B'].entries()) p.text(120 + i * 48, 44, words, ['#ff7ab0', '#5a3f9a', '#2aa58c'][i]);
  p.box(118, 14, 56, 24, '#ffffff', '#ffffff', '#c9bfdc');
  p.line(124, 32, 138, 26, '#ff7ab0');
  p.line(138, 26, 150, 29, '#ff7ab0');
  p.line(150, 29, 168, 17, '#ff7ab0');
  // The slide. Nobody has gone down it since the photograph.
  p.box(560, 16, 34, 10, '#ffd23f', '#fff0a0', '#b58a10');
  p.line(562, 26, 562, 116, '#8d85a8');
  p.line(566, 26, 566, 116, '#8d85a8');
  for (let y = 34; y < 114; y += 10) p.rect(562, y, 5, 1, '#8d85a8');
  for (let i = 0; i < 96; i++) {
    p.rect(592 + i * 0.6, 24 + i, 18, 2, '#ff7ab0');
    p.rect(592 + i * 0.6, 24 + i, 2, 2, '#ffc0da');
  }
}

function arcade(p: Pix, x: number, y: number, color: string): void {
  p.box(x, y, 24, 46, color, '#ffffff', ink);
  p.box(x + 3, y + 3, 18, 6, '#ffe45a', '#fff8c0', '#a88a1a');
  p.rect(x + 4, y + 12, 16, 13, '#101424');
  p.rect(x + 7, y + 20, 3, 2, '#9ff06a');
  p.rect(x + 13, y + 15, 4, 3, '#ff6fa0');
  p.box(x + 1, y + 27, 22, 5, '#2a2438', '#57506f', ink);
  p.dot(x + 7, y + 28, '#ff4b3a');
  p.dot(x + 15, y + 28, '#5ad0ff');
}

function papaya(p: Pix): void {
  for (let y = 80; y < 290; y += 22) for (let x = 8; x < 668; x += 44) p.rect(x + (y % 44 ? 0 : 22), y, 22, 22, '#57516f', 0.5);
  windows(p, [480]);
  arcade(p, 122, 28, '#c04a7a');
  arcade(p, 150, 28, '#3a7ac0');
  for (const [i, color] of ['#e8743b', '#3a7ac0', '#9ff06a'].entries()) {
    const x = 186 + i * 30;
    p.box(x, 14, 24, 34, color, cream, ink);
    p.oval(x + 12, 28, 7, 6, ink, 0.6);
    p.rect(x + 8, 34 - i * 3, 2, 7, ink, 0.6);
    p.rect(x + 14, 34 - i * 3, 2, 7, ink, 0.6);
    p.rect(x + 4, 42, 16, 2, cream);
  }
  p.box(540, 22, 26, 50, '#e6eef0', '#ffffff', '#8d9aa0');
  for (let i = 0; i < 12; i++) p.rect(543 + i % 4 * 5, 28 + Math.floor(i / 4) * 13, 3, 9, ['#e8743b', '#ffd23f', '#9ff06a'][i % 3]);
  rug(p, 230, 236, 210, 44, '#2f7a68', '#9ff06a');
}

function atlas(p: Pix): void {
  tiles(p, '#8b95a6', 26);
  windows(p, [440, 486]);
  p.box(120, 10, 128, 44, '#dfe6ec', '#ffffff', '#4a5578');
  // Continents as consultants see them.
  for (const [x, y, rx, ry] of [[144, 24, 11, 6], [152, 40, 5, 8], [186, 22, 9, 5], [190, 36, 8, 9], [214, 24, 15, 7], [232, 44, 6, 4]]) p.oval(x, y, rx, ry, '#5b6a8c');
  for (const [x, y] of [[190, 20], [216, 26], [150, 42]]) {
    p.line(212, 30, x, y, '#d8504c');
    p.oval(x, y, 1, 1, '#d8504c');
  }
  for (const [i, city] of ['ZURICH', 'DELHI', 'TOKYO'].entries()) {
    const x = 560 + i * 38;
    p.oval(x, 24, 9, 9, ink);
    p.oval(x, 24, 7, 7, cream);
    p.line(x, 24, x + [-3, 0, 4][i], 20, ink);
    p.line(x, 24, x + 1, 28 - i, '#d8504c');
    p.text(x - city.length * 2, 38, city, '#2e3658');
  }
  p.rect(8, 84, 664, 8, '#5b6a8c', 0.4);
}

/** The upper half of a sun, painted on the wall down to the rail. */
function risingSun(p: Pix, x: number, y: number): void {
  for (const [radius, color] of [[26, '#ffb52e'], [20, '#ffd86a']] as const) {
    for (let up = 0; up < radius; up++) {
      const half = Math.round(Math.sqrt(radius ** 2 - up ** 2));
      p.rect(x - half, y - 1 - up, half * 2, 1, color);
    }
  }
}

function sunrise(p: Pix): void {
  boards(p, '#a97c48', 9);
  windows(p, [178, 470]);
  risingSun(p, 136, 54);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + i * Math.PI / 8;
    p.line(136 + Math.cos(a) * 29, 54 + Math.sin(a) * 29, 136 + Math.cos(a) * 38, 54 + Math.sin(a) * 38, '#e8862a');
  }
  for (const x of [524, 556]) {
    p.box(x, 18, 28, 44, '#1f3a66', '#8fc0e0', ink);
    for (let i = 1; i < 4; i++) p.rect(x + i * 7, 19, 1, 42, '#5b8ab0');
    for (let j = 1; j < 5; j++) p.rect(x + 1, 18 + j * 9, 26, 1, '#5b8ab0');
  }
  for (const [i, x] of [240, 252, 264].entries()) {
    p.box(x, 62, 8, 9, ['#8a5b38', '#c0564a', '#3f6b4f'][i], cream, ink);
    p.rect(x - 1, 70, 11, 2, ink);
  }
  for (const x of [100, 424, 600]) fixture(p, 'plant', x, 58);
}

function evening(p: Pix): void {
  tiles(p, '#63678e', 40);
  // It is always night on this side of the glass.
  for (const x of [130, 186, 440, 496]) {
    p.box(x, 14, 48, 34, '#11142c', '#8f8ac0', ink);
    p.specks(x + 2, 16, 44, 18, ['#ffffff', '#ffd98a'], 14, x, 0.9);
    for (let i = 0; i < 6; i++) p.rect(x + 2 + i * 8, 38 - (i * 5) % 9, 6, 9 + (i * 5) % 9, '#262b52');
    for (let i = 0; i < 9; i++) p.dot(x + 4 + i * 5, 40 + (i * 3) % 6, '#ffd98a');
  }
  p.oval(208, 22, 4, 4, '#fff2ce');
  p.oval(210, 21, 3, 3, '#11142c');
  for (let x = 14; x < 668; x += 12) {
    const y = 9 + Math.sin(x / 28) * 3;
    p.dot(x, y, '#8f8ac0');
    p.oval(x, y + 2, 1, 1, x % 24 ? '#ffd98a' : '#ff9d7a');
  }
  for (const [i, city] of ['OHIO', 'LEEDS'].entries()) {
    p.oval(570 + i * 34, 26, 8, 8, cream);
    p.line(570 + i * 34, 26, 570 + i * 34 + (i ? 4 : -4), 23, ink);
    p.text(570 + i * 34 - city.length * 2, 38, city, '#ffd98a');
  }
}

const DECOR: Record<TenantId, (p: Pix) => void> = { kettle, northgate, limitless, papaya, atlas, sunrise, evening };

export function paintFloor(p: Pix, id: TenantId): void {
  shell(p, id);
  DECOR[id](p);
}

/** Two chairs, one lamp, and the feeling of being measured. */
export function paintInterview(p: Pix): void {
  p.rect(0, 0, FLOOR.w, FLOOR.h, '#191c2d');
  p.box(206, 40, 268, 210, '#8d8478', '#b8ae9f', ink);
  p.rect(212, 46, 256, 62, '#b3bfae');
  p.rect(212, 90, 256, 18, '#6f7f6a');
  p.rect(212, 90, 256, 1, cream, 0.6);
  p.rect(212, 108, 256, 136, '#8f6a48');
  for (let y = 116; y < 244; y += 9) p.rect(212, y, 256, 1, '#7a5839', 0.8);
  for (let i = 0; i < 8; i++) p.rect(212, 108 + i, 256, 1, ink, 0.32 - i * 0.04);
  fixture(p, 'office-window', 230, 56);
  fixture(p, 'painting', 330, 60);
  fixture(p, 'plant', 440, 92);
  // The poster that hangs in every room like this.
  p.box(388, 54, 38, 28, '#22405a', cream, ink);
  p.line(394, 76, 404, 62, '#e8eef0');
  p.line(404, 62, 414, 76, '#e8eef0');
  p.text(391, 57, 'TEAMWORK', cream);
  rug(p, 278, 136, 124, 88, '#6d3f43', '#c9a15f');
}
