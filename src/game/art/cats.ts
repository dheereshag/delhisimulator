import { INK } from './landmarks/kit.ts';
import { tone } from './people.ts';
import type { Pix, Sprite } from './pix.ts';

/** First frame of each thing a cat does, and how many there are. */
export const CAT = {
  walk: [0, 6], run: [6, 4], sit: [10, 2], blink: [12, 1], wash: [13, 3], stretch: [16, 2], loaf: [18, 2], sleep: [20, 2],
  arch: [22, 1], eat: [23, 2], crouch: [25, 2], leap: [27, 1], paw: [28, 3], rub: [31, 2],
} as const satisfies Record<string, readonly [from: number, count: number]>;
export type CatPose = keyof typeof CAT;
export const CAT_BOX = { w: 24, h: 20 } as const;
const FRAMES = 33;
/** Row of the ground under its paws. */
const GROUND = 17;

type Marking = 'plain' | 'stripes' | 'bib' | 'patches' | 'patch' | 'mottled';
export interface Coat { base: string; light: string; dark: string; belly: string; eye: string; marking: Marking; second?: string; third?: string; torn?: boolean; wide?: boolean }

export const COATS = {
  auditor: { base: '#8f9299', light: '#b2b5bb', dark: '#5b5e67', belly: '#c9cbce', eye: '#c9e86a', marking: 'stripes' },
  halfpast: { base: '#34323c', light: '#55525f', dark: '#211f28', belly: '#f1ede4', eye: '#e8d45a', marking: 'bib' },
  custard: { base: '#ecd3a0', light: '#f9e9c6', dark: '#c79f63', belly: '#fbf3de', eye: '#7fb8c9', marking: 'plain' },
  tax: { base: '#2b2a33', light: '#484653', dark: '#1b1a22', belly: '#38363f', eye: '#f2c33a', marking: 'plain' },
  matinee: { base: '#f0eadd', light: '#ffffff', dark: '#c3b8a4', belly: '#ffffff', eye: '#a9d06a', marking: 'patches', second: '#d9873f', third: '#3a3338' },
  umbrella: { base: '#54382c', light: '#7d543c', dark: '#33221d', belly: '#6d4a36', eye: '#e6c84a', marking: 'mottled', second: '#c8783a' },
  button: { base: '#f3f0e8', light: '#ffffff', dark: '#c9c3b6', belly: '#ffffff', eye: '#7fc4b8', marking: 'patch', second: '#35323a' },
  postmaster: { base: '#a5774a', light: '#c89a66', dark: '#69472c', belly: '#d9b88a', eye: '#b9d65a', marking: 'stripes', torn: true, wide: true },
} as const satisfies Record<string, Coat>;

type Spot = readonly [x: number, y: number];

/** Markings are painted over a body that is already there, so that they bend with it. */
function mark(p: Pix, coat: Coat, x: number, y: number, w: number, h: number): void {
  const { marking, dark, second = dark, third = dark } = coat;
  if (marking === 'stripes') for (let i = 1; i < w - 1; i += 2) p.rect(x + i, y, 1, Math.max(1, h - 2), dark);
  if (marking === 'patches') {
    p.rect(x + 1, y, 3, h - 1, second);
    p.rect(x + w - 4, y, 3, Math.max(1, h - 2), third);
  }
  if (marking === 'patch') p.rect(x + 2, y, 4, Math.max(1, h - 2), second);
  if (marking === 'mottled') for (let i = 0; i < w; i += 3) p.rect(x + i, y + i % 2, 2, 1, second);
}

function tail(p: Pix, { dark, base, marking }: Coat, points: readonly Spot[]): void {
  points.slice(1).forEach(([x, y], i) => p.line(points[i][0], points[i][1], x, y, marking === 'patches' || marking === 'patch' || marking === 'plain' ? base : dark));
  const [x, y] = points[points.length - 1];
  p.dot(x, y, marking === 'patch' || marking === 'bib' ? '#f1ede4' : dark);
}

type Face = 'open' | 'shut' | 'down';

/** Five wide, with two ears and a nose, looking to the right and a little towards us. */
function head(p: Pix, coat: Coat, x: number, y: number, face: Face = 'open'): void {
  const { base, light, dark, belly, eye, marking, second = base, third = base, torn } = coat;
  p.rect(x, y, 5, 4, base);
  p.rect(x + 1, y - 1, 3, 1, light);
  p.rect(x, y - 2, 1, 2, marking === 'patches' ? second : dark);
  p.rect(x + 4, y - (torn ? 1 : 2), 1, torn ? 1 : 2, marking === 'patches' ? third : dark);
  if (marking === 'patches' || marking === 'patch') p.rect(x, y, 2, 2, second);
  if (marking === 'stripes') p.dot(x + 2, y - 1, dark);
  p.rect(x + 2, y + 2, 3, 2, belly);
  p.dot(x + 3, y + 2, '#e08a94');
  if (face === 'open') for (const at of [1, 4]) p.dot(x + at, y + 1, eye);
  else for (const at of [1, 4]) p.dot(x + at, y + (face === 'down' ? 2 : 1), INK);
}

/** The body of a cat on its feet: `rise` lifts the middle of the back. */
function trunk(p: Pix, coat: Coat, x: number, y: number, w: number, rise = 0): void {
  const { base, light, belly, wide } = coat;
  const h = wide ? 5 : 4;
  p.rect(x, y, w, h, base);
  p.rect(x + 1, y - 1, w - 2, 1, light);
  if (rise) p.rect(x + 2, y - 1 - rise, w - 5, rise + 1, base);
  mark(p, coat, x + 1, y - 1 - rise, w - 2, h);
  p.rect(x + 2, y + h - 1, w - 3, 1, belly);
}

/** Four legs, each by how far it is ahead of where it hangs and how far it is off the ground. Far ones first. */
function legs(p: Pix, coat: Coat, top: number, steps: readonly (readonly [x: number, ahead: number, up: number])[]): void {
  steps.forEach(([x, ahead, up], i) => {
    const color = i < 2 ? coat.dark : coat.base;
    const knee = Math.round((GROUND - top) / 2);
    p.rect(x + Math.round(ahead / 2), top, 1, knee, color);
    p.rect(x + ahead, top + knee, 1, GROUND - top - knee - up, color);
    if (coat.marking === 'bib' && i > 1) p.dot(x + ahead, GROUND - 1 - up, coat.belly);
  });
}

const STRIDE: readonly Spot[] = [[2, 0], [1, 0], [0, 0], [-1, 0], [-1, 1], [1, 1]];

function walking(p: Pix, coat: Coat, frame: number): void {
  const at = (shift: number): Spot => STRIDE[(frame + shift) % STRIDE.length];
  legs(p, coat, 13, [[9, ...at(3)], [14, ...at(0)], [8, ...at(0)], [13, ...at(3)]]);
  const bob = frame % 3 === 2 ? 1 : 0;
  tail(p, coat, [[7, 10 + bob], [5, 8 + bob], [frame % 6 < 3 ? 4 : 5, 5 + bob]]);
  trunk(p, coat, 7, 10 + bob, 9);
  head(p, coat, 15, 7 + bob);
}

/** Gathered, stretched out in the air, landing, gathered again. */
function running(p: Pix, coat: Coat, frame: number): void {
  const lift = [0, 2, 1, 0][frame];
  const reach: readonly (readonly [number, number])[] = [[1, -1], [-3, 3], [-1, 2], [2, -2]];
  const [back, front] = reach[frame];
  legs(p, coat, 13 - lift, [[8, back, lift], [14, front, lift], [7, back - 1, lift], [15, front - 1, lift]]);
  tail(p, coat, [[6, 10 - lift], [3, 9 - lift], [1, 8 - lift]]);
  trunk(p, coat, frame === 1 ? 5 : 7, 10 - lift, frame === 1 ? 11 : 9, frame === 0 || frame === 3 ? 1 : 0);
  head(p, coat, 16, 8 - lift);
}

/** Upright on its haunches. Everything it does with its front paws starts from here. */
function seated(p: Pix, coat: Coat, curl: readonly Spot[], face: Face | null = 'open', headAt: Spot = [11, 7]): void {
  const { base, light, belly, dark } = coat;
  tail(p, coat, curl);
  p.oval(9, 13, 3, 3, base);
  p.rect(6, 14, 8, 2, base);
  p.rect(9, 10, 5, 6, base);
  p.rect(8, 10, 2, 1, light);
  p.rect(7, 11, 1, 2, light);
  mark(p, coat, 7, 12, 5, 3);
  p.rect(13, 11, 1, 4, belly);
  p.rect(12, 14, 1, 3, base);
  p.rect(14, 14, 1, 3, base);
  p.rect(7, 16, 4, 1, dark);
  if (coat.marking === 'bib') for (const x of [12, 14]) p.dot(x, 16, belly);
  if (face) head(p, coat, ...headAt, face);
}

const ROUND: readonly Spot[] = [[6, 15], [4, 16], [2, 16]];
const FLICK: readonly Spot[] = [[6, 15], [3, 15], [2, 12]];

/** One paw to the mouth, over the ear, and back. */
function washing(p: Pix, coat: Coat, frame: number): void {
  seated(p, coat, ROUND, 'shut', [11, frame === 2 ? 9 : 8]);
  const [x, y] = ([[16, 11], [17, 9], [15, 7]] as const)[frame];
  p.line(14, 13, x, y, coat.light);
  p.dot(x, y, coat.belly);
}

function stretching(p: Pix, coat: Coat, frame: number): void {
  const low = 2 + frame;
  legs(p, coat, 12, [[7, 0, 0], [8, 0, 0], [6, 0, 0], [7, 0, 0]]);
  tail(p, coat, [[5, 9], [4, 7], [5, 4]]);
  p.rect(5, 9, 4, 4, coat.base);
  p.line(8, 9, 14, 9 + low, coat.light);
  for (let i = 0; i < 4; i++) p.line(8, 10 + i, 14, 10 + low + Math.min(i, 2), coat.base);
  mark(p, coat, 5, 9, 4, 3);
  p.rect(14, GROUND - 2, 4 + frame, 1, coat.base);
  p.rect(14, GROUND - 1, 5 + frame, 1, coat.light);
  head(p, coat, 13, 9 + low - 1, 'shut');
}

/** Paws under it, like bread. */
function loaf(p: Pix, coat: Coat, frame: number): void {
  const top = 12 - frame;
  tail(p, coat, [[6, 15], [5, 16], [10, 16]]);
  p.rect(6, top + 1, 10, GROUND - top - 1, coat.base);
  p.rect(7, top, 8, 1, coat.light);
  mark(p, coat, 7, top, 7, 4);
  p.rect(7, GROUND - 1, 9, 1, coat.belly);
  head(p, coat, 14, 10, frame ? 'shut' : 'open');
}

/** A circle, with the nose under the tail. */
function asleep(p: Pix, coat: Coat, frame: number): void {
  const top = 11 - frame;
  p.rect(6, top + 1, 11, GROUND - top - 2, coat.base);
  p.rect(5, 13, 13, 3, coat.base);
  p.rect(8, top, 7, 1, coat.light);
  mark(p, coat, 6, top, 8, 3);
  tail(p, coat, [[5, 14], [6, 16], [12, 16]]);
  p.rect(13, 13, 5, 3, coat.base);
  p.rect(14, 12, 3, 1, coat.light);
  p.rect(13, 11, 1, 2, coat.dark);
  p.rect(17, 11, 1, 2, coat.dark);
  p.rect(13, 16, 4, 1, coat.belly);
  for (const x of [14, 16]) p.dot(x, 14, INK);
  p.dot(15, 15, '#e08a94');
}

/** Twice its size, and sideways. */
function arched(p: Pix, coat: Coat): void {
  legs(p, coat, 12, [[8, 0, 0], [13, 0, 0], [7, 0, 0], [12, 0, 0]]);
  for (let i = 0; i < 4; i++) p.rect(4 + i % 2, 4 + i * 2, 2, 2, coat.dark);
  trunk(p, coat, 6, 9, 9, 3);
  for (let i = 8; i < 13; i += 2) p.dot(i, 4, coat.light);
  head(p, coat, 14, 8);
}

function eating(p: Pix, coat: Coat, frame: number): void {
  legs(p, coat, 13, [[9, 0, 0], [13, 0, 0], [8, 0, 0], [12, 1, 0]]);
  tail(p, coat, [[7, 10], [5, 12], [3, frame ? 11 : 12]]);
  trunk(p, coat, 7, 10, 8);
  p.rect(13, 11, 3, 3, coat.base);
  head(p, coat, 15, 12 + frame, 'down');
}

/** Low, with everything behind it already decided. */
function crouching(p: Pix, coat: Coat, frame: number): void {
  legs(p, coat, 14, [[9, 0, 0], [14, 0, 0], [8, 0, 0], [13, 0, 0]]);
  tail(p, coat, [[7, 12], [5, 13], [3, frame ? 11 : 14]]);
  trunk(p, coat, 7, 12, 9, frame);
  head(p, coat, 15, 11);
}

function leaping(p: Pix, coat: Coat): void {
  legs(p, coat, 10, [[7, -2, 2], [14, 3, 5], [6, -2, 1], [15, 2, 6]]);
  tail(p, coat, [[6, 10], [4, 12], [2, 12]]);
  trunk(p, coat, 6, 8, 10);
  head(p, coat, 15, 4);
}

/** Looks at it, touches it, and does not look at him. */
function pawing(p: Pix, coat: Coat, frame: number): void {
  seated(p, coat, frame === 1 ? FLICK : ROUND, 'open');
  const [x, y] = ([[17, 14], [18, 12], [20, 13]] as const)[frame];
  p.line(14, 12, x, y, coat.base);
  p.dot(x, y, coat.light);
}

/** Along his leg, with the tail round it. */
function rubbing(p: Pix, coat: Coat, frame: number): void {
  legs(p, coat, 13, [[9, 0, 0], [14, frame, 0], [8, 0, 0], [13, 0, 0]]);
  tail(p, coat, [[7, 9], [6, 6], [frame ? 8 : 7, 3]]);
  trunk(p, coat, 7, 10, 9, 1);
  head(p, coat, 15, 6 + frame, 'shut');
}

const DRAWN: Record<CatPose, (p: Pix, coat: Coat, frame: number) => void> = {
  walk: walking, run: running, wash: washing, stretch: stretching, loaf, sleep: asleep, arch: arched, eat: eating, crouch: crouching, leap: leaping, paw: pawing, rub: rubbing,
  sit: (p, coat, frame) => seated(p, coat, frame ? FLICK : ROUND),
  blink: (p, coat) => seated(p, coat, ROUND, 'shut'),
};

function drawCat(p: Pix, coat: Coat, frame: number): void {
  const pose = (Object.keys(CAT) as CatPose[]).find(id => frame >= CAT[id][0] && frame < CAT[id][0] + CAT[id][1])!;
  DRAWN[pose](p, coat, frame - CAT[pose][0]);
}

export const catSprite = (coat: Coat): Sprite => ({ ...CAT_BOX, frames: FRAMES, outline: true, draw: (p, frame) => drawCat(p, coat, frame) });

/** What stands in front of them: a saucer that empties, and a fish that becomes a drawing of a fish. */
export const catThings = {
  'cat-milk': {
    w: 11, h: 6, frames: 3, outline: true,
    draw: (p: Pix, frame: number) => {
      p.rect(1, 3, 9, 1, '#e9e4d8');
      p.rect(2, 4, 7, 1, '#a9a294');
      if (frame < 2) p.rect(2 + frame * 2, 2, 7 - frame * 4, 1, '#ffffff');
      p.rect(1, 2, 1, 1, '#f6f2e8');
      p.rect(9, 2, 1, 1, '#c9c3b4');
    },
  },
  'cat-fish': {
    w: 12, h: 7, frames: 3, outline: true,
    draw: (p: Pix, frame: number) => {
      const flesh = frame === 0 ? '#9fb7c4' : '#e9e4d8';
      if (frame === 0) { p.oval(5, 3, 3, 1, flesh); p.rect(3, 2, 5, 1, '#c8dae2'); }
      else p.rect(3, 3, 6, 1, flesh);
      if (frame === 1) p.rect(2, 2, 3, 3, '#9fb7c4');
      if (frame === 2) for (const x of [4, 6, 8]) p.rect(x, 2, 1, 3, flesh);
      p.rect(1, 2, 2, 3, frame === 2 ? flesh : '#8aa3b1');
      p.dot(2, 3, INK);
      p.rect(9, 2, 1, 1, flesh);
      p.rect(9, 4, 1, 1, flesh);
      p.dot(10, 1, tone('#9fb7c4', 0.9));
      p.dot(10, 5, tone('#9fb7c4', 0.9));
    },
  },
} as const satisfies Record<string, Sprite>;
export const catSheets: Record<keyof typeof COATS, Sprite> = Object.fromEntries(Object.entries(COATS).map(([id, coat]) => [id, catSprite(coat)])) as Record<keyof typeof COATS, Sprite>;
