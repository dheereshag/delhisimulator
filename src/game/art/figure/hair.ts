import { HAIR_COLORS, SHIRTS, type FaceId, type HairId, type Look } from '../../life/look.ts';
import { mix, ramp, type Paint, type Ring, type Solid, type Spot3 } from './solid.ts';

/** Where his head is and which way it looks. */
export interface Head { x: number; y: number; z: number; yaw: number; nod: number; skull: readonly Ring[] }

export const HEAD_HEIGHT = 27;

export const colorOfHair = ({ hairColor }: Look): string => HAIR_COLORS[hairColor].color;

/** A place on the head turned to where it is now. */
export function onHead({ x, y, z, yaw }: Head, at: Spot3): Spot3 {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return { x: x + at.x * c + at.z * s, y: y + at.y, z: z + at.z * c - at.x * s };
}

/** How far down the head hair grows, as a share of its height: at the forehead, over the ears and at the neck. */
interface Line { front: number; side: number; back: number; temples?: number }

interface Style extends Line {
  /** How thick it lies on top and on the sides. */
  top: number;
  sides: number;
  /** Tufts on top of that: place on the head, radius, and mirrored if `twice`. */
  tufts?: readonly (readonly [x: number, y: number, z: number, radius: number, twice?: boolean])[];
}

const NECK = 0.92;
const STYLES: Record<Exclude<HairId, 'bald' | 'turban'>, Style> = {
  crop: { front: 0.24, side: 0.46, back: 0.8, top: 0.6, sides: 0.3 },
  side: {
    front: 0.26, side: 0.52, back: NECK, top: 2.4, sides: 1.2,
    tufts: [[-5.2, 3.4, 6.4, 4], [-1, 2.4, 7.4, 4.4], [3.6, 3.4, 7, 3.8], [6.8, 6, 5, 2.8], [-8, 7, 3, 3], [-4, 2, 0, 6.4], [3, 2.4, 0, 6.2]],
  },
  curls: {
    front: 0.24, side: 0.56, back: NECK, top: 2, sides: 1.6,
    tufts: [[0, -2, 2, 4.4], [4.6, -0.6, 4, 3.8, true], [2.6, 3.4, 8.6, 3.4, true], [7, 3.4, 5.4, 3.4, true], [9.4, 7.6, 2, 3.2, true], [9.8, 12, -1.4, 3, true],
      [3.4, 0.4, -5, 4.4, true], [8, 5, -5, 4, true], [0, 5, -10, 4, false], [6.6, 11, -8, 3.8, true], [0, 13, -11, 3.6, false]],
  },
  waves: {
    front: 0.26, side: 0.66, back: 1, top: 2.6, sides: 2,
    tufts: [[-2.4, 2.4, 8.6, 4], [3.8, 3.8, 7.8, 3.6], [-7.6, 5.4, 5, 4], [8.2, 7.6, 3.6, 3.4], [9.6, 13, 0.6, 3.4, true], [9, 18, -2, 3.2, true], [2.6, 1.4, 0, 6.8, true]],
  },
  quiff: {
    front: 0.17, side: 0.44, back: 0.84, top: 1.8, sides: 0.4,
    tufts: [[-5.4, 0.4, 6.4, 4], [-1.4, -2, 7, 4.8], [3.4, -2.4, 6.6, 4.6], [6.8, 0, 5, 3.6], [-3.4, -0.6, 1, 6], [3.6, -1, 1, 6.2], [0, 1, -4, 6.4]],
  },
  long: {
    front: 0.22, side: 1, back: 1, top: 1.8, sides: 1.6,
    tufts: [[4.4, 3.6, 6.6, 3.8, true], [8.6, 8, 4, 3, true], [2.6, 1.8, 0, 6.8, true]],
  },
  tied: { front: 0.2, side: 0.5, back: 0.9, top: 1, sides: 0.7, tufts: [[0, -5.6, -4.4, 5], [0, -1.6, -3.6, 3.6]] },
  receding: { front: 0.1, side: 0.5, back: NECK, temples: 0.14, top: 0.7, sides: 1.1, tufts: [[8.8, 8.6, -1, 2.8, true], [7.6, 13, -5, 3.2, true]] },
};

/** The lowest point of his hair in this direction, 0 at the front and 1 at the back. */
function hairline({ front, side, back, temples = front }: Line, round: number): number {
  if (round < 0.24) return front + (temples - front) * round / 0.24;
  if (round < 0.3) return front + 0.06;
  return round < 0.55 ? side : back;
}

function shell(head: Head, line: Line, top: number, sides: number, color: Paint): [Ring[], Paint] {
  const rings = head.skull.map(ring => {
    const share = ring.y / HEAD_HEIGHT;
    const thick = share < 0.3 ? top + (sides - top) * share / 0.3 : sides;
    return { ...ring, y: ring.y === 0 ? -top : ring.y, a: ring.a + thick, d: ring.d + thick };
  });
  const paint: Paint = (x, y, z) => {
    const round = Math.abs(Math.atan2(x, z)) / Math.PI;
    if ((y + head.nod * Math.cos(round * Math.PI)) / HEAD_HEIGHT > hairline(line, round)) return null;
    return typeof color === 'function' ? color(x, y, z) : color;
  };
  return [rings, paint];
}

/** Puts a lathe that is written in head coordinates where the head is. */
export function turned(solid: Solid, head: Head, rings: readonly Ring[], paint: Paint): void {
  const [s, c] = [Math.sin(head.yaw), Math.cos(head.yaw)];
  // The middle of the head seen from the turned axes.
  const [x, z] = [head.x * c - head.z * s, head.x * s + head.z * c];
  const placed = rings.map(ring => ({ ...ring, y: ring.y + head.y, x: (ring.x ?? 0) + x, z: (ring.z ?? 0) + z }));
  solid.lathe(placed, head.yaw, typeof paint === 'function' ? (px, py, pz) => paint(px - x, py - head.y, pz - z) : paint);
}

export function hair(solid: Solid, head: Head, look: Look): void {
  if (look.hair === 'bald') return;
  if (look.hair === 'turban') return turban(solid, head, SHIRTS[look.shirt].color);
  const style = STYLES[look.hair];
  const color = ramp(colorOfHair(look));
  turned(solid, head, ...shell(head, style, style.top, style.sides, color));
  for (const [x, y, z, radius, twice] of style.tufts ?? []) {
    for (const side of twice ? [-1, 1] : [1]) solid.ball(onHead(head, { x: x * side, y: y + head.nod * Math.sign(z), z }), radius, color);
  }
  if (look.hair === 'long') turned(solid, head, FALL, (_x, y, z) => z < (y < 16 ? 1 : 5) ? color : null);
}

/** Long hair over his ears and shoulders. */
const FALL: readonly Ring[] = [
  { y: 8, a: 12, d: 11.8, z: -0.6 }, { y: 20, a: 13, d: 10.8, z: -1 }, { y: 32, a: 13.4, d: 9.4, z: -2 }, { y: 40, a: 11, d: 6.4, z: -4.4 }, { y: 43, a: 7, d: 4, z: -5.4 },
];

function turban(solid: Solid, head: Head, cloth: string): void {
  const [light, dark] = [ramp(cloth), ramp(mix(cloth, '#1f1a3a', 0.2))];
  const rings: Ring[] = [{ y: -7, a: 5, d: 6, z: -1 }, { y: -4.5, a: 9.4, d: 10 }, { y: 0, a: 12.6, d: 13 }, { y: 4, a: 13.4, d: 13.6 }, { y: 8, a: 12.4, d: 12.8 }, { y: 11.5, a: 11, d: 11.4 }];
  turned(solid, head, rings, (x, y, z) => {
    const round = Math.atan2(x, z);
    const front = Math.abs(round) < Math.PI / 2;
    // Rises to a point over his forehead and comes down over the ears.
    if (front && y > 6.6 + 4.6 * Math.abs(Math.sin(round)) - head.nod) return null;
    return (y - 5.4 * Math.abs(Math.sin(round)) + 40) % 4 < 1.1 ? dark : light;
  });
}

/** Where a beard covers the skull: the share of its height it starts at in front, below the cheeks and at the ears. */
const BEARDS: Partial<Record<FaceId, { cheeks: number; thick: number; rough?: boolean }>> = {
  stubble: { cheeks: 0.7, thick: 0.15, rough: true },
  beard: { cheeks: 0.7, thick: 0.9 },
  full: { cheeks: 0.64, thick: 1.8 },
};

export function beard(solid: Solid, head: Head, look: Look, skin: string): void {
  const kind = BEARDS[look.face];
  if (!kind) return;
  const color = ramp(kind.rough ? mix(skin, colorOfHair(look), 0.38) : mix(colorOfHair(look), skin, 0.08));
  const rings = head.skull.map(ring => ({ ...ring, a: ring.a + kind.thick, d: ring.d + kind.thick }));
  if (look.face === 'full') rings.push({ y: HEAD_HEIGHT + 4, a: 4.4, d: 4.4, z: 4.6 }, { y: HEAD_HEIGHT + 6, a: 1.6, d: 2, z: 4.8 });
  turned(solid, head, rings, (x, y, z) => {
    const round = Math.abs(Math.atan2(x, z)) / Math.PI;
    const share = (y + head.nod) / HEAD_HEIGHT;
    const from = round > 0.34 ? 0.44 : kind.cheeks + 0.06 * (1 - round / 0.34);
    const mouth = round < 0.09 && share > 0.79 && share < 0.87;
    if (round > 0.46 || share < from || mouth || (kind.rough && (Math.round(x) + y) % 2)) return null;
    return color;
  });
}
