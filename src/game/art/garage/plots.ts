import { clearings, ring } from '../../district.ts';
import type { Rect } from '../../map.ts';

/** The far kerb of the ring road’s footpath. */
const KERB = 797;

interface Plot { base: string; joint: string; light: string; tile: readonly [number, number]; oil: number; bays: readonly Rect[] }

/** Paving for the family showroom, raked gravel for the used cars, beaten earth for the yard. Same order as the clearings. */
const PLOTS: readonly Plot[] = [
  { base: '#c9c1b2', joint: '#a89e8c', light: '#ddd6c8', tile: [18, 12], oil: 2, bays: [[296, 706, 40, 26], [340, 706, 40, 26], [430, 706, 40, 26]] },
  { base: '#bfae90', joint: '#a8977a', light: '#d3c4a8', tile: [7, 5], oil: 9, bays: [[1900, 1690, 54, 30], [1962, 1690, 54, 30], [1900, 1738, 54, 30], [1962, 1738, 54, 30]] },
  { base: '#b39d7a', joint: '#a08a68', light: '#c6b18e', tile: [23, 9], oil: 16, bays: [[1822, 1938, 58, 34], [1890, 1938, 58, 34], [1822, 1986, 58, 34], [1890, 1986, 58, 34], [1958, 1986, 58, 34], [2026, 1986, 58, 34]] },
];

/** Everything inside the rectangle and outside the ring road. */
function clip(c: CanvasRenderingContext2D, [x, y, w, h]: Rect): void {
  c.beginPath();
  c.rect(0, 0, c.canvas.width, c.canvas.height);
  c.arc(ring.x, ring.y, KERB, 0, Math.PI * 2);
  c.clip('evenodd');
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
}

function floor(c: CanvasRenderingContext2D, [x, y, w, h]: Rect, { base, joint, light, tile: [tw, th] }: Plot): void {
  c.fillStyle = base;
  c.fillRect(x, y, w, h);
  for (let row = 0; row * th < h; row++) for (let i = 0; i * tw < w + tw; i++) {
    const [px, py] = [x + i * tw - (row % 2) * (tw >> 1), y + row * th];
    c.fillStyle = (i * 7 + row * 5) % 9 < 2 ? light : joint;
    c.fillRect(px + 1, py + 1, (i * 7 + row * 5) % 9 < 2 ? tw - 2 : 1, 1);
    c.fillStyle = joint;
    c.fillRect(px, py, 1, th > 8 ? th : 2);
    if (th > 8) c.fillRect(px, py, tw, 1);
  }
}

function marks(c: CanvasRenderingContext2D, [x, y, w, h]: Rect, { oil, bays }: Plot): void {
  for (let i = 0; i < oil; i++) {
    c.fillStyle = '#4a40442e';
    c.beginPath();
    c.ellipse(x + 40 + i * 173 % (w - 60), y + h * 0.45 + i * 61 % (h * 0.5), 7 + i % 4 * 3, 3 + i % 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#f7f0dcb0';
  for (const [bx, by, bw, bh] of bays) {
    c.fillRect(bx, by, 2, bh);
    c.fillRect(bx + bw, by, 2, bh);
    c.fillRect(bx, by, bw, 1);
  }
}

/** A low wall behind and beside, where the neighbours begin. */
function edges(c: CanvasRenderingContext2D, [x, y, w, h]: Rect): void {
  const outside = x > ring.x ? x + w - 5 : x;
  for (const [ex, ey, ew, eh, color] of [[x, y, w, 7, '#a87a60'], [x, y, w, 2, '#ecd3b4'], [x, y + 7, w, 2, '#4a3a3466'], [outside, y, 5, h, '#a87a60'], [outside, y, 1, h, '#ecd3b4'], [x, y + h - 5, w, 5, '#a87a60'], [x, y + h - 5, w, 1, '#ecd3b4']] as const) {
    c.fillStyle = color;
    c.fillRect(ex, ey, ew, eh);
  }
}

/** The corners of the city where vehicles are sold for the first time, and for the last. */
export function paintPlots(c: CanvasRenderingContext2D): void {
  for (const [i, rect] of clearings.entries()) {
    if (!PLOTS[i]) continue;
    c.save();
    clip(c, rect);
    floor(c, rect, PLOTS[i]);
    marks(c, rect, PLOTS[i]);
    edges(c, rect);
    c.restore();
  }
}
