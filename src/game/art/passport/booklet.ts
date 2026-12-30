import type { Figure } from '../../life/body.ts';
import type { Country, Face, Stamp } from '../../life/papers.ts';
import { write, shortened } from '../handwriting.ts';
import { INK, label, title } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { mugshot } from './documents.ts';
import { POSTERS } from './worldwide.ts';
import { stamp as put } from './hall.ts';

export const PAGE = { w: 118, h: 158 } as const;
const NAVY = '#1f2a4f';
const GOLD = '#d8b25a';
const LEAF = '#ece6d4';

/** A lamp between two open doors, over a road. It belongs to no country, and to everybody who has waited for one of these. */
function emblem(p: Pix, x: number, y: number, color: string): void {
  p.oval(x, y, 17, 17, color);
  p.oval(x, y, 15, 15, NAVY);
  p.rect(x - 1, y - 11, 3, 3, color);
  p.rect(x - 2, y - 8, 5, 6, color);
  p.rect(x - 1, y - 7, 3, 4, NAVY);
  p.dot(x, y - 5, color);
  p.rect(x - 3, y - 2, 7, 1, color);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) p.rect(x + side * 9 - (side < 0 ? 1 : 0), y - 5 + i, 2, 1, color);
    p.line(x + side * 9, y - 5, x + side * 5, y - 7, color);
    p.line(x + side * 9, y + 5, x + side * 5, y + 3, color);
    p.line(x + side * 5, y - 7, x + side * 5, y + 3, color);
  }
  for (let i = 0; i < 8; i++) p.rect(x - 1 - i / 2, y + 2 + i, 2 + i, 1, i % 3 === 1 ? NAVY : color);
}

const corners = (p: Pix, back: string): void => {
  for (const [x, y] of [[0, 0], [PAGE.w - 2, 0], [0, PAGE.h - 2], [PAGE.w - 2, PAGE.h - 2]]) p.rect(x, y, 2, 2, back);
};

export function cover(): Pix {
  const p = new Pix(PAGE.w, PAGE.h);
  p.rect(0, 0, PAGE.w, PAGE.h, '#141b36');
  p.rect(1, 1, PAGE.w - 3, PAGE.h - 3, NAVY);
  p.specks(1, 1, PAGE.w - 3, PAGE.h - 3, ['#263361', '#1a2344'], 900, 5, 0.7);
  p.rect(1, 1, PAGE.w - 3, 1, '#3f4f86');
  p.rect(1, 1, 1, PAGE.h - 3, '#3f4f86');
  for (const [x, y, w, h] of [[7, 7, 104, 1], [7, 149, 104, 1], [7, 7, 1, 143], [110, 7, 1, 143]] as const) p.rect(x, y, w, h, GOLD, 0.5);
  title(p, 59, 24, 'PASSPORT', GOLD, '#141b36');
  emblem(p, 59, 76, GOLD);
  label(p, 59, 108, 'REPUBLIC OF INDIA', GOLD);
  p.rect(48, 128, 22, 12, GOLD);
  p.rect(50, 130, 18, 8, NAVY);
  p.oval(59, 134, 3, 3, GOLD);
  p.rect(50, 133, 18, 1, GOLD);
  corners(p, '#141b36');
  return p;
}

/** Fine wavy lines that nobody can photocopy, not even next door. */
function leaf(color: string): Pix {
  const p = new Pix(PAGE.w, PAGE.h);
  p.rect(0, 0, PAGE.w, PAGE.h, '#b5aa8c');
  p.rect(1, 1, PAGE.w - 2, PAGE.h - 2, LEAF);
  for (let y = 6; y < PAGE.h - 4; y += 6) for (let x = 2; x < PAGE.w - 2; x++) p.dot(x, y + Math.sin(x / 7 + y) * 2, color, 0.32);
  p.rect(1, 1, 3, PAGE.h - 2, '#c9bfa2');
  return p;
}

export interface Holder { name: string; number: string; issued: number; face: Face; figure: Figure }

export function dataPage({ name, number, issued, face, figure }: Holder): Pix {
  const p = leaf('#c98f9a');
  p.rect(1, 1, PAGE.w - 2, 11, NAVY);
  label(p, 59, 4, 'REPUBLIC OF INDIA', GOLD);
  p.rect(8, 18, 42, 50, INK);
  put(p, mugshot(figure, face), 9, 19);
  const field = (x: number, y: number, what: string, words: string): void => {
    p.text(x, y, what, '#8a7a62');
    write(p, x, y + 7, shortened(words, PAGE.w - x - 6), '#2b2b38');
  };
  field(56, 18, 'NUMBER', number);
  field(56, 36, 'NAME', name);
  field(56, 54, 'BORN', '14 March 1999');
  field(9, 74, 'HOME', 'Room 11, Lane No. 9');
  field(9, 92, 'ISSUED', `Delhi, day ${issued}`);
  field(74, 92, 'MARK', 'mole');
  p.rect(1, 122, PAGE.w - 2, 34, '#f4f0e4');
  const code = `P-IND-${name.toUpperCase().replace(/[^A-Z]/g, '')}`;
  p.text(5, 130, code.padEnd(27, '-').slice(0, 27), '#2b2b38');
  p.text(5, 142, `${number}-4IND9903-----------`.slice(0, 27), '#2b2b38');
  return p;
}

const INKS: Record<string, string> = { india: '#3f4f9a', emirates: '#2f7a5a', singapore: '#b5383f', japan: '#c4473a', switzerland: '#a8322b', britain: '#2f3f6a' };
const NAMES: Record<string, string> = { india: 'DELHI', emirates: 'DUBAI', singapore: 'SINGAPORE', japan: 'JAPAN', switzerland: 'ZURICH', britain: 'LONDON' };

type Shape = (p: Pix, color: string) => void;
const frame: Shape = (p, color) => {
  p.rect(0, 0, 50, 30, color);
  p.clear(1, 1, 48, 28);
};
/** Each border has its own idea of what a stamp is. */
const SHAPES: Record<string, Shape> = {
  india: frame,
  emirates: (p, color) => { p.oval(25, 15, 24, 14, color); hollow(p, 25, 15, 22, 12); },
  singapore: (p, color) => { frame(p, color); p.rect(3, 3, 44, 1, color); p.rect(3, 26, 44, 1, color); },
  japan: (p, color) => { p.rect(0, 0, 50, 30, color); p.clear(2, 2, 46, 26); p.oval(42, 23, 4, 4, color); },
  switzerland: (p, color) => { frame(p, color); p.rect(4, 12, 9, 3, color); p.rect(7, 9, 3, 9, color); },
  britain: (p, color) => { for (let i = 0; i < 15; i++) { p.rect(i, 15 - i, 50 - i * 2, 1, color); p.rect(i, 15 + i, 50 - i * 2, 1, color); } for (let i = 0; i < 13; i++) { p.clear(i + 2, 15 - i, 46 - i * 2, 1); p.clear(i + 2, 15 + i, 46 - i * 2, 1); } },
};
function hollow(p: Pix, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    p.clear(cx - half, cy + y, half * 2, 1);
  }
}

export function borderStamp({ place, day, way }: Stamp): Pix {
  const p = new Pix(50, 30);
  const color = INKS[place] ?? '#5a3f8f';
  (SHAPES[place] ?? frame)(p, color);
  const x = place === 'switzerland' ? 30 : 25;
  label(p, x, 5, way === 'in' ? 'ENTRY' : 'EXIT', color);
  label(p, x, 13, (NAMES[place] ?? place.toUpperCase()).slice(0, 9), color);
  label(p, place === 'japan' ? 20 : x, 21, `DAY ${day}`, color);
  return p;
}

export const STAMPS_A_PAGE = 6;

/** Six to a page, never quite straight, the way tired people stamp. */
export function stampPage(stamps: readonly Stamp[], number: number): Pix {
  const p = leaf(number % 2 ? '#8fb0c0' : '#9fbf9a');
  label(p, 59, 5, 'VISAS', '#a39b88');
  p.text(PAGE.w - 12, PAGE.h - 9, String(number), '#a39b88');
  for (const [i, one] of stamps.entries()) put(p, borderStamp(one), 7 + (i % 2) * 54 + (one.day * 3 + i) % 5 - 2, 15 + Math.floor(i / 2) * 44 + (one.day * 7 + i * 5) % 9);
  return p;
}

const VISA_NAMES: Record<Country, string> = { emirates: 'EMIRATES', singapore: 'SINGAPORE', japan: 'JAPAN', switzerland: 'SWITZERLAND', britain: 'BRITAIN' };

/** A whole page, with a picture of what he is allowed to go and look at. */
export function visaPage(country: Country, name: string, until: number, number: number): Pix {
  const p = leaf('#c9a0b0');
  const color = INKS[country];
  p.rect(7, 12, 104, 92, color);
  p.rect(8, 13, 102, 90, '#f7f4ea');
  p.rect(8, 13, 102, 13, color);
  title(p, 59, 15, VISA_NAMES[country].slice(0, 12), '#ffffff');
  p.rect(12, 31, 50, 46, color);
  const poster = new Pix(48, 44);
  POSTERS[country](poster, 0, 0);
  put(p, poster, 13, 32);
  p.text(67, 32, 'VISITOR', color);
  write(p, 67, 42, shortened(name, 40), '#2b2b38');
  p.text(67, 56, 'UNTIL', '#8a7a62');
  write(p, 67, 64, `day ${until}`, '#2b2b38');
  p.text(12, 84, 'V-' + VISA_NAMES[country].padEnd(22, '-'), '#2b2b38');
  p.text(12, 93, '--GO-AND-COME-BACK------', '#2b2b38');
  p.text(PAGE.w - 12, PAGE.h - 9, String(number), '#a39b88');
  return p;
}
