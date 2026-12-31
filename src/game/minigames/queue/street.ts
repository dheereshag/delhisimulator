import { bricks, INK, leaves, title, wire } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';

/** Everything here is drawn at half size and shown at twice that, like the people. */
export const HALF = 2;
export const GATE = { x: 360, w: 34, h: 46 } as const;
export const STREET = { w: 480, h: 150, feet: 92, kerb: 116 } as const;

/** The long wall on the way to the gate, with everything that a long wall is for. */
export function paintStreet(rain: boolean): Pix {
  const p = new Pix(STREET.w, STREET.h);
  const { w, feet } = STREET;
  roofs(p, rain);
  p.rect(0, 32, w, feet - 40, '#5f8f78');
  p.rect(0, 30, w, 3, '#d8c9a4');
  p.rect(0, 33, w, 1, '#3f6a58');
  bricks(p, 0, feet - 14, w, 10, '#a8674a', '#8a4f38', '#c4825f');
  bills(p);
  gate(p);
  pavement(p, rain);
  road(p);
  tree(p, 64);
  cart(p, 24);
  dog(p, 398, 107);
  return p;
}

function roofs(p: Pix, rain: boolean): void {
  p.rect(0, 0, STREET.w, 30, rain ? '#7f8b96' : '#a9cbd8');
  for (let i = 0; i < 15; i++) {
    const [x, tall] = [i * 34, 14 + (i * 13) % 17];
    p.rect(x, 34 - tall, 31, tall, ['#c9b99a', '#b9a98a', '#cfa98a'][i % 3]);
    for (let j = 0; j < 3; j++) p.rect(x + 4 + j * 9, 38 - tall, 4, 5, '#6f7f8a');
    if (i % 3 === 0) p.rect(x + 19, 28 - tall, 9, 6, '#3a3f4c');
  }
  for (const [y, sag] of [[4, 5], [7, 7], [9, 4]]) for (const x of [-20, 130]) wire(p, x, y, x + (x < 0 ? 150 : 180), y + 1, sag);
  p.rect(128, 0, 3, 32, '#6a5a4a');
  p.rect(121, 4, 17, 2, '#6a5a4a');
}

function pavement(p: Pix, rain: boolean): void {
  const { w, feet, kerb } = STREET;
  p.rect(0, feet - 4, w, kerb - feet + 4, rain ? '#9a9284' : '#c4b89c');
  for (let x = 0; x < w; x += 18) p.rect(x, feet - 4, 1, kerb - feet + 4, rain ? '#857d70' : '#a99c80');
  p.rect(0, feet - 4, w, 2, INK, 0.25);
  for (let x = 4; x < GATE.x; x += 13) p.rect(x, feet + 5, 9, 1, '#e8c24a');
  p.rect(0, feet + 13, w, 1, rain ? '#857d70' : '#a99c80');
  p.specks(0, feet, w, kerb - feet, ['#a99c80', '#d8cdb2', '#8a7f68'], 160, 7, 0.7);
}

/** The puddles are older than the asphalt. */
function road(p: Pix): void {
  const { w, h, kerb } = STREET;
  for (let x = 0; x < w; x += 24) {
    p.rect(x, kerb, 24, 3, x % 48 ? '#efe7d4' : '#3a3438');
    p.rect(x, kerb + 2, 24, 1, INK, 0.3);
  }
  p.rect(0, kerb + 3, w, h - kerb, '#4f4a54');
  p.rect(0, kerb + 3, w, 2, INK, 0.3);
  p.specks(0, kerb + 5, w, h - kerb - 5, ['#5d5863', '#443f49', '#6a6570'], 260, 11, 0.8);
  for (let x = 10; x < w; x += 44) p.rect(x, h - 8, 24, 2, '#d8d2c0', 0.75);
  for (let x = 6; x < w; x += 90) {
    p.oval(x + 30, kerb + 11, 24, 4, '#6f7f90');
    p.rect(x + 16, kerb + 10, 15, 1, '#b8cad6', 0.8);
    p.rect(x + 36, kerb + 12, 8, 1, '#b8cad6', 0.6);
  }
  for (const x of [78, 258, 438]) for (let i = 0; i < 6; i++) p.rect(x + i * 3, kerb + 5, 2, 5, INK);
}

/** Grows out of the wall, which was built round it. */
function tree(p: Pix, x: number): void {
  p.rect(x, 24, 7, STREET.feet - 28, '#6e4f38');
  p.rect(x, 24, 2, STREET.feet - 28, '#94704e');
  leaves(p, x + 3, 14, 34, 19, ['#3a5a38', '#537a48', '#74994f', '#9cbb62'], 5);
}

/** Tea, for a line that has not moved since the last tea. */
function cart(p: Pix, x: number): void {
  const y = STREET.feet - 4;
  p.rect(x, y - 16, 34, 13, INK);
  p.rect(x + 1, y - 15, 32, 11, '#3f6fb0');
  p.text(x + 11, y - 12, 'TEA', '#ffe9b8');
  p.rect(x - 1, y - 18, 36, 2, '#c9d2d6');
  p.rect(x + 4, y - 25, 9, 7, '#8d9aa0');
  p.rect(x + 13, y - 23, 3, 2, '#8d9aa0');
  p.rect(x + 7, y - 27, 3, 2, '#5a646a');
  for (let i = 0; i < 4; i++) p.rect(x + 19 + i * 4, y - 21, 3, 3, i % 2 ? '#c98f4a' : '#e8dcc0');
  for (const wheel of [7, 27]) {
    p.oval(x + wheel, y - 1, 4, 4, INK);
    p.oval(x + wheel, y - 1, 1, 1, '#8a8f94');
  }
}

/** The only one here who is where he wants to be. */
function dog(p: Pix, x: number, y: number): void {
  p.oval(x + 9, y + 5, 12, 3, INK, 0.25);
  p.oval(x + 9, y + 1, 9, 4, '#c9965a');
  p.oval(x + 1, y + 2, 4, 3, '#d8a86a');
  p.rect(x - 1, y - 2, 2, 3, '#8a5f38');
  p.rect(x, y + 2, 2, 1, INK);
  p.line(x + 17, y + 1, x + 20, y - 3, '#a87840');
  for (const leg of [5, 13]) p.rect(x + leg, y + 4, 5, 2, '#a87840');
  p.rect(x + 7, y - 2, 6, 1, '#e8c08a');
}

const BILLS = [['TYPING', '#f4efe0'], ['NO BILLS', '#ffffff'], ['ROOM 4 U', '#e8dfae'], ['LOST CAT', '#c9dcec'], ['FOUND CAT', '#f4efe0']] as const;
function bills(p: Pix): void {
  for (let i = 0, x = 88; x < GATE.x - 100; i++) x += bill(p, x, 42 + (i * 7) % 9, BILLS[i % BILLS.length]) + 3 + (i * 5) % 7;
}

/** Returns how wide it is, because the next one is glued next to it, out of respect. */
function bill(p: Pix, x: number, y: number, [words, color]: typeof BILLS[number]): number {
  const wide = words.length * 4 + 5;
  p.rect(x, y, wide, 17, color);
  p.rect(x, y + 16, wide, 1, INK, 0.3);
  p.text(x + 3, y + 3, words, '#a8322b');
  p.rect(x + 3, y + 10, wide - 7, 1, '#8a8272');
  p.rect(x + 3, y + 13, wide - 11, 1, '#8a8272');
  return wide;
}

function gate(p: Pix): void {
  const { x, w, h } = GATE;
  const top = STREET.feet - 4 - h;
  p.rect(x - 60, 0, 170, STREET.feet - 4, '#d8c9a4');
  p.rect(x - 60, 0, 2, STREET.feet - 4, '#ebdfc0');
  for (let i = 0; i < 5; i++) if (i !== 1 && i !== 2) {
    p.rect(x - 50 + i * 32, 2, 20, 17, '#6f8a94');
    p.rect(x - 50 + i * 32, 2, 7, 6, '#a7bfc4');
  }
  p.rect(x - 60, STREET.feet - 32, 170, 28, '#5f8f78');
  p.rect(x - 56, 22, 160, 15, INK);
  p.rect(x - 55, 23, 158, 13, '#23477a');
  title(p, x + 24, 25, 'THE PERMIT HOUSE', '#f7f0d8');
  p.rect(x - 4, top, w + 8, h, '#ebdfc0');
  p.rect(x, top + 4, w, h - 4, '#2f3a34');
  for (let i = 0; i < 4; i++) p.rect(x + i * 3, top + 4, 1, h - 4, '#8d9a90');
  p.rect(x + 14, top + 10, 8, h - 10, '#c9d2a0', 0.25);
}

/** Forty passengers, one puddle. */
export function paintBus(): Pix {
  const p = new Pix(150, 44);
  p.rect(2, 0, 146, 34, INK);
  p.rect(3, 1, 144, 32, '#3f8f5a');
  p.rect(3, 1, 144, 3, '#7fc08a');
  p.rect(3, 22, 144, 3, '#f0c04a');
  for (let i = 0; i < 6; i++) {
    p.rect(9 + i * 21, 6, 17, 12, '#2a3a44');
    p.rect(10 + i * 21, 7, 6, 5, '#6f8a98');
    if (i % 2) p.oval(20 + i * 21, 14, 3, 4, '#a87048');
  }
  p.rect(135, 6, 11, 14, '#a9cbd8');
  for (const x of [26, 114]) {
    p.oval(x, 34, 10, 9, INK);
    p.oval(x, 34, 5, 4, '#8a8f94');
  }
  return p;
}

export function shade(): Pix {
  const p = new Pix(15, 5);
  p.oval(7, 2, 7, 2, INK, 0.32);
  return p;
}

export function drop(): Pix {
  const p = new Pix(3, 4);
  p.rect(1, 0, 1, 1, '#dff0fa');
  p.rect(0, 1, 3, 3, '#a9cfe4');
  return p;
}
