import { awning, board, bulbs, INK, label, pot, shine, tin, title, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { showpiece, stamp } from './stamp.ts';

const [GLASS, GLOSS, FRAME] = ['#46616c', '#8fb4bd', '#cfd6d8'];

/** A shop window with a floor behind it and the sky across it. */
function pane(p: Pix, x: number, y: number, w: number, h: number, inside = GLASS): void {
  p.rect(x, y, w, h, inside);
  p.rect(x, y + h - 9, w, 9, '#7f8f8e');
  p.rect(x, y + h - 9, w, 1, '#a9b7b4');
}

function reflection(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let i = 0; i < h; i++) for (const [at, wide] of [[0.2, 5], [0.34, 2], [0.72, 4]] as const) {
    const px = x + Math.round(w * at) + Math.round((h - i) * 0.45);
    if (px + wide < x + w) p.rect(px, y + i, wide, 1, '#e6f6f8', 0.16);
  }
  p.rect(x, y, w, 1, FRAME);
  p.rect(x, y, 1, h, FRAME);
  p.rect(x + w - 1, y, 1, h, FRAME);
}

function doors(p: Pix, x: number, y: number, w: number, h: number, handle = '#e8c25a'): void {
  p.rect(x, y, w, h, '#26343b');
  p.rect(x + 2, y + 2, w - 4, h - 2, '#5d7f8a');
  p.rect(x + w / 2 - 1, y + 2, 2, h - 2, '#26343b');
  for (const dx of [-5, 3]) p.rect(x + w / 2 + dx, y + h / 2 - 2, 2, 7, handle);
  p.line(x + 5, y + h - 6, x + w / 2 - 4, y + 5, GLOSS);
}

/** Two wheels, family business, sign painted by a cousin. */
const wheelsFront: Piece = {
  w: 164, h: 92, outline: true, solid: [[-80, -26, 160, 26]], shade: 166,
  lamps: [{ x: -44, y: -26, scale: 0.6, tint: 0xffe2a8 }, { x: 44, y: -26, scale: 0.6, tint: 0xffe2a8 }],
  draw: (p) => {
    p.box(2, 8, 160, 82, '#d9a066', '#f0c48c', '#9a6a3c');
    p.rect(2, 26, 160, 3, '#7d4a2c');
    p.rect(6, 9, 152, 17, '#8e2f2a');
    p.rect(6, 9, 152, 1, '#d2685c');
    title(p, 82, 12, 'RITU TWO-WHEELERS', '#ffe9b8', '#4c1512');
    for (const [x, id, paint, frame] of [[8, 'button', 2, 2], [100, 'mosquito', 0, 10]] as const) {
      pane(p, x, 32, 54, 46);
      stamp(p, showpiece(id, paint), frame, x + 17, 72);
      stamp(p, showpiece(id === 'button' ? 'duffel' : 'colonel', 0), frame, x + 38, 72);
      reflection(p, x, 32, 54, 46);
    }
    doors(p, 66, 34, 31, 56);
    awning(p, 62, 29, 39, 7, '#c8453a', '#fff1cf');
    p.rect(2, 78, 62, 12, '#b57c48');
    p.rect(99, 78, 63, 12, '#b57c48');
    label(p, 34, 81, 'CASH OR WEEKLY', '#5b3018');
    label(p, 130, 81, 'ASK FOR RITU', '#5b3018');
    p.rect(56, 1, 52, 8, '#f2bd37');
    label(p, 82, 2, 'SINCE 1987', '#5b3018');
  },
  lit: p => {
    p.rect(8, 32, 54, 36, '#ffdf9a', 0.35);
    p.rect(100, 32, 54, 36, '#ffdf9a', 0.35);
    shine(p, bulbs(8, 28, 156, 28, 0, 9), ['#ffce5a']);
  },
};

/** White, green and full of the future, most of which is being installed. */
const socketFront: Piece = {
  w: 164, h: 88, outline: true, solid: [[-80, -26, 160, 26]], shade: 166,
  lamps: [{ x: -40, y: -24, scale: 0.6, tint: 0xc8fff0 }, { x: 40, y: -24, scale: 0.6, tint: 0xc8fff0 }],
  draw: (p) => {
    p.box(2, 4, 160, 82, '#e9efec', '#ffffff', '#aebbb7');
    p.rect(2, 4, 160, 20, '#1f5f58');
    p.rect(2, 23, 160, 2, '#7ff0b4');
    title(p, 74, 9, 'THE SOCKET', '#eafff6', '#0f3a36');
    // The last letter of the slogan is on order.
    p.rect(120, 7, 12, 13, '#7ff0b4');
    p.rect(123, 5, 2, 3, '#7ff0b4');
    p.rect(127, 5, 2, 3, '#7ff0b4');
    p.rect(124, 11, 4, 1, '#1f5f58');
    pane(p, 8, 30, 86, 48, '#4f6f73');
    for (const [i, id] of (['lunchbox', 'kettle', 'monsoon'] as const).entries()) stamp(p, showpiece(id, i % 2), 2, 24 + i * 27, 71);
    reflection(p, 8, 30, 86, 48);
    doors(p, 99, 32, 28, 54, '#7ff0b4');
    p.rect(132, 32, 26, 44, '#d3deda');
    p.rect(134, 34, 22, 22, '#26343b');
    label(p, 145, 37, 'RANGE', '#7ff0b4');
    label(p, 145, 44, '100', '#7ff0b4');
    label(p, 145, 50, 'KM*', '#7ff0b4');
    label(p, 145, 60, 'DOWN', '#6d7d79');
    label(p, 145, 66, 'HILL', '#6d7d79');
    p.rect(2, 78, 96, 8, '#c3d0cb');
    label(p, 52, 79, 'SILENCE FROM 7560', '#1f5f58');
  },
  lit: p => {
    p.rect(8, 30, 86, 38, '#c8fff0', 0.28);
    p.rect(2, 23, 160, 2, '#bfffe0');
    p.rect(120, 7, 12, 13, '#bfffe0', 0.7);
  },
};

const charger = (works: boolean): Piece => ({
  w: 16, h: 34, outline: true, solid: [[-5, -4, 10, 4]], shade: 14, lamps: works ? [{ x: 0, y: -24, scale: 0.18, tint: 0x7ff0b4 }] : [],
  draw: (p) => {
    p.box(3, 3, 10, 29, '#e9efec', '#ffffff', '#aebbb7');
    p.rect(4, 5, 8, 7, '#1c2a2c');
    if (works) p.rect(5, 7, 6, 3, '#7ff0b4');
    else p.line(5, 6, 10, 10, '#c43c33');
    p.rect(5, 14, 6, 2, '#1f5f58');
    if (works) for (const [x, y] of [[13, 16], [14, 18], [14, 22], [13, 25], [11, 27], [9, 26]]) p.rect(x, y, 2, 3, INK);
    else {
      p.rect(2, 17, 12, 9, '#f3ead2');
      label(p, 8, 19, 'NO', '#c43c33');
    }
  },
});

const HAPPY = ['#e0552c', '#f2bd37', '#3f8f9a', '#d84a7c'];

/** Glass, flags, and an arch of balloons that comes down on Mondays. */
const familyFront: Piece = {
  w: 232, h: 124, outline: true, solid: [[-114, -34, 228, 34]], shade: 234,
  lamps: [{ x: -70, y: -34, scale: 0.8 }, { x: 0, y: -30, scale: 0.6 }, { x: 70, y: -34, scale: 0.8 }],
  draw: (p) => {
    p.box(2, 22, 228, 100, '#eee8dc', '#ffffff', '#b9ad98');
    p.rect(2, 22, 228, 22, '#26549a');
    p.rect(2, 43, 228, 2, '#f2bd37');
    title(p, 116, 27, 'HAPPY FAMILY MOTORS', '#ffffff', '#14305c');
    pane(p, 8, 50, 88, 60);
    pane(p, 136, 50, 88, 60);
    stamp(p, showpiece('sparrow', 1), 4, 34, 98);
    stamp(p, showpiece('banker', 0), 28, 72, 90);
    stamp(p, showpiece('tiptoe', 0), 12, 200, 98);
    stamp(p, showpiece('hum', 0), 20, 162, 90);
    reflection(p, 8, 50, 88, 60);
    reflection(p, 136, 50, 88, 60);
    doors(p, 98, 54, 36, 68);
    balloons(p, 116, 118, 27, 66);
    p.rect(2, 110, 92, 12, '#d8cfbc');
    p.rect(138, 110, 92, 12, '#d8cfbc');
    label(p, 48, 113, 'SERVICE WITH A SEAT', '#26549a');
    label(p, 184, 113, 'BRING YOUR MOTHER', '#26549a');
    for (let i = 0; i < 7; i++) flag(p, 14 + i * 34, 2, HAPPY[i % 4]);
  },
  lit: p => {
    p.rect(8, 50, 88, 50, '#fff1c8', 0.3);
    p.rect(136, 50, 88, 50, '#fff1c8', 0.3);
    p.rect(2, 43, 228, 2, '#ffe07a');
  },
};

function balloons(p: Pix, cx: number, foot: number, half: number, high: number): void {
  for (let i = 0; i <= 26; i++) {
    const angle = Math.PI * i / 26;
    const [x, y] = [Math.round(cx - Math.cos(angle) * half), Math.round(foot - Math.sin(angle) * high)];
    p.oval(x, y, 3, 3, HAPPY[i % 4]);
    p.dot(x - 1, y - 2, '#ffffff');
  }
}

function flag(p: Pix, x: number, y: number, color: string): void {
  p.rect(x, y, 1, 21, '#8d959c');
  p.rect(x + 1, y + 1, 13, 8, color);
  p.rect(x + 1, y + 1, 13, 1, '#ffffff', 0.4);
  p.rect(x + 11, y + 4, 3, 3, '#ffffff', 0.25);
}

/** Firoz’s office: a desk, a fan, a poem and the keys to everything. */
const usedHut: Piece = {
  w: 74, h: 64, outline: true, solid: [[-35, -18, 70, 18]], shade: 74, lamps: [{ x: 0, y: -20, scale: 0.45, tint: 0xffd48a }],
  draw: (p) => {
    p.box(4, 20, 66, 42, '#3f8f8a', '#7fc4bc', '#27605c');
    tin(p, 1, 13, 72, 9, '#a9b2b4', '#d3dadc', '#7a8488');
    p.rect(6, 1, 62, 13, '#5a2350');
    label(p, 37, 2, 'SECOND LOVE', '#ffd6e8');
    label(p, 37, 8, 'MOTORS', '#f2bd37');
    p.rect(9, 27, 24, 17, '#22383a');
    p.rect(12, 34, 9, 7, '#b98a62');
    for (let i = 0; i < 5; i++) p.rect(11 + i * 4, 29, 1, 3 + i % 2, '#e8c25a');
    p.rect(8, 44, 26, 2, '#7fc4bc');
    p.rect(42, 27, 18, 35, '#5a4030');
    p.rect(44, 29, 14, 31, '#7a5a42');
    p.rect(55, 43, 2, 3, '#e8c25a');
    p.rect(6, 49, 34, 9, '#f3ead2');
    label(p, 23, 51, 'NO TEARS', '#8e2f2a');
  },
  lit: p => p.rect(9, 27, 24, 17, '#ffd48a', 0.55),
};

const usedSign: Piece = {
  w: 60, h: 44, outline: true, solid: [[-26, -4, 52, 4]], shade: 52,
  draw: (p) => {
    for (const x of [6, 52]) p.rect(x, 20, 2, 23, '#6d4a34');
    p.rect(1, 1, 58, 26, '#f2bd37');
    p.rect(3, 3, 54, 22, '#5a2350');
    label(p, 30, 5, 'EVERY CAR', '#fff1cf');
    label(p, 30, 12, 'HAS LOVED', '#fff1cf');
    label(p, 30, 19, 'BEFORE', '#ffd6e8');
  },
};

/** Strung from pole to pole, a little lower every year. */
const bunting: Piece = {
  w: 212, h: 46, lamps: [{ x: -60, y: -20, scale: 0.25 }, { x: 0, y: -20, scale: 0.25 }, { x: 60, y: -20, scale: 0.25 }],
  draw: (p) => {
    for (const x of [1, 105, 210]) p.rect(x, 2, 1, 44, '#6d7a80');
    for (const [from, to] of [[2, 105], [106, 210]] as const) {
      wire(p, from, 4, to, 4, 9, '#5b5458');
      for (const [i, [x, y]] of bulbs(from, 4, to, 4, 9, 8).entries()) {
        const color = ['#e0552c', '#f2bd37', '#3f8f9a', '#d84a7c', '#eee8dc'][i % 5];
        for (let row = 0; row < 5; row++) p.rect(x - 2 + Math.floor(row / 2), y + 1 + row, 5 - Math.floor(row / 2) * 2, 1, color);
      }
    }
  },
  lit: p => shine(p, [...bulbs(2, 4, 105, 4, 9, 16), ...bulbs(106, 4, 210, 4, 9, 16)]),
};

/** Corrugated, repainted for every sale. */
const yardGate: Piece = {
  w: 122, h: 62, outline: true, solid: [[-60, -6, 14, 6], [46, -6, 14, 6]], shade: 20, lamps: [{ x: 0, y: -44, scale: 0.5, tint: 0xffe2a8 }],
  draw: (p) => {
    for (const x of [2, 106]) p.box(x, 14, 14, 47, '#8d959c', '#c9d0d3', '#5b6368');
    p.rect(2, 2, 118, 20, '#f2bd37');
    p.rect(4, 4, 114, 16, '#23272d');
    title(p, 61, 7, 'AUCTION YARD', '#f2bd37');
    for (let x = 2; x < 118; x += 12) p.rect(x, 22, 6, 3, '#23272d');
    board(p, 3, 34, 12, 11, '#f3ead2', 'NO', '#8e2f2a');
    board(p, 107, 34, 12, 11, '#f3ead2', '11', '#26343b');
  },
  lit: p => title(p, 61, 7, 'AUCTION YARD', '#ffe27a'),
};

const yardFence: Piece = {
  w: 64, h: 30, solid: [[-32, -5, 64, 5]],
  draw: (p) => {
    tin(p, 0, 2, 64, 26, '#7f98a0', '#a9c0c6', '#5a727a');
    for (const x of [0, 31, 62]) p.rect(x, 0, 2, 30, '#5b4a3c');
  },
};

/** Where Bhushan stands, with a hammer that has never hit a nail. */
const rostrum: Piece = {
  w: 62, h: 66, outline: true, solid: [[-26, -13, 52, 13]], shade: 60, lamps: [{ x: 0, y: -36, scale: 0.4, tint: 0xffe2a8 }],
  draw: (p) => {
    for (const x of [4, 56]) p.rect(x, 10, 2, 48, '#6d4a34');
    awning(p, 1, 4, 60, 9, '#c8453a', '#fff1cf');
    p.box(3, 48, 56, 16, '#8d6244', '#b98a62', '#5d3d28');
    p.box(20, 36, 22, 17, '#a5754e', '#d3a878', '#6d4a34');
    label(p, 31, 42, 'SOLD', '#fff1cf');
    p.rect(35, 34, 7, 3, '#5d3d28');
    p.rect(41, 35, 6, 1, '#c98f5a');
    p.rect(6, 53, 50, 1, '#5d3d28');
  },
};

const bench: Piece = {
  w: 46, h: 12, solid: [[-22, -4, 44, 4]], shade: 44,
  draw: (p) => {
    p.box(1, 2, 44, 4, '#a5754e', '#d3a878', '#6d4a34');
    for (const x of [4, 38]) p.rect(x, 6, 3, 5, '#6d4a34');
  },
};

/** Four bricks. */
const bricks: Piece = {
  w: 40, h: 16,
  draw: (p) => {
    for (const [x, y] of [[2, 1], [30, 1], [2, 9], [30, 9]]) p.box(x, y, 8, 5, '#a8513a', '#d08a6a', '#6d2f22');
  },
};

const flowerpots: Piece = { w: 26, h: 12, solid: [[-12, -4, 24, 4]], draw: p => [0, 9, 18].forEach((x, i) => pot(p, x, 1, '#4f8245', ['#f0a0b8', '#f6d24a', '#fff6d8'][i])) };

/** Everything the vehicle trade has built in the city. */
export const fronts: PieceSet = {
  'wheels-front': wheelsFront, 'socket-front': socketFront, 'charger': charger(true), 'charger-dead': charger(false), 'family-front': familyFront,
  'used-hut': usedHut, 'used-sign': usedSign, 'used-bunting': bunting, 'yard-gate': yardGate, 'yard-fence': yardFence, 'yard-rostrum': rostrum, 'yard-bench': bench,
};
/** Old rail, painted once for a visit. Two of them keep cars out of the lane. */
const post: Piece = {
  w: 6, h: 15,
  draw: (p) => {
    p.rect(0, 13, 6, 2, '#6d5f54');
    p.rect(1, 1, 4, 12, '#1d1719');
    p.rect(2, 0, 2, 13, '#e3c14b');
    for (const y of [4, 9]) p.rect(2, y, 2, 3, '#35302f');
  },
};

/** Pieces that come and go. */
export const oddments = { bricks, flowerpots, post };
