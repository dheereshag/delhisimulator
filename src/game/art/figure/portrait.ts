import type { Figure } from '../../life/body.ts';
import { colorOfHair, HEIGHTS, SKINS, type Look } from '../../life/look.ts';
import type { OutfitId } from '../../types.ts';
import { clothesOf } from '../hero.ts';
import type { Pix } from '../pix.ts';
import { between, MEASURES, type Measures } from './build.ts';
import { beard, hair, HEAD_HEIGHT, onHead, turned, type Head } from './hair.ts';
import { mix, ramp, Solid, type Paint, type Ramp, type Ring, type Spot3 } from './solid.ts';

/** What he is doing with his right hand. The last ones are for the washroom. */
export type Gesture = 'none' | 'hair' | 'chin' | 'glasses' | 'strap' | 'shirt' | 'brush' | 'sip' | 'pour' | 'scrub' | 'spray';

/** How he stands at one moment. Angles are in radians, and everything else is 0 to 1 unless it says otherwise. */
export interface Stance {
  /** He has left his delivery bag at home. */
  unladen?: boolean;
  /** Which way his body and his head are turned. 0 is towards us, and positive is to our right. */
  yaw: number;
  look: number;
  /** Pixels his face is lowered. */
  nod: number;
  breath: number;
  /** Pixels his shoulders have dropped. */
  slouch: number;
  /** Which way his weight has gone, -1 to 1. */
  sway: number;
  gesture: Gesture;
  raised: number;
  blink: boolean;
  /** Moves the hand of a gesture about, such as a toothbrush to and fro. */
  stray?: Spot3;
  /** Foam round his mouth and lather in his hair, 0 to 1. */
  foam?: number;
  lather?: number;
  /** All his teeth. */
  grin?: boolean;
  /** Walking on the spot, as a phase in turns. */
  stride: number | null;
}

export const STILL: Stance = {
  yaw: 0, look: 0, nod: 0, breath: 0, slouch: 0, sway: 0, gesture: 'none', raised: 0, blink: false, stride: null,
};

/** The large figure of somebody whose body and height may be halfway between two choices. */
export interface Sitter { figure: Figure; measures: Measures; height: number; /** Behind a curtain, with only his shoulders to be seen. */ bare?: boolean }

/** Five of these pixels are three inches. */
export const tallness = (height: number): number => 5 * HEIGHTS[0].px + 5 * height;

export const sitterOf = (figure: Figure): Sitter =>
  ({ figure, measures: MEASURES[figure.build], height: tallness(figure.look.height) });

export const blend = (from: Sitter, to: Sitter, share: number): Sitter =>
  ({ figure: to.figure, measures: between(from.measures, to.measures, share), height: from.height + (to.height - from.height) * share });

/** How each outfit is sewn, on top of its colours. */
interface Cut {
  sleeve: number;
  hem?: number;
  collar?: string;
  hood?: boolean;
  buttons?: boolean;
  pocket?: boolean;
  belt?: boolean;
  /** Nobody carries a delivery bag over this. */
  empty?: boolean;
}
const PLAIN: Cut = { sleeve: 1 };
const CUTS: Partial<Record<OutfitId, Cut>> = {
  casual: { sleeve: 0.36, pocket: true },
  formal: { sleeve: 1, collar: '#ffffff', buttons: true, belt: true },
  kurta: { sleeve: 1, hem: 17, buttons: true },
  hoodie: { sleeve: 1, hood: true },
  linen: { sleeve: 1, collar: '#f7f4ea', hem: 6, buttons: true },
  suit: { sleeve: 1, collar: '#ffffff', hem: 6, buttons: true, empty: true },
  evening: { sleeve: 1, collar: '#e9c46a', hem: 14, buttons: true, empty: true },
  tracksuit: { sleeve: 1, collar: '#f4f1e8' },
};

const cutOf = ({ figure, bare }: Sitter): Cut => bare ? { sleeve: 0, empty: true } : CUTS[figure.outfit] ?? PLAIN;
const clothOf = ({ figure, bare }: Sitter): { shirt: string; pants: string } =>
  bare ? { shirt: SKINS[figure.look.skin], pants: SKINS[figure.look.skin] } : clothesOf(figure);

const SHOE = ramp('#3a2a2c');
const SOLE = ramp('#d8d0c0');
const STRAP = ramp('#e28132');
const STRAP_EDGE = ramp('#7a3a26');

/** Heights of his joints above the ground. */
interface Joints { crown: number; chin: number; shoulder: number; belt: number; crotch: number }

function jointsOf({ height }: Sitter, { slouch, breath }: Stance): Joints {
  const chin = -height + HEAD_HEIGHT + slouch;
  const crotch = -Math.round(height * 0.375);
  return { crown: -height + slouch, chin, shoulder: chin + 5 - breath * 0.7, belt: crotch - 7, crotch };
}

/** Draws him with his feet at (x, y). */
export function paintFigure(p: Pix, x: number, y: number, sitter: Sitter, stance: Stance = STILL): void {
  const solid = new Solid(96, 146, 48, 142);
  const joints = jointsOf(sitter, stance);
  legs(solid, sitter, stance, joints);
  trunk(solid, sitter, stance, joints);
  arms(solid, sitter, stance, joints);
  if (carries(sitter, stance)) satchel(solid, sitter, stance, joints);
  head(solid, sitter, stance, joints);
  solid.onto(p, x - 48, y - 142);
}

const carries = (sitter: Sitter, { unladen }: Stance): boolean => !unladen && !cutOf(sitter).empty;

/** Turns a place on his body the way his body is turned. */
function onBody({ yaw, sway }: Stance, { x, y, z }: Spot3): Spot3 {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return { x: x * c + z * s + sway * 1.6 * Math.min(1, -y / 60), y, z: z * c - x * s };
}

// --- Below the belt ---

function legs(solid: Solid, sitter: Sitter, stance: Stance, { crotch }: Joints): void {
  const { thigh, hip } = sitter.measures;
  const pants = ramp(clothOf(sitter).pants);
  for (const side of [-1, 1]) {
    const phase = stance.stride === null ? 0 : Math.sin(2 * Math.PI * (stance.stride + (side < 0 ? 0 : 0.5)));
    const lift = stance.stride === null ? 0 : 3 * Math.max(0, phase);
    const spread = Math.max(hip - thigh, thigh + 0.3);
    const top = onBody(stance, { x: side * spread, y: crotch + thigh * 0.5, z: -0.5 });
    const knee = onBody(stance, { x: side * (spread + 0.4), y: crotch / 2 - lift, z: 1 + 5 * Math.max(0, phase) });
    const ankle = onBody({ ...stance, sway: 0 }, { x: side * (spread + 0.8), y: -5 - lift, z: 6 * phase });
    solid.limb([top, knee, ankle], [thigh, thigh * 0.78, thigh * 0.62], () => pants);
    shoe(solid, stance, { x: side * (spread + 1.2), y: -2.6 - lift, z: 6 * phase });
  }
}

function shoe(solid: Solid, stance: Stance, { x, y, z }: Spot3): void {
  const turnedOut = { ...stance, sway: 0 };
  for (const [ahead, radius] of [[-1, 3.6], [2, 3.6], [5, 3.1]]) {
    solid.ball(onBody(turnedOut, { x, y, z: z + ahead }), radius, SHOE, 0.72);
    solid.ball(onBody(turnedOut, { x, y: y + 1.6, z: z + ahead }), radius, SOLE, 0.36);
  }
}

// --- Shirt ---

function trunkRings({ measures: m }: Sitter, { breath }: Stance, { shoulder, crotch }: Joints): Ring[] {
  const [chest, belly] = [m.chestOut + breath * 0.8, m.bellyOut + breath * 0.5];
  // The hem has to go round both legs.
  const [front, behind] = [Math.max(belly * 0.72, m.thigh + 2.4), Math.max(m.back, m.thigh + 1.6)];
  const ring = (share: number, a: number, front: number, back = m.back): Ring =>
    ({ y: shoulder + (crotch - shoulder) * share, a, d: (front + back) / 2, z: (front - back) / 2 });
  return [
    ring(-0.09, m.neck + 1, m.neck, m.neck), ring(-0.02, m.shoulder * 0.8, m.chestOut * 0.72), ring(0.08, m.shoulder, m.chestOut * 0.9),
    ring(0.28, m.chest, chest), ring(0.52, m.waist, (chest + belly * 2) / 3), ring(0.74, m.belly, belly),
    ring(0.9, Math.max(m.belly * 0.95, m.hip + 1), Math.max(belly * 0.88, front), behind), ring(1.03, m.hip + 1.2, front, behind),
  ];
}

function trunk(solid: Solid, sitter: Sitter, stance: Stance, joints: Joints): void {
  const { measures: m } = sitter;
  const { hem = 0, belt, hood } = cutOf(sitter);
  const { shirt } = clothOf(sitter);
  const sway = stance.sway * 1.6;
  const rings = trunkRings(sitter, stance, joints).map(ring => ({ ...ring, x: sway * Math.cos(stance.yaw), z: ring.z! + sway * Math.sin(stance.yaw) }));
  if (hem) rings.push({ ...rings[rings.length - 1], y: joints.crotch + hem, a: m.hip + 2.6, d: m.thigh + 3 });
  solid.lathe(rings, stance.yaw, clothPaint(sitter, joints, belt ? joints.crotch - 4 : Infinity, carries(sitter, stance)));
  buttonsAndPockets(solid, sitter, stance, joints);
  if (hood) for (const x of [-5, 0, 5]) solid.ball(onBody(stance, { x, y: joints.shoulder - 2, z: -m.back + 1 }), 5, ramp(mix(shirt, '#1f1a3a', 0.18)));
}

/** The strap of his bag goes from one shoulder to the other hip, across his chest and across his back. */
function clothPaint(sitter: Sitter, { shoulder, belt, crotch }: Joints, trousers: number, strap: boolean): Paint {
  const { figure, measures: m, bare } = sitter;
  const cloth = clothOf(sitter);
  const [shirt, below, gap] = [ramp(cloth.shirt), ramp(cloth.pants), ramp('#f1efe8')];
  const [x1, y1, x2, y2] = [m.neck + 2.4, shoulder - 3, -m.belly - 1, belt - 1];
  const length = Math.hypot(x2 - x1, y2 - y1);
  return (x, y, z) => {
    const off = Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / length;
    if (strap && off < 1.5 && y < y2 + 2) return STRAP;
    if (strap && off < 2.3 && y < y2 + 2) return STRAP_EDGE;
    if (y >= trousers) return y < trousers + 2 ? SHOE : below;
    // A shirt that no longer reaches the belt.
    return figure.tight && !bare && y > crotch - 4 && z > 0 && Math.abs(x) < 4.5 ? gap : shirt;
  };
}

function buttonsAndPockets(solid: Solid, sitter: Sitter, stance: Stance, { shoulder, crotch, belt }: Joints): void {
  const { measures: m } = sitter;
  const { buttons, pocket, hood, collar } = cutOf(sitter);
  const { shirt } = clothOf(sitter);
  const dark = mix(shirt, '#1f1a3a', 0.3);
  const onChest = (x: number, y: number, z: number, w: number, h: number, color: string): void => {
    const at = onBody(stance, { x, y, z });
    if (at.z > 0) solid.mark(at.x - w / 2, at.y, at.z, w, h, color);
  };
  if (buttons) for (let y = shoulder + 5; y < crotch - 5; y += 6) onChest(0, y, y < belt - 10 ? m.chestOut : m.bellyOut, 1, 1, dark);
  if (pocket) onChest(m.chest * 0.48, shoulder + 9, m.chestOut * 0.86, 5, 1, dark);
  if (hood) for (const x of [-3, 3]) onChest(x, shoulder - 1, m.chestOut, 1, 7, '#f1efe8');
  if (collar) for (const x of [-3, 3]) onChest(x, shoulder - 4, m.neck + 1, 3, 3, collar);
}

// --- Arms ---

/** Elbow and hand of his right arm for each gesture, from his shoulder, and measured on his head where it says so. */
const REACH: Record<Exclude<Gesture, 'none'>, { elbow: Spot3; hand: Spot3; head?: boolean }> = {
  hair: { elbow: { x: -13, y: -1, z: 6 }, hand: { x: -9.5, y: 4.5, z: 6.5 }, head: true },
  chin: { elbow: { x: -5, y: 15, z: 10 }, hand: { x: -4.5, y: 25.5, z: 10.5 }, head: true },
  glasses: { elbow: { x: -8, y: 12, z: 12 }, hand: { x: -8, y: 16.5, z: 12 }, head: true },
  strap: { elbow: { x: -7, y: 14, z: 8 }, hand: { x: 17, y: 9, z: 12 } },
  shirt: { elbow: { x: -9, y: 16, z: 2 }, hand: { x: 6, y: 25, z: 13 } },
  brush: { elbow: { x: -13, y: 7, z: 9 }, hand: { x: -12, y: 22.5, z: 13 }, head: true },
  sip: { elbow: { x: -11, y: 8, z: 10 }, hand: { x: -6.5, y: 24, z: 15 }, head: true },
  pour: { elbow: { x: -13, y: -9, z: 6 }, hand: { x: -12, y: -7, z: 6 }, head: true },
  scrub: { elbow: { x: -14, y: -3, z: 6 }, hand: { x: -9, y: 3, z: 7.5 }, head: true },
  spray: { elbow: { x: -14, y: 9, z: 8 }, hand: { x: -16.5, y: 25, z: 9 }, head: true },
};

const NOWHERE: Spot3 = { x: 0, y: 0, z: 0 };
const toward = (a: Spot3, b: Spot3, share: number): Spot3 => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, z: a.z + (b.z - a.z) * share });
const plus = (a: Spot3, b: Spot3): Spot3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });

function arms(solid: Solid, sitter: Sitter, stance: Stance, joints: Joints): void {
  const { figure, measures: m } = sitter;
  const [sleeve, skin] = [ramp(clothOf(sitter).shirt), ramp(SKINS[figure.look.skin])];
  const { sleeve: covered } = cutOf(sitter);
  for (const side of [-1, 1]) {
    const [shoulder, elbow, hand] = armAt(sitter, stance, joints, side);
    solid.limb([shoulder, elbow, hand], [m.upperArm * 0.95, (m.upperArm + m.forearm) / 2, m.forearm * 0.82], along => along < covered ? sleeve : skin);
    const reach = toward(elbow, hand, 1.16);
    solid.ball(reach, Math.max(3.2, m.forearm * 0.95), skin);
    if (side < 0 && stance.raised > 0.5) TOOLS[stance.gesture]?.(solid, reach, onHead(headAt(stance, joints), { x: -1, y: 22 + stance.nod, z: 11 }));
  }
}

const [STEEL, TEAL, BRISTLES, MUG, SCENT, GOLD]: Ramp[] = ['#aeb8be', '#2fa39a', '#f4fbff', '#d2453a', '#ef8fae', '#e0aa48'].map(ramp);

/** What he has in that hand, from where the hand is to where his mouth is. */
const TOOLS: Partial<Record<Gesture, (solid: Solid, hand: Spot3, mouth: Spot3) => void>> = {
  brush: (solid, hand, mouth) => {
    solid.limb([hand, mouth], [1.1, 0.9], along => along > 0.72 ? BRISTLES : TEAL);
    solid.ball({ ...mouth, y: mouth.y - 0.8 }, 1.7, BRISTLES);
  },
  sip: (solid, { x, y, z }, mouth) => solid.limb([{ x: x + 1, y: y + 1, z: z + 2 }, { x: mouth.x - 1, y: mouth.y + 2.4, z: z + 2 }], [3.6, 3.2], () => STEEL),
  pour: (solid, { x, y, z }) => {
    solid.limb([{ x: x - 1, y: y - 3, z: z + 2 }, { x: x + 6, y: y - 1.6, z: z + 2 }], [4.4, 4.8], along => along > 0.9 ? BRISTLES : MUG);
  },
  spray: (solid, { x, y, z }) => {
    solid.crate({ x: x + 1, y: y - 4, z: z + 4 }, [7, 8, 5], 0.2, () => SCENT);
    solid.crate({ x: x + 1, y: y - 9.5, z: z + 4 }, [3, 3, 3], 0.2, () => GOLD);
  },
};
/** Both hands go into his hair. */
const BOTH: readonly Gesture[] = ['scrub'];

function armAt({ measures: m }: Sitter, stance: Stance, joints: Joints, side: number): [Spot3, Spot3, Spot3] {
  const swing = stance.stride === null ? 0 : Math.sin(2 * Math.PI * (stance.stride + (side < 0 ? 0.5 : 0)));
  const out = Math.max(m.belly, m.hip) + m.forearm * 0.7;
  const at = { x: side * (m.shoulder + m.upperArm * 0.25), y: joints.shoulder + 5.6, z: -0.5 };
  const shoulder = onBody(stance, at);
  const elbow = onBody(stance, { x: side * Math.max(out - 0.5, m.shoulder + m.upperArm * 0.6), y: at.y + 17, z: -1.5 + 4 * swing });
  const hand = onBody(stance, { x: side * out, y: at.y + 34, z: 2.5 + 8 * swing });
  if (stance.gesture === 'none' || !stance.raised || (side > 0 && !BOTH.includes(stance.gesture))) return [shoulder, elbow, hand];
  const reach = REACH[stance.gesture];
  const other = ({ x, y, z }: Spot3): Spot3 => ({ x: -side * x, y, z });
  const target = other(plus(reach.hand, stance.stray ?? NOWHERE));
  const goal = reach.head ? onHead(headAt(stance, joints), target) : onBody(stance, plus(at, target));
  return [shoulder, toward(elbow, plus(shoulder, other(reach.elbow)), stance.raised), toward(hand, goal, stance.raised)];
}

function satchel(solid: Solid, { measures: m }: Sitter, stance: Stance, { belt }: Joints): void {
  const [leather, flap, edge, buckle]: Ramp[] = ['#b04a28', '#db6527', '#ff9931', '#fff3a8'].map(ramp);
  const at = onBody(stance, { x: -m.belly - m.forearm - 3.5, y: belt + 7, z: 2 });
  solid.crate(at, [8, 17, 14], stance.yaw + 0.25, (x, y) => y > 1.5 && y < 4.5 && Math.abs(x) < 1.6 ? buckle : y < 0 ? flap : Math.abs(y) < 1 ? edge : leather);
}

// --- Head ---

const SKULL: readonly Ring[] = [
  { y: 0, a: 1, d: 1 }, { y: 1.5, a: 6, d: 6.4 }, { y: 6, a: 9.8, d: 10.6 }, { y: 13, a: 10.4, d: 11 }, { y: 19, a: 9.6, d: 10.2, z: 0.4 },
  { y: 24, a: 7, d: 8, z: 1.4 }, { y: HEAD_HEIGHT, a: 3, d: 4, z: 3 },
];

function headAt(stance: Stance, { crown }: Joints): Head {
  const { x, z } = onBody(stance, { x: 0, y: -100, z: 2 });
  return { x, y: crown, z, yaw: stance.yaw + stance.look, nod: stance.nod, skull: SKULL };
}

function head(solid: Solid, { figure: { look }, measures: { cheek, neck } }: Sitter, stance: Stance, joints: Joints): void {
  const skin = SKINS[look.skin];
  const skull = SKULL.map(ring => ({ ...ring, a: ring.a + (ring.y > 15 ? cheek : 0), d: ring.d + (ring.y > 15 ? cheek * 0.6 : 0) }));
  const at = { ...headAt(stance, joints), skull };
  const under = onBody(stance, { x: 0, y: joints.chin, z: 0 });
  solid.limb([{ ...under, y: joints.chin - 5 }, { ...under, y: joints.shoulder - 1 }], [neck, neck + 0.6], () => ramp(mix(skin, '#1f1a3a', 0.2)));
  turned(solid, at, skull, ramp(skin));
  for (const side of [-1, 1]) solid.ball(onHead(at, { x: side * (10.2 + cheek * 0.4), y: 14 + stance.nod * 0.5, z: -0.6 }), 2.4, ramp(skin), 1.3);
  face(solid, at, look, stance.blink);
  if (stance.grin) teeth(solid, at);
  beard(solid, at, look, skin);
  hair(solid, at, look);
  moustache(solid, at, look);
  glasses(solid, at, look);
  foam(solid, at, stance.foam ?? 0);
  lather(solid, at, stance.lather ?? 0);
}

/** Calls back with the place of a feature and how much of its width can be seen, unless it has turned away. */
function feature(at: Head, x: number, y: number, z: number, paint: (place: Spot3, width: number) => void): void {
  const angle = at.yaw + Math.asin(x / 12);
  if (Math.cos(angle) < 0.12) return;
  const width = Math.min(1, Math.cos(angle) + 0.12);
  const place = onHead(at, { x, y: y + at.nod, z });
  paint({ ...place, x: place.x - 2.4 * (1 - width) * Math.sign(angle) }, width);
}

function face(solid: Solid, at: Head, look: Look, blink: boolean): void {
  const skin = SKINS[look.skin];
  const [shade, lash, brow] = [mix(skin, '#1f1a3a', 0.34), '#1c1420', mix(colorOfHair(look), skin, 0.15)];
  for (const side of [-1, 1]) {
    feature(at, side * 4.7, 14, 9.6, ({ x, y, z }, width) => {
      const wide = Math.max(2, Math.round(4 * width));
      solid.mark(x - wide / 2, y - 4, z, wide + 1, 1, brow);
      if (blink) return void solid.mark(x - wide / 2, y + 1, z, wide, 1, lash);
      solid.mark(x - wide / 2, y - 1, z, wide, 1, lash);
      solid.mark(x - wide / 2, y, z, wide, 2, '#f3ece2');
      solid.mark(x - 1 + Math.sin(at.yaw), y, z, 2, 2, lash);
    });
  }
  feature(at, 0, 15, 11.6, ({ x, y, z }) => {
    const way = at.yaw < 0 ? -1 : 1;
    solid.mark(x + way, y, z, 1, 3, shade).mark(x - 1, y + 3, z, 3, 1, shade);
  });
  feature(at, 0, 22, 9.4, ({ x, y, z }, width) => {
    const [half, lips] = [Math.round(3 * width), mix(skin, '#6d2433', 0.55)];
    solid.mark(x - half + 1, y, z, half * 2 - 1, 1, lips).mark(x - half, y - 1, z, 1, 1, lips).mark(x + half, y - 1, z, 1, 1, lips);
  });
}

function teeth(solid: Solid, at: Head): void {
  feature(at, 0, 22, 10.4, ({ x, y, z }, width) => {
    const half = Math.round(4 * width);
    solid.mark(x - half, y - 1, z, half * 2 + 1, 3, '#6d2433').mark(x - half + 1, y - 1, z, half * 2 - 1, 2, '#ffffff');
  });
}

const SUDS = ramp('#f2f9ff');
/** Each spot is a place on his head, and how large the suds get there. */
const MOUTHFUL: readonly (readonly [number, number, number, number])[] = [[-1.4, 22.6, 10, 2], [1.8, 23, 10, 2.2], [0, 24.6, 9.4, 2.2], [3.8, 22, 9, 1.5], [-3.6, 23, 9, 1.6], [0.6, 26.4, 8.6, 1.6]];
const HEADFUL: readonly (readonly [number, number, number, number])[] = [
  [0, -3, 2, 6], [-5, -1, 4, 5], [5, -1, 4, 5.4], [-8.6, 4, 2, 4.2], [8.8, 3.6, 2, 4.4], [0, -7, 0, 4.4], [3.6, 1.6, 8.4, 3.4], [-3, 1.4, 8.8, 3.2], [-9.8, 9, 0, 3], [10, 9.4, 0, 2.8], [2, -10, 1, 2.8],
];

function suds(solid: Solid, at: Head, spots: typeof HEADFUL, share: number): void {
  for (const [i, [x, y, z, radius]] of spots.entries()) {
    const grown = Math.min(1, share * 4 - i * 0.3) * radius;
    if (grown > 0.6) solid.ball(onHead(at, { x, y, z }), grown, SUDS);
  }
}
const foam = (solid: Solid, at: Head, share: number): void => suds(solid, { ...at, y: at.y + at.nod }, MOUTHFUL, share);
const lather = (solid: Solid, at: Head, share: number): void => suds(solid, at, HEADFUL, share);

function moustache(solid: Solid, at: Head, look: Look): void {
  if (look.face !== 'moustache' && look.face !== 'handlebar') return;
  const color = ramp(colorOfHair(look));
  const grand = look.face === 'handlebar';
  const tufts = grand ? [[1.6, 20, 2], [4.2, 20.2, 1.8], [6.6, 18.6, 1.3], [7.6, 16.8, 0.9]] : [[1.4, 20, 1.6], [3.6, 20.4, 1.2]];
  for (const side of [-1, 1]) {
    for (const [x, y, radius] of tufts) solid.ball(onHead(at, { x: x * side, y: y + at.nod, z: 9.6 - x * 0.28 }), radius, color, 0.85);
  }
}

function glasses(solid: Solid, at: Head, { glasses: kind }: Look): void {
  if (kind === 'none') return;
  const rim = kind === 'round' ? '#c79a55' : '#1c1420';
  const wide = kind === 'round' ? 6 : 7;
  for (const side of [-1, 1]) {
    feature(at, side * 4.7, 14, 10.6, ({ x, y, z }, width) => {
      const w = Math.max(3, Math.round(wide * width));
      const [left, top] = [x - w / 2, y - 2];
      if (kind === 'dark') return void solid.mark(left, top, z, w, 5, rim).mark(left + 1, top + 1, z, 2, 1, '#8b8fb0');
      const corner = Number(kind === 'round');
      solid.mark(left + corner, top, z, w - 2 * corner, 1, rim).mark(left + corner, top + 5, z, w - 2 * corner, 1, rim);
      for (const edge of [left, left + w - 1]) solid.mark(edge, top + corner, z, 1, 6 - 2 * corner, rim);
    });
    const [front, ear] = [onHead(at, { x: side * 9.4, y: 13 + at.nod, z: 6 }), onHead(at, { x: side * 11, y: 13 + at.nod / 2, z: 0 })];
    if (ear.z > at.z - 3) solid.mark(Math.min(front.x, ear.x), front.y, Math.max(front.z, ear.z), Math.abs(ear.x - front.x) + 1, 1, rim);
  }
  feature(at, 0, 14, 11.6, ({ x, y, z }) => solid.mark(x - 1, y - 1, z, 2, 1, rim));
}

/** His head on its neck, with the chin at the foot of the picture, for bodies that are drawn in other ways. */
export function paintHead(solid: Solid, sitter: Sitter, stance: Stance): void {
  head(solid, sitter, stance, { crown: -HEAD_HEIGHT, chin: 0, shoulder: 5, belt: 0, crotch: 0 });
}

/** One picture of him from head to foot, or of his head and shoulders only. */
export function portrait(figure: Figure, stance: Stance = STILL, bust = false, bare = false): { w: number; h: number; draw: (p: Pix) => void } {
  const sitter = { ...sitterOf(figure), bare };
  return bust
    ? { w: 60, h: 60, draw: p => paintFigure(p, 30, 14 + sitter.height, sitter, stance) }
    : { w: 72, h: 130, draw: p => paintFigure(p, 36, 127, sitter, stance) };
}
