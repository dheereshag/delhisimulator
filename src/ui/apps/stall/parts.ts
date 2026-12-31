import { castSprite, type CastId } from '../../../game/art/gig/cast.ts';
import { render, type Sprite } from '../../../game/art/pix.ts';
import { button, el } from '../../dom.ts';

const pictures = new Map<string, string>();

/** Any drawing from the game as a picture on the page. Each key is drawn once. */
export function drawing(key: string, sprite: () => Sprite, height = 0): string {
  if (!pictures.has(key)) {
    const pix = render({ ...sprite(), frames: 1 });
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [pix.w, height || pix.h];
    canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
    pictures.set(key, canvas.toDataURL());
  }
  return pictures.get(key)!;
}

export function face(look: CastId): HTMLElement {
  const image = el('img', 'size-full object-cover object-top [image-rendering:pixelated]');
  image.src = drawing('face-' + look, () => castSprite(look), 16);
  image.alt = '';
  return el('div', 'size-11 shrink-0 overflow-hidden rounded-lg border-2 border-ink/70 bg-[#cfe3d6]', image);
}

let held = '';

/** A button that still has the focus after the screen has been drawn again, so that + can be pressed five times. */
export function keep(id: string, element: HTMLButtonElement): HTMLButtonElement {
  element.dataset.keep = id;
  // Ahead of the button's own work, which may draw the screen again at once.
  element.addEventListener('click', () => { held = id; }, true);
  return element;
}

export function refocus(screen: HTMLElement): void {
  if (!held) return;
  const id = held;
  held = '';
  requestAnimationFrame(() => screen.querySelector<HTMLElement>(`[data-keep="${id}"]`)?.focus({ preventScroll: true }));
}

/** Minus, a figure, plus. */
export function stepper(id: string, shown: string, value: number, [least, most]: readonly [number, number], onChange: (value: number) => void, look = ''): HTMLElement {
  const press = (way: number, sign: string, says: string): HTMLButtonElement => {
    const element = keep(id + sign, button(sign, () => onChange(value + way), { disabled: way < 0 ? value <= least : value >= most, className: 'grid size-8 place-items-center !bg-paper !p-0 text-base' }));
    element.setAttribute('aria-label', says);
    return element;
  };
  return el('div', 'flex shrink-0 items-center gap-1.5', press(-1, '−', `Less ${id}`), el('output', 'min-w-10 text-center font-hud text-xl leading-none ' + look, shown), press(1, '+', `More ${id}`));
}

export const note = (text: string, look = ''): HTMLElement => el('p', 'px-1 text-[11px] leading-snug text-ink/80 ' + look, text);
export const title = (text: string): HTMLElement => el('h3', 'mt-1.5 px-1 text-xs font-bold text-ink', text);
