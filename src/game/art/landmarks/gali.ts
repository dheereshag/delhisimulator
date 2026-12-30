import type { Pix } from '../pix.ts';
import { bricks, INK, pointedArch, type Piece, type PieceSet } from './kit.ts';

const LIME = { base: '#7fb0b0', light: '#a9d0cc', dark: '#56817f' };
const ROSE = { base: '#d99a86', light: '#f0bfab', dark: '#a0665a' };

function oldDoor(p: Pix, x: number, y: number, w: number, h: number, color: string, light: string, dark: string): void {
  pointedArch(p, x + w / 2, y, w, h, '#eadcc0', '#4a3428', 3);
  p.rect(x + 4, y + 9, w - 8, h - 9, color);
  p.rect(x + w / 2 - 1, y + 7, 1, h - 7, dark);
  for (const dx of [5, w / 2 + 1]) for (let i = 0; i < 2; i++) p.box(x + dx, y + 11 + i * 10, w / 2 - 7, 8, color, light, dark);
}

/** A bay window carved for watching weddings without being seen. */
function jharokha(p: Pix, x: number, y: number, tone: typeof LIME): void {
  p.oval(x + 13, y + 5, 14, 5, tone.light);
  p.rect(x, y + 6, 27, 3, '#eadcc0');
  p.box(x + 1, y + 9, 25, 20, '#8a6a4a', '#c99a6b', '#543a28');
  for (const dx of [3, 10, 17]) pointedArch(p, x + dx + 3, y + 11, 6, 11, '#c99a6b', '#3a2a26', 1);
  for (let dx = 2; dx < 25; dx += 3) p.rect(x + dx, y + 23, 2, 5, '#a87c50');
  p.rect(x - 1, y + 29, 29, 3, '#eadcc0');
  for (const dx of [2, 21]) p.rect(x + dx, y + 32, 3, 3, '#c9b28c');
}

function haveli(tone: typeof LIME, w: number, paint: (p: Pix) => void): Piece {
  const h = 104;
  return {
    w, h, solid: [[-w / 2, -20, w, 20]], shade: w,
    draw: (p) => {
      p.box(0, 2, w, 7, '#eadcc0', '#fff4dc', '#a8997a');
      for (let x = 2; x < w - 3; x += 7) p.rect(x, 0, 5, 3, '#eadcc0');
      p.rect(1, 9, w - 2, h - 9, tone.base);
      p.specks(1, 9, w - 2, h - 9, [tone.light, tone.dark], w * 6, w, 0.45);
      bricks(p, w - 20, 30, 14, 12, '#a7634a', '#82483a', '#c07a5c');
      bricks(p, 1, h - 14, w - 2, 12, '#a7634a', '#82483a', '#c07a5c');
      p.box(0, 54, w, 4, '#eadcc0', '#fff4dc', '#a8997a');
      p.rect(1, 9, 1, h - 10, tone.light);
      p.rect(w - 3, 9, 2, h - 10, tone.dark);
      paint(p);
      p.rect(0, h - 2, w, 2, INK, 0.6);
    },
    lit: (p) => p.rect(14, 24, 19, 11, '#ffc46a', 0.5),
  };
}

const lime = haveli(LIME, 58, (p) => {
  jharokha(p, 9, 13, LIME);
  oldDoor(p, 18, 64, 24, 38, '#2f6a8a', '#6fa8c8', '#1f4560');
  p.box(4, 66, 11, 13, '#5a3d2c', '#a87048', '#33211a');
  for (let i = 6; i < 14; i += 2) p.rect(i, 67, 1, 11, '#c99a6b');
  p.rect(45, 68, 9, 12, '#f0c04a');
  p.text(46, 70, '42', '#7a1f1b');
  p.rect(46, 77, 6, 1, '#7a1f1b');
});

const rose = haveli(ROSE, 58, (p) => {
  jharokha(p, 14, 13, ROSE);
  oldDoor(p, 6, 64, 24, 38, '#7a3550', '#b0688a', '#4a1f30');
  p.box(36, 68, 16, 17, '#5a3d2c', '#a87048', '#33211a');
  p.rect(38, 70, 12, 13, '#e0b768');
  for (let i = 40; i < 50; i += 3) p.rect(i, 70, 1, 13, '#3a2a20');
  p.rect(34, 85, 20, 2, '#eadcc0');
});

/** A lane that is always locked, and always has somebody practising behind it. */
const gate: Piece = {
  w: 34, h: 96, solid: [[-17, -14, 34, 14]], lamps: [{ x: 0, y: -62, scale: 0.5, tint: 0xffb45a }, { x: 0, y: -22, scale: 0.4, tint: 0xffa04a }],
  draw: (p) => {
    p.rect(0, 8, 34, 88, '#2b2430');
    for (let i = 0; i < 9; i++) p.rect(9 - i, 70 + i * 3, 16 + i * 2, 3, i % 2 ? '#4a4048' : '#554a52');
    p.box(12, 34, 10, 14, '#e0a850', '#ffe2a0', '#8a5a2a');
    p.rect(16, 34, 1, 14, '#5a3d2c');
    p.line(0, 26, 34, 22, '#1d1719');
    for (const [x, color] of [[6, '#c0564a'], [13, '#e8e2d0'], [21, '#4a7ba8']] as const) p.rect(x, 25, 5, 8, color);
    pointedArch(p, 17, 10, 34, 8, '#eadcc0', '#2b2430', 3);
    p.rect(0, 8, 34, 5, '#eadcc0');
    p.rect(0, 12, 34, 1, '#a8997a');
    for (let x = 1; x < 34; x += 4) {
      p.rect(x, 48, 2, 46, '#3f5f58');
      p.rect(x, 48, 1, 46, '#6f9488');
      p.rect(x, 46, 1, 2, '#6f9488');
    }
    for (const y of [54, 74, 91]) p.rect(0, y, 34, 2, '#2f4a44');
    p.rect(13, 70, 8, 7, '#c9a23a');
    p.rect(15, 67, 4, 3, '#8d959c');
    p.rect(16, 73, 2, 2, INK);
  },
  lit: (p) => p.rect(12, 34, 10, 14, '#ffd98a', 0.8),
};

/** The wall that two people have been using instead of a phone. */
const loveWall: Piece = {
  w: 60, h: 30, solid: [[-30, -6, 60, 6]],
  draw: (p) => {
    p.rect(0, 0, 60, 4, '#eadcc0');
    p.rect(0, 0, 60, 1, '#fff4dc');
    p.rect(0, 4, 60, 24, '#b9896e');
    p.specks(0, 4, 60, 24, ['#d0a288', '#96694f'], 160, 7, 0.6);
    bricks(p, 44, 17, 14, 10, '#a7634a', '#82483a', '#c07a5c');
    p.rect(0, 27, 60, 3, '#7d5a48');
    p.rect(0, 29, 60, 1, INK);
  },
};

const CHALKS = { p: '#fff6e8', r: '#ffd0dc', neighbour: '#ffe27a' } as const;

/** Everything ever chalked on it, in order. When each line appears is up to city/story.ts. */
const NOTES: ReadonlyArray<readonly [first: string, second: string, hand: keyof typeof CHALKS]> = [
  ['I LIKE', 'YOUR LAUGH', 'p'], ['WHO WROTE', 'THIS  R', 'r'], ['MOMO QUEUE', 'BLUE BAG P', 'p'], ['MOMO KING', 'THU 6 PM R', 'r'],
  ['I WAITED', '     P', 'p'], ['WE HAVE 2', 'MOMO KINGS', 'r'], ['SUN 6 PM', 'GARDEN SEAT', 'p'],
  ['', '', 'p'], ['NOT YOUR', 'WALL  NO 42', 'neighbour'], ['SORRY NO 42', '  P AND R', 'r'], ['DONT STOP', 'NO 42', 'neighbour'],
  ['ASK MY', 'FATHER  R', 'r'], ['ASKED HIM', '     P', 'p'], ['AND    R', '', 'r'], ['HE SAID SIT', 'SON  P', 'p'], ['WEDDING', 'COME NO 42', 'r'],
];
const HEART = 7;

function heart(p: Pix, x: number, y: number, color: string): void {
  for (const [dy, dx, w] of [[0, 1, 2], [0, 5, 2], [1, 0, 8], [2, 0, 8], [3, 1, 6], [4, 2, 4], [5, 3, 2]]) p.rect(x + dx, y + dy, w, 1, color);
}

const chalk: Piece = {
  w: 44, h: 14, frames: NOTES.length,
  draw: (p, frame) => {
    const [first, second, hand] = NOTES[frame];
    p.text(1, 1, first, CHALKS[hand]);
    p.text(1, 8, second, CHALKS[hand]);
    if (frame !== HEART) return;
    p.text(8, 4, 'P', CHALKS.p);
    heart(p, 16, 4, '#ff9ab0');
    p.text(29, 4, 'R', CHALKS.r);
  },
};

export const gali: PieceSet = { lime, rose, 'gali-gate': gate, 'love-wall': loveWall, chalk };
