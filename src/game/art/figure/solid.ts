import type { Pix } from '../pix.ts';

/** Five tones of one colour, from shade to light. */
export type Ramp = readonly [string, string, string, string, string];

const channels = (color: string): number[] => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));

export function mix(color: string, other: string, share: number): string {
  const [a, b] = [channels(color), channels(other)];
  return '#' + a.map((value, i) => Math.round(value + (b[i] - value) * share).toString(16).padStart(2, '0')).join('');
}

const DUSK = '#1f1a3a';
const LAMP = '#fff0d0';
const ramps = new Map<string, Ramp>();

/** Shade leans towards the evening and light towards the bulb. */
export function ramp(color: string): Ramp {
  const known = ramps.get(color);
  if (known) return known;
  const made: Ramp = [mix(color, DUSK, 0.58), mix(color, DUSK, 0.36), mix(color, DUSK, 0.15), color, mix(color, LAMP, 0.24)];
  ramps.set(color, made);
  return made;
}

/** One height of a rounded thing: half its width and depth there, and where its middle is. */
export interface Ring { y: number; a: number; d: number; x?: number; z?: number }
export interface Spot3 { x: number; y: number; z: number }

/** Colours a point of a surface, given where it is on the thing itself. Null leaves a hole. */
export type Paint = Ramp | ((x: number, y: number, z: number) => Ramp | null);

/** Up, to his right as we see him, and towards us. */
const LIGHT = { x: -0.42, y: -0.62, z: 0.66 };
const LEVELS = [-0.2, 0.18, 0.5, 0.88];
const INK = '#171226';

/** Catmull-Rom between four values. */
function curve(p: number, a: number, b: number, n: number, t: number): number {
  return a + 0.5 * t * (b - p + t * (2 * p - 5 * a + 4 * b - n + t * (3 * (a - b) + n - p)));
}

function ringAt(rings: readonly Ring[], y: number): Required<Ring> {
  const i = Math.max(0, rings.filter(ring => ring.y <= y).length - 1);
  const [p, a, b, n] = [rings[Math.max(0, i - 1)], rings[i], rings[Math.min(rings.length - 1, i + 1)], rings[Math.min(rings.length - 1, i + 2)]];
  const t = b.y > a.y ? (y - a.y) / (b.y - a.y) : 0;
  const at = (key: 'a' | 'd' | 'x' | 'z'): number => curve(p[key] ?? 0, a[key] ?? 0, b[key] ?? 0, n[key] ?? 0, t);
  return { y, a: Math.max(0.1, at('a')), d: Math.max(0.1, at('d')), x: at('x'), z: at('z') };
}

/**
 * A picture of round things that keeps the nearest one at every pixel. Things are placed around his feet: x to our
 * right, y down, z towards us, and `yaw` turns them about the upright axis at `turn`.
 */
export class Solid {
  readonly w: number;
  readonly h: number;
  private readonly depth: Float32Array;
  private readonly color: (string | null)[];
  private readonly footX: number;
  private readonly footY: number;

  constructor(w: number, h: number, footX = Math.floor(w / 2), footY = h - 3) {
    [this.w, this.h, this.footX, this.footY] = [w, h, footX, footY];
    this.depth = new Float32Array(w * h).fill(-Infinity);
    this.color = new Array<string | null>(w * h).fill(null);
  }

  private put(px: number, py: number, z: number, color: string): void {
    const i = py * this.w + px;
    if (px < 0 || py < 0 || px >= this.w || py >= this.h || z <= this.depth[i]) return;
    this.depth[i] = z;
    this.color[i] = color;
  }

  /** Nx, ny and nz need not be of length one. */
  private shade(ramp: Ramp, nx: number, ny: number, nz: number): string {
    const lit = (nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z) / Math.hypot(nx, ny, nz);
    return ramp[LEVELS.filter(level => lit > level).length];
  }

  /** Anything with a round or oval section at every height: a trunk, a leg, a head. */
  lathe(rings: readonly Ring[], yaw: number, paint: Paint): this {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const last = rings[rings.length - 1].y;
    for (let y = Math.ceil(rings[0].y); y <= last; y++) {
      const ring = ringAt(rings, y);
      const below = ringAt(rings, Math.min(last, y + 1));
      const reach = Math.max(ring.a, ring.d) + 1;
      const middle = ring.x * c + ring.z * s;
      for (let x = Math.floor(middle - reach); x <= middle + reach; x++) this.slice(x, y, ring, below.a - ring.a, s, c, paint);
    }
    return this;
  }

  private slice(x: number, y: number, ring: Required<Ring>, spread: number, s: number, c: number, paint: Paint): void {
    const [aa, dd] = [ring.a ** 2, ring.d ** 2];
    const [p, q] = [x * c - ring.x, x * s - ring.z];
    const A = s * s / aa + c * c / dd;
    const B = 2 * (q * c / dd - p * s / aa);
    const root = B * B - 4 * A * (p * p / aa + q * q / dd - 1);
    if (root < 0) return;
    const z = (Math.sqrt(root) - B) / (2 * A);
    const [lx, lz] = [p - z * s, q + z * c];
    const color = typeof paint === 'function' ? paint(lx + ring.x, y, lz + ring.z) : paint;
    if (!color) return;
    const [gx, gz] = [lx / aa, lz / dd];
    const length = Math.hypot(gx, gz);
    this.put(this.footX + x, this.footY + y, z, this.shade(color, (gx * c + gz * s) / length, -spread, (gz * c - gx * s) / length));
  }

  /** Give the direction of a limb as `along` to light it as a tube instead of as a string of beads. */
  ball(at: Spot3, radius: number, color: Ramp, squash = 1, along: Spot3 = { x: 0, y: 0, z: 0 }): this {
    for (let y = Math.ceil(at.y - radius * squash); y <= at.y + radius * squash; y++) {
      for (let x = Math.ceil(at.x - radius); x <= at.x + radius; x++) {
        const [nx, ny] = [(x - at.x) / radius, (y - at.y) / (radius * squash)];
        const left = 1 - nx * nx - ny * ny;
        if (left < 0) continue;
        const nz = Math.sqrt(left);
        const off = nx * along.x + ny * along.y + nz * along.z;
        this.put(this.footX + x, this.footY + y, at.z + radius * nz, this.shade(color, nx - off * along.x, ny - off * along.y, nz - off * along.z));
      }
    }
    return this;
  }

  /** A limb: balls from one point to the next, with a radius and perhaps a colour for each part of the way. */
  limb(points: readonly Spot3[], radii: readonly number[], paint: (along: number) => Ramp): this {
    const steps = 14;
    for (let i = 0; i + 1 < points.length; i++) {
      const [dx, dy, dz] = (['x', 'y', 'z'] as const).map(key => points[i + 1][key] - points[i][key]);
      const length = Math.hypot(dx, dy, dz) || 1;
      const axis = { x: dx / length, y: dy / length, z: dz / length };
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const at = (key: 'x' | 'y' | 'z'): number => points[i][key] + (points[i + 1][key] - points[i][key]) * t;
        this.ball({ x: at('x'), y: at('y'), z: at('z') }, radii[i] + (radii[i + 1] - radii[i]) * t, paint((i + t) / (points.length - 1)), 1, axis);
      }
    }
    return this;
  }

  /** A box around `at`, already turned by `yaw`. */
  crate(at: Spot3, [w, h, d]: readonly [number, number, number], yaw: number, paint: (x: number, y: number) => Ramp): this {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const reach = Math.hypot(w, d) / 2;
    for (let x = Math.ceil(-reach); x <= reach; x++) {
      const front = Math.abs(c) < 0.02 ? Infinity : (Math.sign(c) * d / 2 - x * s) / c;
      const side = Math.abs(s) < 0.02 ? Infinity : (x * c + Math.sign(s) * w / 2) / s;
      const z = Math.min(front, side);
      if (Math.abs(x * c - z * s) > w / 2 + 0.6 || Math.abs(x * s + z * c) > d / 2 + 0.6) continue;
      for (let y = -h / 2; y < h / 2; y++) {
        const color = paint(front < side ? x * c - z * s : w, y);
        this.put(this.footX + Math.round(at.x + x), this.footY + Math.round(at.y + y), at.z + z, y < -h / 2 + 1 ? color[4] : front < side ? color[3] : color[1]);
      }
    }
    return this;
  }

  /** Flat paint on whatever is there, unless something else is in front of it. */
  mark(x: number, y: number, z: number, w: number, h: number, color: string): this {
    const [left, top] = [Math.round(this.footX + x), Math.round(this.footY + y)];
    for (let py = top; py < top + h; py++) {
      for (let px = left; px < left + w; px++) {
        const i = py * this.w + px;
        if (this.color[i] && this.depth[i] < z + 2.5) this.color[i] = color;
      }
    }
    return this;
  }

  /** Copies the picture, with a dark line around it and along every edge that stands out from what is behind it. */
  onto(p: Pix, x: number, y: number): void {
    const near = (px: number, py: number): number => px < 0 || py < 0 || px >= this.w || py >= this.h ? -Infinity : this.depth[py * this.w + px];
    for (let py = 0; py < this.h; py++) {
      for (let px = 0; px < this.w; px++) {
        const color = this.color[py * this.w + px];
        const ahead = Math.max(near(px - 1, py), near(px + 1, py), near(px, py - 1), near(px, py + 1));
        if (!color) {
          if (ahead > -Infinity) p.dot(x + px, y + py, INK);
        } else p.dot(x + px, y + py, ahead - near(px, py) > 5 ? mix(color, INK, 0.55) : color);
      }
    }
  }
}
