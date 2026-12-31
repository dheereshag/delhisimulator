import { CAMERA, DRAIN, GROUND, HOUSES, PITCH, project, TREE } from '../../minigames/cricket/field.ts';
import type { Pix } from '../pix.ts';

/** The painted world is this wide and this tall, with the horizon `up` rows from its top. */
export const CANVAS = { w: 1180, up: 300, down: 190 } as const;

const GRASS = ['#7d8c4a', '#8b9854', '#99a35e', '#a9ac68', '#b9b277'];
const EARTH = ['#a98c5e', '#b99c6c', '#c9ad7c', '#d8c094', '#e6d2a8'];
const PITCH_TONES = ['#c4a878', '#d3bb8a', '#dfca9c', '#ead9b2', '#f3e6c6'];

function hash(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Soft blotches between 0 and 1. */
function cloud(x: number, y: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const smooth = (t: number): number => t * t * (3 - 2 * t);
  const [tx, ty] = [smooth(x - ix), smooth(y - iy)];
  const top = hash(ix, iy) * (1 - tx) + hash(ix + 1, iy) * tx;
  const low = hash(ix, iy + 1) * (1 - tx) + hash(ix + 1, iy + 1) * tx;
  return top * (1 - ty) + low * ty;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Picks a tone for a brightness from 0 to 1, with a woven edge between neighbours. */
function tone(tones: readonly string[], value: number, sx: number, sy: number): string {
  const weave = (BAYER[(sy & 3) * 4 + (sx & 3)] + 0.5) / 16 - 0.5;
  return tones[Math.max(0, Math.min(tones.length - 1, Math.round(value * (tones.length - 1) + weave * 0.7)))];
}

/** How bare the ground is: worn out around the pitch, along the runs and where the fielders stand. */
function wear(x: number, z: number): number {
  const oval = 1 - Math.hypot(x / 7.2, (z - 7.5) / 13);
  const spots = [[-9, 11, 2.4], [8.5, 13, 2.6], [-5, 23, 2.2], [7, 24, 2], [12, 6, 2.2], [-13, 4, 2]].map(([cx, cz, r]) => 0.55 - Math.hypot(x - cx, z - cz) / r / 2);
  return Math.max(oval * 1.5, ...spots) + (cloud(x * 0.9, z * 0.7) - 0.5) * 0.75;
}

/** Shade at the foot of the walls, under the tree and beside 402, with the sun low on the left. */
function shadow(x: number, z: number): number {
  const wall = x < -GROUND.side + 2.2 ? 1 : 0;
  const { x1, x2 } = HOUSES.left;
  const lean = (GROUND.front - z) * 0.7;
  const house = z > GROUND.front - 8.5 && x > x1 + lean * 0.3 && x < x2 + lean ? 1 : 0;
  const crown = Math.hypot((x - TREE.x - 1.6) / 2.9, (z - TREE.z + 1.4) / 2) + (cloud(x * 2.2, z * 2.2) - 0.5) * 0.7;
  return Math.max(wall, house, crown < 1 ? 1 : 0);
}

const SHADED: Record<string, string> = {};
function darker(color: string): string {
  return SHADED[color] ??= '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(color.slice(i, i + 2), 16) * [0.66, 0.68, 0.82][k]).toString(16).padStart(2, '0')).join('');
}

function chalk(x: number, z: number): boolean {
  const rubbed = hash(Math.round(x * 9), Math.round(z * 9)) > 0.2;
  if (!rubbed) return false;
  const [near, far] = PITCH.crease;
  if (Math.abs(x) < 1.7 && (Math.abs(z - near) < 0.055 || Math.abs(z - far) < 0.06)) return true;
  if (Math.abs(Math.abs(x) - 1.12) < 0.035 && (z < near && z > -0.6 || z > far && z < 15.6)) return true;
  return Math.abs(x) < 1.1 && (Math.abs(z) < 0.05 || Math.abs(z - 15) < 0.06);
}

/** Colour of a point on the ground, and nothing else: every row of pixels is a different distance. */
export function groundColor(x: number, z: number, sx: number, sy: number): string {
  if (x > DRAIN.x1 && x < DRAIN.x2 && z > DRAIN.z1 && z < DRAIN.z2) return drainColor(x, sx, sy);
  const grain = (hash(sx, sy) - 0.5) * 0.3;
  const blotch = cloud(x * 0.35 + 9, z * 0.3) * 0.6 + cloud(x * 1.3, z * 1.1) * 0.4;
  let color: string;
  if (Math.abs(x) < PITCH.halfWidth && z > -1 && z < 16) color = pitchColor(x, z, sx, sy, grain);
  else if (wear(x, z) > 0.16) color = tone(EARTH, 0.18 + blotch * 0.7 + grain, sx, sy);
  else color = tone(GRASS, blotch * 0.95 + grain, sx, sy);
  if (chalk(x, z)) color = '#fbf6e6';
  return shadow(x, z) ? darker(color) : color;
}

function pitchColor(x: number, z: number, sx: number, sy: number, grain: number): string {
  const edge = Math.abs(x) / PITCH.halfWidth;
  const scuffs = [[0.3, 1.6, 0.5], [-0.3, 1.9, 0.5], [0.15, 4.2, 0.6], [-0.2, 5.4, 0.5], [0.1, 12.9, 0.6]].some(([cx, cz, r]) => Math.hypot((x - cx) / r, (z - cz) / r / 0.8) < 0.8 + grain);
  const crack = Math.abs(x - 0.5 + 0.16 * Math.sin(z * 2.3)) < 0.02 && hash(Math.round(z * 1.5), 3) > 0.6;
  if (crack) return '#a58a5e';
  return tone(PITCH_TONES, (scuffs ? 0.2 : 0.62) - edge * 0.3 + cloud(x * 2, z * 0.8) * 0.3 + grain, sx, sy);
}

function drainColor(x: number, sx: number, sy: number): string {
  const t = (x - DRAIN.x1) / (DRAIN.x2 - DRAIN.x1);
  if (t < 0.18 || t > 0.86) return t < 0.18 ? '#c9c0ac' : '#8f8676';
  return hash(sx >> 1, sy) > 0.86 ? '#6f8a7c' : hash(sx, sy) > 0.5 ? '#2f3f3c' : '#374a45';
}

/** Tufts, pebbles and leaves, larger the nearer they are. */
export function scatter(p: Pix): void {
  for (let i = 0; i < 1500; i++) {
    const x = (hash(i, 1) - 0.5) * 2 * (GROUND.side - 0.6);
    const z = GROUND.back - 1 + hash(i, 2) ** 1.4 * (GROUND.front - GROUND.back);
    if (Math.abs(x) < PITCH.halfWidth + 0.2 || (x > DRAIN.x1 - 0.3 && z < DRAIN.z2)) continue;
    const at = project({ x, y: 0, z });
    const bare = wear(x, z) > 0.16;
    const kind = hash(i, 5);
    if (bare && kind > 0.3) continue;
    litter(p, Math.round(at.x), Math.round(at.y), Math.max(1, Math.round(at.scale / 11)), bare, kind, !!shadow(x, z));
  }
}

const LEAVES = ['#c4703a', '#d99a3f', '#b8552f'];
function litter(p: Pix, x: number, y: number, size: number, bare: boolean, kind: number, dark: boolean): void {
  const paint = (color: string): string => dark ? darker(color) : color;
  if (bare) return p.rect(x, y, size, 1, paint(kind < 0.15 ? '#8d7550' : '#efe0bd'));
  if (kind > 0.93) return p.rect(x, y, size, Math.max(1, size - 1), paint(LEAVES[Math.floor(kind * 1000) % 3]));
  const [low, high] = kind > 0.5 ? ['#6f7f3f', '#b7bd74'] : ['#77863f', '#a5ae62'];
  p.line(x, y, x - size, y - size, paint(low));
  p.line(x + 1, y, x + 1 + Math.floor(size / 2), y - size, paint(high));
}

/** Fills the ground between the walls. */
export function paintGround(p: Pix): void {
  const half = CANVAS.w / 2;
  for (let sy = 1; sy < CANVAS.down; sy++) {
    const deep = CAMERA.zoom * CAMERA.y / sy;
    const z = deep + CAMERA.z;
    if (z > GROUND.front) continue;
    for (let sx = -half; sx < half; sx++) {
      const x = sx * deep / CAMERA.zoom;
      if (Math.abs(x) < GROUND.side + 0.06) p.dot(sx, sy, groundColor(x, z, sx + half, sy));
    }
  }
  scatter(p);
}
