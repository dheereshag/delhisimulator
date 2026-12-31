import type { Pix, Sprite } from '../../art/pix.ts';

/** Headings a kite is drawn at, and how far it has turned its side to us: flat on, half and edge on. */
export const HEADINGS = 32;
const TILTS = [1, 0.58, 0.2] as const;
const SIZE = 33;
const HALF = 12.5;

/** Colour of the paper at a point: u across from -1 to 1, v from the nose at -1 to the tail at 1. */
type Paper = (u: number, v: number) => string;

const stripe = (value: number, width: number): number => Math.abs(Math.floor(value / width)) % 2;
const split = (left: string, right: string): Paper => u => u < 0 ? left : right;
const disc = (u: number, v: number, cu: number, cv: number, r: number): boolean => Math.hypot(u - cu, v - cv) < r;

/** What people paste, paint and write on their kites. */
export const PAPERS = {
  akhbar: (u, v) => stripe(v + 5, 0.17) && Math.abs(u) > 0.1 && (u * 9 + v * 5) % 1.7 > 0.3 ? '#8d8878' : '#e9e2cc',
  patang: (_u, v) => v < -0.12 ? '#ff4d7e' : '#ffd23f',
  addha: (u, v) => u * 0.9 + v > 0.05 ? '#1fa9a0' : '#f7f1dc',
  dumdaar: (u, v) => Math.abs(u) < 0.3 ? '#fff3d0' : v < 0 ? '#7a4bd0' : '#5a35a8',
  dhaincha: (u, v) => Math.abs(u) + Math.abs(v + 0.1) < 0.4 ? '#ffd23f' : '#e2382f',
  ustadi: (u, v) => stripe(Math.abs(u) + Math.abs(v) + 0.1, 0.22) ? '#f4ead0' : '#1c5fa8',
  homework: (u, v) => (Math.abs(u + 0.42) < 0.05 ? '#e06a6a' : stripe(v + 5, 0.13) ? '#9cbbe0' : disc(u, v, 0.3, 0.1, 0.2) ? '#e23c3c' : '#fbf8ec'),
  twins: split('#e2382f', '#2f6fd6'),
  postcard: (u, v) => disc(u, v, 0.3, -0.2, 0.2) ? '#5c4038' : stripe(v + 5, 0.24) && u < 0 ? '#b99b6a' : '#dcc494',
  comet: (u, v) => disc(u, v, -0.05, -0.3, 0.24) ? '#fff6c8' : disc(u, v, 0.12, 0.02, 0.3) ? '#ffa62b' : '#2b2f77',
  raju: (u, v) => Math.abs(u) < 0.32 && v > -0.55 && v < 0.35 ? (Math.abs(u) < 0.2 && v > -0.42 && v < 0.2 ? '#7fe0ff' : '#1d2230') : '#f58a1f',
  tiger: (u, v) => stripe(v * 1.2 + Math.abs(u) * 1.4 + 5, 0.21) && Math.abs(u) > 0.16 ? '#2a1a14' : '#ff9a1f',
  pickle: (u, v) => disc(u, v, 0, -0.05, 0.38) ? (disc(u, v, -0.1, -0.12, 0.13) ? '#d8f07a' : '#5f9e2f') : '#ffd980',
  sitara: (u, v) => (Math.abs(u) * Math.abs(v + 0.15) < 0.018 && Math.hypot(u, v + 0.15) < 0.55 ? '#fff8dc' : '#0f8f7a'),
  ustad: (u, v) => (Math.abs(Math.abs(u) - 0.42) < 0.09 || Math.abs(v + 0.12) < 0.08 ? '#c9252d' : '#fdf6e0'),
  moon: (u, v) => (disc(u, v, 0, -0.16, 0.36) && !disc(u, v, 0.17, -0.24, 0.32) ? '#f7f0c8' : '#17161f'),
  tricolour: (_u, v) => v < -0.3 ? '#ff9933' : v < 0.18 ? '#ffffff' : '#138808',
  rani: (u, v) => stripe(u - v + 5, 0.36) ? '#ff2f92' : '#ffe24a',
  lattu: (u, v) => disc(u, v, 0, -0.12, 0.34) ? '#fff6e0' : disc(u, v, 0, -0.12, 0.5) ? '#d6262c' : '#15807a',
} as const satisfies Record<string, Paper>;

export type PaperId = keyof typeof PAPERS;

/** Half the width of the paper at a height, from the nose to the tail. */
function halfWidth(v: number): number {
  if (v < -0.96 || v > 0.92) return 0;
  return v < -0.12 ? ((v + 0.96) / 0.84) ** 0.78 : (0.92 - v) / 1.04;
}

function shade(color: string, by: number): string {
  const channels = [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(color.slice(i, i + 2), 16) * by))));
  return '#' + channels.map(channel => channel.toString(16).padStart(2, '0')).join('');
}

/** One point of the kite, or null outside it. A spine, a bow bent towards the nose, and a fold that catches the light. */
function kiteAt(paper: Paper, u: number, v: number): string | null {
  const half = halfWidth(v);
  if (Math.abs(u) > half) return v > 0.8 && v < 1.18 && Math.abs(u) < (v - 0.78) * 0.7 ? shade(paper(0, 0.8), 0.78) : null;
  if (Math.abs(u) < 0.055) return v > -1.04 && v < 1.04 ? '#6b4327' : null;
  const bow = -0.16 - 0.42 * (1 - u * u);
  if (Math.abs(v - bow) < 0.05) return '#7c5231';
  return shade(paper(u, v), u < 0 ? 1.06 : 0.84);
}

/** A whole sheet for one paper: every heading, then the same edge on. */
export function kiteSheet(paper: Paper, size = HALF): Sprite {
  const box = size === HALF ? SIZE : Math.ceil(size * 2.7) | 1;
  const middle = (box - 1) / 2;
  return {
    w: box, h: box, frames: HEADINGS * TILTS.length, outline: size > 6,
    draw: (p, frame) => {
      const angle = (frame % HEADINGS) / HEADINGS * Math.PI * 2;
      const tilt = TILTS[Math.floor(frame / HEADINGS)];
      for (let y = 0; y < box; y++) {
        for (let x = 0; x < box; x++) {
          const [dx, dy] = [(x - middle) / size, (y - middle) / size];
          const color = kiteAt(paper, (dx * Math.cos(angle) + dy * Math.sin(angle)) / tilt, -dx * Math.sin(angle) + dy * Math.cos(angle));
          if (color) p.dot(x, y, color);
        }
      }
    },
  };
}

/** Frame for a nose pointing along an angle in radians, where up is -PI / 2. */
export function kiteFrame(heading: number, tilt = 0): number {
  const turn = Math.round((heading + Math.PI / 2) / (Math.PI * 2) * HEADINGS);
  return tilt * HEADINGS + ((turn % HEADINGS) + HEADINGS) % HEADINGS;
}

const SPECKS = ['#e2382f', '#ffd23f', '#1fa9a0', '#7a4bd0', '#ff4d7e', '#f7f1dc', '#ff9a1f', '#2f6fd6'];

/** Kites from other people’s Sundays, too far away to have a name. Two sizes, eight colours, three tilts. */
export const speck: Sprite = {
  w: 9, h: 9, frames: SPECKS.length * 3 * 2,
  draw: (p: Pix, frame) => {
    const color = SPECKS[frame % SPECKS.length];
    const lean = Math.floor(frame / SPECKS.length) % 3 - 1;
    const size = frame < SPECKS.length * 3 ? 3 : 2;
    for (let y = -size; y <= size; y++) {
      const half = size - Math.abs(y);
      p.rect(4 - half + Math.round(lean * y * -0.4), 4 + y, half * 2 + 1, 1, y < 0 ? color : shade(color, 0.8));
    }
    p.dot(4 + lean, 5 + size, shade(color, 0.6));
  },
};
export const SPECK_LOOKS = SPECKS.length * 3;

/** A pigeon over the roofs: up, level, down, level. */
export const pigeon: Sprite = {
  w: 13, h: 11, frames: 4, outline: true,
  draw: (p, frame) => {
    const lift = [-3, 0, 3, 0][frame];
    p.rect(4, 5, 5, 2, '#8d97a8');
    p.rect(8, 4, 2, 2, '#5c7a78');
    p.dot(10, 5, '#e0a04a');
    p.rect(2, 5, 2, 1, '#5a6272');
    for (const side of [0, 1]) p.line(6 + side, 5, 5 - side * 1 + side * 2, 5 + lift, side ? '#6f7889' : '#c4ccd6');
    p.line(5, 5, 4, 5 + lift, '#aab3c0');
  },
};

/** What the other one is doing, and what he is about to do: pull, let out, hold. The second row is the warning. */
export const MOVE_FRAMES = { pull: 0, run: 1, hold: 2 } as const;
export const moveSign: Sprite = {
  w: 13, h: 13, frames: 6,
  draw: (p, frame) => {
    const coming = frame > 2;
    const ink = coming ? '#1d1719' : '#fff6de';
    p.oval(6, 6, 6, 6, coming ? '#ffd23f' : '#1d1719');
    if (frame % 3 === 2) return p.rect(3, 5, 7, 3, ink);
    const up = frame % 3 === 0;
    for (let i = 0; i < 4; i++) p.rect(6 - i, up ? 2 + i : 10 - i, i * 2 + 1, 1, ink);
    p.rect(5, up ? 6 : 2, 3, 5, ink);
  },
};

const KEYCAP = { w: 15, h: 13 } as const;
/** Pictures of what to press: pull, let out, turn, hands off. The first four are keys, the others a mouse. */
export const CUE_FRAMES = { pull: 0, run: 1, turn: 2, rest: 3 } as const;
export const CUES_OF_KEYS = 4;

function keyCue(p: Pix, frame: number): void {
  p.rect(0, 0, KEYCAP.w, KEYCAP.h, '#1d1719');
  p.rect(1, 1, KEYCAP.w - 2, KEYCAP.h - 4, '#fff6de');
  p.rect(1, KEYCAP.h - 3, KEYCAP.w - 2, 2, '#c9b28a');
  if (frame === CUE_FRAMES.turn) return sideways(p);
  const up = frame === CUE_FRAMES.pull;
  for (let i = 0; i < 4; i++) p.rect(7 - i, up ? 2 + i : 8 - i, i * 2 + 1, 1, '#1d1719');
  p.rect(6, up ? 6 : 2, 3, 3, '#1d1719');
}

function sideways(p: Pix): void {
  for (let i = 0; i < 4; i++) {
    p.rect(2 + i, 5 - i, 1, i * 2 + 1, '#1d1719');
    p.rect(12 - i, 5 - i, 1, i * 2 + 1, '#1d1719');
  }
}

function mouseCue(p: Pix, frame: number): void {
  p.rect(3, 0, 9, KEYCAP.h, '#1d1719');
  p.rect(4, 1, 7, KEYCAP.h - 2, '#fff6de');
  p.rect(4, 5, 7, 1, '#1d1719');
  p.rect(7, 1, 1, 4, '#1d1719');
  if (frame < 2) return p.rect(frame ? 8 : 4, 1, 3, 4, '#ff5d8f');
  p.dot(1, 6, '#fff6de');
  p.dot(13, 6, '#fff6de');
}

/** An open hand: nothing is to be pressed. */
function restCue(p: Pix): void {
  p.rect(3, 4, 9, 8, '#1d1719');
  for (const x of [3, 5, 7, 9]) {
    p.rect(x, 0, 3, 6, '#1d1719');
    p.rect(x + 1, 1, 1, 5, '#ffd9b0');
  }
  p.rect(4, 5, 7, 6, '#ffd9b0');
  p.rect(11, 5, 3, 5, '#1d1719');
  p.rect(11, 6, 2, 2, '#ffd9b0');
}

export const cueSign: Sprite = {
  ...KEYCAP, frames: CUES_OF_KEYS * 2,
  draw: (p, frame) => {
    const what = frame % CUES_OF_KEYS;
    if (what === CUE_FRAMES.rest) restCue(p);
    else if (frame < CUES_OF_KEYS) keyCue(p, what);
    else mouseCue(p, what);
  },
};

/** The spool at his feet: still, and three frames of paying out line. */
export const spool: Sprite = {
  w: 18, h: 11, frames: 3, outline: true,
  draw: (p, frame) => {
    p.rect(1, 4, 16, 2, '#7a4a2b');
    for (const x of [4, 12]) p.rect(x, 1, 2, 9, '#a26a42');
    p.rect(6, 2, 6, 7, '#ff5d8f');
    for (let y = 2 + frame; y < 9; y += 3) p.rect(6, y, 6, 1, '#c73a68');
  },
};

export const lint: Sprite = { w: 2, h: 2, frames: 3, draw: (p, frame) => p.rect(0, 0, 2, 2, ['#ffffff', '#ff9cc0', '#ffe08a'][frame]) };
