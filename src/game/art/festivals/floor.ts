import type { Pix, Sprite } from '../pix.ts';

/** One ring of a floor pattern: petals that point outwards with gaps between them, a plain band, or dots. */
interface Ring { to: number; shape: 'petals' | 'band' | 'dots'; turned?: boolean }
export interface Pattern { name: string; fold: number; heart: number; rings: readonly Ring[] }

/** A different one every year. */
export const PATTERNS: readonly Pattern[] = [
  { name: 'The lotus', fold: 8, heart: 0.15, rings: [{ to: 0.5, shape: 'petals' }, { to: 0.83, shape: 'petals', turned: true }, { to: 1, shape: 'dots' }] },
  { name: 'The sun', fold: 6, heart: 0.2, rings: [{ to: 0.34, shape: 'band' }, { to: 0.7, shape: 'petals' }, { to: 1, shape: 'petals', turned: true }] },
  { name: 'The peacock', fold: 10, heart: 0.13, rings: [{ to: 0.42, shape: 'petals', turned: true }, { to: 0.56, shape: 'band' }, { to: 1, shape: 'petals' }] },
];
export const patternOf = (year: number): number => (year - 1) % PATTERNS.length;

/** The powders, in the order of the bowls. 0 is bare ground. */
export const POWDERS = ['#6d5a55', '#e8384f', '#f58a1f', '#f7cf2e', '#3fae5a', '#3a7fd0', '#a24fc0', '#fff4e6'] as const;
const CHALK = '#f4ecdf';

/** A shape that is filled in one go: the heart, or a petal, gap or dot of one ring. */
export interface Cell { ring: number; sector: number; inside: boolean }

const parts = ({ shape }: Ring): readonly boolean[] => shape === 'band' ? [true] : shape === 'dots' ? [true] : [true, false];

/** Every shape of a pattern, from the middle outwards. Its place in this list is its place in the save. */
export function cellsOf(pattern: Pattern): Cell[] {
  const rings = pattern.rings.flatMap((ring, i) => parts(ring).flatMap(inside =>
    Array.from({ length: ring.shape === 'band' ? 1 : pattern.fold }, (_, sector): Cell => ({ ring: i + 1, sector, inside }))));
  return [{ ring: 0, sector: 0, inside: true }, ...rings];
}

const TAU = Math.PI * 2;

/** Which shape a point belongs to, with the pattern reaching from -1 to 1, or -1 for the bare ground around it. */
export function cellAt(pattern: Pattern, x: number, y: number): number {
  const r = Math.hypot(x, y);
  if (r <= pattern.heart) return 0;
  const index = pattern.rings.findIndex(({ to }) => r <= to);
  if (index < 0) return -1;
  const ring = pattern.rings[index];
  const from = index ? pattern.rings[index - 1].to : pattern.heart;
  let start = 1;
  for (const each of pattern.rings.slice(0, index)) start += each.shape === 'band' ? 1 : each.shape === 'dots' ? pattern.fold : pattern.fold * 2;
  if (ring.shape === 'band') return start;
  const along = (Math.atan2(y, x) / TAU + 1 + 0.25) * pattern.fold + (ring.turned ? 0.5 : 0);
  const sector = Math.round(along) % pattern.fold;
  const aside = Math.abs(along - Math.round(along));
  const out = (r - from) / (ring.to - from);
  if (ring.shape === 'dots') return Math.hypot(aside * TAU * r / pattern.fold, r - (from + ring.to) / 2) < (ring.to - from) * 0.42 ? start + sector : -1;
  if (aside < 0.47 * Math.sqrt(Math.max(0, 1 - out ** 2.2))) return start + sector;
  return start + pattern.fold + Math.floor(along) % pattern.fold;
}

/** Middle of a shape, for a hand that finds its way by keys. */
export function middleOf(pattern: Pattern, cell: number): { x: number; y: number } {
  const { ring: n, sector, inside } = cellsOf(pattern)[cell];
  if (!n) return { x: 0, y: 0 };
  const ring = pattern.rings[n - 1];
  const from = n > 1 ? pattern.rings[n - 2].to : pattern.heart;
  const r = ring.shape === 'petals' ? from + (ring.to - from) * (inside ? 0.42 : 0.82) : (from + ring.to) / 2;
  const turn = (sector + (inside ? 0 : 0.5) - (ring.turned ? 0.5 : 0)) / pattern.fold - 0.25;
  return { x: Math.cos(turn * TAU) * r, y: Math.sin(turn * TAU) * r };
}

/** The same shape on the other side, which somebody else is filling. */
export function opposite(pattern: Pattern, cell: number): number {
  const { x, y } = middleOf(pattern, cell);
  return cell ? cellAt(pattern, -x, -y) : 0;
}

const grain = (x: number, y: number): number => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;

export interface Floor { pattern: number; colors: string }

/** Powder on stone. `squash` lays it down on the ground of the street. */
export function paintFloor(p: Pix, cx: number, cy: number, radius: number, { pattern: id, colors }: Floor, squash = 1): void {
  const pattern = PATTERNS[id];
  const at = (x: number, y: number): number => cellAt(pattern, x / radius, y / radius / squash);
  const tall = Math.ceil(radius * squash);
  for (let y = -tall; y <= tall; y++) {
    for (let x = -radius; x <= radius; x++) {
      const cell = at(x, y);
      const edge = at(x + 1, y) !== cell || at(x, y + 1) !== cell;
      const powder = cell < 0 ? 0 : Number(colors[cell] ?? 0);
      if (edge && radius > 30) p.dot(cx + x, cy + y, CHALK, 0.85);
      else if (powder) p.dot(cx + x, cy + y, POWDERS[powder], 0.8 + 0.2 * grain(x, y));
      else if (edge) p.dot(cx + x, cy + y, CHALK, 0.6);
    }
  }
}

/** The one in front of his gate, as it was left. */
export const floorSprite = (floor: Floor): Sprite => ({ w: 47, h: 23, draw: p => paintFloor(p, 23, 11, 22, floor, 0.5) });
