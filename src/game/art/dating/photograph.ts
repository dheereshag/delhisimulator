import type { Figure } from '../../life/body.ts';
import type { WomanId } from '../../life/dating/state.ts';
import type { SetId } from '../../life/dating/script.ts';
import { Pix, type Sprite } from '../pix.ts';
import { BUST, paintHim, paintWoman, REST } from './bust.ts';
import { EDGE, paintSet } from './sets.ts';
import { clothesFor } from './wardrobe.ts';

const [W, H] = [190, 118];

function lay(p: Pix, from: Pix, dx: number, dy: number): void {
  for (let y = 0; y < from.h; y++) for (let x = 0; x < from.w; x++) {
    const i = (y * from.w + x) * 4;
    if (from.data[i + 3]) p.dot(x + dx, y + dy, '#' + ((from.data[i] << 16) | (from.data[i + 1] << 8) | from.data[i + 2]).toString(16).padStart(6, '0'));
  }
}

/** The one of the two hundred pictures in which both of them have their eyes open. */
export const weddingPhoto = (id: WomanId, figure: Figure, place: SetId, day: number): Sprite => ({ w: W, h: H, draw: p => {
  p.rect(0, 0, W, H, '#f7f2e6');
  const { back, front } = paintSet(place, W - 12, H, { dark: 0.6, rain: 0, season: 'spring' });
  const inner = new Pix(W - 12, H - 24);
  lay(inner, back, 0, 0);
  paintHim(inner, 26, EDGE - BUST.h + 14, figure, { ...REST, yaw: 0.2, look: -0.1 });
  paintWoman(inner, 84, EDGE - BUST.h + 14, id, clothesFor(id, 'bride', day), { ...REST, yaw: -0.2, look: 0.1, face: 'laugh' });
  lay(inner, front, 0, 0);
  lay(p, inner, 6, 6);
} });
