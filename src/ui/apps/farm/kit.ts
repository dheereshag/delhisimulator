import type { Pix } from '../../../game/art/pix.ts';
import { el, icon } from '../../dom.ts';

/** Every screen is built again after a change. The key finds the button on which somebody still has his finger. */
export function press(key: string, label: string, run: () => void, className = ''): HTMLButtonElement {
  const button = el('button', className, label);
  button.type = 'button';
  button.dataset.key = key;
  button.addEventListener('click', run);
  return button;
}

export const title = (text: string): HTMLElement => el('h3', '', text);
export const note = (text: string): HTMLElement => el('p', 'farm-note', text);

export const entry = (iconId: string, name: string, detail: string, className = ''): HTMLElement =>
  el('li', 'farm-entry ' + className, icon(iconId, 'size-6'), el('div', '', el('strong', '', name), el('span', '', detail)));

/** Something drawn for this page, one pixel to one. */
export function picture({ w, h, data }: Pix, alt: string): HTMLCanvasElement {
  const canvas = el('canvas');
  [canvas.width, canvas.height] = [w, h];
  canvas.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', alt);
  return canvas;
}
