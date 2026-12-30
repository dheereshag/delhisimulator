import { chance, INK } from '../gali/masonry.ts';
import { board, title } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';

/** Drawn at half size and shown at twice that, like the people in it. */
export const HALF = 2;
/** Rows of the coach: the windows, the benches, where the feet of the seated are, and of everybody else. */
export const COACH = { glass: [22, 64], bench: 78, sitting: 92, standing: 110, pillar: 58, door: 21, rail: 17 } as const;
const STEEL = ['#c9d2d6', '#eef3f5', '#8d989e'] as const;
const SEAT = ['#2f7fb8', '#6fb4e0', '#1f567f'] as const;

/** Left edges of the panes, from the doors outwards. */
export function panes(w: number): { x: number; w: number }[] {
  const middle = Math.round(w / 2);
  const wide = COACH.pillar - 5;
  const found: { x: number; w: number }[] = [];
  for (let k = 0; middle + COACH.door + 7 + k * COACH.pillar < w; k++) found.push({ x: middle + COACH.door + 7 + k * COACH.pillar, w: wide }, { x: middle - COACH.door - 7 - wide - k * COACH.pillar, w: wide });
  return found;
}

export const seats = (w: number): number[] => [-5, -4, -3, -2, 2, 3, 4, 5].map(k => Math.round(w / 2) + k * 15 + (k < 0 ? -2 : 2));

/** The inside of a coach, with holes where the city goes. */
export function paintCoach(w: number, h: number): Pix {
  const p = new Pix(w, h);
  const middle = Math.round(w / 2);
  const [top, sill] = COACH.glass;
  p.rect(0, 0, w, h, '#dfe5e6');
  p.rect(0, 0, w, 13, '#f3f6f5');
  for (let x = middle % 40 - 34; x < w; x += 40) p.rect(x, 1, 28, 2, '#ffffff');
  p.rect(0, 13, w, 1, STEEL[2]);
  adverts(p, middle);
  p.rect(0, sill + 1, w, 28, '#cdd5d6');
  p.rect(0, sill + 1, w, 1, '#f6fafa');
  for (const pane of panes(w)) glass(p, pane.x, top, pane.w, sill - top);
  doors(p, middle, top);
  for (const side of [-1, 1]) bench(p, side < 0 ? middle - 88 : middle + 24, w);
  floor(p, w, h);
  return p;
}

function glass(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x - 2, y - 2, w + 4, h + 4, '#7f8a90');
  p.rect(x - 1, y - 1, w + 2, h + 2, '#2b3338');
  const from = Math.max(0, x);
  const wide = Math.min(p.w, x + w) - from;
  if (wide > 0) p.clear(from, y, wide, h);
  for (const [dx, long] of [[9, 20], [13, 12]] as const) for (let i = 0; i < long; i++) p.dot(x + dx + i, y + long - i, '#ffffff', 0.22);
}

function adverts(p: Pix, middle: number): void {
  for (const [dx, wide, color, words, ink] of [[-88, 52, '#ffe28a', 'LEARN ENGLISH', '#7a2f2a'], [36, 52, '#cfe8d0', 'SELL YOUR GOLD', '#1f4a3a']] as const) board(p, middle + dx, 14, wide, 7, color, words.length * 4 < wide ? words : '', ink, STEEL[2]);
}

function doors(p: Pix, middle: number, top: number): void {
  const { door, sitting } = COACH;
  p.rect(middle - door - 3, 13, door * 2 + 6, sitting - 13, '#8d989e');
  for (const side of [-1, 1]) {
    const x = side < 0 ? middle - door : middle + 1;
    p.box(x, 15, door - 1, sitting - 16, '#d3dbde', '#f6fafa', '#99a4aa');
    glass(p, x + 4, top + 2, door - 9, 34);
    p.rect(side < 0 ? middle - 3 : middle + 1, 64, 2, 12, '#e8c23c');
  }
  p.rect(middle - 1, 15, 2, sitting - 16, INK);
  p.rect(middle - door - 3, sitting - 2, door * 2 + 6, 3, '#e8c23c');
}

function bench(p: Pix, x: number, w: number): void {
  const wide = 64;
  if (x > w || x + wide < 0) return;
  p.box(x, COACH.bench - 14, wide, 12, SEAT[0], SEAT[1], SEAT[2]);
  p.box(x - 1, COACH.bench - 2, wide + 2, 5, SEAT[1], '#a8d8f4', SEAT[2]);
  p.rect(x, COACH.bench + 3, wide, 6, '#8a959b');
  for (let i = 1; i < 4; i++) p.rect(x + i * 16, COACH.bench - 14, 1, 16, SEAT[2]);
  p.rect(x, COACH.bench + 9, 3, 6, STEEL[2]);
  p.rect(x + wide - 3, COACH.bench + 9, 3, 6, STEEL[2]);
}

function floor(p: Pix, w: number, h: number): void {
  const top = COACH.sitting;
  p.rect(0, top, w, h - top, '#8d959a');
  p.rect(0, top, w, 2, INK, 0.3);
  p.specks(0, top, w, h - top, ['#a3abb0', '#7a8287', '#bcc4c8'], w * 6, 5, 0.6);
  for (let i = 0; i < 4; i++) p.rect(0, top + 8 + i * 9, w, 1, '#9fa8ad', 0.5);
}

/** Rail, straps and poles: everything he can hold on to, in front of everybody. */
export function paintRails(w: number, h: number): Pix {
  const p = new Pix(w, h);
  const middle = Math.round(w / 2);
  p.rect(0, COACH.rail, w, 2, STEEL[0]);
  p.rect(0, COACH.rail, w, 1, STEEL[1]);
  for (const dx of [-30, 30]) {
    p.rect(middle + dx, 0, 3, COACH.standing + 6, STEEL[0]);
    p.rect(middle + dx, 0, 1, COACH.standing + 6, STEEL[1]);
    p.rect(middle + dx + 2, 0, 1, COACH.standing + 6, STEEL[2]);
  }
  return p;
}

/** One loop of plastic, polished by everybody. */
export function paintStrap(): Pix {
  const p = new Pix(9, 18);
  p.rect(3, 0, 3, 9, '#3a4248');
  p.rect(4, 0, 1, 9, '#6a747a');
  for (let a = 0; a < 24; a++) p.dot(4 + Math.cos(a / 24 * Math.PI * 2) * 3.5, 13 + Math.sin(a / 24 * Math.PI * 2) * 3.5, '#f0c23c');
  return p;
}

/** Wide enough for the longest station. */
const SIGN = 88;

/** The orange letters under the ceiling. */
export function paintLetters(words: string): Pix {
  const p = new Pix(SIGN, 11);
  p.rect(0, 0, SIGN, 11, '#20262a');
  p.rect(1, 1, SIGN - 2, 9, '#0e1210');
  p.text(Math.round((SIGN - words.length * 4) / 2) + 1, 3, words, '#ffb02f');
  return p;
}

// --- The city next to the line ---

export const ROOFS = { w: 660, h: 44 } as const;
const HOUSES = [['#d8b48a', '#f0d4ac', '#a8845e'], ['#b8cfc4', '#dcece4', '#86a094'], ['#e0a890', '#f6cdb8', '#ac7660'], ['#c9c0dc', '#e4def0', '#958cab'], ['#e6d9a8', '#fbf2cc', '#b5a676'], ['#a8c0d8', '#ccdff0', '#7a92aa']] as const;
const BOARDS = ['TUITION', 'DENTIST', 'WEDDINGS', 'ROOMS', 'SPOKEN ENGLISH', 'YOGA', 'TAX HELP'] as const;

/** Roofs as they are: a tank, a chair, last week’s washing. The lit windows go on a sheet of their own. */
export function paintRoofs(): { day: Pix; lit: Pix } {
  const [day, lit] = [new Pix(ROOFS.w, ROOFS.h), new Pix(ROOFS.w, ROOFS.h)];
  for (let x = 0, i = 0; x < ROOFS.w - 30; i++) {
    const wide = 34 + Math.floor(chance(i, 1) * 34);
    const tall = 12 + Math.floor(chance(i, 2) * 16);
    if (chance(i, 3) > 0.84) tree(day, x + 14, ROOFS.h, tall);
    else house(day, lit, x, Math.min(wide, ROOFS.w - x), tall, i);
    x += wide + (chance(i, 4) > 0.7 ? 5 : 0);
  }
  return { day, lit };
}

function house(p: Pix, lit: Pix, x: number, w: number, tall: number, i: number): void {
  const [base, light, dark] = HOUSES[i % HOUSES.length];
  const top = ROOFS.h - tall;
  p.rect(x, top, w, tall, base);
  p.rect(x, top, 2, tall, light);
  p.rect(x + w - 4, top, 4, tall, dark);
  p.rect(x - 1, top, w + 2, 2, light);
  p.rect(x, top + 2, w, 1, dark);
  for (let k = 0; k * 11 + 8 < w - 6; k++) for (let row = 0; row * 11 + 12 < tall + 4; row++) {
    const [wx, wy] = [x + 6 + k * 11, top + 6 + row * 11];
    p.rect(wx, wy, 5, 6, '#4a5a66');
    p.rect(wx, wy, 5, 1, dark);
    if (chance(i, k, row) > 0.45) lit.rect(wx, wy + 1, 5, 5, chance(i, k, 7) > 0.3 ? '#ffd27a' : '#bfe0ff');
  }
  if (i % 4 === 1 && w > 44) {
    const words = BOARDS[(i >> 2) % BOARDS.length];
    board(p, x + 5, top - 8, words.length * 4 + 5, 9, '#f6efda', words, '#a8322b');
  } else onTheRoof(p, x, top, w, i);
}

function onTheRoof(p: Pix, x: number, top: number, w: number, i: number): void {
  if (i % 3 !== 2) {
    p.box(x + 5, top - 8, 9, 8, '#26282c', '#5a6068', '#141518');
    p.rect(x + 7, top - 10, 5, 2, '#26282c');
  }
  if (i % 2) {
    p.rect(x + w - 8, top - 12, 1, 12, '#5a5450');
    for (const y of [11, 9]) p.rect(x + w - 11, top - y, 7, 1, '#5a5450');
  } else if (w > 40) {
    p.line(x + 16, top - 9, x + w - 6, top - 8, '#efe6cf');
    for (const [k, color] of ['#e8482f', '#fff8e7', '#3f8f9a', '#f0c04a'].entries()) if (x + 24 + k * 6 < x + w) p.rect(x + 18 + k * 6, top - 8, 4, 5 + k % 2, color);
  }
}

function tree(p: Pix, x: number, base: number, tall: number): void {
  p.rect(x + 2, base - tall, 3, tall, '#5f4632');
  for (const [dx, dy, r] of [[0, 0, 9], [8, 2, 8], [-6, 3, 7], [3, -6, 8]] as const) p.oval(x + 3 + dx, base - tall + dy, r, r - 2, '#4a7a46');
  for (const [dx, dy, r] of [[-2, -3, 5], [5, -7, 4]] as const) p.oval(x + 3 + dx, base - tall + dy, r, r - 2, '#6f9f58');
}

/** A roof with nothing on it, for whoever wants to be seen there. */
export function paintPerch(): Pix {
  const p = new Pix(76, 26);
  p.rect(0, 0, 76, 26, '#c98f6a');
  p.rect(0, 0, 76, 2, '#efc09a');
  p.rect(0, 2, 76, 1, '#8f5f42');
  p.rect(72, 3, 4, 23, '#a06f50');
  for (let i = 0; i < 6; i++) p.rect(6 + i * 11, 8, 5, 7, '#4a5a66');
  return p;
}

// --- The platform ---

export const PLATFORM = { edge: 88, feet: 112, door: 26 } as const;

export function paintPlatform(w: number, h: number, name: string): Pix {
  const p = new Pix(w, h);
  const middle = Math.round(w / 2);
  p.rect(0, 0, w, 14, '#5f6f7a');
  for (let x = 0; x < w; x += 12) p.rect(x, 0, 1, 14, '#4a5862');
  p.rect(0, 13, w, 2, '#8fa0ab');
  p.rect(0, PLATFORM.edge, w, h - PLATFORM.edge, '#b8bdbb');
  p.specks(0, PLATFORM.edge, w, h - PLATFORM.edge, ['#cdd2d0', '#a3a8a6'], w * 5, 8, 0.6);
  p.rect(0, PLATFORM.edge, w, 2, '#e8ecea');
  p.rect(0, PLATFORM.edge + 5, w, 4, '#f0c23c');
  for (let x = 2; x < w; x += 5) p.rect(x, PLATFORM.edge + 6, 2, 2, '#b88a1f');
  const wide = name.length * 8 + 6;
  for (const side of [-1, 1]) p.rect(middle + side * (wide / 2 - 8), 14, 1, 7, INK);
  board(p, middle - wide / 2, 20, wide, 16, '#1f4f8a', '', '#ffffff');
  title(p, middle, 23, name, '#ffffff');
  return p;
}

/** One side of a train, with one pair of doors in the middle. They stand open in the second picture. */
export function paintTrain(w: number, open: boolean): Pix {
  const p = new Pix(w, 74);
  const middle = Math.round(w / 2);
  p.rect(0, 0, w, 62, '#cfd7da');
  p.rect(0, 0, w, 3, '#8d989e');
  p.rect(0, 3, w, 2, '#f4f8f9');
  p.rect(0, 44, w, 9, '#2f6fb0');
  p.rect(0, 44, w, 1, '#7fb0e0');
  p.rect(0, 60, w, 2, '#7a858b');
  p.rect(0, 62, w, 12, '#2a2e32');
  for (let x = middle - 236; x < w; x += 118) for (const dx of [20, 58]) if (x + dx > -40) window(p, x + dx, 14);
  for (let x = middle - 236; x <= w + 40; x += 118) door(p, x, x === middle ? open : false);
  return p;
}

function window(p: Pix, x: number, y: number): void {
  p.rect(x, y, 34, 22, '#2b3338');
  p.rect(x + 1, y + 1, 32, 20, '#cfe0dc');
  p.rect(x + 1, y + 1, 32, 5, '#f6fbf6');
  for (const [dx, top] of [[4, 9], [13, 7], [23, 10]] as const) {
    p.oval(x + dx + 2, y + top, 3, 3, '#4a4048');
    p.rect(x + dx - 1, y + top + 3, 8, 21 - top - 3, '#5a6a7a');
  }
}

function door(p: Pix, x: number, open: boolean): void {
  p.rect(x - 14, 8, 28, 53, '#7a858b');
  if (open) {
    p.rect(x - 12, 10, 24, 51, '#f2e8c8');
    p.rect(x - 12, 40, 24, 21, '#b8b0a0');
    p.rect(x - 1, 10, 2, 40, '#d8dde0');
    return;
  }
  for (const dx of [-12, 1]) {
    p.box(x + dx, 10, 11, 51, '#dfe6e8', '#ffffff', '#99a4aa');
    p.rect(x + dx + 2, 15, 7, 20, '#8fb0b8');
  }
}
