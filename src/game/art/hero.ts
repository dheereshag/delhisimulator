import { OUTFITS } from '../config.ts';
import type { BuildId, Figure } from '../life/body.ts';
import { colorOfHair, HEIGHTS, SHIRTS, SKINS, type FaceId, type HairId } from '../life/look.ts';
import type { OutfitId } from '../types.ts';
import { deep, EYE_WHITE, tone } from './people.ts';
import type { Pix, Sprite } from './pix.ts';

/**
 * The hero on the street, drawn from his figure. Frames are numbered like those in people.ts: three each for down,
 * up, left and right, two seated from behind, two getting up. The frame is larger than other people's because he
 * can be tall, broad or have a turban on, but his feet stand at the same distance from its bottom edge.
 */
export const HERO = { w: 20, h: 30, frames: 16 } as const;
/** Left and top of the 10 by 8 box at his feet that bumps into things. */
export const HERO_BODY = [5, 21] as const;
/** Columns left of the middle are below this. */
const MIDDLE = 10;
const FEET = 27;
/** Rows of the trunk, from the shoulders to the belt. */
const TRUNK = 7;

interface Shape {
  /** Width of the trunk by row. Always even, so that he stands straight. */
  front: readonly number[];
  /** From the side: how far each row reaches ahead of the middle, and how far all of them reach behind it. */
  ahead: readonly number[];
  behind: number;
  arm: number;
  leg: number;
  /** Air between the legs. */
  gap?: number;
  /** Extra width of the neck and of the cheeks. */
  neck?: number;
  cheeks?: number;
}

const SHAPES: Record<BuildId, Shape> = {
  lean: { front: [6, 6, 6, 6, 6, 6, 6], ahead: [2, 2, 2, 2, 2, 2, 2], behind: 2, arm: 1, leg: 2, gap: 1 },
  regular: { front: [8, 8, 8, 8, 8, 8, 8], ahead: [3, 3, 3, 3, 3, 3, 3], behind: 2, arm: 1, leg: 3 },
  fit: { front: [8, 8, 8, 8, 6, 6, 6], ahead: [3, 4, 4, 3, 3, 3, 3], behind: 2, arm: 2, leg: 3 },
  athletic: { front: [10, 10, 10, 8, 8, 6, 6], ahead: [3, 4, 4, 3, 3, 2, 2], behind: 3, arm: 2, leg: 3, neck: 1 },
  soft: { front: [8, 8, 8, 10, 10, 10, 10], ahead: [3, 3, 3, 4, 5, 5, 4], behind: 3, arm: 1, leg: 4 },
  sturdy: { front: [10, 10, 10, 10, 10, 10, 10], ahead: [3, 4, 4, 4, 4, 4, 4], behind: 3, arm: 2, leg: 4, neck: 1 },
  powerful: { front: [12, 12, 12, 10, 10, 10, 10], ahead: [4, 5, 5, 5, 4, 4, 4], behind: 3, arm: 2, leg: 4, gap: 1, neck: 1 },
  big: { front: [8, 10, 10, 12, 12, 12, 12], ahead: [3, 4, 5, 6, 6, 6, 5], behind: 4, arm: 2, leg: 5, neck: 1, cheeks: 1 },
};

/** How an outfit is sewn. Colours come from OUTFITS. */
interface Cut {
  short?: boolean;
  /** Rows of cloth below the belt. */
  hem?: number;
  collar?: string;
  /** What only shows from the front, given the top row of the trunk. */
  front?: (p: Pix, top: number, dark: string, light: string) => void;
  /** Lies around the neck, from every side. */
  hood?: boolean;
  belt?: boolean;
  /** Nobody carries a delivery bag over this. */
  empty?: boolean;
}

const buttons = (p: Pix, top: number, dark: string): void => {
  p.rect(MIDDLE - 1, top + 1, 1, TRUNK - 1, dark, 0.55);
};

/** A shirt, a tie and somebody's good opinion of both. */
const lapels = (shirt: string, tie: string): Cut['front'] => (p, top, dark, light) => {
  p.rect(MIDDLE - 2, top, 3, 2, shirt);
  p.rect(MIDDLE - 1, top + 2, 1, 2, shirt);
  p.rect(MIDDLE - 1, top, 1, 3, tie);
  p.dot(MIDDLE - 3, top + 1, light);
  p.dot(MIDDLE + 1, top + 1, light);
  p.rect(MIDDLE - 1, top + 4, 1, TRUNK - 4, dark, 0.7);
};

const CUTS: Partial<Record<OutfitId, Cut>> = {
  casual: { short: true, front: (p, top, _dark, light) => p.rect(MIDDLE - 3, top + 2, 1, 3, light) },
  formal: { collar: '#ffffff', belt: true, front: buttons },
  kurta: { hem: 4, front: (p, top, dark) => { p.rect(MIDDLE - 1, top + 1, 1, 3, dark); p.dot(MIDDLE - 1, top + 2, '#fff1cf'); } },
  hoodie: {
    hood: true,
    front: (p, top, dark, light) => {
      p.rect(MIDDLE - 2, top + 5, 4, 1, dark);
      for (const x of [MIDDLE - 2, MIDDLE + 1]) p.rect(x, top + 1, 1, 2, light);
    },
  },
  linen: { hem: 1, front: lapels('#f7f4ea', '#c98a5a') },
  suit: { empty: true, hem: 1, front: lapels('#ffffff', '#b03a4a') },
  evening: { empty: true, hem: 3, collar: '#e9c46a', front: (p, top, dark) => { for (let y = 1; y < TRUNK; y += 2) p.dot(MIDDLE - 1, top + y, y % 4 === 1 ? '#e9c46a' : dark); } },
  tracksuit: { collar: '#f4f1e8', front: (p, top) => { p.rect(MIDDLE - 1, top, 1, 4, '#f4f1e8'); p.dot(MIDDLE + 1, top + 2, '#e9c46a'); } },
};

const SHOE = '#2a2020';
const INK = '#1d1719';

/** Everything the parts below need to know about him in one frame. */
interface Stance {
  figure: Figure;
  shape: Shape;
  cut: Cut;
  colors: { shirt: string; pants: string; skin: string; hair: string };
  dir: number;
  swing: number;
  seated: boolean;
  /** Rows of the crown of his head, his shoulders and his belt. */
  crown: number;
  top: number;
  waist: number;
}

export function clothesOf({ look, outfit }: Figure): { shirt: string; pants: string } {
  const { shirt, pants } = OUTFITS[outfit];
  return { shirt: outfit === 'casual' ? SHIRTS[look.shirt].color : shirt, pants };
}

function stanceOf(figure: Figure, frame: number): Stance {
  const { look, build, outfit } = figure;
  const seated = frame >= 12;
  const step = seated ? 0 : frame % 3;
  const lift = HEIGHTS[look.height].px - HEIGHTS[1].px;
  const crown = 6 - lift + Number(step === 0);
  return {
    figure, seated, crown, shape: SHAPES[build], cut: CUTS[outfit] ?? {},
    colors: { ...clothesOf(figure), skin: SKINS[look.skin], hair: colorOfHair(look) },
    dir: seated ? 1 : Math.floor(frame / 3), swing: step === 1 ? 1 : step === 2 ? -1 : 0,
    top: crown + 7, waist: FEET - 7 - lift,
  };
}

/** Rows of his crown, his shoulders and his belt, for whatever he puts on over himself. */
export function rowsOf(figure: Figure, frame: number): Pick<Stance, 'crown' | 'top' | 'waist'> {
  return stanceOf(figure, frame);
}

// --- From the front and from behind ---

function legs(p: Pix, { shape: { leg, gap = 0 }, colors: { pants }, waist, swing }: Stance): void {
  const length = FEET - waist;
  for (const [x, color, up] of [[MIDDLE - gap - leg, pants, swing > 0], [MIDDLE + gap, tone(pants, 0.8), swing < 0]] as const) {
    p.rect(x, waist, leg, length + 1 - Number(up), color);
    p.rect(x, FEET - Number(up), leg, 1, SHOE);
  }
  p.rect(MIDDLE - gap - leg, waist + 2, 1, length - 4, tone(pants, 1.25));
}

/** Half the width of the trunk where an arm hangs beside it: arms go round a belly but not into a waist. */
const beside = (front: readonly number[], row: number): number => Math.max(...front.slice(0, row + 1)) / 2;

function arms(p: Pix, { shape: { front, arm }, cut, colors: { shirt, skin }, top, waist, swing, seated }: Stance, hanging: readonly number[] = [-1, 1]): void {
  const rows = waist - top + Number(!seated);
  const sleeve = cut.short ? 3 : rows - 1;
  for (const [side, up] of [[-1, swing < 0], [1, swing > 0]] as const) {
    if (!hanging.includes(side)) continue;
    const [cloth, bare] = side < 0 ? [shirt, skin] : [tone(shirt, 0.8), tone(skin, 0.8)];
    for (let row = 0; row < rows - Number(up); row++) {
      const out = beside(front, Math.min(row, TRUNK - 1));
      p.rect(side < 0 ? MIDDLE - out - arm : MIDDLE + out, top + 1 + row, arm, 1, row < sleeve - Number(up) ? cloth : bare);
    }
  }
}

function trunk(p: Pix, { figure, shape: { front }, cut, colors: { shirt, skin }, dir, top, waist, seated }: Stance): void {
  const [light, dark] = [tone(shirt, 1.16), tone(shirt, 0.8)];
  const rows = waist - top + 1 + (seated ? 1 : 0);
  for (let row = 0; row < rows + (seated ? 0 : cut.hem ?? 0); row++) {
    const width = front[Math.min(TRUNK - 1, Math.max(0, row + TRUNK - rows))];
    p.rect(MIDDLE - width / 2, top + row, width, 1, row ? shirt : light);
    if (row) p.rect(MIDDLE + width / 2 - 2, top + row, 2, 1, dark);
  }
  belly(p, front, top, rows, light, dark);
  if (cut.belt && !seated) p.rect(MIDDLE - front[TRUNK - 1] / 2, waist, front[TRUNK - 1], 1, '#392a2a');
  if (figure.tight && !seated && !cut.hem) p.rect(MIDDLE - 2, waist, 4, 1, '#f1efe8');
  if (dir === 0) {
    cut.front?.(p, top, dark, light);
    p.rect(MIDDLE - 1, top, 2, 1, tone(skin, 0.78));
    if (cut.collar) for (const x of [MIDDLE - 2, MIDDLE + 1]) p.rect(x, top, 1, 2, cut.collar);
  }
}

/** Light on what leans towards us, and a shadow under it. Works for a chest as well as for a belly. */
function belly(p: Pix, front: readonly number[], top: number, rows: number, light: string, dark: string): void {
  const widest = Math.max(...front);
  if (widest === front[0] && widest === front[TRUNK - 1]) return;
  const row = front.lastIndexOf(widest) + rows - TRUNK;
  const high = front.indexOf(widest) + rows - TRUNK;
  p.rect(MIDDLE - widest / 2 + 1, top + Math.max(1, high), widest / 2 - 1, 1, light);
  p.rect(MIDDLE - widest / 2 + 1, top + row + Number(widest === front[0]), widest - 2, 1, dark);
}

// --- From the side ---

/** Puts a run of pixels ahead of or behind the middle, whichever way he faces. */
function facing(p: Pix, dir: number, from: number, width: number, y: number, h: number, color: string): void {
  p.rect(dir === 2 ? MIDDLE - from - width : MIDDLE + from, y, width, h, color);
}

function strideLegs(p: Pix, { shape: { leg }, colors: { pants }, waist, swing, dir }: Stance): void {
  const width = Math.max(3, leg);
  const lift = Math.abs(swing);
  for (const [way, color, shoe] of [[-1, tone(pants, 0.8), '#1d1719'], [1, pants, SHOE]] as const) {
    const from = way * swing * 2 - Math.ceil(width / 2);
    facing(p, dir, from, width, waist, FEET - waist - Number(lift && way * swing < 0), color);
    facing(p, dir, from, width + 1, FEET - Number(lift && way * swing < 0), 1, shoe);
  }
}

function side(p: Pix, stance: Stance): void {
  const { shape: { ahead, behind }, cut, colors: { shirt }, dir, top, waist } = stance;
  const [light, dark] = [tone(shirt, 1.16), tone(shirt, 0.8)];
  const rows = waist - top + 1;
  for (let row = 0; row < rows + (cut.hem ?? 0); row++) {
    const reach = ahead[Math.min(TRUNK - 1, Math.max(0, row + TRUNK - rows))];
    facing(p, dir, -behind, behind + reach, top + row, 1, row ? shirt : light);
    facing(p, dir, -behind, 1, top + row, 1, dark);
    if (reach > ahead[0] && row) facing(p, dir, reach - 2, 1, top + row, 1, light);
  }
  if (cut.belt) facing(p, dir, -behind, behind + ahead[TRUNK - 1], waist, 1, '#392a2a');
  sideArm(p, stance, rows);
}

function sideArm(p: Pix, { shape: { arm }, cut, colors: { shirt, skin }, dir, top, swing }: Stance, rows: number): void {
  const width = Math.max(2, arm);
  const sleeve = cut.short ? 3 : rows - 2;
  for (let row = 0; row < rows - 1; row++) {
    const reach = Math.round(-swing * 2 * row / (rows - 2)) - 1;
    facing(p, dir, reach, width, top + 1 + row, 1, row < sleeve ? tone(shirt, 0.8) : skin);
  }
}

// --- Head ---

/**
 * Hair from the front, from behind and from his left, ten columns wide with the face in the middle six.
 * h hair, l light, d dark. The first row stands `rise` rows above the crown.
 */
interface Cap { rise: number; front: readonly string[]; back: readonly string[]; side: readonly string[] }

const CAPS: Partial<Record<HairId, Cap>> = {
  crop: {
    rise: 0,
    front: ['..hlllhh..', '..hhhhhh..', '..d....d..'],
    back: ['..hlllhh..', '..hhhhhh..', '..hhhhhh..', '..dhhhhd..'],
    side: ['..hllhhh..', '..hhhhhh..', '.....hhh..', '......dd..'],
  },
  side: {
    rise: 1,
    front: ['...llhhh..', '..hlhhhhh.', '.hhhhhhhh.', '.hhh....h.'],
    back: ['...hllhh..', '..hhlhhhh.', '.hhhhhhhh.', '.hhhhhhhh.', '..hhhhhh..', '...dddd...'],
    side: ['..llhhh...', '.hlhhhhh..', '.hhhhhhhh.', '....hhhhh.', '.....hhh..'],
  },
  curls: {
    rise: 2,
    front: ['..hl.hh.h.', '.hhhlhhlh.', 'hlhhhhhhhh', 'hhhlhhlhhd', '.h.h..h.h.', '.h......d.'],
    back: ['..hl.hh.h.', '.hhhlhhlh.', 'hlhhhhhhhh', 'hhhlhhlhhd', '.hlhhhhhd.', '.hhhlhhd..', '..dhhdd...'],
    side: ['..hl.hh...', '.hhhlhhlh.', '.hlhhhhhhh', '.h.hhlhhhd', '....hhhhd.', '.....hhd..'],
  },
  waves: {
    rise: 1,
    front: ['...llhhh..', '.hlhhhhhh.', '.hhhllhhhh', '.hhh..hhh.', '.hh....hd.', '.h......d.'],
    back: ['...llhhh..', '.hlhhhhhh.', '.hhhllhhh.', '.hhhhhhhh.', '.hlhhllhh.', '.hhhhhhhd.', '..dhhhdd..'],
    side: ['...llhh...', '.hllhhhhh.', '.hhhllhhh.', '..h.hhhhh.', '....hlhhh.', '.....hhhd.', '......dd..'],
  },
  quiff: {
    rise: 3,
    front: ['....lllh..', '...hllhhh.', '..hhhhhhh.', '..hhhhhhh.', '..hhhhhh..', '..d....d..'],
    back: ['....hhhh..', '...hhhhhh.', '..hhllhhh.', '..hhhhhhh.', '..hhhhhh..', '..hhhhhh..', '..dddddd..'],
    side: ['..lll.....', '.hllhhh...', '.hhhhhhh..', '..hhhhhh..', '...hhhhh..', '.....ddd..'],
  },
  long: {
    rise: 1,
    front: ['...llhhh..', '..hlhhhhh.', '.hhhhhhhh.', '.hhh..hhh.', '.hh....hd.', '.h......d.', '.hh....hd.', '.hh....hd.', '.hh....hd.', '..h....d..'],
    back: ['...llhhh..', '..hlhhhhh.', '.hhhhhhhh.', '.hhlhhhhh.', '.hhlhhhhd.', '.hhlhhhhd.', '.hhlhhhhd.', '.hhhhhhhd.', '..hhhhhd..', '...dddd...'],
    side: ['...llhh...', '.hllhhhhh.', '.hhhhhhhh.', '...hhhhhh.', '....hlhhh.', '....hlhhd.', '....hlhhd.', '....hhhhd.', '.....hhhd.', '......dd..'],
  },
  tied: {
    rise: 3,
    front: ['....hl....', '...hlhh...', '....dd....', '..hlhhlh..', '..hhhhhh..', '..d....d..'],
    back: ['....hl....', '...hlhh...', '....dd....', '..hlhhlh..', '..hhhhhh..', '..hlhhlh..', '..dhhhhd..'],
    side: ['......hl..', '.....hlhh.', '......dd..', '..hllhhh..', '..hhhhhh..', '.....hhh..', '......dd..'],
  },
  receding: {
    rise: 0,
    front: ['....hh....', '..h....h..', '.hh....hd.'],
    back: ['...hhhh...', '..hhhhhh..', '.hhhhhhhd.', '..hhhhhh..', '...dddd...'],
    side: ['....hhh...', '.....hhhh.', '....hhhhh.', '.....hhd..'],
  },
  turban: {
    rise: 3,
    front: ['...hhhh...', '..hllhhh..', '.hllhhdhh.', '.hhhddhhh.', '.hddhhddd.', '..d....d..'],
    back: ['...hhhh...', '..hllhhh..', '.hllhhhhh.', '.hhhhhddd.', '.hhdddhhh.', '.dhhhhhhd.', '..dddddd..'],
    side: ['...hhhh...', '..hllhhh..', '.hllhhhhh.', '.hhhddhhhh', '.ddhhhhhhd', '....dddhh.'],
  },
};

function hair(p: Pix, { figure: { look }, colors, dir, crown }: Stance): void {
  const cap = CAPS[look.hair];
  if (!cap) return void p.rect(MIDDLE - 2, crown, 2, 1, tone(colors.skin, 1.25));
  const color = look.hair === 'turban' ? SHIRTS[look.shirt].color : colors.hair;
  const inks: Record<string, string> = { h: color, l: tone(color, 1.45), d: tone(color, 0.72) };
  const rows = dir === 0 ? cap.front : dir === 1 ? cap.back : cap.side;
  rows.forEach((row, j) => [...row].forEach((ink, i) => {
    if (ink !== '.') p.dot(dir === 3 ? MIDDLE + 4 - i : MIDDLE - 5 + i, crown - cap.rise + j, inks[ink]);
  }));
}

/** Rows below the crown and columns from the middle, for the front and for a side that faces left. */
const BEARDS: Partial<Record<FaceId, { front: readonly string[]; side: readonly string[]; soft?: boolean }>> = {
  stubble: { front: ['', 'b....b', 'bbmmbb'], side: ['', '...b', 'bbbb'], soft: true },
  moustache: { front: ['', '', '.bbbb.'], side: ['', '', 'bb..'] },
  handlebar: { front: ['', 'b....b', 'bbbbbb'], side: ['', '..b.', 'bbb.'] },
  beard: { front: ['b....b', 'b....b', 'bbmmbb', '.bbbb.'], side: ['...b', '...b', 'mbbb', 'bbb.'] },
  full: { front: ['b....b', 'bbbbbb', 'bbmmbb', 'bbbbbb', '.bbbb.'], side: ['...b', 'bbbb', 'mbbb', 'bbbb', 'bbb.'] },
};

function beard(p: Pix, { figure: { look }, colors, dir, crown }: Stance): void {
  const art = BEARDS[look.face];
  if (!art || dir === 1) return;
  const inks: Record<string, string> = { b: tone(colors.hair, 1.1), m: tone(colors.skin, 0.62) };
  (dir ? art.side : art.front).forEach((row, j) => [...row].forEach((ink, i) => {
    if (ink === '.') return;
    p.dot(dir === 3 ? MIDDLE + 2 - i : MIDDLE - 3 + i, crown + 3 + j, inks[ink], art.soft && ink === 'b' ? 0.45 : 1);
  }));
}

function eyes(p: Pix, { figure: { look }, colors: { skin }, dir, crown }: Stance): void {
  const y = crown + 3;
  for (const [x, out] of dir === 0 ? [[MIDDLE - 2, -1], [MIDDLE + 1, 1]] : [[dir === 2 ? MIDDLE - 2 : MIDDLE + 1, dir === 2 ? 1 : -1]]) {
    if (deep(skin)) p.dot(x + out, y, EYE_WHITE);
    p.dot(x, y, INK);
  }
  if (look.glasses === 'none') return;
  const [from, width] = dir === 0 ? [MIDDLE - 3, 6] : [dir === 2 ? MIDDLE - 3 : MIDDLE, 3];
  if (look.glasses === 'dark') p.rect(from, y, width, 1, INK);
  else p.rect(from, y - Number(look.glasses === 'square'), width, 1, INK);
  if (look.glasses === 'round') for (const x of dir === 0 ? [MIDDLE - 2, MIDDLE + 1] : [dir === 2 ? MIDDLE - 2 : MIDDLE + 1]) p.dot(x, y, '#cfe3ea');
}

function head(p: Pix, stance: Stance): void {
  const { shape: { neck = 0, cheeks = 0 }, cut, colors: { skin, shirt }, dir, crown } = stance;
  const dark = tone(skin, 0.78);
  p.rect(MIDDLE - 2 - neck, crown + 6, 4 + 2 * neck, 1, dark);
  p.rect(MIDDLE - 2, crown, 4, 1, skin);
  p.rect(MIDDLE - 3, crown + 1, 6, 5, skin);
  if (cheeks) p.rect(MIDDLE - 3 - (dir === 3 ? 0 : 1), crown + 4, dir < 2 ? 8 : 7, 2, skin);
  p.rect(MIDDLE + 2, crown + 2, 1, 4, dark);
  if (dir === 0) {
    p.rect(MIDDLE - 3, crown + 2, 2, 1, tone(skin, 1.14));
    p.dot(MIDDLE, crown + 4, dark);
  }
  if (cut.hood) p.rect(MIDDLE - 3, crown + 6, 6, 1, tone(shirt, 0.65));
  if (dir !== 1) eyes(p, stance);
  beard(p, stance);
  hair(p, stance);
}

// --- What he carries ---

function satchel(p: Pix, x: number, y: number, w: number): void {
  p.box(x, y, w, 6, '#9a4027', '#ffb43d', '#48212b');
  p.rect(x, y + 1, w - 1, 2, '#db6527');
  p.dot(x + 1, y + 3, '#fff3a8');
  p.rect(x, y + 1, 1, 4, '#ff9931');
}

function bag(p: Pix, { shape: { front, ahead, arm, behind }, dir, top }: Stance): void {
  const hip = beside(front, TRUNK - 1);
  if (dir === 0) {
    p.line(MIDDLE + 3, top + 1, MIDDLE - hip, top + 6, '#492133');
    p.line(MIDDLE + 2, top + 1, MIDDLE - hip, top + 5, '#e28132');
    satchel(p, MIDDLE - hip - arm - 1, top + 4, 4);
  } else if (dir === 1) {
    p.line(MIDDLE - 3, top + 1, MIDDLE + 2, top + 6, '#52242a');
    satchel(p, MIDDLE + hip - 4, top + 3, 6);
  } else satchel(p, dir === 2 ? MIDDLE + behind - 1 : MIDDLE - behind - 3, top + 1 + Number(ahead[4] > 4), 4);
}

/** Getting up after a fall, seen from his left: one knee down, one hand on the road. */
function kneeling(p: Pix, figure: Figure, low: boolean): void {
  const stance = { ...stanceOf(figure, 9), crown: low ? 15 : 12 };
  const { colors: { pants, shirt, skin }, shape: { ahead, behind }, crown } = stance;
  const [hip, hand] = [crown + 11, low ? FEET : 22];
  p.rect(MIDDLE - 6, FEET - 1, 6, 2, tone(pants, 0.8));
  p.rect(MIDDLE - 3, hip, 3, FEET - hip, pants);
  p.rect(MIDDLE - 1, hip, 6, 3, pants);
  p.rect(MIDDLE + 3, hip + 1, 2, FEET - hip - 1, pants);
  p.rect(MIDDLE + 3, FEET, 4, 1, SHOE);
  for (let row = 0; row < 7; row++) p.rect(MIDDLE - behind, crown + 6 + row, behind + ahead[row], 1, shirt);
  p.line(MIDDLE + 1, crown + 7, MIDDLE + 5, hand, tone(shirt, 0.8));
  p.rect(MIDDLE + 5, hand, 2, 1, skin);
  satchel(p, MIDDLE - behind - 3, crown + 8, 4);
  head(p, stance);
}

function draw(p: Pix, frame: number, figure: Figure, unladen = false): void {
  if (frame >= 14) return kneeling(p, figure, frame === 14);
  const stance = stanceOf(figure, frame);
  if (stance.dir < 2) {
    if (!stance.seated) legs(p, stance);
    arms(p, stance);
    trunk(p, stance);
  } else {
    strideLegs(p, stance);
    side(p, stance);
  }
  if (!stance.seated && !stance.cut.empty && !unladen) bag(p, stance);
  head(p, stance);
}

/** Unladen he has left his bag at home, which is how one goes dancing. */
export const heroSprite = (figure: Figure, unladen = false): Sprite => ({ ...HERO, outline: true, draw: (p, frame) => draw(p, frame, figure, unladen) });

/** At the basin, seen from behind: his elbow goes to and fro, and once he bends down to it. */
function atBasin(p: Pix, figure: Figure, frame: number): void {
  const upright = stanceOf(figure, 3);
  const bend = frame === 2 ? 3 : 0;
  const stance = { ...upright, crown: upright.crown + bend + 1, top: upright.top + bend };
  const { shape: { front, arm }, colors: { shirt, skin }, top } = stance;
  legs(p, stance);
  arms(p, stance, bend ? [-1, 1] : [-1]);
  trunk(p, stance);
  if (!bend) {
    const x = MIDDLE + front[0] / 2;
    p.rect(x, top + 1, arm + 1, 2, tone(shirt, 0.8));
    p.rect(x + 1 + frame, top + 2 - frame, 2, 2, tone(skin, 0.85));
    p.rect(x + frame - 1, top - 1 - frame, 2, 2, skin);
  }
  head(p, stance);
}

/** Over the top of a curtain: his head, his bare shoulders and whichever arm is up. */
function inBath(p: Pix, figure: Figure, frame: number): void {
  const stance = stanceOf(bathing(figure), 0);
  const { shape: { front, arm }, colors: { skin }, crown, top } = stance;
  const width = front[0];
  p.rect(MIDDLE - width / 2, top, width, 4, skin);
  p.rect(MIDDLE + width / 2 - 2, top, 2, 4, tone(skin, 0.8));
  head(p, stance);
  if (frame > 3) p.rect(MIDDLE - width / 2 - arm, crown, arm, top - crown + 2, skin);
  if (frame > 4) p.rect(MIDDLE + width / 2, crown, arm, top - crown + 2, tone(skin, 0.8));
  if (frame === 4) p.box(MIDDLE - width / 2 - arm - 1, crown - 3, 4, 3, '#d2453a', '#f0786a', '#8d2f27');
}

/** Nobody washes in his glasses, and what is under a turban is tied up. */
export const bathing = (figure: Figure): Figure =>
  ({ ...figure, look: { ...figure.look, glasses: 'none', hair: figure.look.hair === 'turban' ? 'tied' : figure.look.hair } });

/** Him in the washroom: brushing, brushing, bent over the basin, then under water with no arm up, with the mug, and with both hands in his hair. */
export const washingSprite = (figure: Figure): Sprite =>
  ({ ...HERO, frames: 6, outline: true, draw: (p, frame) => frame < 3 ? atBasin(p, figure, frame) : inBath(p, figure, frame) });

/** Changes whenever any picture of him has to be drawn again. */
export function signature({ look, build, tight }: Figure): string {
  return [look.skin, look.height, look.hair, look.face, look.glasses, look.shirt, build, Number(tight)].join('.');
}

/** The bed with him in it: his own face on the pillow, and his turban on its hook. */
export function sleeper(bed: Sprite, { look }: Figure, { x, y }: { x: number; y: number }): Sprite {
  const [skin, hair] = [SKINS[look.skin], colorOfHair(look)];
  const draw = (p: Pix, frame: number): void => {
    bed.draw(p, frame);
    if (frame !== 1) return;
    if (look.hair === 'long' || look.hair === 'turban') p.rect(x - 1, y, 8, 6, hair);
    p.rect(x, y, 6, 6, skin);
    if (look.hair !== 'bald') p.rect(x, y, 6, look.hair === 'receding' ? 1 : 2, hair);
    for (const eye of [1, 4]) p.dot(x + eye, y + 3, INK);
    if (look.face === 'beard' || look.face === 'full') p.rect(x, y + 5, 6, 1, hair);
    else if (look.face !== 'clean') p.rect(x + 2, y + 4, 2, 1, look.face === 'stubble' ? tone(skin, 0.75) : hair);
  };
  return { ...bed, draw };
}

/** The same on the cot upstairs, where his head is on the left. */
export function napper(cot: Sprite, { look }: Figure): Sprite {
  const [skin, hair] = [SKINS[look.skin], colorOfHair(look)];
  const draw = (p: Pix, frame: number): void => {
    cot.draw(p, frame);
    if (frame !== 2) return;
    p.oval(9, 10, 3, 3, look.hair === 'bald' ? tone(skin, 0.85) : hair);
    p.rect(9, 8, 4, 5, skin);
    if (look.face === 'beard' || look.face === 'full') p.rect(12, 8, 1, 5, hair);
    p.box(14, 5, 1, 12, '#dfe8ec', '#ffffff', '#9fb0bc');
  };
  return { ...cot, draw };
}
