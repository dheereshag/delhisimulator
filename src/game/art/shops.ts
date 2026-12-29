import type { Pix, Sprite, SpriteSet } from './pix.ts';

/**
 * The buildings along the street, drawn after small West Delhi markets: a narrow plot, a shop on the
 * ground floor with a stairway beside it, and flats with balconies above.
 */
interface Building {
  w: number;
  floors: number;
  wall: string;
  light: string;
  dark: string;
  /** Draws the ground floor from (0, y) to the bottom of the sprite. */
  ground: (p: Pix, w: number, y: number, shut: boolean) => void;
}

const STOREY = 42;
const GROUND = 50;
const ROOF = 24;
const INK = '#1d1719';

function building({ w, floors, wall, light, dark, ground }: Building, shut: boolean): Sprite {
  const h = ROOF + (floors - 1) * STOREY + GROUND;
  return {
    w,
    h,
    draw: (p) => {
      roof(p, w, light, dark);
      p.rect(0, ROOF, w, h - ROOF, wall);
      p.specks(0, ROOF, w, h - ROOF, [light, dark], w * floors, w, 0.3);
      // Rain streaks under the parapet
      for (let x = 7; x < w; x += 19) p.rect(x, ROOF, 1, 7 + (x % 9), dark, 0.45);
      for (let f = 0; f < floors - 1; f++) storey(p, w, ROOF + f * STOREY, floorSeed(wall, f), light, dark);
      p.rect(0, ROOF, 1, h - ROOF, light);
      p.rect(w - 2, ROOF, 2, h - ROOF, dark);
      ground(p, w, h - GROUND, shut);
      if (!shut && ground === generalStore) awning(p, h - 33, 75, '#db4630');
      if (!shut && ground === sweetShop) awning(p, h - 33, 75, '#ed8e2f');
      if (!shut && ground === tailor) awning(p, h - 33, 75, '#9168bb');
      // Leaky drainpipe, damp plaster and exposed brick in the narrow gaps between shops.
      const pipe = floors % 2 ? 2 : w - 5;
      p.rect(pipe, ROOF, 3, h - ROOF - 2, '#554c42');
      p.rect(pipe, ROOF, 1, h - ROOF - 2, '#aa9982');
      for (let y = ROOF + 8; y < h - 5; y += 21) {
        p.rect(pipe - 1, y, 5, 2, '#534c47');
        p.rect(pipe - 1, y + 2, 5, 9, '#392e25', 0.23);
      }
      for (let x = 9; x < w - 12; x += 26) {
        p.rect(x, h - GROUND - 5, 6, 2, '#9d5942', 0.72);
        p.rect(x + 3, h - GROUND - 3, 6, 2, '#814433', 0.72);
      }
    },
  };
}

function awning(p: Pix, y: number, width: number, color: string): void {
  p.rect(2, y + 3, width, 5, INK, 0.45);
  for (let x = 2; x < width + 2; x += 5) {
    const fabric = (x - 2) % 10 ? color : '#fff0c8';
    p.rect(x, y, 5, 4, fabric);
    p.rect(x + 1, y + 4, 3, 1, fabric);
    p.rect(x, y, 5, 1, '#ffffff', 0.32);
    p.rect(x, y + 3, 5, 1, INK, 0.25);
  }
}

function roof(p: Pix, w: number, light: string, dark: string): void {
  // Black plastic water tanks on a brick stand, a dish antenna and washing
  for (const x of [6, 21]) {
    p.rect(x, 5, 13, 10, '#25282d');
    p.rect(x + 1, 3, 11, 2, '#25282d');
    p.rect(x + 4, 1, 5, 2, '#3b4047');
    p.rect(x + 2, 5, 1, 9, '#565d66');
    for (const y of [7, 10, 13]) p.rect(x, y, 13, 1, '#363b42');
  }
  p.oval(w - 13, 8, 4, 4, '#c9cdca');
  p.oval(w - 12, 9, 2, 2, '#8a908e');
  p.line(w - 13, 12, w - 13, 16, '#53595c');
  p.line(37, 6, w - 20, 7, '#3a3335');
  ['#c0564a', '#e8e2d0', '#4a7ba8', '#d8a13f'].forEach((c, i) => 39 + i * 7 < w - 22 && p.rect(39 + i * 7, 7, 5, 6, c));
  p.box(0, 15, w, 9, light, '#efe2c8', dark);
  for (let x = 4; x < w - 3; x += 6) p.rect(x, 18, 3, 3, dark);
}

/** One flat: a balcony with a grille door, a window, and the things people keep outside. */
function storey(p: Pix, w: number, y: number, seed: number, light: string, dark: string): void {
  const inner = w - 12;
  p.rect(6, y + 5, inner, 31, dark);
  p.rect(6, y + 5, inner, 3, INK, 0.35);
  for (let i = 0; i < 9; i++) p.rect(6, y + 8 + i, inner, 1, '#341b3c', 0.27 - i * 0.03);
  // Door with a wire-mesh upper half
  const door = seed % 2 ? 12 : w - 24;
  p.rect(door, y + 9, 12, 27, '#5a3d2c');
  p.rect(door + 2, y + 11, 8, 11, seed % 3 ? '#e0b768' : '#3d4f59');
  for (let x = door + 2; x < door + 10; x += 2) p.rect(x, y + 11, 1, 11, '#3a2a20');
  p.rect(door + 2, y + 24, 8, 9, '#6d4c39');
  // Barred window with a curtain
  const window = windowLeft(w, seed);
  p.box(window, y + 11, 18, 14, '#e8dcc0', '#fff6dd', '#8f8374');
  p.rect(window + 1, y + 12, 16, 12, seed % 3 === 1 ? '#e0b768' : '#4b6674');
  p.rect(window + 1, y + 12, 5, 12, ['#a85a4a', '#4a7ba8', '#5f8a5a'][seed % 3]);
  for (let x = window + 3; x < window + 17; x += 3) p.rect(x, y + 12, 1, 12, '#3a3335');
  // Air conditioner or desert cooler
  const side = seed % 2 ? w - 25 : 8;
  cooler(p, y, side, seed);
  // Railing with washing over it, and pots
  for (let x = 6; x < w - 6; x += 3) p.rect(x, y + 27, 1, 9, '#2f2b2e');
  p.rect(5, y + 26, w - 10, 1, '#5b5458');
  const cloth = window + 3;
  p.rect(cloth, y + 26, 7, 8, ['#d8a13f', '#c0564a', '#7fb0c8'][seed % 3]);
  p.rect(cloth + 9, y + 26, 5, 6, '#efe6cf');
  p.rect(side + 3, y + 24, 5, 3, '#b5673f');
  p.oval(side + 5, y + 22, 3, 2, '#4f8245');
  // Slab edge
  p.box(0, y + 36, w, 6, light, '#efe2c8', dark);
}

/** Painted signboard with a name and a smaller line of what they sell. */
function sign(p: Pix, x: number, y: number, w: number, color: string, name: string, line: string, ink = '#fff6dd', accent = '#f3d25a'): void {
  p.rect(x - 1, y, w + 2, 16, INK);
  p.rect(x, y + 1, w, 14, color);
  p.rect(x, y + 9, w, 6, '#f3ead2');
  p.rect(x, y + 1, w, 1, accent);
  const middle = (text: string): number => Math.round(x + (w - text.length * 4 + 1) / 2);
  p.text(middle(name), y + 3, name, ink);
  p.text(middle(line), y + 10, line, '#8f2f2a');
}

/** Dark stairway to the flats, with the building's meters just inside. */
function stairway(p: Pix, x: number, y: number): void {
  p.rect(x, y + 17, 15, 33, '#2b2426');
  p.rect(x, y + 17, 1, 33, '#6b5a4c');
  p.rect(x + 14, y + 17, 1, 33, '#6b5a4c');
  for (let i = 0; i < 6; i++) p.rect(x + 2 + i, y + 46 - i * 4, 11 - i, 3, i % 2 ? '#6f655d' : '#7d736a');
  p.rect(x + 10, y + 21, 3, 4, '#9aa1a5');
  p.box(x + 1, y + 4, 13, 9, '#3f6f94', '#7fb0c8', '#294b66');
  p.text(x + 4, y + 6, 'PG', '#ffffff');
}

function shutter(p: Pix, x: number, y: number, w: number, color: string, dark: string): void {
  for (let i = y; i < y + 33; i++) p.rect(x, i, w, 1, i % 3 ? color : dark);
  p.rect(x, y + 30, w, 3, dark);
  p.rect(x + w / 2 - 2, y + 27, 4, 3, '#d8b35e');
}

/** The rolled-up shutter above an open shop, and the dark inside. */
function opening(p: Pix, x: number, y: number, w: number, inside: string): void {
  p.rect(x, y, w, 33, inside);
  p.rect(x, y, w, 3, '#7f8a90');
  p.rect(x, y + 1, w, 1, '#b3bcc0');
  p.rect(x, y + 3, w, 1, INK, 0.5);
}

/** Head and shoulders of someone standing behind a counter. */
function keeper(p: Pix, x: number, y: number, shirt: string, hair = '#211b1a'): void {
  p.rect(x + 1, y + 1, 6, 5, '#a87048');
  p.rect(x + 1, y, 6, 2, hair);
  p.rect(x + 2, y + 3, 1, 1, INK);
  p.rect(x + 5, y + 3, 1, 1, INK);
  p.rect(x + 2, y + 5, 4, 1, '#7a4a2c');
  p.rect(x, y + 6, 8, 9, shirt);
}

const PACKETS = ['#d2453a', '#f0c04a', '#3f8f5a', '#3f6fb0', '#e07a2e', '#e8e2d0', '#8a4a8a'];

function shelves(p: Pix, x: number, y: number, w: number, rows: number, colors = PACKETS): void {
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i * 3 < w - 2; i++) p.rect(x + i * 3, y + r * 6 + (i % 4 ? 0 : 1), 2, i % 4 ? 5 : 4, colors[(i * 5 + r * 3) % colors.length]);
    p.rect(x, y + r * 6 + 5, w, 1, '#8d6244');
  }
}

/** Strips of shampoo and snack sachets hanging from the lintel. */
function sachets(p: Pix, x: number, y: number, w: number): void {
  for (let i = 0; i * 4 < w - 2; i++) {
    const color = PACKETS[(i * 3) % PACKETS.length];
    for (let j = 0; j < 3 + (i % 3); j++) {
      p.rect(x + i * 4, y + j * 3, 3, 2, color);
      p.dot(x + i * 4 + 1, y + j * 3, '#fff6dd');
    }
  }
}

function sack(p: Pix, x: number, y: number, grain: string): void {
  p.rect(x, y + 2, 9, 8, '#c9b58c');
  p.rect(x, y + 2, 2, 8, '#dfcfa8');
  p.rect(x + 7, y + 2, 2, 8, '#a08c64');
  p.rect(x, y + 1, 9, 2, '#e6d9b8');
  p.rect(x + 1, y, 7, 2, grain);
}

function crate(p: Pix, x: number, y: number, color: string): void {
  p.rect(x, y, 10, 5, color);
  p.rect(x, y, 10, 1, '#ffffff', 0.35);
  for (let i = 1; i < 9; i += 2) p.rect(x + i, y + 2, 1, 2, INK, 0.45);
}

/** Gupta's: two shutters, sachets overhead, jars on the counter, sacks and crates on the pavement. */
const generalStore: Building['ground'] = (p, w, y, shut) => {
  const s = w - 19;
  sign(p, 2, y, s, '#b03a30', 'GUPTA GENERAL STORE', 'ATTA RICE MILK EGG');
  stairway(p, w - 16, y);
  if (shut) {
    shutter(p, 2, y + 17, 36, '#5f8a96', '#48707b');
    shutter(p, 42, y + 17, s - 40, '#5f8a96', '#48707b');
  } else {
    for (const [x, width] of [[2, 36], [42, s - 40]]) {
      opening(p, x, y + 17, width, '#33261f');
      shelves(p, x + 1, y + 24, width - 2, 2);
    }
    keeper(p, 51, y + 25, '#e8e2d0', '#5a5350');
    sachets(p, 3, y + 21, 34);
    sachets(p, 43, y + 21, 7);
    sachets(p, 63, y + 21, 14);
    for (const [x, width] of [[14, 24], [42, s - 40]]) p.box(x, y + 38, width, 12, '#9a6b48', '#c99a6b', '#5d3d28');
    storeCounter(p, y);
  }
  p.rect(38, y + 17, 4, 33, '#8fbf8a');
  p.rect(38, y + 17, 1, 33, '#b9dcb2');
};

/** A men's salon: glass front, mirrors, red chairs, haircut posters and a barber stripe. */
const salon: Building['ground'] = (p, w, y, shut) => {
  const s = w - 19;
  sign(p, 2, y, s, '#1f3f6a', 'MODERN SALON', 'HAIR CUT SHAVE', '#ffffff', '#e84a5a');
  stairway(p, w - 16, y);
  if (shut) return shutter(p, 2, y + 17, s, '#8a7fa0', '#6d6384');
  p.rect(2, y + 17, s, 33, '#c9cdd2');
  // Inside, through the glass: tiled wall, lit mirrors, a customer in a cape
  p.rect(7, y + 19, 38, 29, '#e4ecea');
  for (let x = 12; x < 45; x += 6) p.rect(x, y + 19, 1, 29, '#cfdad8');
  for (const x of [9, 28]) {
    p.box(x, y + 21, 14, 12, '#8fc0cc', '#fff6cf', '#5b8791');
    p.line(x + 2, y + 30, x + 7, y + 23, '#dff4f6');
    p.rect(x, y + 34, 14, 1, '#8d6244');
    for (let i = 0; i < 4; i++) p.rect(x + 2 + i * 3, y + 32, 1, 2, ['#3f6fb0', '#d2453a', '#5f8f45', '#f0c04a'][i]);
  }
  p.box(12, y + 36, 9, 9, '#b8322c', '#e0685c', '#7a1f1b');
  p.rect(15, y + 45, 3, 3, '#6d747b');
  p.box(30, y + 38, 10, 7, '#b8322c', '#e0685c', '#7a1f1b');
  p.rect(34, y + 45, 3, 3, '#6d747b');
  p.rect(32, y + 32, 6, 5, '#a87048');
  p.rect(32, y + 31, 6, 4, '#211b1a');
  p.rect(30, y + 37, 10, 7, '#f4f5f2');
  keeper(p, 21, y + 26, '#3f8f8a');
  p.rect(21, y + 41, 8, 7, '#2f3540');
  salonFront(p, y);
};

/** Phone repair: a wall of covers, a lit counter of handsets, a man bent over a circuit board. */
const mobileShop: Building['ground'] = (p, w, y, shut) => {
  const s = w - 19;
  sign(p, 2, y, s, '#f0b92e', 'RAJU MOBILE REPAIR', 'RECHARGE SIM COVER', '#7a1f1b', '#1f4f9a');
  stairway(p, w - 16, y);
  if (shut) return shutter(p, 2, y + 17, s, '#c9a24a', '#a5812f');
  opening(p, 2, y + 17, s, '#26303a');
  const covers = ['#e84a7a', '#3fb0c8', '#26262b', '#f0c04a', '#8a5ac0', '#e8e6df', '#3f8f5a', '#e07a2e'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) {
    const x = 4 + i * 4;
    p.rect(x, y + 22 + r * 6, 3, 5, covers[(i * 3 + r * 5) % 8]);
    p.dot(x, y + 22 + r * 6, INK);
  }
  // Lit poster of the newest phone
  p.box(58, y + 22, 18, 15, '#2a5fb0', '#8fc0f0', '#1b3f7a');
  p.rect(64, y + 24, 6, 11, '#14171b');
  p.rect(65, y + 25, 4, 9, '#7fe0c0');
  keeper(p, 25, y + 25, '#5a6fa8');
  p.box(2, y + 38, s, 12, '#aebfc6', '#f4fbfc', '#6d7c84');
  p.rect(4, y + 40, s - 4, 6, '#e4f3f5');
  for (let x = 5; x < s - 1; x += 5) {
    p.rect(x, y + 41, 3, 5, '#1f2328');
    p.rect(x, y + 42, 3, 3, ['#3f8fe8', '#7fe0c0', '#e84a7a'][x % 3]);
  }
  // Desk lamp and an opened phone
  p.line(38, y + 37, 40, y + 31, '#d5dadb');
  p.rect(37, y + 30, 4, 2, '#fff3b0');
  p.rect(34, y + 37, 4, 1, '#5f8f45');
};

/** A sweet shop: draped maroon cloth, lit glass cases, and a big pan of jalebi frying in front. */
const sweetShop: Building['ground'] = (p, w, y, shut) => {
  const s = w - 19;
  sign(p, 2, y, s, '#c2266a', 'SHREE SWEETS', 'SAMOSA JALEBI LADDU', '#fff3b0', '#ffe27a');
  stairway(p, w - 16, y);
  if (shut) return shutter(p, 2, y + 17, s, '#b0757f', '#8c5660');
  opening(p, 2, y + 17, s, '#7a4a2a');
  // Boxes stacked on the back shelf
  for (let i = 0; i < 9; i++) p.box(5 + i * 8, y + 26, 7, 5, i % 3 ? '#c8342c' : '#e8a13f', '#f3d47a', '#7a1f1b');
  p.rect(2, y + 31, s, 1, '#f3d47a');
  for (let x = 2; x < s + 1; x++) p.rect(x, y + 20, 1, 3 + Math.round(3 * Math.abs(Math.sin((x - 2) * 0.2))), x % 4 ? '#8a2440' : '#b23a58');
  keeper(p, 21, y + 26, '#f1efe8');
  p.rect(20, y + 24, 10, 2, '#f1efe8');
  sweetCase(p, y);
  // Frying pan on a brick stove
  p.box(58, y + 41, 17, 9, '#a85a3e', '#c97a58', '#6f3826');
  p.rect(64, y + 44, 5, 5, '#2a1b16');
  p.rect(65, y + 46, 3, 2, '#f08a2a');
  p.oval(66, y + 39, 9, 2, '#1f1c1d');
  p.oval(66, y + 38, 7, 1, '#6b4218');
  for (const x of [61, 65, 69]) p.rect(x, y + 38, 3, 1, '#f0962e');
  p.line(71, y + 37, 75, y + 29, '#aab2b8');
};

function cross(p: Pix, x: number, y: number, color: string): void {
  p.rect(x + 2, y, 3, 7, color);
  p.rect(x, y + 2, 7, 3, color);
}

/** A clinic with a chemist's counter: white shelves of medicine and a frosted door to the doctor. */
const clinic: Building['ground'] = (p, w, y, shut) => {
  const s = w - 19;
  sign(p, 2, y, s, '#1f7a5a', 'LIFE CARE HOSPITAL', '24H EMERGENCY', '#ffffff', '#8fe0b8');
  stairway(p, w - 16, y);
  if (shut) return shutter(p, 2, y + 17, s, '#a9b8b2', '#84958e');
  opening(p, 2, y + 17, 50, '#e8f0ee');
  shelves(p, 4, y + 21, 46, 3, ['#ffffff', '#7fb0c8', '#e8e6df', '#8fd0b0', '#f0a08a', '#c9d8dc']);
  keeper(p, 23, y + 26, '#ffffff');
  p.box(2, y + 38, 50, 12, '#f4f7f6', '#ffffff', '#a9b8b2');
  p.rect(2, y + 41, 50, 2, '#2f9a72');
  p.text(9, y + 44, 'MEDICINES', '#1f7a5a');
  p.box(38, y + 32, 9, 6, '#30343c', '#565c68', '#1f2228');
  p.rect(53, y + 17, 25, 33, '#dfe6e3');
  p.box(57, y + 20, 17, 30, '#b9d6d4', '#ffffff', '#8fa5a3');
  p.rect(59, y + 22, 13, 27, '#d3e8e6');
  cross(p, 62, y + 25, '#2f9a72');
  p.rect(59, y + 35, 13, 7, '#ffffff');
  p.text(60, y + 36, 'DR', '#8f2f2a');
  p.rect(71, y + 36, 1, 6, '#6d747b');
};

/** A tailor: rolls of cloth, finished shirts on a rail, a black treadle sewing machine. */
const tailor: Building['ground'] = (p, w, y, shut) => {
  const s = w - 19;
  sign(p, 2, y, s, '#5a3070', 'STYLE TAILORS', 'SUITS ALTERATION', '#fff6dd', '#e8b0d8');
  stairway(p, w - 16, y);
  if (shut) return shutter(p, 2, y + 17, s, '#8f8f7a', '#6f6f5c');
  opening(p, 2, y + 17, s, '#4a3a34');
  const cloth = ['#8a3540', '#2f5a78', '#d8a13f', '#5f8a5a', '#7a4a8a', '#c9b58c'];
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4; i++) p.box(4 + i * 7, y + 22 + r * 5, 6, 4, cloth[(i + r * 2) % 6], '#f3ead2', INK);
    p.rect(3, y + 26 + r * 5, 29, 1, '#8d6244');
  }
  p.rect(36, y + 22, 40, 1, '#aab2b8');
  ['#e8e6df', '#7fa8c8', '#e8b0b8', '#30343c', '#c9b58c'].forEach((c, i) => {
    const x = 37 + i * 8;
    p.rect(x, y + 24, 7, 11, c);
    p.rect(x + 3, y + 24, 1, 10, INK, 0.3);
    p.rect(x, y + 26, 1, 8, INK, 0.2);
  });
  keeper(p, 12, y + 28, '#d8d2c0', '#8b8784');
  sewingMachine(p, y);
  // Dress form with a half-made jacket
  p.rect(62, y + 36, 9, 10, '#2b3145');
  p.rect(65, y + 34, 3, 2, '#c9b58c');
  p.rect(66, y + 37, 1, 8, '#e8e6df');
  p.rect(66, y + 46, 1, 4, '#8d6244');
};

/** Flats on stilts: a parking gate, a car nose behind it and the family's name plate. */
const flats: Building['ground'] = (p, w, y) => {
  p.rect(4, y + 7, w - 24, 43, '#3a3335');
  for (let x = 4; x < w - 20; x += 24) p.rect(x, y + 7, 4, 43, '#a59785');
  p.rect(11, y + 33, 24, 11, '#8a3540');
  p.rect(14, y + 27, 18, 7, '#3d4f59');
  p.rect(12, y + 36, 4, 2, '#f3dd9a');
  p.rect(30, y + 36, 4, 2, '#f3dd9a');
  for (let x = 5; x < w - 21; x += 4) p.rect(x, y + 27, 1, 23, '#4f7f78');
  for (const row of [27, 38, 48]) p.rect(4, y + row, w - 24, 1, '#7fb0a8');
  p.rect(w - 17, y + 20, 14, 30, '#5a3d2c');
  p.rect(w - 15, y + 22, 10, 28, '#7c5236');
  p.box(w - 14, y + 24, 8, 10, '#6a4430', '#4f3122', '#96684a');
  p.rect(w - 7, y + 36, 1, 3, '#d8b35e');
  p.box(w - 18, y + 9, 16, 8, '#f3ead2', '#ffffff', '#8f8374');
  p.text(w - 14, y + 11, 'B27', '#30343c');
};

const mechanic: Sprite = {
  w: 68, h: 46,
  draw: (p) => {
    p.rect(1, 5, 66, 41, '#493a32');
    sign(p, 1, 0, 66, '#304c60', 'MOTOR WORKS', 'SCOOTER REPAIR');
    p.box(1, 16, 66, 4, '#c36632', '#f8ac5a', '#713a28');
    for (const x of [2, 62]) p.rect(x, 20, 4, 26, '#a4613e');
    p.rect(10, 22, 17, 1, '#fff2bc');
    for (const x of [12, 16, 20, 24]) p.rect(x, 25, 2, x % 3 + 5, '#bcbbaf');
    keeper(p, 30, 24, '#447e92');
    p.box(8, 36, 36, 10, '#ae4839', '#ce6951', '#74332a');
    for (const y of [38, 42]) p.rect(11, y, 19, 1, '#492f2a');
    for (const y of [28, 39]) {
      p.oval(53, y, 6, 6, '#1d191b');
      p.oval(53, y, 3, 3, '#908978');
      p.oval(53, y, 2, 2, '#39353a');
    }
  },
};

const buildings: Record<string, Building> = {
  'shop-general': { w: 96, floors: 3, wall: '#d3b083', light: '#e6cba4', dark: '#9a7750', ground: generalStore },
  'shop-salon': { w: 80, floors: 3, wall: '#9db8b0', light: '#bfd3cb', dark: '#6b857e', ground: salon },
  'shop-mobile': { w: 96, floors: 4, wall: '#cfc09a', light: '#e4d8b8', dark: '#958562', ground: mobileShop },
  'shop-sweets': { w: 96, floors: 3, wall: '#d39a86', light: '#e8bba9', dark: '#985f4f', ground: sweetShop },
  'shop-clinic': { w: 96, floors: 3, wall: '#d8d5c8', light: '#efede3', dark: '#a09c8c', ground: clinic },
  'shop-tailor': { w: 96, floors: 3, wall: '#b39aa6', light: '#cdb8c2', dark: '#7b6570', ground: tailor },
  'flats-a': { w: 96, floors: 4, wall: '#c29b86', light: '#d9b8a5', dark: '#8b6654', ground: flats },
  'flats-b': { w: 80, floors: 3, wall: '#a9b08c', light: '#c4caa9', dark: '#767e5c', ground: flats },
};

export const shops: SpriteSet = { mechanic };
for (const [name, design] of Object.entries(buildings)) {
  shops[name] = building(design, false);
  if (name.startsWith('shop-')) shops[name + '-shut'] = building(design, true);
}

function floorSeed(wall: string, floor: number): number {
  return floor + parseInt(wall.slice(1), 16) % 6;
}

function windowLeft(width: number, seed: number): number {
  return seed % 2 ? 32 : width - 50;
}

/** Lit panes relative to the building's bottom center, between the painted bars. */
export function balconyWindows(name: string): Array<{ x: number; y: number }> {
  const design = buildings[name];
  if (!design) return [];
  const { w, floors, wall } = design;
  const panes = [];
  for (let floor = 0; floor < floors - 1; floor++) {
    const seed = floorSeed(wall, floor);
    if (seed % 3 === 0) continue;
    panes.push({ x: windowLeft(w, seed) + 1 - w / 2, y: 12 - GROUND - (floors - 1 - floor) * STOREY });
  }
  return panes;
}

function sewingMachine(p: Pix, y: number): void {
  p.box(24, y + 40, 26, 3, '#9a6b48', '#c99a6b', '#5d3d28');
  p.rect(26, y + 43, 1, 7, '#1f2228');
  p.rect(47, y + 43, 1, 7, '#1f2228');
  p.oval(37, y + 46, 2, 2, '#53595c');
  p.rect(30, y + 38, 15, 2, '#17191d');
  p.rect(32, y + 34, 11, 2, '#17191d');
  p.rect(41, y + 34, 3, 5, '#17191d');
  p.rect(32, y + 34, 2, 4, '#17191d');
  p.rect(34, y + 34, 5, 1, '#d8b35e');
  p.rect(28, y + 39, 5, 1, '#c0564a');
}

function sweetCase(p: Pix, y: number): void {
  // Glass case with three rows of trays
  p.box(2, y + 33, 53, 17, '#d5dadb', '#ffffff', '#7f8a90');
  p.rect(4, y + 35, 49, 13, '#fff3cf');
  const sweets = ['#e88a2a', '#fbf6e6', '#f0c83a', '#a85a2a', '#9ac06a', '#e8b0b8'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    const x = 5 + i * 8;
    p.rect(x, y + 38 + r * 4, 7, 1, '#9aa3a6');
    for (let k = 0; k < 7; k += 2) p.rect(x + k, y + 36 + r * 4, 1, 2, sweets[(i + r * 2) % 6]);
    p.rect(x + 1, y + 36 + r * 4, 5, 1, sweets[(i + r * 2) % 6]);
  }
  p.line(8, y + 47, 14, y + 35, '#ffffff', 0.5);
}

function salonFront(p: Pix, y: number): void {
  // Glass door with two haircut posters
  p.rect(45, y + 17, 2, 33, '#8d949b');
  p.rect(48, y + 19, 13, 30, '#a9cdd4');
  for (const [i, hair] of ['#211b1a', '#5a3420'].entries()) {
    const py = y + 20 + i * 12;
    p.rect(50, py, 9, 11, i ? '#f0c04a' : '#e8e2d0');
    p.rect(52, py + 3, 5, 6, '#b97f56');
    p.rect(52, py + 1, 5, 3, hair);
    p.rect(i ? 56 : 52, py + 1, 1, 5, hair);
  }
  p.rect(59, y + 32, 1, 7, '#ffffff');
  // Barber stripe
  for (let i = 0; i < 31; i++) for (let x = 0; x < 3; x++) p.dot(3 + x, y + 18 + i, ['#d2453a', '#ffffff', '#3f6fb0', '#ffffff'][((i + x) >> 1) % 4]);
  p.line(9, y + 47, 15, y + 19, '#ffffff', 0.35);
}

function storeCounter(p: Pix, y: number): void {
  // Sweet jars with red lids
  ['#e07a2e', '#d2453a', '#f0c04a', '#5f8f45', '#e8e2d0'].forEach((c, i) => {
    const x = i < 3 ? 15 + i * 7 : 42 + (i - 3) * 24;
    p.rect(x, y + 33, 5, 5, '#d7e6e4');
    p.rect(x + 1, y + 34, 3, 4, c);
    p.rect(x, y + 32, 5, 1, '#b03a30');
  });
  // Cold drinks fridge
  p.box(3, y + 24, 11, 26, '#c8342c', '#ee7a6c', '#841f1a');
  p.rect(4, y + 29, 9, 18, '#dfeef0');
  for (const row of [30, 36, 42]) for (let x = 5; x < 12; x += 2) p.rect(x, y + row, 1, 4, ['#7a2a1c', '#e07a2e', '#3f8f5a', '#e8c84a'][(x + row) % 4]);
  sack(p, 17, y + 40, '#f3ead2');
  sack(p, 27, y + 40, '#d99a45');
  crate(p, 57, y + 40, '#3f6fb0');
  crate(p, 57, y + 45, '#3f6fb0');
  crate(p, 68, y + 45, '#d2453a');
  for (let i = 0; i < 4; i++) p.oval(70 + i * 2, y + 43, 1, 1, '#f3e6d2');
}

function cooler(p: Pix, y: number, side: number, seed: number): void {
  if (seed % 3 === 0) {
    p.box(side, y + 23, 13, 12, '#8fa9b0', '#c3d3d6', '#5d747b');
    for (let i = y + 25; i < y + 33; i += 2) p.rect(side + 1, i, 11, 1, '#5d747b');
  } else {
    p.box(side, y + 10, 13, 8, '#d5d7d2', '#f4f5f2', '#8a908e');
    p.oval(side + 4, y + 14, 2, 2, '#6f7675');
    p.rect(side + 9, y + 12, 3, 1, '#8a908e');
    p.line(side + 12, y + 18, side + 12, y + 28, '#d5d7d2');
  }
}
