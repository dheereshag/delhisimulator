import { interior } from '../../../game/art/homes/interior.ts';
import { LEVEL, roomsOf } from '../../../game/art/homes/plan.ts';
import type { MarketId } from '../../../game/life/property.ts';
import { el, icon } from '../../dom.ts';

/** Every screen is built again after a change. The key finds the button on which somebody still has his finger. */
export function press(key: string, label: string, run: () => void, { detail = '', disabled = false, strong = false } = {}): HTMLButtonElement {
  const button = el('button', `homes-press ${strong ? 'is-strong' : ''}`, el('span', '', label), detail && el('small', '', detail));
  button.type = 'button';
  button.dataset.key = key;
  button.disabled = disabled;
  button.addEventListener('click', run);
  return button;
}

export const line = (left: string, right: string, className = ''): HTMLElement => el('div', 'homes-line ' + className, el('span', '', left), el('b', '', right));
export const said = (text: string, by: string): HTMLElement => el('figure', 'homes-said', el('blockquote', '', text), el('figcaption', '', by));
export const entry = (iconId: string, name: string, detail: string, ...rest: HTMLElement[]): HTMLElement =>
  el('li', 'homes-entry', icon(iconId, 'size-6'), el('div', '', el('strong', '', name), el('span', '', detail), ...rest));

const drawn = new Map<string, ImageData>();
const WIDE = 300;

/** A slice of the real rooms, one pixel to one, as if somebody had taken the front off the building. */
export function cutaway(home: MarketId, tall: number): HTMLCanvasElement {
  const key = `${home}-${tall}`;
  if (!drawn.has(key)) {
    const { data, w } = interior(home);
    const [left, top] = [roomsOf(home).left - 6, LEVEL.floor - Math.round(tall * 0.62)];
    const slice = new ImageData(WIDE, tall);
    for (let y = 0; y < tall; y++) slice.data.set(data.subarray(((top + y) * w + left) * 4, ((top + y) * w + left + WIDE) * 4), y * WIDE * 4);
    drawn.set(key, slice);
  }
  const canvas = el('canvas', 'homes-cutaway');
  [canvas.width, canvas.height] = [WIDE, tall];
  canvas.getContext('2d')!.putImageData(drawn.get(key)!, 0, 0);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
