import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

function plate(p: Pix): void {
  p.oval(8, 12, 7, 2, '#8d9aa2');
  p.oval(8, 11, 7, 2, '#dfe8ea');
}

const glass = (drink: string, top: string, straw?: string): Draw => (p) => {
  for (let y = 4; y < 15; y++) p.rect(4 + (y >> 3), y, 8 - (y >> 3) * 2, 1, y < 6 ? '#cfe6ea' : drink);
  p.rect(5, 4, 1, 9, '#ffffff', 0.5);
  p.rect(4, 5, 8, 2, top);
  if (straw) p.line(9, 1, 7, 8, straw);
};

const bowl = (soup: string, bits: string): Draw => (p) => {
  p.oval(8, 7, 7, 3, '#dfe8ea');
  for (let y = 8; y < 14; y++) p.rect(2 + (y - 8), y, 12 - (y - 8) * 2, 1, y > 11 ? '#6d8a96' : '#8fb0bc');
  p.oval(8, 7, 5, 2, soup);
  for (const x of [5, 8, 11]) p.dot(x, 7, bits);
};

const cone = (scoop: string, light: string): Draw => (p) => {
  for (let y = 0; y < 7; y++) p.rect(5 + (y >> 1), 8 + y, 6 - (y >> 1) * 2, 1, y % 2 ? '#c98a3a' : '#e8b45c');
  p.oval(8, 5, 4, 4, scoop);
  p.rect(6, 3, 2, 2, light);
};

function camera(p: Pix): void {
  p.rect(5, 2, 6, 3, '#5b6a64');
  p.box(1, 4, 14, 10, '#33383f', '#5f6871', '#1c1f24');
  p.rect(1, 6, 14, 2, '#c84a3a');
  p.oval(8, 9, 4, 4, '#dfe8ea');
  p.oval(8, 9, 3, 3, '#2a5a7a');
  p.rect(6, 7, 2, 2, '#bfe6ff');
  p.rect(12, 5, 2, 1, '#ffe08a');
}

export const outingsIcons = {
  'food-syrup': (p: Pix) => {
    plate(p);
    for (const [x, y] of [[5, 8], [11, 8]] as const) {
      p.oval(x, y, 4, 3, '#c4551a');
      p.oval(x, y, 3, 2, '#ff9a2e');
      p.oval(x, y, 1, 1, '#c4551a');
    }
  },
  'food-milk': glass('#ffd98a', '#fff6dc'),
  'food-foam': glass('#fff6dc', '#ffffff'),
  'food-shake': glass('#f4a0c0', '#ffd6e4', '#c8342c'),
  'food-ice': (p: Pix) => {
    p.rect(7, 11, 2, 4, '#d9b76a');
    p.box(4, 1, 8, 10, '#ff8a3a', '#ffc08a', '#c8501a');
    p.rect(6, 3, 1, 6, '#ffe0b8');
  },
  'food-cone': cone('#e8a85a', '#fff0c8'),
  'food-corn': (p: Pix) => {
    p.oval(8, 7, 3, 6, '#e8b03a');
    for (let y = 2; y < 12; y += 2) for (const x of [6, 8, 10]) p.dot(x, y, y % 4 ? '#8a4a1a' : '#fff0a8');
    p.line(4, 8, 6, 14, '#7a9a4a');
    p.line(12, 8, 10, 14, '#5a7a3a');
    p.rect(6, 13, 4, 2, '#7a9a4a');
  },
  'food-toast': (p: Pix) => {
    plate(p);
    p.box(3, 4, 7, 6, '#d99a4e', '#f4c880', '#9a6028');
    p.rect(5, 6, 3, 2, '#ffe9a0');
    p.box(10, 5, 4, 6, '#f4f0e6', '#ffffff', '#a8b0b4');
    p.rect(11, 6, 2, 1, '#a0602a');
  },
  'food-momo': (p: Pix) => {
    plate(p);
    for (const [x, y] of [[4, 9], [11, 9], [8, 6]] as const) {
      p.oval(x, y, 3, 2, '#e8dcc4');
      p.oval(x, y - 1, 2, 1, '#fff8e8');
    }
    p.rect(7, 11, 3, 1, '#c8342c');
  },
  'food-stew': bowl('#c8762a', '#7ab04a'),
  'food-crepe': (p: Pix) => {
    plate(p);
    p.box(1, 6, 14, 5, '#d99a4e', '#f4c880', '#a8682a');
    p.oval(2, 8, 1, 2, '#8a5020');
    p.oval(12, 12, 2, 1, '#f4f0e6');
  },
  'food-flatbread': (p: Pix) => {
    plate(p);
    for (const y of [9, 7, 5]) {
      p.oval(8, y, 6, 2, '#b87434');
      p.oval(8, y - 1, 6, 2, '#eab868');
    }
    for (const x of [5, 8, 11]) p.dot(x, 4, '#8a5020');
    p.rect(7, 3, 3, 1, '#fff6c8');
  },
  'gift-bell': (p: Pix) => {
    p.rect(7, 1, 2, 2, '#b98a30');
    for (let y = 3; y < 12; y++) p.rect(8 - Math.round(2 + (y - 3) * 0.45), y, Math.round(2 + (y - 3) * 0.45) * 2, 1, y % 4 === 3 ? '#b98a30' : '#e8c050');
    p.rect(6, 4, 1, 6, '#fff0a8');
    p.rect(1, 12, 14, 1, '#b98a30');
    p.oval(8, 14, 1, 1, '#8a6420');
  },
  'gift-globe': (p: Pix) => {
    p.oval(8, 7, 6, 6, '#9fd0e8');
    p.rect(5, 5, 6, 7, '#d8b080');
    p.rect(7, 7, 2, 5, '#6a9ab8');
    for (const [x, y] of [[4, 4], [8, 2], [12, 6], [10, 3], [4, 9]] as const) p.dot(x, y, '#ffffff');
    p.box(3, 12, 10, 3, '#7a4a2a', '#a8703f', '#4a2a18');
  },
  'gift-book': (p: Pix) => {
    p.box(2, 3, 11, 11, '#8e2f3a', '#c4606a', '#5a1a24');
    p.rect(4, 12, 9, 2, '#f4e6bc');
    p.rect(7, 5, 1, 4, '#f0c04a');
    p.rect(7, 5, 3, 1, '#f0c04a');
    p.oval(6, 9, 1, 1, '#f0c04a');
  },
  'gift-sketch': (p: Pix) => {
    p.box(1, 2, 14, 12, '#f4ecd8', '#fffaf0', '#b8a888');
    p.line(3, 9, 6, 6, '#4a4a55');
    p.line(6, 6, 9, 8, '#4a4a55');
    p.line(9, 8, 12, 5, '#4a4a55');
    p.rect(3, 11, 10, 1, '#7a90a8');
  },
  'gift-pot': (p: Pix) => {
    p.rect(5, 2, 7, 2, '#e08a5a');
    p.rect(6, 4, 5, 2, '#a8502c');
    p.oval(8, 10, 5, 4, '#c9683c');
    p.rect(5, 8, 2, 3, '#f0a878');
    p.rect(4, 11, 9, 1, '#8a3a20');
  },
  postcard: (p: Pix) => {
    p.box(1, 3, 14, 10, '#f4ecd8', '#fffaf0', '#b8a888');
    p.rect(8, 4, 1, 8, '#c8b898');
    p.rect(11, 5, 3, 3, '#c8342c');
    for (const y of [5, 7, 9]) p.rect(3, y, 4, 1, '#7a90a8');
    p.rect(10, 10, 4, 1, '#7a90a8');
  },
  'metro-card': (p: Pix) => {
    p.box(1, 3, 14, 10, '#2f5f9a', '#7fb0e0', '#1a3a64');
    p.rect(1, 8, 14, 2, '#f0c04a');
    p.text(4, 4, 'M', '#ffffff');
    p.rect(10, 5, 3, 2, '#e8d8a0');
  },
  token: (p: Pix) => {
    p.oval(8, 8, 6, 6, '#1a1c22');
    p.oval(8, 8, 5, 5, '#34507a');
    p.oval(8, 7, 3, 3, '#7fb0e0');
    p.text(7, 6, 'M', '#ffffff');
  },
  snapshot: camera,
  oars: (p: Pix) => {
    for (const [a, b] of [[2, 13], [13, 2]] as const) {
      p.line(a, 13, b, 3, '#a0714f');
      p.oval(a, 13, 2, 2, '#d8ac78');
    }
  },
  swan: (p: Pix) => {
    p.oval(7, 11, 6, 3, '#f4f0e6');
    p.line(12, 9, 11, 3, '#f4f0e6');
    p.line(13, 9, 12, 3, '#d8d4c8');
    p.rect(10, 2, 3, 2, '#f4f0e6');
    p.rect(13, 3, 2, 1, '#e8812f');
    p.rect(1, 14, 14, 1, '#5aa0c0');
  },
  bargain: (p: Pix) => {
    p.box(2, 1, 9, 8, '#fff3d6', '#ffffff', '#c8b48a');
    p.rect(4, 8, 2, 3, '#fff3d6');
    p.text(4, 3, '5O', '#8a3540');
    p.oval(11, 11, 4, 4, '#b98a30');
    p.oval(11, 11, 3, 3, '#f0c04a');
  },
  seat: (p: Pix) => {
    for (const y of [3, 6]) p.box(1, y, 14, 2, '#8d6244', '#c99a6b', '#5f402c');
    p.box(1, 9, 14, 3, '#a0714f', '#d8ac78', '#5f402c');
    for (const x of [2, 12]) p.rect(x, 12, 2, 3, '#3f4a46');
  },
  pencil: (p: Pix) => {
    p.line(3, 13, 12, 4, '#e8a13f');
    p.line(4, 13, 13, 4, '#f0c04a');
    p.rect(12, 2, 3, 3, '#e07a9a');
    p.rect(2, 13, 2, 2, '#33363f');
  },
  lute: (p: Pix) => {
    p.oval(5, 11, 4, 3, '#b5673f');
    p.oval(5, 11, 1, 1, '#3a2016');
    p.line(8, 8, 13, 2, '#5a3a22');
    p.rect(12, 1, 3, 2, '#e8c060');
  },
  flyer: (p: Pix) => {
    p.line(8, 6, 8, 14, '#d9d4c6');
    p.oval(8, 5, 3, 3, '#2f7ad0');
    p.oval(8, 5, 1, 1, '#e8f6ff');
    p.line(1, 3, 15, 7, '#9fd0ff');
    p.dot(2, 10, '#58a8ff');
    p.dot(13, 11, '#ff6ad0');
  },
} satisfies Record<string, Draw>;
