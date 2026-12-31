import type { Pix } from '../pix.ts';
import { INK, label, title, type Piece, type PieceSet } from './kit.ts';

const CONCRETE = { base: '#b9b3a6', light: '#d9d4c6', dark: '#8b8579', deep: '#6b665d' };
const LINE = '#2f6fb0';

/** One span of the elevated line, 14 metres long. The train runs between this and its parapet. */
const track: Piece = {
  w: 184, h: 40,
  draw: (p) => {
    p.rect(0, 0, 184, 40, '#6f6a66');
    p.rect(0, 0, 184, 4, CONCRETE.light);
    p.rect(0, 4, 184, 2, CONCRETE.deep);
    p.specks(0, 6, 184, 34, ['#5b5653', '#837d77', '#4c4744'], 900, 5);
    for (const y of [11, 26]) {
      for (let x = 2; x < 184; x += 8) p.rect(x, y - 1, 3, 9, '#4d4742');
      for (const rail of [y, y + 6]) {
        p.rect(0, rail, 184, 1, '#c9ced0');
        p.rect(0, rail + 1, 184, 1, '#3f3a3a');
      }
    }
    p.rect(0, 21, 184, 1, '#55504d');
    for (const x of [46, 138]) p.rect(x, 2, 2, 5, '#50575b');
    p.rect(0, 5, 184, 1, '#2d2a2c');
  },
};

/** Its near wall and the underside, drawn over the train's wheels. */
const parapet: Piece = {
  w: 184, h: 24,
  draw: (p) => {
    p.rect(0, 0, 184, 3, CONCRETE.light);
    p.rect(0, 3, 184, 15, CONCRETE.base);
    p.rect(0, 6, 184, 3, LINE);
    p.rect(0, 6, 184, 1, '#6fa3d6');
    p.rect(0, 15, 184, 3, CONCRETE.dark);
    p.rect(0, 18, 184, 5, CONCRETE.deep);
    p.rect(0, 23, 184, 1, INK);
    for (let x = 0; x < 184; x += 23) {
      p.rect(x, 3, 1, 15, CONCRETE.dark);
      p.rect(x + 1, 3, 1, 15, CONCRETE.light);
    }
    // Where every monsoon has left its signature.
    for (let x = 9; x < 184; x += 31) p.rect(x, 9, 2, 6 + x % 5, '#7f796d', 0.5);
  },
};

const pier: Piece = {
  w: 52, h: 80, solid: [[-9, -9, 18, 9]], shade: 34,
  draw: (p) => {
    for (let i = 0; i < 14; i++) p.rect(Math.max(0, i * 1.4), i, 52 - 2 * Math.max(0, i * 1.4), 1, i < 2 ? CONCRETE.deep : CONCRETE.dark);
    p.rect(17, 12, 18, 66, CONCRETE.base);
    p.rect(17, 12, 3, 66, CONCRETE.light);
    p.rect(30, 12, 5, 66, CONCRETE.dark);
    p.rect(17, 12, 18, 6, CONCRETE.deep, 0.5);
    p.box(14, 72, 24, 8, CONCRETE.base, CONCRETE.light, CONCRETE.deep);
    for (let x = 14; x < 38; x += 6) p.rect(x, 76, 3, 3, '#e0b13a');
    p.rect(16, 12, 1, 60, INK, 0.6);
    p.rect(35, 12, 1, 60, INK, 0.6);
  },
};

const BILLS = [['#e8c34a', '#7a1f1b'], ['#d9e4e0', '#2d4678'], ['#e58c6a', '#3a2230'], ['#a9cbb0', '#2b5634']];

/** The number everyone in West Delhi gives as an address, and whatever is stuck below it this month. */
export function pillarSign(number: number): Piece {
  return {
    w: 18, h: 40,
    draw: (p) => {
      p.box(1, 0, 16, 9, '#1f5a8f', '#7fb0d8', '#143a5e');
      label(p, 9, 2, String(number), '#ffffff');
      for (let i = 0; i < 2; i++) {
        const [paper, ink] = BILLS[(number + i * 3) % BILLS.length];
        const [x, y] = [2 + (number * 3 + i * 5) % 5, 13 + i * 13];
        p.rect(x, y, 10, 11, paper);
        p.rect(x + 1, y + 1, 8, 3, ink);
        for (const dy of [5, 7, 9]) p.rect(x + 1, y + dy, 8 - dy % 3, 1, ink, 0.6);
        p.rect(x + 8, y + 9, 3, 2, CONCRETE.dark);
      }
    },
  };
}

/** Green board over the avenue, bolted to the parapet. */
const gantry: Piece = {
  w: 102, h: 27, outline: true,
  draw: (p) => {
    p.box(1, 1, 100, 25, '#1f6a4a', '#d9efe0', '#d9efe0');
    p.rect(1, 1, 1, 25, '#d9efe0');
    p.rect(100, 1, 1, 25, '#d9efe0');
    label(p, 51, 4, 'RING ROAD', '#ffffff');
    p.text(5, 11, 'CRICKET', '#ffffff');
    p.text(5, 18, 'FOOD STREET', '#ffe27a');
    p.text(71, 11, 'GARDEN', '#ffffff');
    p.text(63, 18, 'SECTOR 9', '#ffffff');
    p.rect(56, 11, 1, 10, '#ffffff');
    for (let i = 1; i < 4; i++) for (const side of [-1, 1]) p.dot(56 + side * i, 21 - i, '#ffffff');
  },
};

/** Ticket hall at street level, tucked under the platforms. */
const hall: Piece = {
  w: 164, h: 60, solid: [[-82, -34, 52, 34], [-30, -34, 112, 20], [30, -14, 52, 14]], shade: 160,
  lamps: [{ x: 0, y: -8, scale: 0.42, tint: 0xd8f0ff }, { x: -56, y: -10, scale: 0.36, tint: 0xffe2a8 }],
  draw: (p) => {
    p.rect(0, 0, 164, 60, '#5c646c');
    p.rect(0, 0, 164, 9, '#3d434b');
    hallFront(p);
    gates(p);
    stairs(p);
    p.rect(0, 0, 2, 60, '#c9ced0');
    p.rect(162, 0, 2, 60, '#7d848a');
  },
  lit: (p) => {
    p.rect(9, 27, 34, 15, '#ffe9a8', 0.55);
    for (const x of [58, 78, 98]) p.rect(x, 22, 10, 1, '#f4fbff', 0.9);
    p.rect(62, 28, 15, 7, '#ffb46a', 0.3);
    p.rect(87, 27, 19, 9, '#fff1cf', 0.35);
    for (let y = 0; y < 5; y++) p.rect(53, 23 + y * 5, 58, 5, '#cfefff', 0.22 - y * 0.04);
    p.rect(8, 11, 148, 9, '#8fd0ff', 0.24);
  },
};

function hallFront(p: Pix): void {
  p.rect(2, 9, 160, 12, '#f4f6f4');
  p.rect(2, 9, 160, 2, LINE);
  p.rect(2, 19, 160, 2, '#a9b2b6');
  emblem(p, 12, 15);
  label(p, 62, 13, 'UTTAM NAGAR METRO', '#1f3f6a');
  label(p, 134, 13, 'LINE 3', LINE);
  p.rect(2, 21, 50, 38, '#8fa7b2');
  p.box(7, 25, 38, 19, '#3a4a56', '#d5dadb', '#2a333b');
  for (const x of [11, 24]) {
    p.rect(x, 33, 9, 10, x === 11 ? '#3f6fb0' : '#7a3550');
    p.rect(x + 1, 28, 6, 5, '#a87048');
    p.rect(x + 1, 27, 6, 2, '#211b1a');
  }
  p.box(5, 43, 42, 5, '#d5dadb', '#ffffff', '#7f8a90');
  p.box(7, 50, 38, 8, '#e0b13a', '#f3d47a', '#94683f');
  label(p, 26, 52, 'TICKETS', '#4a2a1a');
}

/** Red, white and a tunnel: an emblem that is nobody's trademark. */
function emblem(p: Pix, x: number, y: number): void {
  p.oval(x, y, 4, 3, '#c43c33');
  p.oval(x, y, 2, 2, '#ffffff');
  p.rect(x - 1, y - 1, 3, 3, '#1f3f6a');
}

function gates(p: Pix): void {
  p.rect(52, 21, 60, 39, '#d7dfe0');
  p.rect(52, 21, 60, 3, '#6d747b');
  for (let x = 52; x < 112; x += 10) p.rect(x, 24, 1, 22, '#bcc6c8');
  p.rect(52, 46, 60, 14, '#a9aeb0');
  p.box(60, 26, 20, 11, '#1c2430', '#565c68', '#10141a');
  p.rect(62, 28, 12, 1, '#ff9a4a');
  p.rect(62, 31, 15, 1, '#7ee08d');
  p.rect(62, 34, 9, 1, '#ff9a4a');
  p.box(86, 26, 21, 11, '#f3ead2', '#ffffff', '#8f8374');
  p.rect(88, 31, 16, 1, LINE);
  for (const x of [89, 94, 99, 103]) p.dot(x, 30, '#c43c33');
  for (let i = 0; i < 5; i++) {
    const x = 54 + i * 12;
    p.box(x, 42, 5, 16, '#d5dadb', '#ffffff', '#8d959c');
    p.rect(x + 1, 44, 3, 2, i === 3 ? '#d2453a' : '#4fbf6a');
    if (i < 4) p.rect(x + 6, 47, 5, 5, '#c43c33', 0.85);
  }
}

function stairs(p: Pix): void {
  p.rect(112, 21, 50, 39, '#4a545e');
  for (let i = 0; i < 12; i++) {
    p.rect(116 + i * 3, 56 - i * 3, 46 - i * 3, 3, i % 2 ? '#aab2b5' : '#959da1');
    p.rect(116 + i * 3, 56 - i * 3, 46 - i * 3, 1, '#d5dadb');
  }
  p.line(114, 50, 150, 14, '#e8edee');
  p.line(114, 51, 150, 15, '#6d747b');
  for (let i = 0; i < 4; i++) p.rect(118 + i * 9, 46 - i * 9 + 1, 1, 9, '#c9ced0');
  p.rect(152, 21, 10, 39, '#2f6fb0', 0.35);
  p.line(153, 40, 160, 28, '#cfe6f2');
}

/** The roof over the platforms. The train is hidden for a moment, which is half the pleasure of trains. */
const canopy: Piece = {
  w: 200, h: 64,
  draw: (p) => {
    for (let y = 0; y < 27; y++) p.rect(4 - Math.min(4, y / 2), y, 192 + 2 * Math.min(4, y / 2), 1, y < 3 ? '#eef4f5' : y < 12 ? '#c3d3da' : y < 21 ? '#a3b8c2' : '#8399a5');
    for (let x = 8; x < 200; x += 16) {
      p.rect(x, 0, 2, 27, '#6d828e');
      p.rect(x + 2, 1, 1, 25, '#e4eef0');
    }
    for (let x = 14; x < 190; x += 32) p.rect(x, 8, 10, 7, '#5f8fae');
    p.rect(0, 27, 200, 2, '#41525c');
    for (let x = 6; x < 200; x += 31) {
      p.rect(x, 29, 3, 13, '#5d6b74');
      p.rect(x, 29, 1, 13, '#a9b8bf');
    }
    p.rect(0, 40, 200, 2, '#eef4f5');
    nameboard(p);
  },
  lit: (p) => {
    for (let x = 12; x < 196; x += 31) p.rect(x, 29, 22, 2, '#fff3cf', 0.8);
    p.rect(0, 29, 200, 11, '#ffe9b0', 0.2);
    p.rect(44, 44, 112, 14, '#bfe4ff', 0.35);
  },
};

function nameboard(p: Pix): void {
  p.rect(0, 42, 200, 18, '#dfe5e4');
  p.rect(0, 58, 200, 6, CONCRETE.deep);
  for (let x = 0; x < 200; x += 12) p.rect(x, 42, 1, 16, '#b7c0c1');
  p.box(42, 43, 116, 16, '#1f3f6a', '#8fb8dc', '#142a47');
  title(p, 104, 46, 'UTTAM NAGAR', '#ffffff');
  emblem(p, 49, 51);
  for (const [x, w, text] of [[4, 34, 'NO SPIT'], [160, 37, 'MIND GAP']] as const) {
    p.box(x, 45, w, 11, '#f0b92e', '#ffe27a', '#a5812f');
    label(p, x + w / 2, 48, text, '#4a2a1a');
  }
}

/** A coach in silver and blue. Frame 0 has the driver's cab on the right; flip it for the other end. */
const coach: Piece = {
  w: 150, h: 34, frames: 2,
  draw: (p, frame) => {
    const cab = frame === 0;
    p.rect(1, 0, 148, 10, '#cfd8da');
    p.rect(1, 0, 148, 2, '#f4f8f8');
    p.rect(1, 9, 148, 1, '#8d9a9f');
    for (const x of [24, 62, 100]) p.box(x, 2, 26, 5, '#a9b5b9', '#dfe7e8', '#7c898e');
    p.rect(1, 10, 148, 20, '#e4eaea');
    p.rect(1, 23, 148, 4, LINE);
    p.rect(1, 27, 148, 3, '#8d9a9f');
    p.rect(3, 30, 144, 4, '#2c2d33');
    for (const x of [14, 28, 112, 126]) p.oval(x, 32, 2, 1, '#6f757b');
    for (const x of COACH_DOORS) {
      p.rect(x, 11, 14, 17, '#c3ced1');
      p.rect(x + 7, 11, 1, 17, '#5f6b71');
      for (const dx of [2, 9]) p.rect(x + dx, 13, 4, 7, '#2f4350');
    }
    for (const x of COACH_WINDOWS) {
      p.rect(x, 12, 16, 8, '#2f4350');
      p.line(x + 3, 19, x + 8, 12, '#5d7d8d');
      for (let i = 0; i < 3; i++) if ((x + i * 5) % 4) rider(p, x + 1 + i * 5, x + i);
    }
    p.rect(0, 2, 1, 28, '#3a3d44');
    if (!cab) p.rect(149, 2, 1, 28, '#3a3d44');
    else {
      p.rect(142, 10, 7, 20, '#e0452f');
      p.rect(143, 12, 5, 8, '#1f2d38');
      p.line(144, 19, 147, 12, '#6f93a6');
      p.rect(147, 24, 2, 2, '#fff3b0');
    }
  },
  lit: (p) => {
    for (const x of COACH_DOORS) for (const dx of [2, 9]) p.rect(x + dx, 13, 4, 7, '#ffe9a8', 0.75);
    for (const x of COACH_WINDOWS) p.rect(x, 12, 16, 8, '#fff0bd', 0.7);
  },
};

const COACH_DOORS = [8, 46, 84, 122];
const COACH_WINDOWS = [26, 64, 102];
const COMMUTERS = ['#c44d44', '#dfac44', '#6fa58a', '#e8e6df', '#8a5ac0'];

function rider(p: Pix, x: number, seed: number): void {
  p.rect(x, 15, 3, 3, ['#a87048', '#b97f56', '#8f5b38'][seed % 3]);
  p.rect(x, 14, 3, 1, '#17110f');
  p.rect(x, 18, 4, 2, COMMUTERS[seed % COMMUTERS.length]);
}

/** What the train leaves on the ground as it goes over. */
export const trainShade: Piece = {
  w: 150, h: 34,
  draw: (p) => { for (let y = 0; y < 34; y++) p.rect(0, y, 150, 1, '#19142e', 0.3 * Math.min(1, (y + 1) / 5, (34 - y) / 5)); },
};

export const station: PieceSet = { track, parapet, pier, gantry, hall, canopy, coach };
