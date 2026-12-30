import { BUILDS, type Figure } from '../life/body.ts';
import { HAIR_COLORS, HEIGHTS, SHIRTS, SKINS, type FaceId, type HairId } from '../life/look.ts';
import { MOUNT_WIDTH, type Mount } from './garage/bikes.ts';
import { clothesOf } from './hero.ts';
import { tone } from './people.ts';
import { Model, turntable, type Stance, type Turntable } from './voxel.ts';

/** Everything about the scooter that shows. */
export interface Gear {
  helmet: boolean;
  fullFace?: boolean;
  raincoat?: boolean;
  box?: boolean;
  leds?: boolean;
  horn?: boolean;
  brokenLamp?: boolean;
  brokenMirror?: boolean;
  brokenBelt?: boolean;
  /** From the Furniture app, and only for the old one. */
  paint?: PaintId;
  sticker?: StickerId;
}

/** Body, lit edge and shade. It left the factory teal. */
const PAINTS = {
  red: ['#c4322c', '#f49a82', '#6b2226'],
  taxi: ['#eeb01e', '#fff0a0', '#2c2a2e'],
  cream: ['#e6d3a8', '#fff8e2', '#8a5638'],
  midnight: ['#2c3568', '#8fa2ea', '#191c3a'],
} as const;
const FACTORY = ['#139a99', '#91ede1', '#33605e'] as const;
export type PaintId = keyof typeof PAINTS;

const STICKERS = {
  // Licking backwards from the front mudguard and along both flanks
  flames: (m: Model) => m.pair(2, 2, 7, 9, 1, 1, '#e8481e').pair(3, 2, 6, 8, 1, 1, '#ff8a1e').pair(6, 2, 5, 6, 1, 1, '#ffd23c').pair(8, 2, 4, 4, 1, 1, '#fff3a8')
    .box(20, 3, 5, 1, 5, 2, '#ffd23c').box(20, 4, 7, 1, 3, 2, '#ff8a1e').box(20, 5, 9, 1, 1, 2, '#e8481e'),
  // On the front shield, and one on each side so that nobody feels left out
  eyes: (m: Model) => m.pair(20, 2, 6, 1, 3, 4, '#ffffff').pair(20, 3, 6, 1, 1, 2, '#1d1719').pair(4, 2, 4, 6, 1, 4, '#ffffff').pair(7, 2, 4, 3, 1, 3, '#1d1719').pair(8, 2, 6, 1, 1, 1, '#ffffff'),
} as const;
export type StickerId = keyof typeof STICKERS;

/** Rows of the riding sheet, in order. */
export const RIDE_POSES = ['level', 'spin', 'left', 'hard-left', 'right', 'hard-right', 'dive', 'wheelie', 'foot-down', 'kick-up', 'kick-down'] as const;
export type RidePose = typeof RIDE_POSES[number];
export const RIDER_HEADINGS = 24;

/** What can be made out of him from across the road. */
interface Body {
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  wrap: string;
  cut: HairId;
  face: FaceId;
  glasses: boolean;
  shortSleeves: boolean;
  /** Blocks across his shoulders, always odd, and blocks he is taller than most. */
  wide: number;
  tall: number;
}

/** Blocks across his shoulders and above the usual height, for anything he wears on the road. */
export const girthOf = ({ look, build }: Figure): { wide: number; tall: number } =>
  ({ wide: [5, 7, 7, 9, 9][BUILDS[build].size], tall: HEIGHTS[look.height].px - HEIGHTS[1].px });

function bodyOf(figure: Figure): Body {
  const { look, outfit } = figure;
  return {
    ...clothesOf(figure), skin: SKINS[look.skin], hair: HAIR_COLORS[look.hairColor].color, wrap: SHIRTS[look.shirt].color,
    cut: look.hair, face: look.face, glasses: look.glasses !== 'none', shortSleeves: outfit === 'casual',
    ...girthOf(figure),
  };
}

/** Blocks of hair measured from the back of his neck, where the head is five blocks each way. */
type Tuft = readonly [x: number, y: number, z: number, l: number, w: number, h: number];
const BACK: Tuft = [0, 3, 1, 2, 5, 3];
const CAP: readonly Tuft[] = [[0, 3, 3, 5, 5, 2], BACK];
const HAIRCUTS: Record<HairId, readonly Tuft[]> = {
  crop: [[0, 3, 4, 5, 5, 1], [0, 3, 2, 2, 5, 2]], side: CAP, curls: [...CAP, [-1, 2, 2, 5, 7, 4]], waves: [...CAP, [-1, 3, 1, 5, 5, 5]],
  quiff: [...CAP, [3, 3, 5, 2, 5, 1]], long: [...CAP, [-1, 3, -3, 2, 5, 7]], tied: [...CAP, [-1, 4, 4, 3, 3, 3]],
  receding: [BACK, [0, 3, 4, 2, 5, 1]], bald: [], turban: [[-1, 2, 2, 6, 7, 3], [0, 3, 5, 4, 5, 1]],
};
const BEARDS: Partial<Record<FaceId, readonly Tuft[]>> = {
  moustache: [[4, 4, 1, 1, 3, 1]], handlebar: [[4, 3, 1, 1, 5, 1]], beard: [[3, 3, 0, 2, 5, 1], [4, 4, 1, 1, 3, 1]], full: [[3, 3, -1, 2, 5, 2], [4, 3, 1, 1, 5, 1]],
};

const SHOE = '#2a2020';
const COAT = '#e8b62c';
/** Where the tyres touch the road, from the tail. */
const REAR = 4;
const FRONT = 21;

const stances = ({ rear, front }: Pick<Mount, 'rear' | 'front'>): Partial<Record<RidePose, Stance>> => ({
  left: { lean: -0.16 }, 'hard-left': { lean: -0.34 }, right: { lean: 0.16 }, 'hard-right': { lean: 0.34 },
  dive: { pitch: -0.13, pivot: front }, wheelie: { pitch: 0.24, pivot: rear },
});

function wheels(m: Model, spun: boolean): void {
  for (const x of [REAR, FRONT]) {
    m.wheel(x, 3, 3, null).box(x + (spun ? -1 : 1), 4, 4, 1, 3, 1, '#6d747b').box(x + (spun ? 1 : -1), 4, 2, 1, 3, 1, '#6d747b');
  }
}

/** The same faithful step-through whatever he bolts on to it or paints it. */
function scooter(m: Model, gear: Gear, spun = false): Model {
  const [teal, light, dark] = gear.paint ? PAINTS[gear.paint] : FACTORY;
  wheels(m, spun);
  m.box(1, 2, 4, 11, 7, 6, teal).box(1, 2, 3, 10, 7, 1, dark).round(1, 3, 11, 7).pair(3, 2, 7, 6, 1, 1, '#ffe697').pair(2, 2, 9, 9, 1, 1, light);
  m.box(1, 3, 10, 12, 5, 2, '#2c2422').box(2, 3, 11, 8, 5, 1, '#4b3c37').box(0, 4, 6, 1, 3, 2, '#d2453a').box(0, 4, 4, 1, 3, 1, '#f1f1ec');
  m.box(12, 3, 3, 5, 5, 1, dark).box(17, 2, 3, 2, 7, 9, teal).box(19, 3, 4, 1, 5, 7, light).box(19, 4, 7, 4, 3, 1, teal);
  m.box(17, 0, 12, 2, 11, 1, '#33302f').pair(17, 0, 12, 1, 2, 1, '#6b5a4c').box(18, 4, 12, 2, 3, 2, teal);
  m.box(20, 4, 12, 1, 3, 2, gear.brokenLamp ? '#35242a' : gear.leds ? '#ffffff' : '#f3dd9a').box(6, 9, 3, 5, 1, 2, '#77797d');
  if (!gear.brokenMirror) m.box(17, 10, 13, 1, 1, 2, '#343033').box(17, 9, 15, 1, 2, 2, '#c6f6fa');
  if (gear.brokenBelt) m.box(6, 9, 1, 1, 1, 3, '#261918').box(7, 9, 0, 4, 1, 1, '#261918');
  if (gear.horn) m.box(19, 1, 13, 3, 2, 2, '#f2bd37').box(18, 1, 13, 1, 2, 2, '#1d1719');
  if (gear.box) m.box(0, 1, 12, 5, 9, 9, '#d8562e').box(0, 1, 20, 5, 9, 1, '#f0957a').box(0, 3, 15, 1, 5, 3, '#fff1cf').pair(1, 1, 15, 3, 1, 3, '#fff1cf');
  if (gear.sticker) STICKERS[gear.sticker](m);
  return m;
}

function tufts(m: Model, x: number, z: number, parts: readonly Tuft[], color: string): void {
  for (const [dx, y, dz, l, w, h] of parts) m.box(x + dx, y, z + dz, l, w, h, color);
}

function head(m: Model, x: number, z: number, { skin, hair, wrap, cut, face, glasses }: Body): void {
  m.box(x, 3, z, 5, 5, 5, skin);
  if (face === 'stubble') m.box(x + 3, 3, z, 2, 5, 1, tone(skin, 0.78));
  tufts(m, x, z, BEARDS[face] ?? [], hair);
  tufts(m, x, z, HAIRCUTS[cut], cut === 'turban' ? wrap : hair);
  if (cut === 'turban') m.box(x + 4, 4, z + 4, 1, 3, 1, tone(wrap, 1.45));
  m.pair(x + 4, glasses ? 3 : 4, z + 2, 1, glasses ? 2 : 1, 1, '#1d1719');
}

function helmet(m: Model, x: number, z: number, fullFace: boolean, { skin, hair, cut, face }: Body): void {
  const [shell, stripe] = fullFace ? ['#2b3145', '#f2bd37'] : ['#c8452e', '#f0957a'];
  if (cut === 'long') m.box(x - 1, 3, z - 3, 2, 5, 3, hair);
  m.box(x - 1, 2, z, 7, 7, 4, shell).round(x - 1, z, 7, 4).box(x - 1, 3, z + 4, 6, 5, 1, shell).box(x, 5, z + 4, 4, 1, 1, stripe);
  m.box(x + 4, 3, z + 1, 2, 5, 2, '#26303a').pair(x + 3, 2, z + 1, 2, 1, 2, '#26303a').box(x + 5, 6, z + 2, 1, 1, 1, '#7f97a8').pair(x + 3, 2, z + 2, 1, 1, 1, '#7f97a8');
  if (!fullFace) m.box(x + 4, 4, z, 2, 3, 1, face === 'beard' || face === 'full' ? hair : skin);
}

function torso(m: Model, x: number, z: number, { shirt, skin, wide, tall }: Body, bag: boolean): void {
  const height = 7 + tall;
  m.box(x, (m.w - wide) / 2, z, 5, wide, height, shirt).box(x + 1, 3, z + height, 4, 5, 1, skin);
  if (wide > 7) m.box(x + 5, 3, z, 1, 5, 4, shirt);
  if (bag) m.box(x - 3, 3, z + 1, 3, 5, 6, '#db6527').box(x - 3, 3, z + 6, 3, 5, 1, '#ffb43d').box(x - 3, 5, z + 2, 1, 1, 2, '#fff3a8').box(x + 4, 4, z + 2, 1, 1, 5, '#9a4027');
}

/** From the shoulders to the handlebar. */
function arms(m: Model, rise: number, { shirt, skin, shortSleeves, wide }: Body): void {
  const y = wide > 7 ? 0 : 1;
  m.pair(10, y, 16 + rise, 4, 2, 2, shirt).pair(13, y, 15, 3, 2, 2, shortSleeves ? skin : shirt).pair(16, 0, 13, 2, 2, 2, skin);
}

/** Thighs along the tank and feet on the pegs, or one of them on the road. */
function astride(m: Model, pose: RidePose, { pants }: Body): void {
  m.pair(8, 1, 10, 7, 2, 3, pants).pair(13, 1, 5, 2, 2, 6, pants).pair(12, 1, 4, 4, 2, 1, SHOE);
  if (pose === 'foot-down') m.box(8, 8, 4, 8, 3, 7, null).box(8, 9, 1, 3, 2, 11, pants).box(8, 9, 0, 4, 2, 1, SHOE);
}

function legs(m: Model, pose: RidePose, { pants }: Body): void {
  const kicking = pose.startsWith('kick');
  // The left leg rests on the footboard; the right one works for a living.
  m.box(7, 2, 11, 7, 3, 3, pants).box(12, 2, 5, 3, 3, 7, pants).box(12, 2, 4, 4, 3, 1, SHOE);
  if (kicking) {
    const foot = pose === 'kick-up' ? 6 : 1;
    m.box(5, 8, foot + 1, 3, 3, 13 - foot, pants).box(5, 8, foot, 4, 3, 1, SHOE);
  } else if (pose === 'foot-down') m.box(8, 7, 9, 3, 4, 4, pants).box(9, 9, 1, 3, 2, 9, pants).box(9, 9, 0, 4, 2, 1, SHOE);
  else m.box(7, 6, 11, 7, 3, 3, pants).box(12, 6, 5, 3, 3, 7, pants).box(12, 6, 4, 4, 3, 1, SHOE);
}

/** Yellow from the neck to the knees, and flapping behind. */
function raincoat(m: Model, z: number): void {
  m.box(5, 1, 13, 9, 9, 2, COAT).pair(9, 1, 11, 5, 1, 2, '#b98a1c').box(4, 2, z - 1, 2, 7, 6, '#b98a1c').box(6, 2, z + 6, 5, 7, 1, '#ffe07a');
}

/** Copies every block of one model into another. */
function put(into: Model, from: Model, dx: number, dz: number): Model {
  for (let x = 0; x < from.l; x++) for (let y = 0; y < from.w; y++) for (let z = 0; z < from.h; z++) {
    const color = from.at(x, y, z);
    if (color) into.box(x + dx, y, z + dz, 1, 1, 1, from.shade(color, 1));
  }
  return into;
}

function sitting(m: Model, figure: Body, gear: Gear, pose: RidePose, straddling: boolean): Model {
  const body = gear.raincoat ? { ...figure, shirt: COAT, shortSleeves: false } : figure;
  const rise = pose === 'kick-up' ? 3 : pose === 'kick-down' ? -1 : 0;
  if (straddling) astride(m, pose, body);
  else legs(m, pose, body);
  torso(m, 6, 13 + rise, body, !gear.box && !gear.raincoat);
  if (gear.raincoat) raincoat(m, 13 + rise);
  arms(m, rise, body);
  const neck = 21 + rise + body.tall;
  if (gear.helmet && body.cut !== 'turban') helmet(m, 7, neck, !!gear.fullFace, body);
  else head(m, 7, neck, body);
  return m;
}

const riding = (figure: Body, gear: Gear, pose: RidePose): Model => sitting(scooter(new Model(26, 11, 31), gear, pose === 'spin'), figure, gear, pose, false);

/** Something bought, in its colour, with room around the wheels for whoever sits on it. */
function machine({ l, build }: Mount, paint: string, spun: boolean, tall = 24): Model {
  return build(new Model(l, MOUNT_WIDTH, tall), paint, spun);
}

function mounted(mount: Mount, paint: string, figure: Body, gear: Gear, pose: RidePose): Model {
  const rider = sitting(new Model(26, MOUNT_WIDTH, 31), figure, gear, pose, mount.astride);
  return put(machine(mount, paint, pose === 'spin', 32 + mount.seat[1]), rider, ...mount.seat);
}

/** Aman on anything with two wheels that he has bought. Nothing newer than the old scooter has a kick starter. */
export function mountedSheet(mount: Mount, paint: string, figure: Figure, gear: Gear): Turntable {
  const body = bodyOf(figure);
  const stance = stances(mount);
  return turntable(RIDE_POSES.map(pose => ({ model: mounted(mount, paint, body, gear, pose.startsWith('kick') ? 'foot-down' : pose), stance: stance[pose] })), RIDER_HEADINGS);
}

/** On its stand, and on its side. */
export function standingSheet(mount: Mount, paint: string): Turntable {
  const up = machine(mount, paint, false);
  return turntable([{ model: up, stance: { lean: -0.1 } }, { model: onItsSide(up) }], RIDER_HEADINGS);
}

export function ridingSheet(figure: Figure, gear: Gear): Turntable {
  const body = bodyOf(figure);
  const stance = stances({ rear: REAR, front: FRONT });
  return turntable(RIDE_POSES.map(pose => ({ model: riding(body, gear, pose), stance: stance[pose] })), RIDER_HEADINGS);
}

/** Lying on its right side: what was up is now across. */
function onItsSide(up: Model): Model {
  const down = new Model(up.l, up.h, up.w);
  for (let x = 0; x < up.l; x++) for (let y = 0; y < up.w; y++) for (let z = 0; z < up.h; z++) {
    const color = up.at(x, y, z);
    if (color) down.box(x, z, up.w - 1 - y, 1, 1, 1, up.shade(color, 1));
  }
  return down;
}

const fallen = (gear: Gear): Model => onItsSide(scooter(new Model(26, 11, 22), gear));

export function parkedSheet(gear: Gear): Turntable {
  return turntable([{ model: scooter(new Model(26, 11, 22), gear), stance: { lean: -0.1 } }, { model: fallen(gear) }], RIDER_HEADINGS);
}

/** Aman behind a dead scooter, leaning into it. */
function pushing(body: Body, bike: Model, step: number): Model {
  const m = put(new Model(bike.l + 12, 11, 26), bike, 12, 0);
  for (const [y, stride] of [[2, step], [6, -step]]) {
    for (let z = 1; z < 11; z++) m.box(5 + Math.round((stride * (10 - z)) / 2.4), y, z, 3, 3, 1, body.pants);
    m.box(5 + stride * 4, y, 0, 4, 3, 1, SHOE);
  }
  const height = 7 + body.tall;
  for (let z = 0; z < height; z++) m.box(4 + Math.floor(z / 2), (m.w - body.wide) / 2, 11 + z, 5, body.wide, 1, body.shirt);
  m.box(2, 3, 12, 3, 5, 6, '#db6527').pair(9, 1, 14, 5, 2, 2, body.shortSleeves ? body.skin : body.shirt).pair(14, 1, 13, 2, 2, 2, body.skin);
  m.box(8, 3, 11 + height, 4, 5, 1, body.skin);
  head(m, 8, 12 + height, body);
  return m;
}

export function pushingSheet(figure: Figure, gear: Gear): Turntable {
  const body = bodyOf(figure);
  return turntable([1, -1].map(step => ({ model: pushing(body, scooter(new Model(26, 11, 22), gear, step > 0), step) })), RIDER_HEADINGS);
}

export function shovedSheet(mount: Mount, paint: string, figure: Figure): Turntable {
  const body = bodyOf(figure);
  return turntable([1, -1].map(step => ({ model: pushing(body, machine(mount, paint, step > 0), step) })), RIDER_HEADINGS);
}
