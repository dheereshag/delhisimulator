import { ROOMS, type RoomId } from '../life/garage/rooms.ts';
import { INK, label, pot, title } from './landmarks/kit.ts';
import type { Pix, Sprite } from './pix.ts';

const HEIGHT = 300;

/** Floor tiles with a shine that comes from the front door. */
function tiles(p: Pix, w: number, top: number, [tw, th]: readonly [number, number], [base, light, joint]: readonly [string, string, string], checks = false): void {
  p.rect(0, top, w, HEIGHT - top, base);
  for (let row = 0; top + row * th < HEIGHT; row++) for (let i = 0; i * tw < w; i++) {
    const [x, y] = [i * tw, top + row * th];
    if (checks ? (i + row) % 2 : (i * 5 + row * 3) % 7 === 0) p.rect(x, y, tw, th, light);
    p.rect(x, y, 1, th, joint, 0.5);
    p.rect(x, y, tw, 1, joint, 0.5);
  }
  p.rect(0, top, w, 5, INK, 0.22);
  p.rect(0, top + 5, w, 5, INK, 0.1);
}

function wall(p: Pix, w: number, h: number, color: string, band: string, trim: string): void {
  p.rect(0, 0, w, h, color);
  p.rect(0, 0, w, 6, INK, 0.35);
  p.rect(0, h - 26, w, 26, band);
  p.rect(0, h - 27, w, 1, trim);
  p.rect(0, h - 3, w, 3, INK, 0.45);
}

/** Daylight on the floor from the way out. */
function daylight(p: Pix, cx: number, color: string): void {
  for (let i = 0; i < 44; i++) p.rect(cx - 16 - i * 0.7, HEIGHT - 44 + i, 32 + i * 1.4, 1, color, 0.05 + i * 0.004);
}

function mat(p: Pix, cx: number, words: string, color: string, ink: string): void {
  p.rect(cx - 25, HEIGHT - 17, 50, 14, INK, 0.3);
  p.rect(cx - 26, HEIGHT - 18, 50, 14, color);
  p.rect(cx - 24, HEIGHT - 16, 46, 10, '#ffffff', 0.12);
  label(p, cx - 1, HEIGHT - 13, words, ink);
}

/** Low plinth, light on top, for something to stand on. */
function plinth(p: Pix, cx: number, y: number, w: number, h: number, top: string, side: string, rim: string): void {
  p.oval(cx, y + 5, w / 2 + 3, h / 2 + 2, INK, 0.2);
  p.oval(cx, y + 3, w / 2, h / 2, side);
  p.oval(cx, y, w / 2, h / 2, rim);
  p.oval(cx, y, w / 2 - 1, h / 2 - 1, top);
  p.oval(cx - w / 8, y - 1, w / 3, h / 4, '#ffffff', 0.18);
}

function poster(p: Pix, x: number, y: number, w: number, h: number, ground: string, words: readonly string[], ink: string): void {
  p.rect(x + 1, y + 1, w, h, INK, 0.35);
  p.rect(x, y, w, h, '#f3ead2');
  p.rect(x + 1, y + 1, w - 2, h - 2, ground);
  words.forEach((line, i) => label(p, x + w / 2, y + 4 + i * 8, line, ink));
}

function counter(p: Pix, cx: number, y: number, w: number, color: string, light: string, dark: string): void {
  p.rect(cx - w / 2 + 2, y - 1, w, 4, INK, 0.25);
  p.box(cx - w / 2, y - 22, w, 22, color, light, dark);
  p.rect(cx - w / 2, y - 26, w, 5, light);
  p.rect(cx - w / 2, y - 22, w, 1, dark);
}

function clipboard(p: Pix, x: number, y: number): void {
  p.box(x, y, 13, 6, '#9aa2a8', '#c9d0d3', '#5b6368');
  p.rect(x + 1, y + 1, 11, 4, '#f4f3e8');
  p.rect(x + 1, y + 2, 11, 1, '#c5dcc0');
  p.rect(x + 1, y + 4, 11, 1, '#c5dcc0');
}

function lampRow(p: Pix, xs: readonly number[], y: number, color: string): void {
  for (const x of xs) {
    p.rect(x, 0, 1, y, INK);
    p.rect(x - 4, y, 9, 3, '#33302f');
    p.rect(x - 3, y + 3, 7, 1, color);
    for (let i = 0; i < 26; i++) p.rect(x - 4 - i * 0.6, y + 4 + i, 9 + i * 1.2, 1, color, 0.12 - i * 0.004);
  }
}

// --- The four of them ---

/** Tiles from 1987, tyres on the wall, and a board with every key but the one that is wanted. */
function wheels(p: Pix, w: number, top: number, door: number): void {
  wall(p, w, top, '#e6c79a', '#a8513a', '#f3e2bd');
  tiles(p, w, top, [20, 12], ['#c9b08c', '#a8765c', '#8d6a4e'], true);
  p.rect(0, 14, w, 16, '#8e2f2a');
  title(p, w / 2, 17, 'WHAT YOU EARN IS WHAT YOU RIDE', '#ffe9b8', '#4c1512');
  for (let i = 0; i < 7; i++) for (const x of [30 + i * 13, w - 112 + i * 13]) {
    p.oval(x, 48, 6, 10, '#26221f');
    p.oval(x, 48, 3, 6, '#e6c79a');
  }
  poster(p, 136, 38, 44, 30, '#3f8f9a', ['65 KM', 'PER LITRE', 'IF ALONE'], '#fff1cf');
  poster(p, 376, 38, 44, 30, '#f2bd37', ['HELMET', 'FREE', 'HEAD NOT'], '#5b3018');
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    p.rect(248 + i * 7, 40 + row * 9, 1, 2, '#5b3018');
    if ((i * 5 + row) % 8) p.rect(247 + i * 7, 42 + row * 9, 3, 4, ['#c9cfd4', '#e8c25a'][(i + row) % 2]);
  }
  p.rect(222, 36, 18, 24, '#f3ead2');
  p.rect(222, 36, 18, 9, '#c43c33');
  p.text(228, 48, '14', '#33302f');
  counter(p, w / 2, 158, 84, '#7d4a2c', '#b57c48', '#4c2a18');
  clipboard(p, 252, 132);
  p.rect(300, 126, 12, 8, '#33302f');
  p.rect(302, 128, 8, 3, '#9fd8b0');
  p.box(286, 128, 7, 6, '#d9d4c8', '#ffffff', '#8a857a');
  for (const x of [142, 426]) {
    p.rect(x - 98, 176, 196, 16, '#8e2f2a', 0.55);
    p.rect(x - 98, 176, 196, 1, '#e8c25a', 0.7);
    p.rect(x - 98, 191, 196, 1, '#e8c25a', 0.7);
  }
  bench(p, 90, 262, '#a5754e');
  tyreStack(p, 500, 268);
  daylight(p, door, '#fff1c8');
  mat(p, door, 'WELCOME', '#5a4030', '#e8c25a');
  lampRow(p, [142, 280, 426], 8, '#ffe2a8');
}

function bench(p: Pix, x: number, y: number, color: string): void {
  p.rect(x - 24, y, 50, 3, INK, 0.2);
  p.box(x - 25, y - 10, 50, 5, color, '#d3a878', '#6d4a34');
  for (const dx of [-21, 18]) p.rect(x + dx, y - 5, 3, 6, '#6d4a34');
}

function tyreStack(p: Pix, x: number, y: number): void {
  p.oval(x + 1, y, 13, 5, INK, 0.25);
  for (let i = 0; i < 4; i++) {
    p.oval(x + (i % 2), y - 4 - i * 5, 11, 4, '#2b2726');
    p.oval(x + (i % 2), y - 5 - i * 5, 10, 3, '#46403e');
    p.oval(x + (i % 2), y - 5 - i * 5, 5, 1, '#1d1719');
  }
}

/** White, round-cornered and sure of itself, with one extension lead doing all the work. */
function electric(p: Pix, w: number, top: number, door: number): void {
  wall(p, w, top, '#e3ebe7', '#cfdbd6', '#ffffff');
  tiles(p, w, top, [26, 16], ['#d9dfdc', '#e6ebe8', '#b7c2bd']);
  p.rect(0, 15, w, 2, '#7ff0b4');
  title(p, w / 2, 24, 'WE DO NOT SELL SCOOTERS', '#1f5f58');
  label(p, w / 2, 38, 'WE SELL SCOOTERS THAT ARE QUIET ABOUT IT', '#5f7f78');
  p.box(16, 50, 74, 28, '#1c2a2c', '#3c5054', '#0f1718');
  for (let i = 0; i < 9; i++) p.rect(22 + i * 7, 72 - (i * 5 + 3) % 15, 4, (i * 5 + 3) % 15, i % 3 ? '#7ff0b4' : '#4fae8c');
  p.rect(20, 73, 66, 1, '#5f7f78');
  poster(p, 104, 50, 50, 28, '#1f5f58', ['ROAD TAX', 'NIL', 'SALES TAX 5'], '#c8fff0');
  poster(p, 366, 50, 50, 28, '#7ff0b4', ['DO NOT', 'WATER THE', 'BATTERY'], '#1f5f58');
  for (let i = 0; i < 4; i++) {
    const x = 432 + i * 18;
    p.box(x, 50, 14, 24, '#f4f8f6', '#ffffff', '#a9b7b1');
    p.rect(x + 3, 54, 8, 4, i === 2 ? '#c43c33' : '#7ff0b4');
    p.rect(x + 5, 62, 4, 6, '#33413f');
  }
  // It all ends in one white block with a burn mark.
  p.line(439, 74, 439, 118, '#33413f');
  p.line(439, 118, 470, 122, '#33413f');
  p.box(466, 119, 24, 6, '#f4f3e8', '#ffffff', '#a9a28e');
  p.rect(481, 121, 5, 3, '#6d4a34');
  counter(p, w / 2, 156, 70, '#f4f8f6', '#ffffff', '#a9b7b1');
  clipboard(p, 236, 130);
  p.box(276, 118, 14, 12, '#2a3638', '#5f7376', '#141c1d');
  p.rect(280, 126, 5, 3, '#c98f5a');
  for (const { x, y } of ROOMS.electric.stands) {
    plinth(p, x, y + 2, 62, 28, '#eef4f1', '#a9b7b1', '#7ff0b4');
  }
  pot(p, 24, 250, '#4f9a6c');
  pot(p, 34, 253, '#4f9a6c');
  daylight(p, door, '#f4fff8');
  mat(p, door, 'SHHH', '#1f5f58', '#7ff0b4');
}

/** A hall for people who came for one car and brought nine opinions. */
function family(p: Pix, w: number, top: number, door: number): void {
  wall(p, w, top, '#f3ead8', '#26549a', '#f2bd37');
  tiles(p, w, top, [30, 18], ['#d8d2c4', '#e6e0d2', '#b3ab98']);
  title(p, w / 2, 12, 'HAPPY FAMILY MOTORS', '#26549a');
  for (const [x, words, ground] of [[30, ['THE BOOT', 'HOLDS TWO', 'GRANDMAS'], '#d84a7c'], [104, ['FIVE SEATS', 'NINE', 'PEOPLE'], '#3f8f9a'], [650, ['ASK ABOUT', 'THE WEEK', 'YOU PAY'], '#c8562e'], [724, ['MOTHERS', 'TEST THE', 'REAR SEAT'], '#5f8f4a']] as const) {
    poster(p, x, 40, 62, 32, ground, words, '#fff8e4');
  }
  for (const x of [214, 536]) {
    p.box(x, 34, 90, 42, '#6f9fb8', '#d9eef4', '#8d8674');
    p.rect(x + 2, 60, 86, 14, '#8a9c6a');
    p.rect(x + 2, 66, 86, 8, '#69646c');
    for (const dx of [30, 60]) p.rect(x + dx, 35, 1, 40, '#f3ead8');
    for (let i = 0; i < 6; i++) p.rect(x + 6 + i * 15, 69, 7, 1, '#f0d28a');
  }
  counter(p, w / 2, 166, 110, '#b98a62', '#dcb48a', '#7d5a3c');
  clipboard(p, 372, 140);
  photograph(p, 442, 131);
  bottles(p, 392, 130);
  for (const [x, y] of [[96, 182], [224, 182], [132, 256], [586, 182], [716, 182], [660, 256]]) plinth(p, x, y + 2, 92, 40, '#eee8da', '#a89e88', '#f2bd37');
  sofa(p, 292, 252);
  sofa(p, 520, 252);
  for (const x of [330, 482]) balloonsOn(p, x, 222);
  daylight(p, door, '#fff6dc');
  mat(p, door, 'BRING ALL', '#26549a', '#f2bd37');
}

function photograph(p: Pix, x: number, y: number): void {
  p.box(x, y, 12, 9, '#7d5a3c', '#dcb48a', '#4c3423');
  p.rect(x + 2, y + 2, 8, 5, '#c9d8d4');
  for (const dx of [3, 5, 7]) p.rect(x + dx, y + 3, 1, 3, '#5a4030');
}

function bottles(p: Pix, x: number, y: number): void {
  for (let i = 0; i < 4; i++) {
    p.rect(x + i * 6, y + 2, 4, 8, ['#e0762c', '#4a2a20', '#e0762c', '#7fb84a'][i]);
    p.rect(x + 1 + i * 6, y - 1, 2, 3, '#d9eef4');
  }
}

function sofa(p: Pix, x: number, y: number): void {
  p.rect(x - 27, y, 56, 4, INK, 0.2);
  p.box(x - 28, y - 22, 56, 12, '#7a3550', '#a8567a', '#4c1f32');
  p.box(x - 28, y - 11, 56, 11, '#8a4060', '#b9688a', '#4c1f32');
  p.rect(x - 1, y - 10, 1, 9, '#4c1f32');
  p.box(x - 31, y - 15, 5, 15, '#7a3550', '#a8567a', '#4c1f32');
  p.box(x + 26, y - 15, 5, 15, '#7a3550', '#a8567a', '#4c1f32');
}

function balloonsOn(p: Pix, x: number, y: number): void {
  for (const [dx, dy, color] of [[-5, -28, '#e0552c'], [4, -32, '#f2bd37'], [1, -22, '#3f8f9a']] as const) {
    p.line(x, y, x + dx, y + dy, '#8d8674');
    p.oval(x + dx, y + dy, 4, 5, color);
    p.rect(x + dx - 2, y + dy - 3, 1, 2, '#ffffff', 0.8);
  }
  p.rect(x - 2, y - 1, 5, 3, '#8d8674');
}

/** So quiet that his shoes are the loudest thing in it. */
function marble(p: Pix, w: number, top: number, door: number): void {
  wall(p, w, top, '#33323b', '#24232b', '#b99a5e');
  p.rect(0, top, w, HEIGHT - top, '#dcd7cd');
  for (let row = 0; top + row * 34 < HEIGHT; row++) for (let i = 0; i * 60 < w; i++) slab(p, i * 60, top + row * 34, 60, Math.min(34, HEIGHT - top - row * 34), i * 7 + row * 13);
  p.rect(0, top, w, 6, INK, 0.3);
  title(p, w / 2, 34, 'BY APPOINTMENT', '#d9bd85');
  label(p, w / 2, 52, 'OR BY MISTAKE', '#8d8570');
  for (const x of [60, 236, 322, 458, 646, 736]) column(p, x, top);
  for (const x of [120, 560, 688]) {
    p.box(x - 34, 26, 68, 50, '#24232b', '#b99a5e', '#6d5a36');
    p.rect(x - 32, 28, 64, 46, '#3d4a55');
    for (let i = 0; i < 40; i++) p.rect(x - 30, 30 + i, 60, 1, i > 24 ? '#8a6f5a' : '#5f6d78', 0.4);
    p.line(x - 24, 62, x + 24, 56, '#d9bd85');
  }
  counter(p, w / 2, 172, 74, '#24232b', '#4a4854', '#141319');
  p.oval(w / 2 + 22, 146, 7, 3, '#d9bd85');
  p.oval(w / 2 + 22, 145, 5, 2, '#8fc3cc');
  clipboard(p, w / 2 - 28, 146);
  for (const { x, y } of ROOMS.marble.stands) {
    for (let i = 7; i > 0; i--) p.oval(x, y + 3, 38 + i * 4, 15 + i * 2, '#fff6dc', 0.07);
    plinth(p, x, y + 3, 96, 40, '#f4f1ea', '#a8a296', '#b99a5e');
  }
  ropes(p, 560, 252);
  daylight(p, door, '#ffffff');
  mat(p, door, 'SHOES', '#24232b', '#d9bd85');
}

function slab(p: Pix, x: number, y: number, w: number, h: number, seed: number): void {
  p.rect(x, y, w, h, seed % 3 ? '#e2ddd4' : '#d6d0c5');
  let [vx, vy] = [x + seed * 11 % w, y];
  while (vy < y + h) {
    p.dot(vx, vy, '#b3ab9d', 0.7);
    p.dot(vx + 1, vy, '#f7f4ee', 0.8);
    vx = Math.max(x, Math.min(x + w - 1, vx + ((seed + vy * 7) % 3) - (seed % 2)));
    vy++;
  }
  p.rect(x, y, w, 1, '#bfb7a9');
  p.rect(x, y, 1, h, '#bfb7a9');
}

function column(p: Pix, x: number, foot: number): void {
  p.box(x - 7, 8, 14, foot - 4, '#d9d3c7', '#f4f1ea', '#8d8576');
  p.rect(x - 7, 8, 3, foot - 4, '#f4f1ea');
  p.rect(x + 4, 8, 3, foot - 4, '#aaa293');
  p.rect(x - 9, 6, 18, 5, '#b99a5e');
  p.rect(x - 9, foot, 18, 5, '#b99a5e');
}

function ropes(p: Pix, cx: number, y: number): void {
  for (const x of [cx - 48, cx, cx + 48]) {
    p.rect(x - 1, y - 16, 2, 16, '#d9bd85');
    p.oval(x, y - 17, 2, 2, '#f3dfae');
    p.oval(x, y, 4, 1, '#8a6f3c');
  }
  for (const from of [cx - 48, cx]) for (let i = 0; i <= 48; i++) p.rect(from + i, y - 14 + 5 * Math.sin(Math.PI * i / 48), 1, 2, '#8e2f3a');
}

const PAINTERS: Record<RoomId, (p: Pix, w: number, top: number, door: number) => void> = { wheels, electric, family, marble };

const room = (id: RoomId): Sprite => {
  const { width, wall: top, door } = ROOMS[id];
  return { w: width, h: HEIGHT, draw: p => PAINTERS[id](p, width, top, door) };
};

/** The inside of every showroom, all of them on the same stage, one at a time. */
export const showrooms: Record<RoomId, Sprite> = { wheels: room('wheels'), electric: room('electric'), family: room('family'), marble: room('marble') };

/** Brought out for whoever has signed. */
export const ceremony = {
  coconut: {
    w: 12, h: 12, frames: 2, outline: true,
    draw: (p: Pix, frame: number) => {
      if (!frame) {
        p.oval(5, 5, 4, 4, '#7d5236');
        p.oval(4, 4, 2, 2, '#a5754e');
        for (const [x, y] of [[6, 4], [7, 6], [5, 7]]) p.dot(x, y, '#3d2618');
        return;
      }
      for (const x of [2, 8]) {
        p.oval(x, 6, 2, 3, '#7d5236');
        p.oval(x, 6, 1, 2, '#fffaf0');
      }
      p.rect(2, 10, 8, 1, '#cfe8ee', 0.8);
    },
  },
  key: {
    w: 46, h: 18, outline: true,
    draw: (p: Pix) => {
      p.oval(8, 8, 7, 7, '#e8c25a');
      p.oval(8, 8, 3, 3, '#8a6f3c');
      p.rect(14, 6, 28, 5, '#e8c25a');
      p.rect(32, 11, 3, 4, '#e8c25a');
      p.rect(38, 11, 3, 5, '#e8c25a');
      p.rect(14, 6, 28, 1, '#fff1c0');
    },
  },
} satisfies Record<string, Sprite>;
