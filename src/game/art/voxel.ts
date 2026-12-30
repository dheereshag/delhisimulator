import { Pix, type Sprite } from './pix.ts';

/** How much a pixel of ground shrinks towards the top of the screen in a sprite. */
export const DEPTH = 0.5;

const TAU = Math.PI * 2;
/** Shares of brightness added to the top, and to walls facing the light, neither way, or away from it. */
const LIGHT = [0.1, 0.02, -0.12, -0.25];
const TOP = 0;

type Rgb = readonly [r: number, g: number, b: number];

function shades(color: string): string[] {
  const n = parseInt(color.slice(1), 16);
  const rgb: Rgb = [n >> 16, (n >> 8) & 255, n & 255];
  return LIGHT.map(light => '#' + rgb.map(c => Math.max(0, Math.min(255, Math.round(c * (1 + light)))).toString(16).padStart(2, '0')).join(''));
}

/** A solid of coloured blocks: x runs from tail to nose, y from its left side to its right, z upwards. */
export class Model {
  readonly l: number;
  readonly w: number;
  readonly h: number;
  private readonly cells: Uint8Array;
  private readonly palette: string[][] = [[]];
  private readonly known = new Map<string, number>();

  constructor(l: number, w: number, h: number) {
    [this.l, this.w, this.h] = [l, w, h];
    this.cells = new Uint8Array(l * w * h);
  }

  private inside(x: number, y: number, z: number): boolean {
    return x >= 0 && y >= 0 && z >= 0 && x < this.l && y < this.w && z < this.h;
  }

  /** Palette number of a block, or 0 for air. */
  at(x: number, y: number, z: number): number {
    return this.inside(x, y, z) ? this.cells[(z * this.w + y) * this.l + x] : 0;
  }

  shade(color: number, light: number): string {
    return this.palette[color][light];
  }

  private paint(color: string): number {
    if (!this.known.has(color)) this.known.set(color, this.palette.push(shades(color)) - 1);
    return this.known.get(color)!;
  }

  box(x: number, y: number, z: number, l: number, w: number, h: number, color: string | null): this {
    const value = color ? this.paint(color) : 0;
    for (let k = z; k < z + h; k++)
      for (let j = y; j < y + w; j++)
        for (let i = x; i < x + l; i++) if (this.inside(i, j, k)) this.cells[(k * this.w + j) * this.l + i] = value;
    return this;
  }

  /** The same box on the left and on the right. */
  pair(x: number, y: number, z: number, l: number, w: number, h: number, color: string | null): this {
    return this.box(x, y, z, l, w, h, color).box(x, this.w - y - w, z, l, w, h, color);
  }

  /** Takes the corners off a box seen from above. */
  round(x: number, z: number, l: number, h: number, by = 1): this {
    for (let i = 0; i < by; i++) this.pair(x + i, 0, z, 1, by - i, h, null).pair(x + l - 1 - i, 0, z, 1, by - i, h, null);
    return this;
  }

  /** Wheels stand `inset` blocks inside both sides. One in the middle has an odd width and `inset` null. */
  wheel(cx: number, radius: number, width: number, inset: number | null = 0): this {
    for (let z = 0; z <= radius * 2; z++) {
      for (let x = -radius; x <= radius; x++) {
        const from = Math.hypot(x, z - radius);
        if (from > radius + 0.3) continue;
        const color = from <= radius * 0.45 ? '#a9adb5' : '#231f20';
        if (inset === null) this.box(cx + x, (this.w - width) / 2, z, 1, width, 1, color);
        else this.pair(cx + x, inset, z, 1, width, 1, '#231f20').pair(cx + x, inset, z, 1, 1, 1, color);
      }
    }
    return this;
  }

  /** Letters on both sides, on the tail, or on the nose. `x` or `y` is where the first one starts for the reader. */
  sign(face: 'sides' | 'tail' | 'nose', start: number, top: number, words: string, color: string): this {
    const text = new Pix(words.length * 4, 5);
    text.text(0, 0, words, '#ffffff');
    for (let i = 0; i < text.w; i++) {
      for (let j = 0; j < 5; j++) {
        if (!text.data[(j * text.w + i) * 4 + 3]) continue;
        const along = start + i;
        if (face === 'tail') this.box(0, along, top - j, 1, 1, 1, color);
        else if (face === 'nose') this.box(this.l - 1, this.w - 1 - along, top - j, 1, 1, 1, color);
        else this.box(along, this.w - 1, top - j, 1, 1, 1, color).box(this.l - 1 - along, 0, top - j, 1, 1, 1, color);
      }
    }
    return this;
  }
}

export interface Stance {
  /** Blocks moved to the right for every block of height. */
  lean?: number;
  /** Blocks raised for every block towards the nose, turning about `pivot`. */
  pitch?: number;
  pivot?: number;
}

/** Which way a block's open side faces, as an index into LIGHT. */
function lightOn(model: Model, x: number, y: number, z: number, cos: number, sin: number): number {
  if (!model.at(x, y, z + 1)) return TOP;
  const nx = Number(!model.at(x + 1, y, z)) - Number(!model.at(x - 1, y, z));
  const ny = Number(!model.at(x, y + 1, z)) - Number(!model.at(x, y - 1, z));
  const right = nx * cos - ny * sin;
  return right < -0.3 ? 1 : right > 0.3 ? 3 : 2;
}

/** The height at which a line that starts at `at` and moves `by` per block of height enters a model `size` blocks long, or leaves it again. */
function crossing(at: number, by: number, size: number, entering: boolean): number {
  if (Math.abs(by) < 1e-6) return (at >= 0 && at < size) === entering ? -Infinity : Infinity;
  return ((by > 0) === entering ? -at : size - at) / by;
}

/** The highest block seen through one pixel wins, because it is also the nearest. */
function drawPixel(p: Pix, model: Model, px: number, py: number, sx: number, ground: number, cos: number, sin: number, stance: Stance): void {
  const { lean = 0, pitch = 0, pivot = 0 } = stance;
  const { l, w, h } = model;
  const atX = sx * cos + ground / DEPTH * sin + l / 2;
  const atY = ground / DEPTH * cos - sx * sin + w / 2;
  const byX = sin / DEPTH;
  const byY = cos / DEPTH - lean;
  const low = Math.max(0, crossing(atX, byX, l, true) - 0.5, crossing(atY, byY, w, true) - 0.5);
  const high = Math.min(h + Math.ceil(Math.abs(pitch) * l), crossing(atX, byX, l, false) + 1, crossing(atY, byY, w, false) + 1);
  // Half steps, or the ray would jump over walls one block thick.
  for (let z = Math.floor(high * 2 - 1) / 2; z >= low; z -= 0.5) {
    const x = Math.floor(atX + byX * z);
    const y = Math.floor(atY + byY * z);
    const level = Math.floor(z - pitch * (x - pivot));
    const color = model.at(x, y, level);
    if (color) return p.dot(px, py, model.shade(color, lightOn(model, x, y, level, cos, sin)));
  }
}

/** Seen heading along `angle` on the screen, with the middle of its footprint at (cx, cy). */
function drawModel(p: Pix, model: Model, angle: number, cx: number, cy: number, stance: Stance = {}): void {
  // Turn it far enough that it points along the road after the depth has been squashed.
  const turned = Math.atan2(Math.sin(angle) / DEPTH, Math.cos(angle));
  const [cos, sin] = [Math.cos(turned), Math.sin(turned)];
  const { rx, ry } = reach(model, stance);
  const top = model.h + Math.ceil(Math.abs(stance.pitch ?? 0) * model.l);
  for (let sy = -ry - top; sy <= ry; sy++) for (let sx = -rx; sx <= rx; sx++) drawPixel(p, model, cx + sx, cy + sy, sx + 0.5, sy + 0.5, cos, sin, stance);
}

function reach(model: Model, { lean = 0 }: Stance): { rx: number; ry: number } {
  const radius = Math.hypot(model.l, model.w) / 2 + Math.abs(lean) * model.h * 0.5;
  return { rx: Math.ceil(radius) + 1, ry: Math.ceil(radius * DEPTH) + 1 };
}

export interface Turntable extends Sprite {
  headings: number;
  /** Where the middle of the footprint is, as a share of the frame's height. */
  originY: number;
}

/** One row of headings per pose, clockwise from facing right. */
export function turntable(poses: ReadonlyArray<{ model: Model; stance?: Stance }>, headings: number): Turntable {
  let [rx, ry, top] = [0, 0, 0];
  for (const { model, stance = {} } of poses) {
    const size = reach(model, stance);
    rx = Math.max(rx, size.rx + 1);
    ry = Math.max(ry, size.ry + 1);
    top = Math.max(top, model.h + Math.ceil(Math.abs(stance.pitch ?? 0) * model.l));
  }
  const h = top + ry * 2;
  return {
    w: rx * 2 + 1, h, headings, originY: (top + ry) / h, frames: headings * poses.length, outline: true,
    draw: (p, frame) => {
      const { model, stance } = poses[Math.floor(frame / headings)];
      drawModel(p, model, (frame % headings) / headings * TAU, rx, top + ry, stance);
    },
  };
}

/** Where the end of something lies on the screen when it points along an angle there: half as long towards the top as sideways. */
export function endOf(angle: number, length: number): [x: number, y: number] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const steps = length / Math.hypot(cos, sin / DEPTH);
  return [cos * steps, sin * steps];
}

/** The frame, within one row, that points along an angle on the screen. The ground is squashed there, so the model turns further. */
export function headingFrame(angle: number, headings: number): number {
  const turned = Math.atan2(Math.sin(angle) / DEPTH, Math.cos(angle));
  return ((Math.round(turned / TAU * headings) % headings) + headings) % headings;
}
