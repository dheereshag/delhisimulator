import { mix } from '../figure/solid.ts';
import { INK, label } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';

/** How one plane is painted. */
export interface Livery { body: string; tail: string; mark: string; hump?: boolean; props?: boolean; cargo?: boolean; ball?: boolean }

export const LIVERIES: Record<string, Livery> = {
  lite: { body: '#f6f3e8', tail: '#1f6b57', mark: '#f2b33d' },
  blue: { body: '#eaf2f8', tail: '#2f6fb0', mark: '#ffffff' },
  jumbo: { body: '#f4f1ea', tail: '#a8322b', mark: '#f0c04a', hump: true },
  prop: { body: '#efe6d0', tail: '#d2783a', mark: '#ffffff', props: true },
  cargo: { body: '#8d959c', tail: '#4a5260', mark: '#f0c04a', cargo: true },
  dawn: { body: '#f7f7f4', tail: '#6a3a7a', mark: '#f0a8bc' },
  team: { body: '#dfeaf6', tail: '#2f5ab0', mark: '#c43c33', ball: true },
  old: { body: '#c3cad0', tail: '#aab3ba', mark: '#a8322b', props: true },
};

function hull(p: Pix, x: number, y: number, body: string, stripe: string): void {
  const low = mix(body, '#5a6272', 0.4);
  for (let i = 0; i < 148; i++) {
    const nose = i < 14 ? Math.sqrt(1 - ((14 - i) / 14) ** 2) : 1;
    const end = i > 104 ? 1 - (i - 104) / 58 : 1;
    const h = 17 * Math.min(nose, end);
    const top = y + 14 + (17 - h) * (i > 104 ? 0.12 : 0.55);
    p.rect(x + i, top, 1, h, body);
    p.rect(x + i, top + h * 0.68, 1, h * 0.32, low);
    p.rect(x + i, top + h * 0.6, 1, 1, stripe);
  }
}

/** From the side, standing or coming down, nose to the left. About 150 by 44. */
export function side(p: Pix, x: number, y: number, { body, tail, mark, hump, props, cargo, ball }: Livery, wheels = true): void {
  for (let i = 0; i < 26; i++) p.rect(x + 118 + i * 0.75, y + 14 - i, 22 - i * 0.35, 1, tail);
  if (ball) p.oval(x + 140, y - 2, 4, 4, mark);
  else p.rect(x + 134, y - 7, 9, 3, mark);
  hull(p, x, y, body, tail);
  if (hump) for (let i = 0; i < 44; i++) p.rect(x + 10 + i, y + 14 - Math.sin(Math.min(1, i / 16) * Math.PI / 2) * 6 * Math.min(1, (44 - i) / 12), 1, 7, body);
  p.rect(x + 5, y + 18, 7, 3, '#2a3440');
  if (!cargo) for (let i = 22; i < 112; i += 4) p.rect(x + i, y + 19, 2, 2, '#39485a');
  p.rect(x + 17, y + 17, 3, 9, mix(body, '#5a6272', 0.4));
  // The wing towards us, and what hangs under it
  for (let i = 0; i < 10; i++) p.rect(x + 58 + i * 3, y + 25 + i, 34 - i * 1.6, 1, i < 2 ? mix(body, '#ffffff', 0.4) : mix(body, '#5a6272', 0.25));
  p.box(x + 54, y + 30, 18, 8, mix(body, '#5a6272', 0.15), '#ffffff', '#4a5260');
  p.rect(x + 54, y + 30, 3, 8, '#2a3440');
  if (props) p.rect(x + 52, y + 25, 1, 18, '#23262e', 0.6);
  if (wheels) for (const dx of [16, 76, 82]) {
    p.rect(x + dx + 1, y + 30, 1, 9, '#5d6466');
    p.oval(x + dx + 1, y + 40, 2, 2, INK);
  }
}

/** The one behind the glass of the gate. */
export function parked(p: Pix, x: number, y: number): void {
  side(p, x, y, LIVERIES.lite);
  label(p, x + 60, y + 14, 'GARUDA LITE', '#1f6b57');
}

/** Seen from above, nose to the right. 78 by 74. */
function flat(p: Pix, { body, tail, mark, hump, props }: Livery, lamps: boolean): void {
  const dark = mix(body, '#4a5268', 0.35);
  const wing = mix(body, '#5a6272', 0.18);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 31; i++) p.rect(41 - i * 0.72, 37 + s * (4 + i), 15 - i * 0.32, 1, i > 27 ? tail : wing);
    for (let i = 0; i < 31; i++) p.rect(41 - i * 0.72, 37 + s * (4 + i), 3 - i * 0.05, 1, dark);
    for (let i = 0; i < 11; i++) p.rect(10 - i * 0.7, 37 + s * (3 + i), 9 - i * 0.4, 1, tail);
    p.rect(40, 37 + s * 13 - 2, 12, 5, dark);
    p.rect(50, 37 + s * 13 - 2, 2, 5, '#2a3440');
    if (props) p.rect(53, 37 + s * 13 - 6, 1, 13, '#23262e', 0.5);
  }
  for (let i = 0; i < 70; i++) {
    const half = Math.min(1, Math.sqrt(Math.max(0, (70 - i) / 14)), 0.25 + i / 26) * 4.6;
    p.rect(3 + i, 37 - half, 1, half * 2, body);
    p.rect(3 + i, 37 + half * 0.35, 1, half * 0.65, dark);
  }
  if (hump) p.oval(56, 37, 10, 3, mix(body, '#ffffff', 0.5));
  p.rect(4, 36, 14, 2, tail);
  p.rect(7, 36, 4, 2, mark);
  p.rect(67, 35, 3, 4, '#2a3440');
  if (!lamps) return;
  p.rect(19, 4, 2, 2, '#ff5a4a');
  p.rect(19, 69, 2, 2, '#5aff9a');
  p.rect(72, 36, 2, 2, '#fff8d8');
}

const over = (livery: Livery): Sprite => ({ w: 78, h: 74, draw: p => flat(p, livery, true) });
const shadow: Sprite = {
  w: 78, h: 74,
  draw: p => {
    flat(p, LIVERIES.lite, false);
    for (let i = 0; i < p.w * p.h; i++) if (p.data[i * 4 + 3]) p.data.set([20, 18, 28, 255], i * 4);
  },
};

/** One of each from above, `fly-lite` and so on, and the shadow that all of them share. */
export const flying: Record<string, Sprite> = { ...Object.fromEntries(Object.entries(LIVERIES).map(([id, livery]) => [`fly-${id}`, over(livery)])), 'fly-shadow': shadow };
/** And from the side, wheels out, for whoever stands at the fence. */
export const landing: Record<string, Sprite> = Object.fromEntries(Object.entries(LIVERIES).map(([id, livery]) => [`land-${id}`, { w: 160, h: 62, outline: true, draw: (p: Pix) => side(p, 5, 18, livery) }]));
