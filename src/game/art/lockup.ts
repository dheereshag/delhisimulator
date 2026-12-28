import { people } from './people.ts';
import { Pix } from './pix.ts';
import type { OutfitId } from '../types.ts';

function cell(p: Pix, days: number): void {
  p.rect(0, 0, 160, 90, '#252631');
  p.box(4, 4, 152, 62, '#61605a', '#828174', '#403837');
  p.rect(4, 43, 152, 22, '#40504d');
  p.specks(4, 6, 152, 58, ['#34383b', '#978a77'], 470, 3, 0.5);
  p.rect(4, 66, 152, 20, '#504942');
  for (let x = 3; x < 160; x += 16) p.line(x, 66, x - 12, 85, '#393430');
  p.box(16, 16, 23, 15, '#9caebf', '#292c32', '#292c32');
  for (let x = 17; x <= 38; x += 5) p.rect(x, 17, 2, 14, '#2e3436');
  for (let i = 0; i < Math.min(days, 12); i++) p.line(49 + i * 3, 30, 48 + i * 3, 37, '#c6b99e');
  p.box(10, 58, 38, 7, '#876844', '#c89965', '#3d3129');
  for (const x of [13, 42]) p.rect(x, 65, 3, 6, '#322d2d');
  p.rect(16, 56, 17, 4, '#695e79');
}

export function drawLockup(canvas: HTMLCanvasElement, outfit: OutfitId, days: number): void {
  const p = new Pix(160, 90);
  cell(p, days);
  p.offset(65, 48);
  people[`aman-${outfit}`].draw(p, 0);
  p.offset(0);
  for (let x = 6; x < 110; x += 12) p.rect(x, 5, 3, 76, '#191c25');
  p.box(4, 45, 110, 4, '#21232a', '#414451', '#161820');
  p.rect(111, 5, 5, 76, '#171821');
  p.box(108, 47, 9, 6, '#bc8a47', '#e4b96e', '#78512c');
  p.box(49, 8, 62, 11, '#252631', '#a8a08a', '#16151c');
  p.text(53, 11, 'POLICE LOCKUP', '#f2c879');
  p.offset(126, 52);
  people['person-police'].draw(p, 6);
  canvas.width = p.w;
  canvas.height = p.h;
  canvas.getContext('2d')!.putImageData(new ImageData(p.data, p.w, p.h), 0, 0);
}
