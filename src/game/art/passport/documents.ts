import { headOf, type Mien } from '../gym/head.ts';
import { sitterOf } from '../figure/portrait.ts';
import { shortened, write, writtenWidth } from '../handwriting.ts';
import type { Face, PaperId } from '../../life/papers.ts';
import type { Figure } from '../../life/body.ts';
import { INK, label } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { LOOK_OF } from './faces.ts';

export const SHEET = { w: 84, h: 108 } as const;
const PEN = '#2b3f7f';

/** Where the mistakes and the rain have been. */
export interface Condition { damp: number; stain: boolean }

type Draw = (p: Pix, lines: readonly string[], figure: Figure) => void;

const rules = (p: Pix, x: number, y: number, w: number, rows: number, color = '#b9b2a2'): void => {
  for (let i = 0; i < rows; i++) p.rect(x, y + i * 5, w - (i * 13) % 11, 1, color);
};

const sheet = (p: Pix, paper: string, edge: string): void => {
  p.rect(2, 3, SHEET.w - 4, SHEET.h - 4, INK, 0.25);
  p.rect(1, 1, SHEET.w - 4, SHEET.h - 4, edge);
  p.rect(2, 2, SHEET.w - 6, SHEET.h - 6, paper);
};

const typed = (p: Pix, x: number, y: number, words: string, color = PEN): void => write(p, x, y, shortened(words, SHEET.w - x - 6), color);

/** Head and shoulders from as close as a counter allows, on nothing. `tilt` is pixels aside for every pixel up. */
export function closeUp(figure: Figure, mien: Partial<Mien>, shirt: string, tilt = 0): Pix {
  const p = new Pix(60, 60);
  const { pixels, w, h } = headOf(sitterOf(figure), { yaw: 0, nod: 0, blink: false, mouth: 'shut', flush: 0, roll: 0, ...mien });
  p.oval(30, 58, 23, 13, INK);
  p.oval(30, 58, 22, 12, shirt);
  p.oval(26, 54, 14, 6, '#ffffff', 0.12);
  p.line(26, 47, 30, 53, INK);
  p.line(34, 47, 30, 53, INK);
  const bytes = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (bytes[i + 3]) p.dot(x + Math.round((h - 30 - y) * tilt), y + 3, '#' + ((bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]).toString(16).padStart(6, '0'));
  }
  return p;
}

/** What he has on in the picture. */
const shirtOf = ({ outfit }: Figure): string => outfit === 'formal' ? '#e8edf2' : '#5f7f9a';

/** Him, the way each photograph caught him. */
export function mugshot(figure: Figure, face: Face, back = '#e8eef2'): Pix {
  const p = new Pix(40, 48);
  p.rect(0, 0, 40, 48, back);
  const { tilt, ...mien } = LOOK_OF[face];
  const near = closeUp(figure, mien, shirtOf(figure), tilt);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 40; x++) {
    const [r, g, b, a] = near.data.subarray(((y + 8) * 60 + x + 10) * 4);
    if (a) p.dot(x, y, '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'));
  }
  return p;
}

const paste = (p: Pix, from: Pix, x: number, y: number, every = 1): void => {
  for (let j = 0; j < from.h; j += every) for (let i = 0; i < from.w; i += every) {
    const [r, g, b, a] = from.data.subarray((j * from.w + i) * 4);
    if (a) p.dot(x + i / every, y + j / every, '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'));
  }
};

const seal = (p: Pix, x: number, y: number, color: string): void => {
  p.oval(x, y, 9, 9, color, 0.75);
  p.oval(x, y, 7, 7, '#f4efe0', 0.75);
  p.oval(x, y, 5, 5, color, 0.6);
  p.rect(x - 10, y - 1, 20, 3, color, 0.8);
};

const DRAW: Record<PaperId, Draw> = {
  card: (p, lines, figure) => {
    p.rect(1, 24, 80, 56, INK);
    p.rect(2, 25, 78, 54, '#f2f4ea');
    p.rect(2, 25, 78, 5, '#e8873a');
    p.rect(2, 74, 78, 5, '#4a8f4e');
    paste(p, mugshot(figure, 'surprised'), 5, 34, 2);
    lines.slice(0, 2).forEach((line, i) => typed(p, 28, 35 + i * 10, line.replace(/^\w+: /, '')));
    p.rect(28, 57, 46, 1, '#b9b2a2');
    typed(p, 6, 63, 'old address, at home', '#5a6470');
  },
  certificate: (p, lines) => {
    sheet(p, '#f7ecc8', '#c9a24a');
    for (const [x, y, w, h] of [[4, 5, 74, 1], [4, 98, 74, 1], [4, 5, 1, 94], [77, 5, 1, 94]] as const) p.rect(x, y, w, h, '#a8322b');
    label(p, 41, 12, 'SCHOOL', '#7a2f2a');
    label(p, 41, 20, 'CERTIFICATE', '#7a2f2a');
    lines.forEach((line, i) => typed(p, 7, 36 + i * 13, line));
    seal(p, 60, 84, '#a8322b');
  },
  birth: (p, lines) => {
    sheet(p, '#dfeee0', '#8fa890');
    label(p, 41, 10, 'BIRTH', '#2f6a48');
    label(p, 41, 18, 'TRUE COPY', '#2f6a48');
    p.rect(8, 27, 66, 1, '#8fa890');
    lines.forEach((line, i) => typed(p, 9, 34 + i * 13, line));
    seal(p, 24, 84, '#5a3f8f');
    rules(p, 42, 78, 30, 3);
  },
  agreement: (p, lines) => {
    sheet(p, '#f4efe0', '#b9b2a2');
    p.rect(2, 2, 78, 26, '#d8c0a0');
    p.oval(41, 15, 10, 9, '#8f5a3a', 0.6);
    label(p, 41, 13, '₹100', '#5a2f1a');
    p.text(6, 5, 'STAMP PAPER', '#8f5a3a');
    lines.slice(0, 2).forEach((line, i) => typed(p, 8, 36 + i * 13, line));
    rules(p, 8, 64, 64, 4);
    typed(p, 10, 90, 'Sushma', '#a8322b');
    p.rect(44, 97, 28, 1, INK);
  },
  passbook: (p, lines) => {
    sheet(p, '#e8f0f6', '#23477a');
    p.rect(2, 2, 78, 18, '#23477a');
    label(p, 41, 8, 'YAMUNA BANK', '#ffffff');
    lines.slice(0, 2).forEach((line, i) => typed(p, 8, 28 + i * 13, line));
    for (let y = 56; y < 98; y += 7) p.rect(7, y, 68, 1, '#a9bccb');
    for (const x of [28, 54]) p.rect(x, 56, 1, 42, '#a9bccb');
    seal(p, 58, 80, '#23477a');
  },
  letter: p => {
    sheet(p, '#fff6e2', '#c9a24a');
    for (let y = 16; y < 96; y += 10) p.rect(6, y + 7, 70, 1, '#a9c4d8');
    ['To whom it concerns.', 'He is a quiet boy.', 'Mostly. He pays.', 'Mostly. When you', 'came he was out.', 'Come after six.'].forEach((line, i) => typed(p, 8, 16 + i * 10, line));
    typed(p, 40, 86, 'Sushma', '#a8322b');
  },
  photos: (p, _, figure) => {
    for (const [x, y] of [[2, 20], [40, 34]] as const) {
      p.rect(x, y, 42, 51, INK, 0.2);
      p.rect(x, y, 41, 50, '#ffffff');
      paste(p, mugshot(figure, 'calm', '#f0f4f6'), x + 1, y + 1);
    }
  },
  copies: p => {
    for (let i = 3; i >= 0; i--) {
      p.rect(2 + i * 3, 4 + i * 4, 70, 92, '#8f8b84');
      p.rect(2 + i * 3, 4 + i * 4, 69, 91, ['#f2f2ee', '#e6e6e0', '#dcdcd6', '#d2d2cc'][i]);
    }
    p.rect(8, 10, 34, 22, '#c9c9c2');
    p.rect(10, 14, 10, 13, '#8f8f88');
    rules(p, 23, 14, 16, 3, '#8f8f88');
    rules(p, 8, 40, 56, 7, '#a9a9a2');
    typed(p, 34, 82, 'true copy', PEN);
  },
  leave: (p, lines) => {
    sheet(p, '#ffffff', '#c9c2ae');
    p.rect(8, 8, 18, 6, '#c43c33');
    lines.forEach((line, i) => typed(p, 8, 26 + i * 13, line));
    rules(p, 8, 68, 64, 3);
    typed(p, 12, 88, 'Approved', '#2f7a4a');
  },
};

/** One paper as it lies on the desk, rain, sweets and all. */
export function paintPaper(id: PaperId, lines: readonly string[], figure: Figure, { damp, stain }: Condition): Pix {
  const p = new Pix(SHEET.w, SHEET.h);
  DRAW[id](p, lines, figure);
  if (stain) {
    p.oval(54, 52, 9, 8, '#c98f4a', 0.4);
    p.oval(54, 52, 7, 6, '#f7ecc8', 0.45);
  }
  for (let i = 0; i < damp * 3; i++) p.oval(12 + (i * 29) % 60, 20 + (i * 37) % 72, 5 + i % 3, 4 + i % 2, '#7a8a9a', 0.22);
  return p;
}

/** A name written quickly by the same hand, or nearly. Letters lean more the further `drift` is from 0. */
export function signature(name: string, drift: number, color = PEN): Pix {
  const p = new Pix(76, 26);
  const small = new Pix(writtenWidth(name) + 2, 8);
  write(small, 0, 0, name, color);
  const scale = Math.min(3, Math.floor(66 / small.w)) || 1;
  for (let i = 0; i < small.w * small.h; i++) {
    if (!small.data[i * 4 + 3]) continue;
    const [x, y] = [i % small.w, Math.floor(i / small.w)];
    p.rect(4 + x * scale + (drift & 1 ? 6 - y : 0), 2 + y * scale + (drift & 2 ? Math.round(x * 0.35) : 0), scale, scale, color);
  }
  const wide = small.w * scale;
  const low = drift & 4 ? 23 : 20;
  p.line(2, low, wide + 6, low - 2, color);
  if (!(drift & 8)) p.line(wide + 6, low - 2, Math.max(4, wide - 8), low + 3, color);
  return p;
}
