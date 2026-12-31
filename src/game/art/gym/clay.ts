import { ramp } from '../figure/solid.ts';
import { add, cross, dot, length, scale, sub, unit, type Vec } from './vec.ts';

/** Five tones of a colour from shade to light, as the canvas stores them. */
export type Tones = readonly number[];
/** Colours a place on a surface. Null leaves a hole. */
export type Print = (u: number, v: number) => Tones | null;

const INK = 0xff261217;
const LIGHT = { x: -0.42, y: -0.62, z: 0.66 };
const known = new Map<string, Tones>();

export const inked = (color: string): number => {
  const n = parseInt(color.slice(1), 16);
  return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0;
};

export function tones(color: string): Tones {
  let made = known.get(color);
  if (!made) known.set(color, made = ramp(color).map(inked));
  return made;
}

const darken = (color: number): number => (0xff000000
  | (((color >> 16 & 255) * 0.45 + 0x26 * 0.55) & 255) << 16 | (((color >> 8 & 255) * 0.45 + 0x12 * 0.55) & 255) << 8 | ((color & 255) * 0.45 + 0x17 * 0.55) & 255) >>> 0;

export interface Sticker { pixels: Uint32Array; w: number; h: number; anchor: readonly [x: number, y: number] }

/** Where the thing is seen from, in radians: round it, and then from above. */
export interface Camera { yaw: number; pitch: number }

/**
 * A picture of simple bodies that keeps the nearest one at every pixel: people, bars, benches and wheels all in
 * one, so that a hand can close around a bar. Lit from the top left like everything else.
 */
export class Clay {
  readonly w: number;
  readonly h: number;
  readonly camera: Camera;
  private readonly depth: Float32Array;
  private readonly color: Uint32Array;
  private readonly shade: Uint8Array;
  private readonly footX: number;
  private readonly footY: number;
  private readonly turn: readonly [sinYaw: number, cosYaw: number, sinPitch: number, cosPitch: number];

  /** `footX` and `footY` are the pixel that shows the middle of the floor. */
  constructor(w: number, h: number, footX: number, footY: number, camera: Camera) {
    [this.w, this.h, this.footX, this.footY, this.camera] = [w, h, footX, footY, camera];
    this.depth = new Float32Array(w * h).fill(-Infinity);
    this.color = new Uint32Array(w * h);
    this.shade = new Uint8Array(w * h);
    this.turn = [Math.sin(camera.yaw), Math.cos(camera.yaw), Math.sin(camera.pitch), Math.cos(camera.pitch)];
  }

  /** Starts over from another picture of the same size: the things that do not move. */
  begin(still: Clay): this {
    this.depth.set(still.depth);
    this.color.set(still.color);
    this.shade.set(still.shade);
    return this;
  }

  /** From the room to the camera. Works for directions as well as for places. */
  view({ x, y, z }: Vec): Vec {
    const [sy, cy, sp, cp] = this.turn;
    const near = z * cy - x * sy;
    return { x: x * cy + z * sy, y: y * cp + near * sp, z: near * cp - y * sp };
  }

  /** The pixel that shows a place. */
  pixel(at: Vec): { x: number; y: number } {
    const { x, y } = this.view(at);
    return { x: this.footX + x, y: this.footY + y };
  }

  private put(px: number, py: number, z: number, tones: Tones, nx: number, ny: number, nz: number): void {
    const i = py * this.w + px;
    if (z <= this.depth[i]) return;
    const lit = (nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z) / Math.sqrt(nx * nx + ny * ny + nz * nz);
    this.depth[i] = z;
    this.color[i] = tones[lit > 0.88 ? 4 : lit > 0.5 ? 3 : lit > 0.18 ? 2 : lit > -0.2 ? 1 : 0];
  }

  /** Calls back for every pixel within reach of a place, with the distance from it. */
  private around(at: Vec, reachX: number, reachY: number, paint: (px: number, py: number, dx: number, dy: number) => void): void {
    const [cx, cy] = [this.footX + at.x, this.footY + at.y];
    const [left, right] = [Math.max(0, Math.ceil(cx - reachX)), Math.min(this.w - 1, Math.floor(cx + reachX))];
    const [top, bottom] = [Math.max(0, Math.ceil(cy - reachY)), Math.min(this.h - 1, Math.floor(cy + reachY))];
    for (let py = top; py <= bottom; py++) for (let px = left; px <= right; px++) paint(px, py, px - cx, py - cy);
  }

  // --- Round things ---

  ball(at: Vec, radius: number, color: Tones): this {
    return this.bead(this.view(at), radius, color, 0, 0, 0);
  }

  /** (ax, ay, az) is the direction of a limb the bead belongs to, so that the limb is lit as one tube. */
  private bead(at: Vec, radius: number, color: Tones, ax: number, ay: number, az: number): this {
    const rr = radius * radius;
    this.around(at, radius, radius, (px, py, dx, dy) => {
      const left = rr - dx * dx - dy * dy;
      if (left < 0) return;
      const dz = Math.sqrt(left);
      const off = dx * ax + dy * ay + dz * az;
      this.put(px, py, at.z + dz, color, dx - off * ax, dy - off * ay, dz - off * az);
    });
    return this;
  }

  /** A tube through some places, with a radius at each of them and perhaps a colour for every part of the way. */
  limb(points: readonly Vec[], radii: readonly number[], color: Tones | ((along: number) => Tones)): this {
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [this.view(points[i]), this.view(points[i + 1])];
      const way = sub(b, a);
      const axis = unit(way);
      const steps = Math.max(1, Math.ceil(length(way) / Math.max(1, Math.min(radii[i], radii[i + 1]) * 0.35)));
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const paint = typeof color === 'function' ? color((i + t) / (points.length - 1)) : color;
        this.bead(add(a, way, t), radii[i] + (radii[i + 1] - radii[i]) * t, paint, axis.x, axis.y, axis.z);
      }
    }
    return this;
  }

  /** An egg with three half axes at right angles. With `along` it is lit as a slice of a longer body. */
  egg(at: Vec, axes: readonly [Vec, Vec, Vec], color: Tones, along?: Vec): this {
    const c = this.view(at);
    const seen = axes.map(axis => this.view(axis));
    const spine = along && unit(this.view(along));
    const rows = seen.map(axis => scale(axis, 1 / dot(axis, axis)));
    const [reachX, reachY] = [Math.hypot(...seen.map(({ x }) => x)), Math.hypot(...seen.map(({ y }) => y))];
    const [p, q, r] = rows;
    const A = p.z * p.z + q.z * q.z + r.z * r.z;
    this.around(c, reachX, reachY, (px, py, dx, dy) => {
      const [a, b, e] = [dx * p.x + dy * p.y, dx * q.x + dy * q.y, dx * r.x + dy * r.y];
      const B = a * p.z + b * q.z + e * r.z;
      const root = B * B - A * (a * a + b * b + e * e - 1);
      if (root < 0) return;
      const dz = (Math.sqrt(root) - B) / A;
      const [u, v, w] = [a + dz * p.z, b + dz * q.z, e + dz * r.z];
      let [nx, ny, nz] = [u * p.x + v * q.x + w * r.x, u * p.y + v * q.y + w * r.y, u * p.z + v * q.z + w * r.z];
      if (spine) {
        const off = (nx * spine.x + ny * spine.y + nz * spine.z) * 0.8;
        [nx, ny, nz] = [nx - off * spine.x, ny - off * spine.y, nz - off * spine.z];
      }
      this.put(px, py, c.z + dz, color, nx, ny, nz);
    });
    return this;
  }

  /** A plate, a wheel or a drum around `axis`. `face` gets the share of the radius and the angle of a place on its ends. */
  disc(at: Vec, axis: Vec, radius: number, thick: number, rim: Tones, face: Tones | Print = rim): this {
    const [c, n, half] = [this.view(at), unit(this.view(axis)), thick / 2];
    const reach = radius + half;
    const e1 = unit(this.view(cross(axis, Math.abs(unit(axis).y) > 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 })));
    const e2 = cross(n, e1);
    const [rr, side] = [radius * radius, 1 - n.z * n.z];
    const end = Math.sign(n.z) || 1;
    this.around(c, reach, reach, (px, py, dx, dy) => {
      const k = dx * n.x + dy * n.y;
      const across = dx * dx + dy * dy;
      if (Math.abs(n.z) > 0.02) {
        const dz = (end * half - k) / n.z;
        const far = across + dz * dz - half * half;
        if (far <= rr) {
          const color = typeof face === 'function' ? face(Math.sqrt(Math.max(0, far)) / radius, Math.atan2(dx * e2.x + dy * e2.y + dz * e2.z, dx * e1.x + dy * e1.y + dz * e1.z)) : face;
          if (color) this.put(px, py, c.z + dz, color, n.x * end, n.y * end, n.z * end);
          return;
        }
      }
      const root = (k * n.z) ** 2 - side * (across - k * k - rr);
      if (side < 1e-4 || root < 0) return;
      const dz = (k * n.z + Math.sqrt(root)) / side;
      const h = k + dz * n.z;
      if (Math.abs(h) <= half) this.put(px, py, c.z + dz, rim, dx - h * n.x, dy - h * n.y, dz - h * n.z);
    });
    return this;
  }

  // --- Boxes ---

  /** A box with three half axes. `print` gets places from -1 to 1 on the side that faces along the last of them. */
  box(at: Vec, axes: readonly [Vec, Vec, Vec], color: Tones, print?: Print): this {
    const c = this.view(at);
    const seen = axes.map(axis => this.view(axis));
    const rows = seen.map(axis => scale(axis, 1 / dot(axis, axis)));
    const [reachX, reachY] = [seen.reduce((sum, { x }) => sum + Math.abs(x), 0), seen.reduce((sum, { y }) => sum + Math.abs(y), 0)];
    this.around(c, reachX, reachY, (px, py, dx, dy) => {
      let [near, far, hit] = [Infinity, -Infinity, -1];
      for (let i = 0; i < 3; i++) {
        const [a, slope] = [dx * rows[i].x + dy * rows[i].y, rows[i].z];
        if (Math.abs(slope) < 1e-6) {
          if (Math.abs(a) > 1) return;
          continue;
        }
        const exit = (Math.sign(slope) - a) / slope;
        if (exit < near) [near, hit] = [exit, i];
        far = Math.max(far, (-Math.sign(slope) - a) / slope);
      }
      if (hit < 0 || far > near) return;
      const front = hit === 2 && rows[2].z > 0 && print;
      const paint = front ? print(dx * rows[0].x + dy * rows[0].y + near * rows[0].z, dx * rows[1].x + dy * rows[1].y + near * rows[1].z) : color;
      if (!paint) return;
      const way = Math.sign(rows[hit].z);
      this.put(px, py, c.z + near, paint, rows[hit].x * way, rows[hit].y * way, rows[hit].z * way);
    });
    return this;
  }

  /** A box that stands square to the room, given its middle and its full size. */
  crate(at: Vec, w: number, h: number, d: number, color: Tones, print?: Print): this {
    return this.box(at, [{ x: w / 2, y: 0, z: 0 }, { x: 0, y: h / 2, z: 0 }, { x: 0, y: 0, z: d / 2 }], color, print);
  }

  // --- Flat things ---

  /** A small picture that faces us, such as a head. `anchor` is the pixel in it that sits on the place. */
  sticker({ pixels, w, h, anchor }: Sticker, at: Vec, nearer = 0): this {
    const { x, y, z } = this.view(at);
    const [left, top] = [Math.round(this.footX + x - anchor[0]), Math.round(this.footY + y - anchor[1])];
    for (let j = Math.max(0, -top); j < h && top + j < this.h; j++) {
      for (let i = Math.max(0, -left); i < w && left + i < this.w; i++) {
        const [k, color] = [(top + j) * this.w + left + i, pixels[j * w + i]];
        if (!color || z + nearer <= this.depth[k]) continue;
        this.depth[k] = z + nearer;
        this.color[k] = color;
      }
    }
    return this;
  }

  /** A dot of paint on whatever is there, such as a number on a plate. */
  mark(at: Vec, color: number, size = 1): this {
    const { x, y, z } = this.view(at);
    const [left, top] = [Math.round(this.footX + x), Math.round(this.footY + y)];
    for (let j = top; j < top + size; j++) for (let i = left; i < left + size; i++) {
      const k = j * this.w + i;
      if (i >= 0 && j >= 0 && i < this.w && j < this.h && this.color[k] && this.depth[k] < z + 2) this.color[k] = color;
    }
    return this;
  }

  /** The soft dark patch that keeps something on the floor. `rz` is how far it reaches away from us. */
  shadow(at: Vec, rx: number, rz: number): this {
    const [sy, cy, sp] = this.turn;
    const c = this.view({ ...at, y: 0 });
    const squash = Math.max(0.1, sp);
    this.around(c, Math.hypot(rx * cy, rz * sy), Math.hypot(rx * sy, rz * cy) * squash, (px, py, dx, dy) => {
      const back = dy / squash;
      const far = ((dx * cy - back * sy) / rx) ** 2 + ((dx * sy + back * cy) / rz) ** 2;
      const i = py * this.w + px;
      if (far <= 1) this.shade[i] = Math.max(this.shade[i], far < 0.6 ? 92 : 56);
    });
    return this;
  }

  /** Copies the picture out, with a dark line around it and along every edge that stands out from what is behind it, or without `lines`. */
  onto(out: Uint32Array, lines = true): void {
    const { w, h, depth, color, shade } = this;
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        if (!lines) {
          out[i] = color[i];
          continue;
        }
        const ahead = Math.max(x ? depth[i - 1] : -Infinity, x < w - 1 ? depth[i + 1] : -Infinity, y ? depth[i - w] : -Infinity, y < h - 1 ? depth[i + w] : -Infinity);
        if (!color[i]) out[i] = ahead > -Infinity ? INK : shade[i] ? shade[i] << 24 | 0x1a1014 : 0;
        else out[i] = ahead - depth[i] > 5 ? darken(color[i]) : color[i];
      }
    }
  }
}
