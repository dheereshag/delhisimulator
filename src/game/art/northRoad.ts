import { Pix } from './pix.ts';
import { CROSSINGS } from '../traffic.ts';

function frontage(p: Pix, x: number, label: string, color: string): void {
  p.box(x, 0, 96, 48, '#af927c', '#ffdfb0', '#524147');
  p.rect(x + 2, 14, 92, 33, '#5b4c50');
  for (const dx of [4, 60]) {
    p.box(x + dx, 19, 32, 23, '#325162', '#a2c3ba', '#282d40');
    for (let i = 0; i < 26; i += 7) {
      p.rect(x + dx + i + 2, 20, 2, 21, '#729596');
      p.rect(x + dx + i + 4, 24, 5, 2, '#edcb94');
    }
    p.rect(x + dx, 34, 32, 1, '#1d2330');
  }
  p.box(x + 38, 17, 20, 31, '#30313d', '#eecfa9', '#322630');
  p.rect(x + 40, 19, 16, 26, '#82614b');
  p.rect(x + 48, 19, 1, 26, '#393142');
  p.rect(x + 44, 31, 2, 2, '#ffc566');
  p.box(x + 1, 3, 94, 13, color, '#fff1cb', '#342837');
  p.text(x + 48 - label.length * 2, 7, label, '#fff2c9');
  p.rect(x + 34, 46, 28, 3, '#daba9a');
}

function link(p: Pix, x: number): void {
  p.rect(x - 16, 92, 32, 245, '#504f59');
  p.specks(x - 16, 96, 32, 239, ['#98918b', '#332f3b'], 660, x, 0.4);
  for (let y = 100; y < 333; y += 8) {
    for (const side of [-16, 13]) p.rect(x + side, y, 3, 8, y % 16 === 4 ? '#d9b569' : '#2b2c37');
    if (y % 24 === 4) p.rect(x, y, 1, 9, '#dbcca1');
  }
  for (const y of [122, 242, 324]) {
    for (const dx of [-1, 1]) p.line(x, y - 5, x + dx * 5, y, '#fff2c9');
    p.rect(x - 1, y - 4, 3, 10, '#fff2c9');
  }
}

function pasteFlyers(p: Pix, x: number): void {
  for (let i = 0; i < 3; i++) {
    const left = x + i * 9;
    const top = 25 - (i % 2) * 3;
    p.rect(left, top, 8, 11, ['#eecb8c', '#f0a493', '#c1caba'][i]);
    p.rect(left + 1, top + 1, 6, 3, '#913f44');
    for (const y of [5, 7, 9]) p.rect(left + 1, top + y, 5, 1, '#635152');
  }
}

function awning(p: Pix, x: number): void {
  p.rect(x + 5, 17, 54, 26, '#352f39');
  p.rect(x + 6, 32, 52, 3, '#e0be83');
  for (let i = 0; i < 9; i++) {
    const left = x + 5 + 6 * i;
    p.rect(left, 15, 6, 7, i % 2 ? '#e5c191' : '#bd5e49');
    p.rect(left + 1, 22, 4, 1, '#82473d');
    p.rect(left + 2, 28 - i % 3, 3, 4 + i % 3, i % 2 ? '#ace0cd' : '#e59759');
  }
}

/** A narrow service road between the backs of the market and the training institutes. */
export function paintNorthRoad(c: CanvasRenderingContext2D): void {
  const p = new Pix(1024, 337);
  p.offset(-352);
  p.rect(352, 0, 1024, 102, '#545361');
  p.specks(352, 48, 1024, 54, ['#d2ad93', '#292538'], 4700, 116, 0.3);
  p.rect(352, 48, 1024, 13, '#b59880');
  for (let x = 352; x < 1376; x += 16) {
    p.rect(x, 48, 1, 12, '#8c7463');
    p.rect(x, 60, 8, 2, '#433b41');
    p.rect(x, 80, 9, 1, '#dfc89f');
    p.rect(x, 99, 16, 3, '#2d2937');
  }
  const signs = [
    'ROOM TO LET', 'COPIES', '', '', 'EXAM CLASSES', 'CV IN 5 MIN', 'CHAI BREAK', 'CLASS FULL',
    'AIR COOLER', 'FREE DEMO', 'ID PHOTOS', '', '', 'BOSS ON LEAVE', 'TO LET', 'TYPING',
  ];
  for (const [i, sign] of signs.entries()) {
    const x = 352 + i * 64;
    p.box(x, 0, 64, 48, ['#b58166', '#a7a384', '#c1987c'][i % 3], '#ebc896', '#725a5a');
    p.box(x + 5, 16, 54, 31, '#655865', '#392f3e', '#2d2735');
    for (let y = 19; y < 45; y += 3) p.rect(x + 7, y, 50, 1, '#88777a');
    p.rect(x + 4, 5, 56, 10, ['#704042', '#35465b', '#435543'][i % 3]);
    p.text(x + 32 - sign.length * 2, 8, sign, '#ffd996');
    if (i % 3 === 1) pasteFlyers(p, x + 12);
    if (i % 4 === 2) awning(p, x);
  }
  frontage(p, 464, 'PUBLIC LIBRARY', '#15575d');
  frontage(p, 1056, 'CAREER CENTRE', '#2d4678');
  for (const x of CROSSINGS) link(p, x);
  // Preserve the painted market between the two links.
  const data = new ImageData(p.data, p.w, p.h);
  c.putImageData(data, 352, 0, 0, 0, 1024, 102);
  for (const x of CROSSINGS) c.putImageData(data, 352, 0, x - 368, 102, 32, 235);
}
