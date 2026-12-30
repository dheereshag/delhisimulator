import { Pix, type Sprite } from '../pix.ts';

export const ROOM = { w: 760, h: 460, x: 380, y: 230 } as const;
const [STONE, JOINT, WOOD, WOOD_LIGHT, WOOD_DARK] = ['#d8d2c4', '#bcb4a4', '#b98a56', '#dcb27c', '#7d5630'];

/** White stone, washed twice a day. */
function floor(p: Pix): void {
  p.rect(0, 0, ROOM.w, ROOM.h, STONE);
  for (let x = 0; x < ROOM.w; x += 58) p.rect(x, 0, 1, ROOM.h, JOINT);
  for (let y = 0; y < ROOM.h; y += 58) p.rect(0, y, ROOM.w, 1, JOINT);
  for (let i = 0; i < 700; i++) p.dot((i * 149) % ROOM.w, (i * 83 + i * i) % ROOM.h, i % 2 ? '#e8e3d8' : '#c8c0b2', 0.6);
}

/** The long table, from above, with everybody else's work on it. */
const table: Sprite = {
  w: ROOM.w, h: ROOM.h,
  draw: p => {
    floor(p);
    p.rect(150, 104, 460, 6, '#000000', 0.12);
    p.rect(146, 128, 468, 214, WOOD);
    p.rect(146, 128, 468, 3, WOOD_LIGHT);
    p.rect(146, 338, 468, 8, WOOD_DARK);
    for (let y = 150; y < 336; y += 22) p.rect(146, y, 468, 1, WOOD_DARK, 0.35);
    for (let i = 0; i < 260; i++) p.dot(160 + (i * 97) % 440, 136 + (i * 61 + i * i) % 196, '#fff8ea', 0.75);
    for (const [x, tall] of [[210, 7], [548, 5]] as const) for (let i = 0; i < tall; i++) {
      p.oval(x, 206 - i * 4, 27, 13, '#a8793f');
      p.oval(x, 205 - i * 4, 27, 13, i % 2 ? '#f0d3a0' : '#e8c68e');
      for (let j = 0; j < 7; j++) p.rect(x - 18 + (j * 13 + i * 5) % 34, 200 - i * 4 + (j * 5) % 9, 3, 1, '#b07a40');
    }
    for (const [x, y] of [[196, 286], [220, 296], [204, 308], [540, 290], [562, 300]]) {
      p.oval(x, y, 10, 8, '#cbb48c');
      p.oval(x, y - 1, 10, 7, '#f2e4c4');
    }
  },
};

/** One long mat on the floor of the hall, on which everybody sits at the same height. */
const hall: Sprite = {
  w: ROOM.w, h: ROOM.h,
  draw: p => {
    floor(p);
    for (const y of [168, 262]) {
      p.rect(0, y, ROOM.w, 40, '#3f6f94');
      p.rect(0, y + 3, ROOM.w, 1, '#f0c04a');
      p.rect(0, y + 36, ROOM.w, 1, '#f0c04a');
      for (let x = 0; x < ROOM.w; x += 9) p.rect(x, y + 1, 4, 1, '#5f8fb4');
    }
    for (let x = 60; x < ROOM.w; x += 116) {
      p.rect(x, 96, 16, 40, '#ece7dc');
      p.rect(x, 96, 3, 40, '#ffffff');
      p.rect(x - 4, 134, 24, 5, '#c8c0b2');
    }
    p.rect(0, 90, ROOM.w, 8, '#c8c0b2');
  },
};

const trough: Sprite = {
  w: ROOM.w, h: ROOM.h,
  draw: p => {
    floor(p);
    p.rect(146, 120, 468, 224, '#8a97a4');
    p.rect(146, 120, 468, 4, '#dfe7ec');
    p.rect(156, 132, 448, 200, '#5f8fa8');
    for (let i = 0; i < 90; i++) p.rect(160 + (i * 71) % 430, 136 + (i * 37 + i * i) % 190, 5 + i % 9, 1, '#a8d0de', 0.7);
    for (let i = 0; i < 60; i++) p.oval(162 + (i * 53) % 430, i % 2 ? 140 + i % 7 : 320 + i % 8, 3 + i % 3, 2 + i % 3, '#f2fafc', 0.85);
  },
};

const plate: Sprite = {
  w: 150, h: 150, outline: true,
  draw: p => {
    p.oval(74, 76, 70, 70, '#6d7b8c');
    p.oval(74, 73, 70, 70, '#c6d0da');
    p.oval(74, 74, 60, 60, '#aebac6');
    p.oval(74, 75, 58, 58, '#bcc8d2');
    for (let i = -34; i < 20; i++) p.dot(50 + i * 0.4, 50 - i, '#f4f8fa', 0.6);
  },
};
const thali: Sprite = {
  w: 26, h: 12, frames: 5, outline: true,
  draw: (p, frame) => {
    p.oval(12, 6, 11, 4, '#8d9aa8');
    p.oval(12, 5, 11, 4, '#d4dde4');
    if (frame) p.oval(12, 5, 2 * frame, frame, '#d99a2b');
    if (frame > 2) p.oval(11, 4, frame, 1, '#f0c04a');
  },
};
const bucket: Sprite = { w: 16, h: 17, outline: true, draw: p => { for (let i = 0; i < 11; i++) p.rect(2 + Math.floor(i / 4), 5 + i, 12 - 2 * Math.floor(i / 4), 1, i % 5 ? '#aebccb' : '#7d8a98'); p.oval(7, 5, 5, 1, '#d99a2b'); p.rect(2, 1, 1, 4, '#7d8a98'); p.rect(12, 1, 1, 4, '#7d8a98'); p.rect(3, 0, 9, 1, '#7d8a98'); } };
const palm: Sprite = { w: 9, h: 11, outline: true, draw: p => { p.rect(2, 4, 5, 6, '#c98a62'); for (const x of [2, 4, 6]) p.rect(x, 1, 1, 4, '#c98a62'); p.rect(0, 5, 2, 2, '#c98a62'); } };
const puddle: Sprite = { w: 20, h: 8, draw: p => { p.oval(9, 4, 8, 2, '#d99a2b', 0.9); p.oval(15, 5, 3, 1, '#f0c04a', 0.9); } };
const pin: Sprite = { w: 150, h: 16, outline: true, draw: p => { p.box(22, 2, 106, 11, WOOD, WOOD_LIGHT, WOOD_DARK); p.box(4, 5, 18, 5, '#8f5f34', WOOD, WOOD_DARK); p.box(128, 5, 18, 5, '#8f5f34', WOOD, WOOD_DARK); } };
const sponge: Sprite = { w: 34, h: 26, outline: true, draw: p => { p.box(3, 6, 27, 16, '#c9a24a', '#f0d080', '#8f6f28'); for (let i = 0; i < 14; i++) p.dot(6 + (i * 11) % 22, 9 + (i * 7) % 11, '#8f6f28'); for (const [x, y] of [[4, 5], [12, 3], [22, 4], [28, 8]]) p.oval(x, y, 3, 2, '#ffffff', 0.9); } };

export const kitchenArt = { 'kitchen-table': table, 'kitchen-hall': hall, 'kitchen-trough': trough, 'kitchen-plate': plate, 'kitchen-thali': thali, 'kitchen-bucket': bucket, 'kitchen-palm': palm, 'kitchen-puddle': puddle, 'kitchen-pin': pin, 'kitchen-sponge': sponge } satisfies Record<string, Sprite>;
