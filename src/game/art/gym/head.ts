import { HEAD_HEIGHT } from '../figure/hair.ts';
import { paintHead, STILL, type Sitter } from '../figure/portrait.ts';
import { mix, ramp, Solid } from '../figure/solid.ts';
import { signature } from '../hero.ts';
import { SKINS } from '../../life/look.ts';
import { Pix } from '../pix.ts';
import { inked, type Sticker } from './clay.ts';

export type Mouth = 'shut' | 'open' | 'grit' | 'smile';

/** How a head is held and what it is going through. `roll` turns the whole head in quarters, for people who lie down. */
export interface Mien { yaw: number; nod: number; blink: boolean; mouth: Mouth; flush: number; roll: 0 | 1 | 2 | 3 }

const [W, H, CHIN] = [60, 64, 46] as const;
const kept = new Map<string, Sticker>();
const KEEP = 160;

const step = (value: number, size: number): number => Math.round(value / size) * size;

/** Heads take a while to draw and are nearly always the same as a moment ago. */
export function headOf(who: Sitter, mien: Mien): Sticker {
  const now = { ...mien, yaw: step(mien.yaw, 0.13), nod: Math.round(mien.nod), flush: step(mien.flush, 0.25) };
  const key = [signature(who.figure), now.yaw.toFixed(2), now.nod, now.blink, now.mouth, now.flush, now.roll].join('.');
  const known = kept.get(key);
  if (known) return known;
  if (kept.size > KEEP) kept.clear();
  const made = turned(draw(who, now), now.roll);
  kept.set(key, made);
  return made;
}

function draw(who: Sitter, { yaw, nod, blink, mouth, flush }: Mien): Uint32Array {
  const solid = new Solid(W, H, W / 2, CHIN);
  paintHead(solid, who, { ...STILL, yaw, nod, blink });
  const pix = new Pix(W, H);
  solid.onto(pix, 0, 0);
  lips(pix, yaw, nod, mouth);
  const pixels = new Uint32Array(pix.data.buffer.slice(0));
  if (flush > 0) redden(pixels, SKINS[who.figure.look.skin], flush);
  return pixels;
}

/** Blowing out, holding on, or pleased with himself. */
function lips(p: Pix, yaw: number, nod: number, mouth: Mouth): void {
  const wide = Math.cos(yaw);
  if (mouth === 'shut' || wide < -0.1) return;
  const [x, y] = [Math.round(W / 2 + Math.sin(yaw) * 11.4), CHIN - HEAD_HEIGHT + 21 + nod];
  if (mouth === 'open') {
    p.rect(x - (wide > 0.6 ? 2 : 1), y - 1, wide > 0.6 ? 4 : 2, 4, '#3a1420');
    return p.rect(x - 1, y + 2, 2, 1, '#a04450');
  }
  const half = wide > 0.6 ? 4 : 2;
  p.rect(x - half, y - Number(mouth === 'grit'), half * 2, 2, mouth === 'grit' ? '#efe6da' : '#7a2c38');
  if (mouth === 'grit') for (let i = 1 - half; i < half; i += 2) p.rect(x + i, y - 1, 1, 2, '#8a5a58');
  else for (const side of [-1, 1]) p.dot(x + side * half - Number(side > 0), y - 1, '#7a2c38');
}

function redden(pixels: Uint32Array, skin: string, flush: number): void {
  const changed = new Map(ramp(skin).map(color => [inked(color), inked(mix(color, '#d0402c', 0.34 * flush))]));
  for (let i = 0; i < pixels.length; i++) pixels[i] = changed.get(pixels[i]) ?? pixels[i];
}

/** Whole quarters only, so that every pixel stays a pixel. */
function turned(pixels: Uint32Array, quarters: number): Sticker {
  let made: Sticker = { pixels, w: W, h: H, anchor: [W / 2, CHIN] };
  for (let n = 0; n < quarters; n++) {
    const { pixels: from, w, h, anchor: [ax, ay] } = made;
    const to = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) to[x * h + h - 1 - y] = from[y * w + x];
    made = { pixels: to, w: h, h: w, anchor: [h - 1 - ay, ax] };
  }
  return made;
}
