import type { Pix } from '../../../game/art/pix.ts';
import { el } from '../../dom.ts';

export interface Act { key: string; label: string; note?: string; main?: boolean; disabled?: boolean; run: () => void }

/** Every screen is built again after a change. The key finds the button on which somebody still has his finger. */
export function keyed<T extends HTMLElement>(key: string, element: T): T {
  element.dataset.key = key;
  return element;
}

export function plain(key: string, label: string, run: () => void, className = ''): HTMLButtonElement {
  const button = keyed(key, el('button', className, label));
  button.type = 'button';
  button.addEventListener('click', run);
  return button;
}

export function act({ key, label, note, main = false, disabled = false, run }: Act): HTMLButtonElement {
  const button = plain(key, label, run, `papers-act ${main ? 'is-main' : ''}`);
  if (note) button.append(el('small', '', note));
  button.disabled = disabled;
  return button;
}

export const title = (text: string): HTMLElement => el('h3', '', text);
export const note = (text: string): HTMLElement => el('p', 'papers-note', text);

/** Something drawn for this page, enlarged without smoothing it. */
export function picture({ w, h, data }: Pix, scale: number, alt: string): HTMLCanvasElement {
  const canvas = el('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${w * scale}px`;
  canvas.style.height = `${h * scale}px`;
  canvas.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', alt);
  return canvas;
}

/** Runs on every frame for as long as the element is on the page. */
export function whileShown(element: HTMLElement, step: (seconds: number) => void): void {
  let before = performance.now();
  const frame = (now: number): void => {
    if (!element.isConnected) return;
    step(Math.min(0.1, (now - before) / 1000));
    before = now;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
