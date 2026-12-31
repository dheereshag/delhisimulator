import type { Figure } from '../life/body.ts';
import { portrait, STILL, type Stance } from './figure/portrait.ts';
import { render, type Pix, type Sprite } from './pix.ts';

/** Whose mirror it is. */
export type MirrorId = 'home' | 'own' | 'barber';

interface Frame { light: string; wood: string; dark: string; bulbs?: boolean; broken?: boolean }

const FRAMES: Record<MirrorId, Frame> = {
  home: { light: '#8b6a4e', wood: '#5f4433', dark: '#33231b', broken: true },
  own: { light: '#f4f1e8', wood: '#c9c4b4', dark: '#6d6a60' },
  barber: { light: '#e0705a', wood: '#a83c34', dark: '#5f2024', bulbs: true },
};

export const [W, H] = [76, 78] as const;
/** Where the glass is, inside the frame. */
export const GLASS = { x: 6, y: 6, w: W - 12, h: H - 14 } as const;

function frame(p: Pix, { light, wood, dark }: Frame): void {
  p.rect(1, 0, W - 2, H, dark);
  p.rect(0, 1, W, H - 2, dark);
  p.rect(1, 1, W - 2, H - 2, wood);
  p.rect(1, 1, W - 2, 1, light);
  p.rect(1, 1, 1, H - 2, light);
  p.rect(GLASS.x - 1, GLASS.y - 1, GLASS.w + 2, GLASS.h + 2, dark);
  p.rect(GLASS.x - 1, GLASS.y + GLASS.h, GLASS.w + 2, 1, light);
}

function glass(p: Pix): void {
  const { x, y, w, h } = GLASS;
  p.rect(x, y, w, h, '#a9ccd0');
  p.rect(x, y + h - 22, w, 22, '#93bbc2');
  // The far wall, with its band of tiles.
  p.rect(x, y + 25, w, 3, '#3f918b');
  for (let column = x + 9; column < x + w; column += 14) p.rect(column, y, 1, h, '#93bbc2');
}

/** His shoulders end where the glass does. */
export function reflect(p: Pix, { data, w, h }: Pix): void {
  const [left, top] = [GLASS.x + (GLASS.w - w) / 2, GLASS.y + GLASS.h - h];
  for (let i = 0; i < w * h; i++) {
    if (data[i * 4 + 3]) p.data.set(data.subarray(i * 4, i * 4 + 4), ((top + Math.floor(i / w)) * p.w + left + i % w) * 4);
  }
}

/** Light lying on the glass, over whoever is in it. */
function shine(p: Pix): void {
  const { x, y, w, h } = GLASS;
  for (let i = 0; i < 26; i++) {
    p.rect(x + 1 + i, y + 26 - i, 2, 1, '#ffffff', 0.2);
    if (i < 14) p.rect(x + w - 15 + i, y + h - 2 - i, 3, 1, '#ffffff', 0.16);
  }
}

/** Where the wall shows instead. That corner left with a tenant. */
function missingCorner(p: Pix): void {
  const [right, bottom] = [GLASS.x + GLASS.w, GLASS.y + GLASS.h];
  for (let i = 0; i < 17; i++) {
    p.rect(right - i, bottom - 17 + i, i, 1, '#3f7a70');
    p.rect(right - i - 1, bottom - 17 + i, 1, 1, '#e6f2f2');
  }
  p.line(right - 1, bottom - 18, right - 7, bottom - 29, '#5d7f88');
  p.line(right - 7, bottom - 29, right - 5, bottom - 38, '#5d7f88');
}

function bulbs(p: Pix): void {
  for (let y = 9; y < H - 8; y += 15) {
    for (const x of [1, W - 4]) {
      p.rect(x, y, 3, 3, '#fff0b8');
      p.rect(x, y + 2, 3, 1, '#e8a93c');
    }
  }
}

/** Head and shoulders of him, looking back. `over` paints on the glass, such as a drop or a sparkle. */
export function mirrorView(figure: Figure, id: MirrorId, stance: Stance = STILL, over?: (p: Pix) => void): Sprite {
  return {
    w: W, h: H,
    draw: p => {
      frame(p, FRAMES[id]);
      glass(p);
      reflect(p, render(portrait(figure, stance, true)));
      over?.(p);
      shine(p);
      if (FRAMES[id].bulbs) bulbs(p);
      if (FRAMES[id].broken) missingCorner(p);
    },
  };
}
