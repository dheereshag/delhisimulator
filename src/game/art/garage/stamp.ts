import { MODELS, paintOf, type ModelId } from '../../life/garage/catalogue.ts';
import { render, type Pix } from '../pix.ts';
import { standingSheet } from '../rider.ts';
import type { Turntable } from '../voxel.ts';
import { MOUNTS } from './bikes.ts';
import { carSheet } from './cars.ts';

/** Copies one frame of a turntable into another picture, with the middle of its wheels at (x, y). */
export function stamp(p: Pix, sheet: Turntable, frame: number, x: number, y: number, dim = 0): void {
  const one = render({ ...sheet, frames: 1, draw: canvas => sheet.draw(canvas, frame) });
  const [left, top] = [Math.round(x - sheet.w / 2), Math.round(y - sheet.h * sheet.originY)];
  for (let j = 0; j < one.h; j++) for (let i = 0; i < one.w; i++) {
    const at = (j * one.w + i) * 4;
    if (!one.data[at + 3]) continue;
    const color = '#' + [0, 1, 2].map(c => Math.round(one.data[at + c] * (1 - dim)).toString(16).padStart(2, '0')).join('');
    p.dot(left + i, top + j, color, one.data[at + 3] / 255);
  }
}

/** Anything from the catalogue with nobody on it. */
export function showpiece(id: ModelId, paint: number): Turntable {
  const { color } = paintOf(id, paint);
  return MODELS[id].wheels === 4 ? carSheet(id, { paint: color }, ['level']) : standingSheet(MOUNTS[id]!, color);
}
