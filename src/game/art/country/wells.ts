import { chance } from '../gali/masonry.ts';
import type { Piece, PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

type Tones = readonly [base: string, light: string, dark: string, joint: string];
interface Look { stone: Tones; wood: readonly [base: string, light: string, dark: string]; garland?: boolean; forked?: boolean; band?: string }

const GRANITE: Tones = ['#a89c88', '#cdc2ab', '#7f7464', '#5f564b'];
const LIMESTONE: Tones = ['#c3b592', '#e6dbbd', '#968a6c', '#6f654f'];
const FIELDSTONE: Tones = ['#9c8468', '#bfa686', '#755f49', '#554535'];
const ROPE = ['#d9c08a', '#a8895a'] as const;

/** Where things are on the picture of a well, from its left top corner. */
const [CX, RIM_Y, W, H] = [32, 38, 64, 68] as const;
const OUTER = { x: 25, y: 10 } as const;
const INNER = { x: 18, y: 6 } as const;
const WALL = 17;
const WHEEL = { y: 14, r: 5 } as const;

/** From the middle of its feet: where the rope leaves the wheel, and how wide the mouth is. */
export const WELL = { wheel: H - WHEEL.y, rim: H - RIM_Y, half: OUTER.x, spokes: 4 } as const;

const edge = (dx: number, { x, y }: { x: number; y: number }): number => Math.sqrt(Math.max(0, 1 - (dx / (x + 0.4)) ** 2)) * y;

/** The outside of the wall, course by course, turning away from the sun. */
function drum(p: Pix, [base, light, dark, joint]: Tones, band?: string): void {
  for (let dx = -OUTER.x; dx <= OUTER.x; dx++) {
    const top = RIM_Y + edge(dx, OUTER);
    const turn = Math.asin(Math.max(-1, Math.min(1, dx / OUTER.x)));
    for (let y = 0; y < WALL; y++) {
      const course = Math.floor(y / 5);
      const along = (turn + 2) * 5.2 + course * 0.5;
      const seam = y % 5 === 4 || along % 1 < 0.16;
      const tone = turn < -0.75 ? light : turn > 0.7 ? dark : chance(Math.floor(along), course, 3) > 0.62 ? light : base;
      p.dot(CX + dx, top + y, seam ? joint : tone);
      if (!seam && y % 5 === 0) p.dot(CX + dx, top + y, light, turn > 0.7 ? 0.35 : 0.8);
      if (band && course === 0) p.dot(CX + dx, top + y, band, seam ? 0.45 : 0.8);
      if (y > WALL - 4 && chance(dx, y, 7) > (y - WALL + 5) * -0.12 + 0.5) p.dot(CX + dx, top + y, '#6d8a4c', 0.8);
    }
    p.dot(CX + dx, top + WALL - 1, '#4a4238', 0.6);
  }
}

/** The top of the wall, with the grooves that sixty years of rope have worn in it. */
function mouth(p: Pix, [base, light, dark, joint]: Tones): void {
  p.oval(CX, RIM_Y, OUTER.x, OUTER.y, light);
  p.oval(CX + 1, RIM_Y + 1, OUTER.x - 1, OUTER.y - 1, base);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2 + 0.1;
    p.line(CX + Math.cos(a) * (INNER.x + 1), RIM_Y + Math.sin(a) * (INNER.y + 1), CX + Math.cos(a) * OUTER.x, RIM_Y + Math.sin(a) * OUTER.y, joint, 0.55);
  }
  p.oval(CX, RIM_Y, INNER.x + 1, INNER.y + 1, dark);
  p.oval(CX, RIM_Y + 1, INNER.x, INNER.y, '#141b20');
  // The far side of the shaft still gets some sun
  for (let dx = -INNER.x + 1; dx < INNER.x; dx++) {
    const top = RIM_Y + 1 - edge(dx, INNER);
    for (let y = 0; y < 5; y++) p.dot(CX + dx, top + y, (dx + 40 + (y > 2 ? 3 : 0)) % 7 === 0 || y === 2 ? joint : dx < -4 ? dark : base, 0.85 - y * 0.17);
  }
  for (const dx of [-5, 0, 4]) p.rect(CX + dx, RIM_Y + INNER.y + 1, 2, 3, joint, 0.75);
}

function post(p: Pix, x: number, [base, light, dark]: Look['wood'], forked = false): void {
  p.rect(x, 6, 4, RIM_Y - 3, base);
  p.rect(x, 6, 1, RIM_Y - 3, light);
  p.rect(x + 3, 6, 1, RIM_Y - 3, dark);
  for (let y = 12; y < 36; y += 7) p.rect(x + 1, y + x % 3, 1, 3, dark);
  if (!forked) return;
  for (const way of [-1, 1]) p.line(x + 1 + way, 8, x + 1 + way * 4, 1, base);
  for (const way of [-1, 1]) p.line(x + 2 + way, 8, x + 2 + way * 4, 1, light);
}

function beam(p: Pix, { wood: [base, light, dark], garland, forked }: Look): void {
  p.rect(3, 5, 58, 4, base);
  p.rect(3, 5, 58, 1, light);
  p.rect(3, 8, 58, 1, dark);
  for (const x of [3, 60]) p.rect(x, 5, 1, 4, light);
  if (forked) return;
  for (let i = 0; i < 7; i++) for (const [x, way] of [[12, 1], [51, -1]] as const) p.rect(x + way * (6 - i), 9 + i, 2, 1, dark);
  if (garland) flowers(p);
}

/** Marigolds and mango leaves, since the last festival. */
function flowers(p: Pix): void {
  for (let x = 8; x < 56; x += 2) {
    const sag = 9 + Math.round(Math.sin((x - 8) % 16 / 16 * Math.PI) * 3);
    p.rect(x, sag, 2, 2, x % 4 ? '#f0a02c' : '#ffcf4a');
    p.dot(x + 1, sag + 1, '#c96a1f');
  }
  for (const x of [8, 24, 40, 55]) { p.rect(x, 10, 2, 5, '#4f8245'); p.rect(x, 10, 1, 4, '#8cc06a'); }
}

function wheel(p: Pix, turn: number): void {
  p.rect(CX - 1, 7, 2, 4, '#4a4446');
  p.oval(CX, WHEEL.y, WHEEL.r, WHEEL.r, '#4a3a30');
  p.oval(CX, WHEEL.y, WHEEL.r - 1, WHEEL.r - 1, '#8d6244');
  for (let i = 0; i < 2; i++) {
    const a = (i / 2 + turn / WELL.spokes / 2) * Math.PI;
    p.line(CX - Math.cos(a) * 3, WHEEL.y - Math.sin(a) * 3, CX + Math.cos(a) * 3, WHEEL.y + Math.sin(a) * 3, '#d8b080');
  }
  p.rect(CX - 1, WHEEL.y - 1, 2, 2, '#2f2a2c');
}

export function pail(p: Pix, x: number, y: number, w = 11, h = 10): void {
  for (let i = 0; i < h; i++) {
    const inset = Math.round(i / h * 1.6);
    p.rect(x + inset, y + i, w - inset * 2, 1, '#8f9ca4');
    p.rect(x + inset, y + i, 2, 1, '#dfe9ee');
    p.rect(x + w - inset - 2, y + i, 2, 1, '#5b676f');
  }
  p.rect(x, y, w, 1, '#eef5f7');
  p.rect(x + 1, y + Math.round(h * 0.6), w - 2, 1, '#6d7a82');
}

/** Hanging at rest over the mouth, or gone down with the rope behind it. */
function tackle(p: Pix, frame: number): void {
  wheel(p, frame);
  p.rect(CX - WHEEL.r, WHEEL.y, 1, frame ? 26 : 11, ROPE[0]);
  p.rect(CX - WHEEL.r + 1, WHEEL.y + 2, 1, frame ? 24 : 9, ROPE[1]);
  if (!frame) {
    p.line(CX - WHEEL.r, 24, CX - WHEEL.r - 4, 28, '#5b676f');
    p.line(CX - WHEEL.r, 24, CX - WHEEL.r + 5, 28, '#5b676f');
    pail(p, CX - WHEEL.r - 5, 28);
  }
}

/** The rest of the rope, on its nail. */
function coil(p: Pix, x: number): void {
  for (let i = 0; i < 4; i++) { p.oval(x, 24 + i * 2, 3, 3, i % 2 ? ROPE[0] : ROPE[1]); }
  p.oval(x, 27, 1, 3, '#6b4a34');
}

const wellPiece = (look: Look): Piece => ({
  w: W, h: H, frames: 1 + WELL.spokes, outline: true, shade: 56, solid: [[-25, -24, 50, 22]],
  draw: (p, frame) => {
    drum(p, look.stone, look.band);
    mouth(p, look.stone);
    for (const x of [7, 53]) post(p, x, look.wood, look.forked);
    beam(p, look);
    tackle(p, frame);
    if (!frame) coil(p, 57);
  },
});

/** Clay, clay and brass, waiting for their turn. */
function clayPot(p: Pix, x: number, base: number, r: number, [body, light, dark]: readonly [string, string, string]): void {
  p.oval(x, base - r, r, r, body);
  p.oval(x - 1, base - r - 1, r - 2, r - 2, light, 0.55);
  p.rect(x + r - 2, base - r, 2, r - 1, dark, 0.7);
  p.rect(x - 2, base - r * 2 - 2, 5, 2, body);
  p.rect(x - 3, base - r * 2 - 3, 7, 1, light);
}
export const CLAY = ['#b8623a', '#e09a68', '#7f3d22'] as const;
export const BRASS = ['#c99a3a', '#ffe08a', '#8a6420'] as const;
const pots: Piece = {
  w: 32, h: 20, outline: true, shade: 28,
  draw: p => { clayPot(p, 8, 16, 5, CLAY); clayPot(p, 23, 16, 5, BRASS); clayPot(p, 15, 19, 5, CLAY); },
};

/** What everybody carries on their head: a ring of cloth, a pot, and no hands. */
export function headPot(p: Pix, x: number, base: number, tones: readonly [string, string, string], r = 4): void {
  p.rect(x - 3, base - 1, 7, 2, '#c43c4a');
  clayPot(p, x, base - 1, r, tones);
}

export const wells: PieceSet = {
  'square-well': wellPiece({ stone: GRANITE, wood: ['#8d6244', '#c79a6c', '#5f3f2a'], garland: true }),
  well: wellPiece({ stone: LIMESTONE, wood: ['#4f8fa8', '#8ac4d4', '#2f6478'], band: '#f4eedb' }),
  'field-well': wellPiece({ stone: FIELDSTONE, wood: ['#7d6248', '#a88a68', '#54402e'], forked: true }),
  'water-pots': pots,
};

/** Paving round a well, that has not been dry since it was laid. */
export function apron(p: Pix, x: number, y: number, seed: number): void {
  const [cy, rx, ry] = [y - 11, 40, 19];
  for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
    const far = (dx / rx) ** 2 + (dy / ry) ** 2 + chance(dx >> 2, dy >> 1, seed) * 0.22;
    if (far > 1.05) continue;
    const row = Math.floor((dy + ry) / 6);
    const seam = (dy + ry) % 6 === 5 || (dx + rx + row * 6) % 13 === 12;
    const slab = chance(Math.floor((dx + rx + row * 6) / 13), row, seed);
    p.dot(x + dx, cy + dy, seam ? '#6b6250' : slab > 0.66 ? '#b0a48a' : slab > 0.3 ? '#a09480' : '#8f8570');
  }
  wet(p, x + 16, y + 1, 17, 5, seed);
  wet(p, x - 25, y - 3, 11, 4, seed + 1);
}

function wet(p: Pix, x: number, y: number, rx: number, ry: number, seed: number): void {
  p.oval(x, y, rx, ry, '#4a4a48', 0.45);
  p.oval(x + 1, y, rx - 4, ry - 2, '#6f8f94', 0.85);
  for (let i = 0; i < 4; i++) p.rect(x - rx / 2 + chance(i, seed) * rx, y - 1 + chance(i, seed, 2) * 3, 3 + chance(i, seed, 3) * 4, 1, '#d4e8e6', 0.8);
}
