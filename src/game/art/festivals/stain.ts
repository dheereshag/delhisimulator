import { POWDER } from '../festivals.ts';

interface Blob { x: number; y: number; r: number; color: readonly [number, number, number] }

const rgb = (color: string): readonly [number, number, number] => [1, 3, 5].map(at => parseInt(color.slice(at, at + 2), 16)) as unknown as readonly [number, number, number];
const COLORS = POWDER.map(rgb);
/** Pixels of cloth and skin for every blot, when he is entirely covered. */
const PER_BLOT = 15;
const COVER = 0.74;

/** Always the same blots for the same person, so that they stay where they are while he walks. */
function blots(w: number, h: number, share: number, seed: number): Blob[] {
  let s = seed * 7919 + 17;
  const next = (n: number): number => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n;
  return Array.from({ length: Math.round(w * h / PER_BLOT * share) }, () => ({ x: next(997) % w, y: next(991) % h, r: 1 + next(89) % 10 / 5, color: COLORS[next(97) % COLORS.length] }));
}

/** Colours in what has been drawn: every opaque pixel that is not outline, wherever a blot falls. `only` leaves nothing but the blots. */
export function stain(data: Uint8ClampedArray, width: number, frames: readonly { x: number; y: number; w: number; h: number }[], share: number, { seed = 1, only = false } = {}): void {
  const { w, h } = frames[0];
  const map = new Int16Array(w * h).fill(-1);
  const spots = blots(w, h, share, seed);
  for (const [i, { x, y, r }] of spots.entries())
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
      if (dx * dx + dy * dy <= r * r && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) map[(y + dy) * w + x + dx] = i;
  for (const frame of frames) for (let at = 0; at < map.length; at++) {
    const i = ((frame.y + Math.floor(at / w)) * width + frame.x + at % w) * 4;
    const blot = spots[map[at]];
    const inked = data[i] + data[i + 1] + data[i + 2] < 130;
    if (!blot || data[i + 3] < 200 || inked) {
      if (only) data[i + 3] = 0;
      continue;
    }
    for (let c = 0; c < 3; c++) data[i + c] = only ? blot.color[c] : blot.color[c] * COVER + data[i + c] * (1 - COVER);
    if (only) data[i + 3] = 255 * COVER;
  }
}
