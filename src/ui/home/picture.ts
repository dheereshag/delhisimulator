import { pictures } from '../../game/art/furniture.ts';
import { render, type Sprite } from '../../game/art/pix.ts';
import type { ItemId } from '../../game/life/flat.ts';
import { el } from '../dom.ts';

const drawn = new Map<string, { url: string; w: number; h: number }>();

/** Any sprite as a picture on the page, drawn once and kept under its name. */
export function sprite(name: string, draw: () => Sprite, scale: number): HTMLImageElement {
  let known = drawn.get(name);
  if (!known) {
    const pix = render(draw());
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [pix.w, pix.h];
    canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
    known = { url: canvas.toDataURL(), w: pix.w, h: pix.h };
    drawn.set(name, known);
  }
  const image = el('img', 'home-pixels');
  Object.assign(image, { src: known.url, alt: '', width: known.w * scale, height: known.h * scale });
  return image;
}

/** A thing from the catalogue, as large as fits into this space. Whole steps only, so that pixels stay square. */
export function thing(id: ItemId, wide: number, high = wide, most = 4): HTMLImageElement {
  const { w, h } = pictures[id]();
  return sprite(id, pictures[id], Math.max(1, Math.min(most, Math.floor(Math.min(wide / w, high / h)))));
}
